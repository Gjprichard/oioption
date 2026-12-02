"""Timezone-aware UTC helpers."""

from datetime import datetime, timezone


def utcnow() -> datetime:
    """Return the current UTC time with tzinfo attached."""
    return datetime.now(timezone.utc)
