"""The verify queue: records waiting to be verified, inside the caller's own scope.

Read docs/DECISIONS.md decision 10 before changing this. In short:
- Only `unverified`, not soft-deleted rows, and only what the caller may verify with
  POST /admin/verify. The scope is SQL, from admin_scope.verifiable_sql (one copy of the rules,
  with a parity test against the per-record checks).
- Oldest first by (created_at, entity_type, id). Keyset paging with a signed opaque cursor.
- At most two queries: the page (a UNION ALL of eight small branches) and the counts.
- No personal data: each query selects only the columns an item shows.
- Search (`q`): every word must match the card's text (name, school, department, kind words,
  source without the importer's "(collected by ...)" note). Best match first. See "Search" below.
"""

import base64
import hashlib
import hmac
import json
import uuid
from dataclasses import dataclass
from datetime import datetime
from typing import Any, Literal

from fastapi import HTTPException
from psycopg import Connection
from pydantic import BaseModel

from app.admin_scope import verifiable_sql
from app.config import settings

# The same eight kinds, in the same order, as the contract (VerifiableEntityType).
KINDS = (
    "faculties",
    "departments",
    "lecturers",
    "courses",
    "class_reps",
    "buildings",
    "timetable_entries",
    "announcements",
)
EntityType = Literal[
    "faculties",
    "departments",
    "lecturers",
    "courses",
    "class_reps",
    "buildings",
    "timetable_entries",
    "announcements",
]
CURSOR_VERSION = 1
CURSOR_DOMAIN = b"verify-queue."  # so a /sync cursor can never be used here, or the other way

# ----------------------------------------------------------------- search settings (decision 10)

MAX_WORDS = 6  # words after the sixth are ignored
# Typo matching only for words with this many letters or more. Shorter words (`crc`), and numbers,
# dates and codes (`1000`, `2026-10-29`, `csc101`), must be inside the text.
FUZZY_MIN_LETTERS = 4
# pg_trgm word_similarity(word, text) at or above this counts as a match (a typo). Tuned on the
# table in the pull request that added search (the 163 collected building names).
MIN_SIMILARITY = 0.5
# A word found only in the school, department, kind words or source counts this much of a word
# found in the name.
PLACE_WEIGHT = 0.6

# Each kind matches its singular, plural and the label of its tab in the app (COPY.kinds in
# web/src/lib/adminCopy.ts). The same table is in decision 10.
KIND_WORDS = {
    "faculties": "school schools faculty faculties",
    "departments": "department departments",
    "lecturers": "lecturer lecturers",
    "courses": "course courses",
    "class_reps": "class rep class reps class representative class representatives",
    "buildings": "building buildings",
    "timetable_entries": "class time class times timetable timetables",
    "announcements": "notice notices announcement announcements",
}
# Buildings also match their type. admin, department, faculty and other have no words.
BUILDING_TYPE_WORDS = {
    "hostel": "hostel hostels",
    "lecture_hall": "lecture hall lecture halls lecture theatre lecture theatres"
    " lecture theater lecture theaters",
    "library": "library libraries",
    "sports": "sports sport",
    "food": "food",
    "health": "health",
    "worship": "worship",
    "gate": "gate gates",
}

# ----------------------------------------------------------------- the response (the contract)


class NamedRef(BaseModel):
    id: uuid.UUID
    name: str


class BelongsTo(BaseModel):
    faculty: NamedRef | None
    department: NamedRef | None
    scope: Literal["university", "sug", "faculty", "department"] | None = None


class VerifyQueueItem(BaseModel):
    entity_type: EntityType
    id: uuid.UUID
    name: str
    belongs_to: BelongsTo
    source: str | None
    created_at: datetime
    updated_at: datetime


class VerifyQueueCounts(BaseModel):
    faculties: int = 0
    departments: int = 0
    lecturers: int = 0
    courses: int = 0
    class_reps: int = 0
    buildings: int = 0
    timetable_entries: int = 0
    announcements: int = 0


class VerifyQueue(BaseModel):
    items: list[VerifyQueueItem]
    next_cursor: str | None
    counts: VerifyQueueCounts
    total: int


# ----------------------------------------------------------------- what each kind selects


@dataclass(frozen=True)
class _Kind:
    """The FROM clause (with the aliases t, d, f) and the columns of an item.

    Everything here is a fixed string in this file. Nothing from the request is ever spliced in.
    The expressions read only non-personal columns: no email, office, contact, consent flag, user
    id or announcement body.
    """

    sources: str
    name: str
    faculty_id: str = "CAST(NULL AS uuid)"
    faculty_name: str = "CAST(NULL AS TEXT)"
    department_id: str = "CAST(NULL AS uuid)"
    department_name: str = "CAST(NULL AS TEXT)"
    scope: str = "CAST(NULL AS TEXT)"


_IN_A_DEPARTMENT = (
    " LEFT JOIN departments d ON d.id = t.department_id"
    " LEFT JOIN faculties f ON f.id = d.faculty_id"
)
_OF_A_DEPARTMENT = {
    "faculty_id": "f.id",
    "faculty_name": "f.name",
    "department_id": "d.id",
    "department_name": "d.name",
}
_DAY = (
    "CASE t.day_of_week WHEN 1 THEN 'Mon' WHEN 2 THEN 'Tue' WHEN 3 THEN 'Wed' WHEN 4 THEN 'Thu'"
    " WHEN 5 THEN 'Fri' WHEN 6 THEN 'Sat' ELSE 'Sun' END"
)

KIND_SQL: dict[str, _Kind] = {
    "faculties": _Kind("faculties t", "t.name"),
    "buildings": _Kind("buildings t", "t.name"),
    "departments": _Kind(
        "departments t LEFT JOIN faculties f ON f.id = t.faculty_id",
        "t.name",
        faculty_id="f.id",
        faculty_name="f.name",
    ),
    "lecturers": _Kind(
        "lecturers t" + _IN_A_DEPARTMENT,
        "COALESCE(t.title || ' ', '') || t.full_name",
        **_OF_A_DEPARTMENT,
    ),
    "courses": _Kind(
        "courses t" + _IN_A_DEPARTMENT, "t.code || ' ' || t.title", **_OF_A_DEPARTMENT
    ),
    "class_reps": _Kind("class_reps t" + _IN_A_DEPARTMENT, "t.full_name", **_OF_A_DEPARTMENT),
    "timetable_entries": _Kind(
        "timetable_entries t" + _IN_A_DEPARTMENT + " LEFT JOIN courses c ON c.id = t.course_id",
        "COALESCE(c.code, '') || ' ' || " + _DAY + " || ' ' || "
        "substr(CAST(t.start_time AS TEXT), 1, 5) || '-' || substr(CAST(t.end_time AS TEXT), 1, 5)",
        **_OF_A_DEPARTMENT,
    ),
    "announcements": _Kind(
        "announcements t LEFT JOIN departments d ON d.id = t.department_id"
        " LEFT JOIN faculties f ON f.id = COALESCE(t.faculty_id, d.faculty_id)",
        "t.title",
        faculty_id="f.id",
        faculty_name="f.name",
        department_id="d.id",
        department_name="d.name",
        scope="CAST(t.scope AS TEXT)",
    ),
}
assert set(KIND_SQL) == set(KINDS)

_WAITING = "t.deleted_at IS NULL AND t.verification_status = 'unverified'"


def _where(admin: dict[str, Any], kind: str) -> tuple[str, dict[str, Any]]:
    condition, params = verifiable_sql(admin, kind)
    return f"{_WAITING} AND ({condition})", params


def _page_branch(admin: dict[str, Any], kind: str, after: bool) -> tuple[str, dict[str, Any]]:
    spec = KIND_SQL[kind]
    where, params = _where(admin, kind)
    if after:
        # Rows after the cursor, in (created_at, entity_type, id) order. The kind is a constant.
        where += (
            f" AND (t.created_at, '{kind}', t.id)"
            " > (%(after_created_at)s, %(after_kind)s, %(after_id)s)"
        )
    sql = (
        f"SELECT * FROM (SELECT '{kind}' AS entity_type, t.id AS id, {spec.name} AS name,"
        f" {spec.faculty_id} AS faculty_id, {spec.faculty_name} AS faculty_name,"
        f" {spec.department_id} AS department_id, {spec.department_name} AS department_name,"
        f" {spec.scope} AS scope, t.source AS source, t.created_at AS created_at,"
        f" t.updated_at AS updated_at FROM {spec.sources} WHERE {where}"
        f" ORDER BY t.created_at, t.id LIMIT %(page_size)s) AS page_{kind}"
    )
    return sql, params


def _count_branch(admin: dict[str, Any], kind: str) -> tuple[str, dict[str, Any]]:
    where, params = _where(admin, kind)
    sql = f"SELECT '{kind}' AS kind, count(*) AS n FROM {KIND_SQL[kind].sources} WHERE {where}"
    return sql, params


# ----------------------------------------------------------------- search (q)
#
# How one branch of a search is built, in three steps (each a SELECT around the one before):
#   1. found:  the kind's waiting rows in the caller's scope (exactly as without q), plus for each
#              word i two numbers: n<i>, how well it matches the name, and r<i>, how well it
#              matches the rest (school, department, kind words, source). 1.0 when the word is
#              inside the text, else (words with 4+ letters only) pg_trgm word_similarity.
#   2. scored: only rows where every word matches (n or r at least MIN_SIMILARITY), with the
#              score: the average word score, as a whole percent.
#   3. page:   the keyset condition (after the cursor) and the branch's own ORDER BY ... LIMIT.
# The search condition is applied inside the branch, on top of the scope, so it only removes rows.
# The words are always parameters (%(w0)s ...); strpos is a plain substring test, so `%` and `_`
# mean nothing special. lower() on the text, and the words are lowercased in Python.

_ITEM_COLUMNS = (
    "entity_type, id, name, faculty_id, faculty_name, department_id, department_name, scope,"
    " source, created_at, updated_at"
)
_COLLECTED_NOTE = "' (collected by '"
# The source without the importer's note: "<source> (collected by <name>, <date>)".
_SOURCE_TEXT = (
    f"CASE WHEN strpos(t.source, {_COLLECTED_NOTE}) > 0"
    " AND substr(t.source, length(t.source)) = ')'"
    f" THEN substr(t.source, 1, strpos(t.source, {_COLLECTED_NOTE}) - 1) ELSE t.source END"
)


def _sql_text(words: str) -> str:
    assert "'" not in words  # fixed strings from this file only
    return f"'{words}'"


def _kind_words_sql(kind: str) -> str:
    words = _sql_text(KIND_WORDS[kind])
    if kind != "buildings":
        return words
    cases = " ".join(
        f"WHEN '{building_type}' THEN {_sql_text(type_words)}"
        for building_type, type_words in BUILDING_TYPE_WORDS.items()
    )
    return f"{words} || ' ' || (CASE CAST(t.type AS TEXT) {cases} ELSE '' END)"


def _rest_text_sql(kind: str) -> str:
    """Everything a word may match besides the name: school, department, kind words, source."""
    spec = KIND_SQL[kind]
    return (
        f"COALESCE({spec.faculty_name}, '') || ' ' || COALESCE({spec.department_name}, '')"
        f" || ' ' || {_kind_words_sql(kind)} || ' ' || COALESCE({_SOURCE_TEXT}, '')"
    )


def _word_match_sql(text: str, i: int, word: str) -> str:
    """1.0 if word i is inside the text; else its similarity (4+ letters), or 0.0."""
    inside = f"strpos(lower({text}), %(w{i})s) > 0"
    if sum(ch.isalpha() for ch in word) >= FUZZY_MIN_LETTERS:
        return f"CASE WHEN {inside} THEN 1.0 ELSE word_similarity(%(w{i})s, {text}) END"
    return f"CASE WHEN {inside} THEN 1.0 ELSE 0.0 END"


def _found_sql(admin: dict[str, Any], kind: str, words: list[str]) -> tuple[str, dict[str, Any]]:
    """Step 1: the waiting rows in scope, with n<i> and r<i> for each word."""
    spec = KIND_SQL[kind]
    where, params = _where(admin, kind)
    name_text = f"COALESCE({spec.name}, '')"
    rest_text = _rest_text_sql(kind)
    matches = ", ".join(
        f"{_word_match_sql(name_text, i, word)} AS n{i},"
        f" {_word_match_sql(rest_text, i, word)} AS r{i}"
        for i, word in enumerate(words)
    )
    sql = (
        f"SELECT '{kind}' AS entity_type, t.id AS id, {spec.name} AS name,"
        f" {spec.faculty_id} AS faculty_id, {spec.faculty_name} AS faculty_name,"
        f" {spec.department_id} AS department_id, {spec.department_name} AS department_name,"
        f" {spec.scope} AS scope, t.source AS source, t.created_at AS created_at,"
        f" t.updated_at AS updated_at, {matches} FROM {spec.sources} WHERE {where}"
    )
    return sql, params


def _every_word_matches_sql(words: list[str]) -> str:
    return " AND ".join(
        f"(n{i} >= %(min_similarity)s OR r{i} >= %(min_similarity)s)" for i in range(len(words))
    )


def _score_sql(words: list[str]) -> str:
    """The average word score as a whole percent. A word scores its name match in full, or its
    other match times PLACE_WEIGHT, whichever is higher (a match below MIN_SIMILARITY is none)."""
    word_scores = " + ".join(
        f"(CASE WHEN n{i} >= %(min_similarity)s AND n{i} >= %(place_weight)s * r{i} THEN n{i}"
        f" WHEN r{i} >= %(min_similarity)s THEN %(place_weight)s * r{i} ELSE n{i} END)"
        for i in range(len(words))
    )
    return f"CAST(round(CAST(100 * ({word_scores}) / {len(words)} AS NUMERIC)) AS INTEGER)"


def _search_branch(
    admin: dict[str, Any], kind: str, words: list[str], after: bool
) -> tuple[str, dict[str, Any]]:
    found, params = _found_sql(admin, kind, words)
    scored = (
        f"SELECT {_ITEM_COLUMNS}, {_score_sql(words)} AS score FROM ({found}) AS found_{kind}"
        f" WHERE {_every_word_matches_sql(words)}"
    )
    keyset = ""
    if after:
        # Rows after the cursor, in (score DESC, created_at, entity_type, id) order.
        keyset = (
            " WHERE (score < %(after_score)s OR (score = %(after_score)s"
            f" AND (created_at, '{kind}', id)"
            " > (%(after_created_at)s, %(after_kind)s, %(after_id)s)))"
        )
    sql = (
        f"SELECT * FROM (SELECT * FROM ({scored}) AS scored_{kind}{keyset}"
        f" ORDER BY score DESC, created_at, id LIMIT %(page_size)s) AS page_{kind}"
    )
    return sql, params


def _search_count_branch(
    admin: dict[str, Any], kind: str, words: list[str]
) -> tuple[str, dict[str, Any]]:
    found, params = _found_sql(admin, kind, words)
    sql = (
        f"SELECT '{kind}' AS kind, count(*) AS n FROM ({found}) AS found_{kind}"
        f" WHERE {_every_word_matches_sql(words)}"
    )
    return sql, params


def search_words(q: str | None) -> list[str] | None:
    """The normalised words of q: lowercase, split on spaces, the first MAX_WORDS. None if blank."""
    if q is None:
        return None
    words = q.lower().split()[:MAX_WORDS]
    return words or None


def _search_params(words: list[str]) -> dict[str, Any]:
    params: dict[str, Any] = {f"w{i}": word for i, word in enumerate(words)}
    params.update(min_similarity=MIN_SIMILARITY, place_weight=PLACE_WEIGHT)
    return params


# ----------------------------------------------------------------- the cursor


@dataclass(frozen=True)
class _After:
    created_at: datetime
    kind: str
    id: uuid.UUID
    score: int | None  # only when searching


def _words_digest(words: list[str] | None) -> str | None:
    """Stands for the normalised words in the cursor. A digest, not the words themselves: the
    cursor stays short whatever was typed (it must fit in 512 characters, and a 100-character q
    of non-Latin letters would not), and what the admin typed is not copied into it."""
    if words is None:
        return None
    digest = hashlib.sha256(json.dumps(words).encode("utf-8")).digest()[:16]
    return _b64(digest)


def _encode_cursor(entity_type: str | None, words: list[str] | None, last: dict[str, Any]) -> str:
    payload = {
        "v": CURSOR_VERSION,
        "entity_type": entity_type,
        "created_at": last["created_at"].isoformat(),
        "kind": last["entity_type"],
        "id": str(last["id"]),
    }
    if words is not None:
        payload.update(q=_words_digest(words), score=int(last["score"]))
    body = _b64(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    return f"{body}.{_sign(body)}"


def _decode_cursor(token: str, entity_type: str | None, words: list[str] | None) -> _After:
    body, separator, signature = token.partition(".")
    # Check the signature before reading anything in the cursor.
    if not separator or not hmac.compare_digest(
        signature.encode("utf-8"), _sign(body).encode("ascii")
    ):
        raise _bad_cursor()
    try:
        payload = json.loads(_unb64(body))
        if payload["v"] != CURSOR_VERSION:
            raise ValueError("unknown cursor version")
        if payload["entity_type"] != entity_type or payload.get("q") != _words_digest(words):
            raise ValueError("a cursor from other filters")
        score = None
        if words is not None:
            score = payload["score"]
            if type(score) is not int or not 0 <= score <= 100:
                raise ValueError("bad score")
        created_at = datetime.fromisoformat(payload["created_at"])
        if created_at.tzinfo is None:
            raise ValueError("no time zone")
        kind = payload["kind"]
        if kind not in KINDS or (entity_type is not None and kind != entity_type):
            raise ValueError("unknown kind")
        return _After(created_at, kind, uuid.UUID(payload["id"]), score)
    except (KeyError, TypeError, ValueError) as error:
        raise _bad_cursor() from error


def _bad_cursor() -> HTTPException:
    return HTTPException(status_code=422, detail="Invalid cursor")


def _sign(body: str) -> str:
    digest = hmac.new(
        settings.sync_cursor_secret.encode("utf-8"),
        CURSOR_DOMAIN + body.encode("utf-8"),
        hashlib.sha256,
    ).digest()
    return _b64(digest)


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


# ----------------------------------------------------------------- the queue


def list_queue(
    conn: Connection,
    admin: dict[str, Any],
    entity_type: str | None,
    cursor: str | None,
    limit: int,
    q: str | None = None,
) -> VerifyQueue:
    words = search_words(q)
    after = _decode_cursor(cursor, entity_type, words) if cursor is not None else None
    kinds = (entity_type,) if entity_type is not None else KINDS
    search = _search_params(words) if words is not None else {}

    # Query 1: the page. One more row than asked for tells us whether there is a next page.
    params: dict[str, Any] = {"page_size": limit + 1, "limit": limit + 1, **search}
    branches = []
    for kind in kinds:
        if words is None:
            sql, scope_params = _page_branch(admin, kind, after is not None)
        else:
            sql, scope_params = _search_branch(admin, kind, words, after is not None)
        branches.append(sql)
        params.update(scope_params)
    if after is not None:
        params.update(after_created_at=after.created_at, after_kind=after.kind, after_id=after.id)
        if words is not None:
            params.update(after_score=after.score)
    order = "created_at, entity_type, id"
    if words is not None:
        order = "score DESC, " + order  # best match first
    page_sql = (
        "SELECT * FROM ("
        + " UNION ALL ".join(branches)
        + f") AS queue ORDER BY {order} LIMIT %(limit)s"
    )
    rows = conn.execute(page_sql, params).fetchall()

    # Query 2: the counts, for every kind, whatever entity_type and cursor say. With q, the
    # matches of every kind.
    count_params: dict[str, Any] = dict(search)
    count_branches = []
    for kind in KINDS:
        if words is None:
            sql, scope_params = _count_branch(admin, kind)
        else:
            sql, scope_params = _search_count_branch(admin, kind, words)
        count_branches.append(sql)
        count_params.update(scope_params)
    counted = conn.execute(" UNION ALL ".join(count_branches), count_params).fetchall()
    counts = {row["kind"]: int(row["n"]) for row in counted}

    page = rows[:limit]
    return VerifyQueue(
        items=[_item(row) for row in page],
        next_cursor=_encode_cursor(entity_type, words, page[-1]) if len(rows) > limit else None,
        counts=VerifyQueueCounts(**counts),
        total=sum(counts.values()),
    )


def _ref(row: dict[str, Any], prefix: str) -> dict[str, Any] | None:
    if row[f"{prefix}_id"] is None:
        return None
    return {"id": row[f"{prefix}_id"], "name": row[f"{prefix}_name"]}


def _item(row: dict[str, Any]) -> dict[str, Any]:
    return {
        "entity_type": row["entity_type"],
        "id": row["id"],
        "name": row["name"],
        "belongs_to": {
            "faculty": _ref(row, "faculty"),
            "department": _ref(row, "department"),
            "scope": row["scope"],
        },
        "source": row["source"],
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }
