"""Search words (`q`) never reach the access log (decision 10).

Two tests send a made-up word and read the log: one runs a real uvicorn server in this process
(with a database, so the search really runs), one runs the `uvicorn app.main:app` command itself
and reads everything it prints.
"""

import io
import logging
import logging.config
import os
import pathlib
import socket
import subprocess
import sys
import threading
import time

import httpx
import pytest
import uvicorn
from uvicorn.config import LOGGING_CONFIG

from app import access_log
from app.db import get_conn
from app.main import app
from app.security import create_access_token
from tests.test_verify_queue import callers, new_db

API_DIR = pathlib.Path(__file__).resolve().parents[1]
WORD = "zqxmadeupword"  # appears nowhere else in the app or the tests' data


@pytest.fixture(autouse=True)
def clear_overrides():
    yield
    app.dependency_overrides.clear()


@pytest.fixture
def server():
    """A real uvicorn server on a free port, with uvicorn's default logging setup, and the text
    written to its access logger. (Read through our own handler, because pytest's output capture
    and uvicorn's stdout handler do not mix; the subprocess test below reads real stdout.)"""
    db = new_db()
    admin_id = callers(db)["super_admin"]
    app.dependency_overrides[get_conn] = lambda: db
    sock = socket.socket()
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
    config = uvicorn.Config(app, log_level="info", access_log=True, lifespan="off")
    running = uvicorn.Server(config)
    written = io.StringIO()
    handler = logging.StreamHandler(written)
    handler.setFormatter(logging.Formatter("%(message)s"))
    access_logger = logging.getLogger(access_log.ACCESS_LOGGER)
    access_logger.addHandler(handler)
    thread = threading.Thread(target=running.run, kwargs={"sockets": [sock]}, daemon=True)
    thread.start()
    for _ in range(250):
        if running.started:
            break
        time.sleep(0.02)
    assert running.started
    headers = {"Authorization": f"Bearer {create_access_token(str(admin_id))}"}
    try:
        yield f"http://127.0.0.1:{port}", headers, written
    finally:
        running.should_exit = True
        thread.join(timeout=10)
        access_logger.removeHandler(handler)
        sock.close()


def test_search_words_never_reach_the_access_log(server):
    base, headers, written = server
    with httpx.Client(base_url=base, headers=headers) as client:
        assert client.get("/api/v1/admin/verify/queue", params={"q": WORD}).status_code == 200
        assert client.get(
            "/api/v1/admin/verify/queue", params={"q": f"ada {WORD}", "limit": 3}
        ).status_code == 200
        # A q that is too long (422), and paths FastAPI redirects or does not know.
        assert client.get("/api/v1/admin/verify/queue", params={"q": WORD * 10}).status_code == 422
        client.get("/api/v1/admin/verify/queue/", params={"q": WORD})
        client.get("//api/v1/admin/verify/QUEUE", params={"q": WORD})
        # Another route keeps its query string: shows the log really is being read here.
        client.get("/api/v1/health", params={"probe": "keepme"})

    logged = written.getvalue()
    assert WORD not in logged
    assert '"GET /api/v1/admin/verify/queue HTTP/1.1" 200' in logged
    assert '"GET /api/v1/admin/verify/queue HTTP/1.1" 422' in logged
    assert "/api/v1/health?probe=keepme" in logged


def test_the_uvicorn_command_never_logs_search_words():
    """`uvicorn app.main:app`, as run for real: uvicorn sets up logging, then imports the app.

    DATABASE_URL points nowhere, so nothing can reach a real database: the queue answers 503 after
    the pool's 5 s wait, and its URL is logged all the same."""
    probe = socket.socket()
    probe.bind(("127.0.0.1", 0))
    port = probe.getsockname()[1]
    probe.close()
    env = {**os.environ, "DATABASE_URL": "postgresql://nobody@127.0.0.1:1/none",
           "PYTHONUNBUFFERED": "1"}
    process = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1",
         "--port", str(port)],
        cwd=API_DIR, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True,
    )
    try:
        base = f"http://127.0.0.1:{port}"
        for _ in range(150):
            try:
                httpx.get(f"{base}/api/v1/health", timeout=1)
                break
            except httpx.TransportError:
                time.sleep(0.1)
        else:
            pytest.fail("uvicorn did not start")
        response = httpx.get(f"{base}/api/v1/admin/verify/queue", params={"q": WORD}, timeout=30)
        assert response.status_code == 503
        httpx.get(f"{base}/api/v1/health", params={"probe": "keepme"})
    finally:
        process.terminate()
        logged, _ = process.communicate(timeout=20)

    assert WORD not in logged
    assert '"GET /api/v1/admin/verify/queue HTTP/1.1" 503' in logged
    assert "/api/v1/health?probe=keepme" in logged


def test_the_filter_stays_when_uvicorn_configures_logging_again():
    # uvicorn runs dictConfig before importing the app with --reload or workers, and after it
    # in other setups. dictConfig replaces handlers, not logger filters.
    logging.config.dictConfig(LOGGING_CONFIG)
    access_log.install()
    logging.config.dictConfig(LOGGING_CONFIG)

    filters = logging.getLogger(access_log.ACCESS_LOGGER).filters
    assert sum(isinstance(f, access_log.DropQueueQueryString) for f in filters) == 1


@pytest.mark.parametrize("path", [
    "/api/v1/admin/verify/queue?q=x",
    "/api/v1/admin/verify/queue/?q=x",
    "//api//v1/admin/verify/queue?q=x",
    "/API/V1/ADMIN/VERIFY/QUEUE?q=x",
    "/api/v1/admin/verify/%71ueue?q=x",
    "/api/v1/admin/verify/queue?cursor=abc&q=x&limit=3",
])
def test_the_queue_path_is_recognised_however_it_is_written(path):
    assert access_log.without_search_words(path) == path.split("?")[0]


@pytest.mark.parametrize("value", [
    "/api/v1/buildings?q=library",  # other routes keep their query strings
    "/api/v1/admin/verify?x=1",
    "/api/v1/admin/verify/queue",  # nothing to drop
    "127.0.0.1:5000",
    "GET",
    200,
    None,
])
def test_other_values_are_left_alone(value):
    assert access_log.without_search_words(value) == value


def test_a_log_record_loses_only_the_query_string():
    record = logging.LogRecord(
        access_log.ACCESS_LOGGER, logging.INFO, __file__, 1, '%s - "%s %s HTTP/%s" %d',
        ("127.0.0.1:5000", "GET", f"/api/v1/admin/verify/queue?q={WORD}", "1.1", 200), None,
    )

    assert access_log.DropQueueQueryString().filter(record)
    assert record.getMessage() == '127.0.0.1:5000 - "GET /api/v1/admin/verify/queue HTTP/1.1" 200'
