"""Search (`q`) on GET /admin/verify/queue, as decision 10 describes. Real SQL on SQLite, with a
Python copy of pg_trgm's word_similarity (tests/sqlitedb.py; checked against PostgreSQL by
tests/check_word_similarity.py).
"""

import csv
import json
import pathlib
import re
import uuid
from datetime import timedelta

import pytest

from app import verify_queue
from app.routers import admin as admin_router
from tests.sqlitedb import SqliteDb
from tests.test_announcement_writes import SPEC
from tests.test_verify_queue import (
    CSC,
    ENG,
    KINDS,
    SECRETS,
    START,
    all_pages,
    callers,
    get,
    listed,
    make_user,
    may_verify,
    new_db,
)

ROOT = pathlib.Path(__file__).resolve().parents[2]
BUILDINGS_CSV = ROOT / "data" / "collected" / "osm-campus" / "buildings.csv"
DECISIONS = ROOT / "docs" / "DECISIONS.md"


@pytest.fixture(autouse=True)
def clear_overrides():
    from app.main import app

    yield
    app.dependency_overrides.clear()


def names(db, admin_id, **params):
    """Names of every match, in order, across all pages."""
    return [i["name"] for page in all_pages(db, admin_id, **params) for i in page["items"]]


def kinds_of(db, admin_id, **params):
    return {i["entity_type"] for page in all_pages(db, admin_id, **params) for i in page["items"]}


def scores(db, admin_id, q):
    """The score of each match, by name, read from the page query's rows."""
    seen = {}
    original = db.execute

    def recording(sql, params=None):
        cursor = original(sql, params)
        if "AS queue ORDER BY" in sql:
            seen.update({row["name"]: row["score"] for row in cursor.fetchall()})
        return cursor

    db.execute = recording
    try:
        get(db, admin_id, q=q, limit=200)
    finally:
        db.execute = original
    return seen


def one_admin():
    db = SqliteDb()
    return db, make_user(db, "super_admin")


def building(db, name, **fields):
    return db.add("buildings", name=name, type=fields.pop("type", "other"), **fields)


# ----------------------------------------------------------------- what q is


def test_no_q_and_a_blank_q_are_the_same_queue():
    db = new_db()
    admin_id = callers(db)["super_admin"]
    plain = get(db, admin_id, limit=200).json()

    for blank in ("", " ", "   \t "):
        assert get(db, admin_id, q=blank, limit=200).json() == plain


def test_q_longer_than_100_characters_is_422_and_not_echoed():
    db = new_db()
    admin_id = callers(db)["super_admin"]
    operation = SPEC["paths"]["/admin/verify/queue"]["get"]
    q_schema = next(p for p in operation["parameters"] if p.get("name") == "q")["schema"]

    assert q_schema["maxLength"] == 100
    assert get(db, admin_id, q="a" * 100).status_code == 200
    response = get(db, admin_id, q="zzsecretword" + "a" * 89)
    assert response.status_code == 422
    assert "zzsecretword" not in response.text


def test_case_is_ignored_and_only_the_first_six_words_are_used():
    db, admin_id = one_admin()
    building(db, "Abiola Hall")

    assert names(db, admin_id, q="ABIOLA") == ["Abiola Hall"]
    assert names(db, admin_id, q="abiola hall hall hall hall hall") == ["Abiola Hall"]
    # A seventh word is ignored, even one that matches nothing.
    assert names(db, admin_id, q="abiola hall hall hall hall hall qqqqqq") == ["Abiola Hall"]
    assert names(db, admin_id, q="abiola hall hall hall hall qqqqqq") == []


def test_every_word_must_match():
    db, admin_id = one_admin()
    building(db, "Abiola Hall")
    building(db, "Jadesola Hostel", type="hostel")

    assert names(db, admin_id, q="abiola hall") == ["Abiola Hall"]
    assert names(db, admin_id, q="abiola hostel") == []


def test_partial_words_match_and_percent_and_underscore_mean_nothing_special():
    db, admin_id = one_admin()
    building(db, "Abiola Hall")
    building(db, "100% Lecture Room")
    building(db, "Old_Block")

    assert names(db, admin_id, q="abio") == ["Abiola Hall"]
    assert names(db, admin_id, q="%") == ["100% Lecture Room"]
    assert names(db, admin_id, q="_") == ["Old_Block"]
    assert names(db, admin_id, q="a%l") == []


def test_typos_match_only_words_of_four_or_more_letters():
    db, admin_id = one_admin()
    building(db, "School of Computing")
    building(db, "CRC")
    building(db, "Lecture Room 2026-10-07")

    assert names(db, admin_id, q="compting") == ["School of Computing"]
    assert names(db, admin_id, q="crc") == ["CRC"]
    assert names(db, admin_id, q="crx") == []  # 3 letters: must be inside the text
    # Numbers and dates have no 4 letters, so no near matches either.
    assert names(db, admin_id, q="2026-10-07") == ["Lecture Room 2026-10-07"]
    assert names(db, admin_id, q="2026-10-29") == []


# ----------------------------------------------------------------- what is searched


def test_school_and_department_names_are_searched():
    db = new_db()
    admin_id = callers(db)["super_admin"]

    found = [i for p in all_pages(db, admin_id, q="computer science") for i in p["items"]]

    assert {i["entity_type"] for i in found} >= {"departments", "lecturers", "courses",
                                                  "class_reps", "timetable_entries"}
    for item in found:
        place = item["belongs_to"]["department"] or {}
        assert item["name"] == "Computer Science" or place.get("name") == "Computer Science"
    assert "Ada Obi" in str([i["name"] for i in found])
    engineering = kinds_of(db, admin_id, q="engineering")
    assert "departments" in engineering and "faculties" in engineering


def test_the_source_is_searched_without_the_collected_by_note():
    db, admin_id = one_admin()
    stored = "Notice board at Senate (collected by Tolu Ade, 2026-10-01)"
    building(db, "Block A", source=stored)
    building(db, "Block B", source="Faculty website (collected by nobody")  # no closing note
    building(db, "Block C", source="Map (collected by A, 2026-10-01) extra")  # does not end with it

    assert names(db, admin_id, q="notice board") == ["Block A"]
    assert names(db, admin_id, q="tolu") == []
    assert names(db, admin_id, q="2026-10-01") == ["Block C"]
    assert names(db, admin_id, q="nobody") == ["Block B"]  # not a note, so searched in full
    item = get(db, admin_id, q="notice board").json()["items"][0]
    assert item["source"] == stored  # the card still shows everything


KIND_EXAMPLES = {
    "faculties": ("faculties", {"name": "Science"}),
    "departments": ("departments", {"name": "Biology"}),
    "lecturers": ("lecturers", {"full_name": "Ada Obi"}),
    "courses": ("courses", {"code": "XYZ101", "title": "Intro"}),
    "class_reps": ("class_reps", {"full_name": "Chi Eze"}),
    "buildings": ("buildings", {"name": "Block A", "type": "admin"}),
    "timetable_entries": ("timetable_entries", {"day_of_week": 1, "start_time": "08:00:00",
                                               "end_time": "10:00:00"}),
    "announcements": ("announcements", {"title": "Hello", "scope": "university"}),
}


def test_each_kind_matches_its_words_and_tab_label():
    db, admin_id = one_admin()
    for table, fields in KIND_EXAMPLES.values():
        db.add(table, **fields)

    for kind, words in verify_queue.KIND_WORDS.items():
        # Each single word and each phrase in the list finds exactly that kind.
        for phrase in _phrases(words):
            found = kinds_of(db, admin_id, q=phrase)
            assert found == {kind}, (phrase, found)


def _phrases(words):
    """'class rep class reps' -> ['class rep', 'class reps'] (the table's entries)."""
    for row in _decision_kind_table():
        if " ".join(row[1]) == words:
            return row[1]
    raise AssertionError(f"not in decision 10: {words}")


def _decision_kind_table():
    """The Kind words table in decision 10: [(kind, [words...]), ...]."""
    text = DECISIONS.read_text(encoding="utf-8")
    rows = re.findall(r"^\s*\|\s*(\w+)(?: \(tab: [^)]*\))?\s*\|\s*([^|]+?)\s*\|\s*$", text, re.M)
    return [(kind, [w.strip() for w in words.split(",")]) for kind, words in rows
            if kind in KINDS]


def test_the_kind_words_are_the_table_in_decision_10():
    table = dict(_decision_kind_table())

    assert set(table) == set(KINDS)
    for kind in KINDS:
        assert " ".join(table[kind]) == verify_queue.KIND_WORDS[kind], kind


def test_building_types_match_their_words():
    db, admin_id = one_admin()
    for building_type in ("hostel", "lecture_hall", "library", "sports", "food", "health",
                          "worship", "gate", "admin", "department", "faculty", "other"):
        building(db, f"Place {building_type.upper()}", type=building_type)

    assert names(db, admin_id, q="hostels") == ["Place HOSTEL"]
    for q in ("lecture halls", "lecture theatre", "lecture theaters"):
        assert names(db, admin_id, q=q) == ["Place LECTURE_HALL"], q
    assert names(db, admin_id, q="libraries") == ["Place LIBRARY"]
    assert names(db, admin_id, q="sport") == ["Place SPORTS"]
    assert names(db, admin_id, q="gates") == ["Place GATE"]
    # admin, department, faculty and other have no type words: only their names match.
    assert names(db, admin_id, q="other") == ["Place OTHER"]
    building(db, "Senate", type="admin")
    assert "Senate" not in names(db, admin_id, q="admin")


def test_on_the_all_tab_a_kind_word_finds_that_kind():
    db = new_db()
    admin_id = callers(db)["super_admin"]

    assert kinds_of(db, admin_id, q="courses") == {"courses"}
    assert kinds_of(db, admin_id, q="class times") == {"timetable_entries"}
    assert kinds_of(db, admin_id, q="notices") == {"announcements"}


# ----------------------------------------------------------------- ranking


def test_a_name_match_ranks_above_a_place_match_and_best_first():
    db, admin_id = one_admin()
    fac = db.add("faculties", name="Engineering", created_at=START)
    dept = db.add("departments", faculty_id=fac, name="Biology", created_at=START)
    db.add("lecturers", department_id=dept, full_name="Biology Lover",
           created_at=START - timedelta(days=1))
    db.add("departments", faculty_id=fac, name="Biologyx", created_at=START - timedelta(days=2))

    found = names(db, admin_id, q="biology")
    got = scores(db, admin_id, "biology")

    # Inside the name scores 100 whatever the age; only in the department's name scores 60.
    assert got["Biology"] == got["Biology Lover"] == got["Biologyx"] == 100
    assert found[:3] == ["Biologyx", "Biology Lover", "Biology"]  # ties: oldest first
    assert scores(db, admin_id, "engineering")["Biology"] == 60
    assert names(db, admin_id, q="engineering")[0] == "Engineering"


def test_scores_are_whole_percents_averaged_over_the_words():
    db, admin_id = one_admin()
    fac = db.add("faculties", name="Engineering")
    db.add("departments", faculty_id=fac, name="Civil")

    got = scores(db, admin_id, "civil engineering")

    assert got == {"Civil": 80}  # (100 for civil + 60 for engineering, in the place) / 2


def test_results_are_ordered_by_score_then_age_then_kind_then_id():
    db = new_db()
    admin_id = callers(db)["super_admin"]
    for word in ("ada", "computer", "notice", "e"):
        got = scores(db, admin_id, word)
        items = [i for p in all_pages(db, admin_id, q=word, limit=200) for i in p["items"]]
        keys = [(-got[i["name"]], i["created_at"], i["entity_type"], i["id"]) for i in items]
        assert keys == sorted(keys), word


# ----------------------------------------------------------------- paging and counts


@pytest.mark.parametrize("limit", [1, 2, 3, 7])
def test_paging_a_search_gives_every_match_once_in_order(limit):
    db = new_db()
    admin_id = callers(db)["super_admin"]
    for i in range(9):  # many equal scores, some at the same time
        building(db, f"Hall {i}", created_at=START + timedelta(minutes=i // 3))

    whole = [i["id"] for i in get(db, admin_id, q="e", limit=200).json()["items"]]
    paged = [i for _, i in listed(all_pages(db, admin_id, q="e", limit=limit))]

    assert paged == whole
    assert len(whole) == len(set(whole)) > 20


def test_counts_while_searching_are_the_matches_of_every_kind():
    db = new_db()
    admin_id = callers(db)["super_admin"]
    everything = listed(all_pages(db, admin_id, q="ada"))
    pages = all_pages(db, admin_id, q="ada", entity_type="lecturers", limit=1)

    for page in pages:
        assert page["counts"] == {k: sum(1 for kind, _ in everything if kind == k) for k in KINDS}
        assert page["total"] == len(everything)
    assert {k for k, _ in listed(pages)} == {"lecturers"}
    # Without q the counts are still the whole queue (the Admin Home badge).
    assert get(db, admin_id).json()["total"] > len(everything)


def test_a_cursor_works_only_with_the_q_it_was_made_with():
    db = new_db()
    admin_id = callers(db)["super_admin"]
    cursor = get(db, admin_id, q="ada obi", limit=1).json()["next_cursor"]
    plain = get(db, admin_id, limit=1).json()["next_cursor"]

    assert get(db, admin_id, q="ada obi", cursor=cursor).status_code == 200
    assert get(db, admin_id, q="ADA  Obi", cursor=cursor).status_code == 200  # same words
    assert get(db, admin_id, q="ada", cursor=cursor).status_code == 422
    assert get(db, admin_id, cursor=cursor).status_code == 422
    assert get(db, admin_id, q="ada obi", cursor=plain).status_code == 422
    assert get(db, admin_id, q="ada obi", entity_type="lecturers", cursor=cursor).status_code == 422


def test_a_signed_search_cursor_with_a_bad_score_is_422():
    db = new_db()
    admin_id = callers(db)["super_admin"]
    good = {
        "v": 1, "entity_type": None, "created_at": START.isoformat(), "kind": "buildings",
        "id": str(uuid.uuid4()), "q": verify_queue._words_digest(["ada"]), "score": 50,
    }

    def signed(payload):
        body = verify_queue._b64(json.dumps(payload).encode("utf-8"))
        return f"{body}.{verify_queue._sign(body)}"

    assert get(db, admin_id, q="ada", cursor=signed(good)).status_code == 200
    for score in (None, "50", 50.5, -1, 101, True):
        assert get(db, admin_id, q="ada", cursor=signed({**good, "score": score})).status_code \
            == 422, score
    no_score = {k: v for k, v in good.items() if k != "score"}
    assert get(db, admin_id, q="ada", cursor=signed(no_score)).status_code == 422


def test_the_search_cursor_holds_no_search_words_and_stays_short():
    db, admin_id = one_admin()
    word = "ẹ̀kọ́"  # Yoruba letters with tone marks: many bytes each
    for i in range(3):
        building(db, f"{word} {i}")
    q = " ".join([word] * 6) + " " + "x" * (100 - 6 * len(word) - 6)
    assert len(q) == 100

    cursor = get(db, admin_id, q=" ".join([word] * 6), limit=1).json()["next_cursor"]
    longest = get(db, admin_id, q=q, limit=1)

    assert cursor is not None and len(cursor) < 512
    body = verify_queue._unb64(cursor.partition(".")[0]).decode("utf-8")
    assert word not in body and "\\u" not in body  # a digest, not the words
    assert longest.status_code == 200


# ----------------------------------------------------------------- scope and personal data

SPREAD_OF_WORDS = [
    "e", "a", "computer", "science", "engineering", "notice", "ada", "intro", "lecturers",
    "schools", "department", "sug", "tue", "xyz101", "library", "old dept", "obi ada", "chi",
]


@pytest.mark.parametrize("who", list(callers(SqliteDb())))
def test_a_search_only_finds_what_the_caller_may_verify(who):
    db = new_db()
    admin_id = callers(db)[who]
    plain = set(listed(all_pages(db, admin_id, limit=50)))

    for q in SPREAD_OF_WORDS:
        found = listed(all_pages(db, admin_id, q=q, limit=5))
        assert len(found) == len(set(found)), q
        # Every result is in the caller's plain queue and passes POST /admin/verify's check.
        assert set(found) <= plain, q
        for kind, row_id in found:
            assert may_verify(db, uuid.UUID(str(admin_id)), kind, uuid.UUID(row_id)), (q, kind)


@pytest.mark.parametrize("who", ["super_admin", "faculty_eng", "dept_csc", "sug"])
def test_the_broadest_words_return_a_subset_of_the_plain_queue(who):
    db = new_db()
    admin_id = callers(db)[who]
    plain = set(listed(all_pages(db, admin_id, limit=50)))

    for q in ("e", " ", "a e", "o"):
        found = set(listed(all_pages(db, admin_id, q=q, limit=50)))
        assert found <= plain, q
    assert set(listed(all_pages(db, admin_id, q="e", limit=50)))  # it does find things


def test_searching_for_personal_data_finds_nothing():
    db = new_db()
    db.add("lecturers", department_id=CSC, full_name="Plain Name", verified_by=SECRETS["verifier"])
    db.add("departments", faculty_id=ENG, name="Zoology", hod_name="Hidden Hodname",
           office_location="Secret Office Wing")
    admin_id = callers(db)["super_admin"]

    for q in ("lecturer.private@futa.example", "private wing", "room 404", "555-0199",
              "+234-800", "secret announcement body", str(SECRETS["author"]),
              str(SECRETS["verifier"]), "hidden hodname", "secret office"):
        body = get(db, admin_id, q=q, limit=200).json()
        assert body["items"] == [] and body["total"] == 0, q


def test_the_search_queries_never_read_personal_columns_and_hold_no_words():
    db = new_db()
    admin_id = callers(db)["super_admin"]
    db.queries.clear()

    get(db, admin_id, q="zzsecret ada obi computer")

    sql = " ".join(db.non_user_queries())
    assert len(db.non_user_queries()) == 2  # still at most two queries
    for column in ("email", "office_location", "contact", "consent_given", "body", "author_id",
                   "verified_by", "hod_name", "specialization", "description"):
        assert column not in sql
    assert "zzsecret" not in sql and ";" not in sql


# ----------------------------------------------------------------- the 163 collected buildings


@pytest.fixture(scope="module")
def campus():
    """The 163 buildings collected from OpenStreetMap, as the importer stores them."""
    db = SqliteDb()
    admin_id = make_user(db, "super_admin")
    with BUILDINGS_CSV.open(encoding="utf-8") as handle:
        for n, row in enumerate(csv.DictReader(handle)):
            note = f"(collected by {row['collected_by']}, {row['date_collected']})"
            source = f"{row['source']} {note}"
            db.add("buildings", name=row["name"], type=row["type"], source=source,
                   description=row["description"], created_at=START + timedelta(seconds=n))
    return db, admin_id


def test_the_campus_data_is_loaded(campus):
    db, admin_id = campus
    assert get(db, admin_id).json()["counts"]["buildings"] == 163


def test_abiola(campus):
    assert sorted(names(*campus, q="abiola")) == sorted([
        "ABIOLA HALL2", "ABIOLAHALL1", "ABIOLAHALL3", "MKO ABIOLA HOSTEL PORTER'S LODGE",
        "Abiola Mosque",
    ])


def test_compting_finds_the_school_of_computing(campus):
    found = names(*campus, q="compting")
    assert sorted(found[:3]) == ["School of Computing", "School of Computing (SCOM)",
                                 "School of Computing (SOC)"]


def test_lecture_theatre_puts_the_seven_theatres_first(campus):
    found = names(*campus, q="lecture theatre")
    theatres = [n for n in found if "lecture theat" in n.lower()]

    assert len(theatres) == 7  # including the two spelled "Theater"
    assert sorted(found[:7]) == sorted(theatres)
    assert len(found) == 17  # and then the other lecture halls, by their type


def test_crc(campus):
    assert sorted(names(*campus, q="CRC")) == ["CRC", "CRC OBAKEKERE",
                                               "Computer Resource Center( CRC)"]


def test_mosque(campus):
    assert sorted(names(*campus, q="mosque")) == sorted([
        "Abiola Mosque", "FUTA Central Mosque", "LT 2 MOSQUE", "Mosque Extention",
        "Obakekere Mosque",
    ])


def test_the_collector_and_date_never_match(campus):
    for q in ("claude", "overpass", "2026-10-29", "assistant"):
        assert names(*campus, q=q) == [], q
    assert len(names(*campus, q="openstreetmap")) == 163  # the source itself is searched


# ----------------------------------------------------------------- one copy of the kinds


def test_kind_words_cover_every_kind_the_verify_route_knows():
    assert set(verify_queue.KIND_WORDS) == set(KINDS) == set(admin_router.ENTITIES)


def test_the_seed_is_unchanged_by_search():
    # Search reads only: running every query leaves the rows as they were.
    db = new_db()
    before = {k: db.con.execute(f"SELECT * FROM {k} ORDER BY id").fetchall() for k in KINDS}
    admin_id = callers(db)["super_admin"]
    for q in SPREAD_OF_WORDS:
        get(db, admin_id, q=q)
    after = {k: db.con.execute(f"SELECT * FROM {k} ORDER BY id").fetchall() for k in KINDS}
    assert before == after
