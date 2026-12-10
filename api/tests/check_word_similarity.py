"""Check the Python word_similarity (tests/sqlitedb.py) against pg_trgm's, on a real database.

The queue tests run search on SQLite with a Python copy of pg_trgm's word_similarity. This script
makes sure the copy gives the same numbers as the real function, so the two cannot quietly differ.
It is not a pytest test because it needs a PostgreSQL database with pg_trgm.

Read-only: the session is opened with default_transaction_read_only=on and only runs SELECTs.

    cd api
    python -m tests.check_word_similarity            # uses DATABASE_URL from .env

It compares every word below against every faculty, department and building name and source in
the database, plus fixed texts. Exit code 1 if any pair differs by more than 1e-6.
"""

import sys

import psycopg
from psycopg.rows import dict_row

from app.config import settings
from tests.sqlitedb import word_similarity

WORDS = [
    "abiola", "compting", "lecture", "theatre", "theater", "crc", "mosque", "libary", "hostel",
    "hostels", "engineering", "enginering", "computing", "chapel", "cafeteria", "sports",
    "school", "senate", "gate", "agric", "mechanical", "civil", "obafemi", "hall", "halls",
    "abc123", "x", "ab", "a-b", "o'neil", "café", "openstreetmap", "1000", "lt1",
]
FIXED_TEXTS = [
    "", " ", "Abiola Hall", "School of Computing (SOC)", "Lecture Theatre 1000 Capacity",
    "aaa aaa aaa", "word word", "Prof. Ada Obi", "CSC101 Tue 08:00-10:00", "Café ÉCOLE",
    "school schools faculty faculties", "lecture hall lecture halls lecture theatre",
]
TEXTS_SQL = """
SELECT name AS text FROM faculties
UNION SELECT name FROM departments
UNION SELECT name FROM buildings
UNION SELECT source FROM buildings WHERE source IS NOT NULL
UNION SELECT source FROM departments WHERE source IS NOT NULL
"""


def main() -> int:
    options = "-c default_transaction_read_only=on"
    with psycopg.connect(settings.database_url, row_factory=dict_row, options=options) as conn:
        texts = [row["text"] for row in conn.execute(TEXTS_SQL).fetchall()] + FIXED_TEXTS
        pairs = [(word, text) for word in WORDS for text in texts]
        worst = 0.0
        differences = []
        for start in range(0, len(pairs), 500):
            chunk = pairs[start : start + 500]
            rows = conn.execute(
                "SELECT word_similarity(w, t) AS s"
                " FROM unnest(%(w)s::text[], %(t)s::text[]) WITH ORDINALITY AS p(w, t, n)"
                " ORDER BY n",
                {"w": [w for w, _ in chunk], "t": [t for _, t in chunk]},
            ).fetchall()
            for (word, text), row in zip(chunk, rows, strict=True):
                mine = word_similarity(word, text)
                gap = abs(mine - row["s"])
                worst = max(worst, gap)
                if gap > 1e-6:
                    differences.append((word, text, row["s"], mine))
        version = conn.execute("SELECT extversion FROM pg_extension WHERE extname = 'pg_trgm'")
        print(f"pg_trgm {version.fetchone()['extversion']}: {len(pairs)} pairs, "
              f"{len(texts)} texts, largest difference {worst:.2e}")
    for word, text, real, mine in differences[:20]:
        print(f"  DIFFERENT {word!r} vs {text!r}: postgres {real}, python {mine}")
    return 1 if differences else 0


if __name__ == "__main__":
    sys.exit(main())
