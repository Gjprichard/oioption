"""
Redis-backed distributed cache service.

Falls back to in-memory caching when Redis is unavailable.
Provides a unified caching interface used by the API layer to cache
expensive queries (option data, net-positions, signals, etc.).
"""

import json
import logging
import time
import threading
from typing import Any, Optional
from functools import wraps

logger = logging.getLogger(__name__)

# ─── Global Redis client (lazy-initialized) ──────────────────────────────────
_redis_client = None
_redis_init_attempted = False
_redis_available = False
_redis_last_attempt = 0.0
_REDIS_RETRY_INTERVAL = 60  # Retry Redis connection every 60 seconds

# Thread lock for cache operations
_cache_lock = threading.Lock()

# In-memory fallback with size limit
_memory_cache: dict = {}
_memory_cache_ttl: dict = {}
_MEMORY_CACHE_MAX_KEYS = 500


def _get_redis():
    """Lazy-initialize Redis connection. Retries periodically after failure."""
    global _redis_client, _redis_init_attempted, _redis_available, _redis_last_attempt

    # If Redis is available and connected, return it
    if _redis_available and _redis_client:
        try:
            _redis_client.ping()
            return _redis_client
        except Exception:
            _redis_available = False
            _redis_client = None

    # Throttle reconnection attempts
    now = time.time()
    if _redis_init_attempted and (now - _redis_last_attempt) < _REDIS_RETRY_INTERVAL:
        return None

    _redis_init_attempted = True
    _redis_last_attempt = now
    try:
        import redis
        from app.config import get_settings
        settings = get_settings()

        if not settings.CACHE_ENABLED:
            logger.info("Cache disabled by config (CACHE_ENABLED=False)")
            return None

        _redis_client = redis.Redis.from_url(
            settings.REDIS_URL,
            decode_responses=True,
            socket_connect_timeout=3,
            socket_timeout=2,
            retry_on_timeout=True,
        )
        # Test connectivity
        _redis_client.ping()
        _redis_available = True
        logger.info(f"Redis cache connected: {settings.REDIS_URL}")
        return _redis_client
    except Exception as e:
        logger.warning(f"Redis unavailable, falling back to memory cache: {e}")
        _redis_client = None
        _redis_available = False
        return None


# ─── Public API ───────────────────────────────────────────────────────────────

def cache_get(key: str) -> Optional[Any]:
    """Get value from cache (Redis or memory fallback)."""
    r = _get_redis()
    if r:
        try:
            val = r.get(f"eagle:{key}")
            if val is not None:
                return json.loads(val)
        except Exception as e:
            logger.debug(f"Redis GET error for {key}: {e}")

    # Fallback: memory cache (thread-safe)
    with _cache_lock:
        if key in _memory_cache:
            if key in _memory_cache_ttl and time.time() > _memory_cache_ttl[key]:
                _memory_cache.pop(key, None)
                _memory_cache_ttl.pop(key, None)
                return None
            return _memory_cache[key]

    return None


def _evict_expired_keys():
    """Evict expired keys from memory cache. Must be called with _cache_lock held."""
    now = time.time()
    expired = [k for k, t in _memory_cache_ttl.items() if now > t]
    for k in expired:
        _memory_cache.pop(k, None)
        _memory_cache_ttl.pop(k, None)


def cache_set(key: str, value: Any, ttl: int = 300):
    """Set value in cache with TTL (seconds)."""
    r = _get_redis()
    if r:
        try:
            r.setex(f"eagle:{key}", ttl, json.dumps(value, default=str))
            return
        except Exception as e:
            logger.debug(f"Redis SET error for {key}: {e}")

    # Fallback: memory cache (thread-safe with size limit)
    with _cache_lock:
        # Evict expired keys if approaching limit
        if len(_memory_cache) >= _MEMORY_CACHE_MAX_KEYS:
            _evict_expired_keys()
        # If still too large, remove oldest entries
        if len(_memory_cache) >= _MEMORY_CACHE_MAX_KEYS:
            oldest = sorted(_memory_cache_ttl.items(), key=lambda x: x[1])
            for k, _ in oldest[:len(oldest) // 4]:
                _memory_cache.pop(k, None)
                _memory_cache_ttl.pop(k, None)

        _memory_cache[key] = value
        _memory_cache_ttl[key] = time.time() + ttl


def cache_delete(key: str):
    """Delete a specific key from cache."""
    r = _get_redis()
    if r:
        try:
            r.delete(f"eagle:{key}")
        except Exception:
            pass
    with _cache_lock:
        _memory_cache.pop(key, None)
        _memory_cache_ttl.pop(key, None)


def cache_clear(pattern: str = "*"):
    """Clear cache keys matching pattern."""
    r = _get_redis()
    if r:
        try:
            cursor = 0
            while True:
                cursor, keys = r.scan(cursor, match=f"eagle:{pattern}", count=100)
                if keys:
                    r.delete(*keys)
                if cursor == 0:
                    break
            logger.info(f"Redis cache cleared for pattern: {pattern}")
        except Exception as e:
            logger.warning(f"Redis CLEAR error: {e}")

    # Also clear memory cache (thread-safe)
    with _cache_lock:
        if pattern == "*":
            _memory_cache.clear()
            _memory_cache_ttl.clear()
        else:
            keys_to_remove = [k for k in list(_memory_cache.keys()) if pattern.replace("*", "") in k]
            for k in keys_to_remove:
                _memory_cache.pop(k, None)
                _memory_cache_ttl.pop(k, None)


def cache_stats() -> dict:
    """Get cache statistics."""
    r = _get_redis()
    stats = {
        "backend": "redis" if _redis_available else "memory",
        "redis_available": _redis_available,
        "memory_keys": len(_memory_cache),
    }
    if r and _redis_available:
        try:
            info = r.info("memory")
            db_size = r.dbsize()
            eagle_keys = len(list(r.scan_iter(match="eagle:*", count=500)))
            stats.update({
                "redis_keys_total": db_size,
                "eagle_keys": eagle_keys,
                "redis_memory_used": info.get("used_memory_human", "N/A"),
                "redis_memory_peak": info.get("used_memory_peak_human", "N/A"),
            })
        except Exception as e:
            stats["redis_error"] = str(e)
    return stats


def is_redis_available() -> bool:
    """Check if Redis is available."""
    _get_redis()
    return _redis_available


# ─── Decorator for caching function results ──────────────────────────────────

def cached(prefix: str, ttl: int = 300):
    """Decorator to cache function results.

    Usage:
        @cached("options:recent", ttl=120)
        def get_recent_options(days=3):
            ...
    """
    def decorator(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            # Build cache key from prefix + sorted kwargs
            key_parts = [prefix]
            for k, v in sorted(kwargs.items()):
                key_parts.append(f"{k}={v}")
            # Include positional args (skip first if it's 'self' or 'dm')
            for i, a in enumerate(args):
                if hasattr(a, '__class__') and a.__class__.__name__ in ('UnifiedDataManager',):
                    continue
                key_parts.append(f"arg{i}={a}")
            cache_key = ":".join(str(p) for p in key_parts)

            # Try cache
            result = cache_get(cache_key)
            if result is not None:
                return result

            # Execute and cache
            result = func(*args, **kwargs)
            if result is not None:
                cache_set(cache_key, result, ttl=ttl)
            return result
        return wrapper
    return decorator
