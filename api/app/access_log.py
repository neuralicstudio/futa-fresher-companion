"""Keep search words out of the access log (decision 10, "`q` is never logged").

What an admin types into the verify queue search (`GET /admin/verify/queue?q=...`) is personal.
uvicorn writes every request line, query string included, to the "uvicorn.access" logger. This
filter removes the query string from that line when the path is the verify queue, so the log
shows `GET /api/v1/admin/verify/queue HTTP/1.1 200` and nothing that was typed.

Only this route is changed; other routes keep their query strings (useful when debugging).
The path is compared loosely (any case, doubled or trailing slashes), because uvicorn logs the
path as the client sent it, and a request that FastAPI redirects or rejects is logged too.

Not covered (accepted in decision 10): logs kept by the hosting platform outside the app.
"""

import logging
import re
import urllib.parse

ACCESS_LOGGER = "uvicorn.access"
QUEUE_PATH = "/admin/verify/queue"


def _is_queue_path(path: str) -> bool:
    plain = urllib.parse.unquote(path).lower()
    plain = re.sub(r"/+", "/", plain).rstrip("/")
    return plain.endswith(QUEUE_PATH)


def without_search_words(value: object) -> object:
    """The request path without its query string if it is the verify queue, else unchanged."""
    if not isinstance(value, str) or "?" not in value or not value.startswith("/"):
        return value
    path = value.split("?", 1)[0]
    return path if _is_queue_path(path) else value


class DropQueueQueryString(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.args, tuple):
            record.args = tuple(without_search_words(arg) for arg in record.args)
        return True


_FILTER = DropQueueQueryString()


def install() -> None:
    """Add the filter to uvicorn's access logger. Safe to call more than once.

    A filter on a logger stays when uvicorn (re)configures its logging with dictConfig, which
    replaces handlers but not filters, so this works whether the app is imported before or after.
    """
    logger = logging.getLogger(ACCESS_LOGGER)
    if _FILTER not in logger.filters:
        logger.addFilter(_FILTER)
