"""
System Backend - FastAPI data API for the Heideger Eagle Eye system.

This backend wraps the existing database/unified_data_manager.py and
exposes REST endpoints consumed by the Next.js system-frontend.
"""

import sys
import os
from contextlib import asynccontextmanager
from urllib.parse import urlsplit, urlunsplit

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware

from app.config import get_settings
from app.dependencies import (
    ACCESS_TOKEN_COOKIE,
    _decode_token,
    _has_active_license,
    _init_project_path,
    has_feature_access,
    is_primary_admin_identity,
)
from app.rate_limit import limiter

# ---------------------------------------------------------------------------
# Lifespan: initialize DB manager on startup
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize resources on startup, cleanup on shutdown."""
    _init_project_path()
    # Pre-warm the DB manager singleton
    from app.dependencies import get_db_manager
    try:
        dm = get_db_manager()
        print(f"[system-backend] Database manager initialized: {type(dm).__name__}")
    except Exception as e:
        print(f"[system-backend] WARNING: DB init failed: {e}")
    yield
    print("[system-backend] Shutting down...")


# ---------------------------------------------------------------------------
# App creation
# ---------------------------------------------------------------------------

settings = get_settings()

app = FastAPI(
    title="Heideger Eagle Eye - System API",
    description="Data API backend for the crypto option tracker system.",
    version="1.0.0",
    lifespan=lifespan,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.all_cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


def release_metadata() -> dict[str, str]:
    return {
        "component": "system-backend",
        "git_sha": settings.APP_RELEASE_GIT_SHA,
        "build_date": settings.APP_RELEASE_BUILD_DATE,
    }

def _origin_from_url(raw_url: str | None) -> str | None:
    value = (raw_url or "").strip()
    if not value:
        return None
    parsed = urlsplit(value)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        return None
    return urlunsplit((parsed.scheme, parsed.netloc, "", "", "")).rstrip("/")


def _request_origin(request: Request) -> str | None:
    origin = _origin_from_url(request.headers.get("origin"))
    if origin:
        return origin
    return _origin_from_url(request.headers.get("referer"))


def _access_token_from_request(request: Request) -> str | None:
    authorization = request.headers.get("authorization", "")
    if authorization.lower().startswith("bearer "):
        return authorization.split(" ", 1)[1].strip()
    return request.cookies.get(ACCESS_TOKEN_COOKIE)


def _required_feature_for_path(path: str) -> str | None:
    if path.startswith("/api/data/trading/"):
        return "quant_trading_basic"
    if path.startswith("/api/config/"):
        return "configuration"
    if path.startswith("/api/system/feature-access"):
        return "account-permissions"
    if path.startswith("/api/system/content-comments"):
        return "comment-moderation"
    if path.startswith("/api/system/research-articles"):
        return "research-upload"
    if path.startswith("/api/system/env-config"):
        return "api-config"
    if path.startswith("/api/system/cache/"):
        return "cache-management"
    if path.startswith("/api/system/"):
        return "system-status"

    if path.startswith("/api/data/options/"):
        return "net_position_advanced"
    if path.startswith("/api/data/net-positions/grid"):
        return "net_position_advanced"
    if path.startswith("/api/data/net-positions/"):
        return "net_position_basic"
    if path.startswith("/api/data/chip-analysis/"):
        return "gamma_monitor"
    if path.startswith("/api/data/macro/blueprint"):
        return "macro_blueprint"
    if path.startswith("/api/data/macro/"):
        return "macro_analysis"
    if path.startswith("/api/data/kline/") or path.startswith("/api/data/visualization/"):
        return "visualization"
    if path.startswith("/api/data/news/"):
        return "monitoring"
    if path.startswith("/api/data/eagle-decision/"):
        return "eagle_decision"
    if path.startswith("/api/data/signals/"):
        return "signals"

    return None


@app.middleware("http")
async def feature_access_guard(request: Request, call_next):
    """Central path-level feature gate for direct API access."""
    path = request.url.path
    feature = _required_feature_for_path(path)
    if request.method == "OPTIONS" or feature is None:
        return await call_next(request)

    token = _access_token_from_request(request)
    if not token:
        return JSONResponse(status_code=401, content={"detail": "Not authenticated"})

    try:
        payload = _decode_token(token, settings, expected_type="access")
    except Exception:
        return JSONResponse(status_code=401, content={"detail": "Invalid or expired token"})

    if not _has_active_license(payload):
        return JSONResponse(
            status_code=403,
            content={"detail": "Active subscription required for API access"},
        )

    user = {
        "user_id": payload.get("sub") or payload.get("user_id"),
        "email": payload.get("email", ""),
        "plan_type": payload.get("plan_type", "basic"),
        "is_admin": is_primary_admin_identity(payload),
        "feature_denylist": payload.get("feature_denylist", []),
    }
    if not has_feature_access(user, feature):
        return JSONResponse(
            status_code=403,
            content={"detail": f"Feature '{feature}' is disabled for this account"},
        )

    return await call_next(request)


@app.middleware("http")
async def cookie_auth_origin_guard(request: Request, call_next):
    """Block cross-site pages from using browser cookies on mutating APIs."""
    if (
        request.method in {"POST", "PUT", "PATCH", "DELETE"}
        and request.cookies.get(ACCESS_TOKEN_COOKIE)
        and not request.headers.get("authorization")
    ):
        origin = _request_origin(request)
        if not origin or origin not in settings.all_cors_origins:
            return JSONResponse(
                status_code=403,
                content={"detail": "Origin not allowed for cookie auth"},
            )

    return await call_next(request)


@app.middleware("http")
async def attach_release_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Release-Component"] = "system-backend"
    response.headers["X-Release-Git-Sha"] = settings.APP_RELEASE_GIT_SHA
    response.headers["X-Release-Build-Date"] = settings.APP_RELEASE_BUILD_DATE
    return response

# ---------------------------------------------------------------------------
# Register routers
# ---------------------------------------------------------------------------

from app.routers import options, signals, net_positions, eagle_decision, news, visualization, trading, system, auth, chip_analysis, kline, strategy_config, doomsday

app.include_router(auth.router, prefix="/api")
app.include_router(options.router, prefix="/api")
app.include_router(signals.router, prefix="/api")
app.include_router(net_positions.router, prefix="/api")
app.include_router(eagle_decision.router, prefix="/api")
app.include_router(news.router, prefix="/api")
app.include_router(visualization.router, prefix="/api")
app.include_router(trading.router, prefix="/api")
app.include_router(system.router, prefix="/api")
app.include_router(chip_analysis.router, prefix="/api")
app.include_router(kline.router, prefix="/api")
app.include_router(strategy_config.router, prefix="/api")
app.include_router(doomsday.router, prefix="/api")


@app.get("/api/ping")
async def ping():
    """Simple health-check endpoint (no auth required)."""
    return {"status": "ok", "service": "system-backend", **release_metadata()}


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEV_MODE,
    )
