"""The search tuning table (decision 10): real queries, what they return, in order, with scores.

Runs the real list_queue (the same SQL the API runs) as a super_admin against DATABASE_URL, in a
read-only session, and prints a Markdown table. Use it to change MIN_SIMILARITY or PLACE_WEIGHT
in app/verify_queue.py on evidence, not guesses, and re-run it after a big import.

    cd api
    python -m tests.search_tuning                    # the table at the current settings
    python -m tests.search_tuning --compare          # how many each query finds at other cutoffs

Read-only: the session is opened with default_transaction_read_only=on.
"""

import sys
import time
from typing import Any

import psycopg
from psycopg.rows import dict_row

from app import verify_queue
from app.config import settings

QUERIES = [
    ("abiola", "a name, exact"),
    ("compting", "typo of Computing"),
    ("lecture theatre", "two words, a building type"),
    ("CRC", "short word, exact only"),
    ("mosque", "a place of worship by name"),
    ("libary", "typo of library"),
    ("hostels", "plural of a building type"),
    ("school of computing", "three words"),
    ("enginering", "typo of Engineering"),
    ("civil engineering", "a department"),
    ("cafeteria", "food place by name"),
    ("chapel", "a place of worship by name"),
    ("sports complex", "two words"),
    ("health centre", "type word + name word"),
    ("gate", "short-ish word, a type"),
    ("senate", "admin building"),
    ("agric", "partial word"),
    ("schools", "kind word (Schools tab)"),
    ("lecture halls", "type words"),
    ("notices", "kind word (Notices tab)"),
    ("openstreetmap", "source text"),
    ("claude", "collector name: must find nothing"),
    ("2026-10-29", "collection date: must find nothing"),
    ("1000", "a number: inside the text only"),
]
SUPER_ADMIN = {"id": None, "role": "super_admin", "faculty_id": None, "department_id": None}
TOP = 5


class Recording:
    """The connection, keeping the rows of the page query (they hold each row's score)."""

    def __init__(self, conn: psycopg.Connection):
        self.conn = conn
        self.page_rows: list[dict[str, Any]] = []

    def execute(self, sql: str, params: Any = None):
        cursor = self.conn.execute(sql, params)
        if "AS queue ORDER BY" in sql:
            self.page_rows = cursor.fetchall()
            return _Rows(self.page_rows)
        return cursor


class _Rows:
    def __init__(self, rows):
        self.rows = rows

    def fetchall(self):
        return self.rows


def run(conn: Recording, q: str, limit: int = TOP) -> tuple[Any, list[dict[str, Any]], float]:
    started = time.perf_counter()
    queue = verify_queue.list_queue(conn, SUPER_ADMIN, None, None, limit, q)
    return queue, conn.page_rows[:limit], (time.perf_counter() - started) * 1000


def table(conn: Recording) -> None:
    print(f"MIN_SIMILARITY={verify_queue.MIN_SIMILARITY}, PLACE_WEIGHT={verify_queue.PLACE_WEIGHT}")
    print()
    print("| # | q | why | found | first results (score) |")
    print("|---|---|---|---|---|")
    for n, (q, why) in enumerate(QUERIES, 1):
        queue, rows, _ = run(conn, q)
        kinds = ", ".join(f"{k} {v}" for k, v in queue.counts.model_dump().items() if v)
        found = f"{queue.total}" + (f" ({kinds})" if kinds else "")
        first = "; ".join(f"{_short(r['name'])} ({r['score']})" for r in rows) or "-"
        print(f"| {n} | `{q}` | {why} | {found} | {first} |")


def compare(conn: Recording) -> None:
    cutoffs = (0.4, 0.45, 0.5, 0.55, 0.6)
    print("| q | " + " | ".join(f"cutoff {c}" for c in cutoffs) + " |")
    print("|---|" + "---|" * len(cutoffs))
    saved = verify_queue.MIN_SIMILARITY
    try:
        for q, _ in QUERIES:
            totals = []
            for cutoff in cutoffs:
                verify_queue.MIN_SIMILARITY = cutoff
                totals.append(str(run(conn, q)[0].total))
            print(f"| `{q}` | " + " | ".join(totals) + " |")
    finally:
        verify_queue.MIN_SIMILARITY = saved


def _short(name: str) -> str:
    return name if len(name) <= 40 else name[:37] + "..."


def main() -> int:
    options = "-c default_transaction_read_only=on"
    with psycopg.connect(settings.database_url, row_factory=dict_row, options=options) as conn:
        recording = Recording(conn)
        if "--compare" in sys.argv:
            compare(recording)
        else:
            table(recording)
    return 0


if __name__ == "__main__":
    sys.exit(main())
