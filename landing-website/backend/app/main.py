"""
OIOption Landing API 主入口
"""
import asyncio
from contextlib import asynccontextmanager, suppress
from urllib.parse import urlparse, urlunparse
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.config import settings
from app.config import normalized_origin
from app.database.connection import init_db, close_db, ping_db, async_session_maker
from app.auth.routes import router as auth_router
from app.payment.routes import (
    router as payment_router,
    expire_stale_pending_orders,
    purge_old_pending_orders,
    purge_old_email_verifications,
    purge_old_captcha_challenges,
)
from app.contact.routes import router as contact_router
from app.admin.routes import router as admin_router
from app.market.routes import router as market_router
from app.market.service import market_service
from app.onchain_whale.routes import router as onchain_whale_router
from app.onchain_whale.service import onchain_whale_service
from app.content.routes import router as content_router
from app.institutional.routes import router as institutional_router
from app.outreach.routes import public_router as outreach_public_router
from app.outreach.routes import router as outreach_router
from app.user.routes import router as user_router
from app.auth.jwt import ACCESS_TOKEN_COOKIE
from app.security.ip_filter import IPAccessControlMiddleware
from app.security.api_limiter import limiter, rate_limit_exceeded_handler
from slowapi.middleware import SlowAPIMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # 启动时初始化数据库
    await init_db()
    print("✅ 数据库初始化完成")

    async def payment_order_cleanup_loop():
        while True:
            try:
                async with async_session_maker() as db:
                    expired = await expire_stale_pending_orders(db)
                    purged = await purge_old_pending_orders(db)
                    verification_purged = await purge_old_email_verifications(db)
                    captcha_purged = await purge_old_captcha_challenges(db)
                    if expired or purged or verification_purged or captcha_purged:
                        print(
                            f"[支付清理] expired={expired}, archived={purged}, "
                            f"verification_purged={verification_purged}, captcha_purged={captcha_purged}"
                        )
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                print(f"[支付清理] 定时任务异常: {exc}")
            await asyncio.sleep(600)

    async def onchain_whale_refresh_loop():
        while True:
            try:
                await onchain_whale_service.refresh_public_cache()
                await onchain_whale_service.cleanup_expired()
                await onchain_whale_service.daily_snapshot_retention()
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                print(f"[链上大户雷达] 定时任务异常: {exc}")
            await asyncio.sleep(max(settings.ONCHAIN_WHALE_REFRESH_SECONDS, 300))

    async def equity_market_refresh_loop():
        """Keep the shared US-equity benchmark snapshot current."""
        while True:
            try:
                result = await market_service.refresh_equity_market_snapshot()
                if result.status != "available":
                    print(
                        "[美股市场状态] 快照未达到完整状态: "
                        f"status={result.status}, coverage={result.coverage.available}/{result.coverage.requested}"
                    )
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                print(f"[美股市场状态] 定时刷新异常: {exc}")
            await asyncio.sleep(900)

    cleanup_task = asyncio.create_task(payment_order_cleanup_loop())
    onchain_whale_task = (
        asyncio.create_task(onchain_whale_refresh_loop())
        if settings.ONCHAIN_WHALE_REFRESH_ENABLED
        else None
    )
    equity_market_task = asyncio.create_task(equity_market_refresh_loop())

    yield

    cleanup_task.cancel()
    with suppress(asyncio.CancelledError):
        await cleanup_task
    if onchain_whale_task:
        onchain_whale_task.cancel()
        with suppress(asyncio.CancelledError):
            await onchain_whale_task
    equity_market_task.cancel()
    with suppress(asyncio.CancelledError):
        await equity_market_task

    # 关闭时清理资源
    await close_db()
    print("👋 数据库连接已关闭")


# 创建 FastAPI 应用
app = FastAPI(
    title=settings.APP_NAME,
    description="OIOption 系统 Landing Page API",
    version="1.0.0",
    lifespan=lifespan
)


def release_metadata() -> dict[str, str]:
    return {
        "component": "landing-backend",
        "git_sha": settings.APP_RELEASE_GIT_SHA,
        "build_date": settings.APP_RELEASE_BUILD_DATE,
    }


@app.middleware("http")
async def attach_release_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Release-Component"] = "landing-backend"
    response.headers["X-Release-Git-Sha"] = settings.APP_RELEASE_GIT_SHA
    response.headers["X-Release-Build-Date"] = settings.APP_RELEASE_BUILD_DATE
    response.headers["X-Robots-Tag"] = "noindex, nofollow, noarchive"
    return response

# 全局API速率限制
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

# CORS 配置
_configured_origins = [
    normalized_origin(settings.FRONTEND_URL),
    normalized_origin(settings.BACKUP_FRONTEND_URL),
    normalized_origin(settings.HEIDEGGER_SYSTEM_URL),
    normalized_origin(settings.BACKUP_SYSTEM_URL),
]
if settings.DEBUG:
    _configured_origins.extend(
        [
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:8501",
            "http://127.0.0.1:8501",
        ]
    )

allowed_origins = list(dict.fromkeys(origin for origin in _configured_origins if origin))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def _origin_from_url(raw_url: str | None) -> str | None:
    value = (raw_url or "").strip()
    if not value:
        return None
    parsed = urlparse(value)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        return None
    return urlunparse(parsed._replace(path="", params="", query="", fragment="")).rstrip("/")


def _request_origin(request) -> str | None:
    origin = _origin_from_url(request.headers.get("origin"))
    if origin:
        return origin
    return _origin_from_url(request.headers.get("referer"))


@app.middleware("http")
async def cookie_auth_origin_guard(request, call_next):
    """阻断跨站页面携带 Cookie 触发状态变更接口。"""
    if (
        request.method in {"POST", "PUT", "PATCH", "DELETE"}
        and request.cookies.get(ACCESS_TOKEN_COOKIE)
        and not request.headers.get("authorization")
    ):
        origin = _request_origin(request)
        if not origin or origin not in allowed_origins:
            return JSONResponse(
                status_code=403,
                content={"detail": "Origin not allowed for cookie auth"},
            )

    return await call_next(request)

# IP 访问控制（注册与支付相关接口）
app.add_middleware(
    IPAccessControlMiddleware,
    allowed_ranges=settings.ALLOWED_IP_RANGES,
    blocked_ranges=settings.BLOCKED_IP_RANGES,
    protected_paths=[
        f"{settings.API_PREFIX}/auth/register",
        f"{settings.API_PREFIX}/payment",
    ],
    trust_proxy_headers=settings.TRUST_PROXY_HEADERS,
    trusted_proxy_ranges=settings.TRUSTED_PROXY_RANGES,
)

# 注册路由
app.include_router(auth_router, prefix=settings.API_PREFIX)
app.include_router(payment_router, prefix=settings.API_PREFIX)
app.include_router(contact_router, prefix=settings.API_PREFIX)
app.include_router(admin_router, prefix=settings.API_PREFIX)
app.include_router(market_router, prefix=settings.API_PREFIX)
app.include_router(onchain_whale_router, prefix=settings.API_PREFIX)
app.include_router(content_router, prefix=settings.API_PREFIX)
app.include_router(institutional_router, prefix=settings.API_PREFIX)
app.include_router(outreach_public_router, prefix=settings.API_PREFIX)
app.include_router(outreach_router, prefix=settings.API_PREFIX)
app.include_router(user_router, prefix=settings.API_PREFIX)


@app.get("/")
async def root():
    """根路径"""
    return {
        "name": settings.APP_NAME,
        "version": "1.0.0",
        "status": "running"
    }


@app.get("/health")
async def health_check():
    """Liveness probe: only local process and database health."""
    try:
        await ping_db()
    except Exception:
        return JSONResponse(
            status_code=503,
            content={
                "status": "unhealthy",
                "database": "unavailable",
                **release_metadata(),
            },
        )

    return {"status": "healthy", "database": "ok", **release_metadata()}


@app.get("/ready")
async def readiness_check():
    """Business readiness probe for the public market-data workflow."""
    try:
        await ping_db()
    except Exception:
        return JSONResponse(
            status_code=503,
            content={
                "status": "unhealthy",
                "database": "unavailable",
                **release_metadata(),
            },
        )

    market_readiness = await market_service.get_equity_market_readiness()
    if not market_readiness["ready"]:
        return JSONResponse(
            status_code=503,
            content={
                "status": "unready",
                "database": "ok",
                "market": market_readiness,
                **release_metadata(),
            },
        )

    return {
        "status": "healthy",
        "database": "ok",
        "market": market_readiness,
        **release_metadata(),
    }


@app.get(f"{settings.API_PREFIX}/release", include_in_schema=False)
async def release_info():
    return release_metadata()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=settings.DEBUG
    )
