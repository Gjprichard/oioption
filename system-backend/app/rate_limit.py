"""Single application-wide slowapi limiter for system-backend.

Route-specific limits are declared by routers; the default limit protects any
new route that forgets to add a decorator.  Redis is preferred in production
so limits remain consistent across replicas, while local development keeps an
in-memory store.
"""

import os

from slowapi import Limiter
from slowapi.util import get_remote_address


def _storage_uri() -> str:
    return (
        os.getenv("RATE_LIMIT_STORAGE_URI")
        or os.getenv("REDIS_URL")
        or "memory://"
    )


limiter = Limiter(
    key_func=get_remote_address,
    default_limits=["600/minute"],
    headers_enabled=True,
    storage_uri=_storage_uri(),
    in_memory_fallback_enabled=False,
)
