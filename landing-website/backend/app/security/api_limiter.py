"""
全局API速率限制
防止接口被恶意刷取。生产环境必须提供 RATE_LIMIT_STORAGE_URI 或 REDIS_URL；
禁用内存 fallback 后，Redis 不可用会按设计 fail-closed。
"""
import os

from slowapi import Limiter
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from fastapi import Request
from fastapi.responses import JSONResponse
from app.config import settings
from app.i18n import get_request_locale, t
from app.security.ip_filter import client_ip_from_request


def _get_client_ip(request: Request) -> str:
    """获取客户端真实IP，支持代理"""
    resolved = client_ip_from_request(
        request,
        trust_proxy_headers=settings.TRUST_PROXY_HEADERS,
        trusted_proxy_ranges=settings.TRUSTED_PROXY_RANGES,
    )
    return resolved if resolved != "unknown" else get_remote_address(request)


# 创建全局限制器。路由可声明更严格的局部限制；未声明路由统一使用
# 默认上限，避免新增接口绕过限流。生产优先使用 Redis storage 共享状态。
limiter = Limiter(
    key_func=_get_client_ip,
    default_limits=["600/minute"],
    headers_enabled=True,
    storage_uri=os.getenv("RATE_LIMIT_STORAGE_URI")
    or os.getenv("REDIS_URL")
    or "memory://",
    in_memory_fallback_enabled=False,
)


def rate_limit_exceeded_handler(request: Request, exc: RateLimitExceeded):
    """自定义速率限制超出响应"""
    locale = get_request_locale(request)
    return JSONResponse(
        status_code=429,
        content={
            "detail": t(locale, "common.rate_limited"),
            "error": "rate_limit_exceeded"
        },
        # RFC 7231 requires Retry-After delta-seconds, not slowapi's human
        # readable window suffix (e.g. ``"5 per 1 minute"``).
        headers={"Retry-After": "60"}
    )


# 预定义的速率限制装饰器
# 用法: @rate_limit_auth  在路由函数上
def rate_limit_auth(func):
    """认证相关接口限制: 10次/分钟"""
    return limiter.limit("10/minute")(func)


def rate_limit_payment(func):
    """支付相关接口限制: 20次/分钟"""
    return limiter.limit("20/minute")(func)


def rate_limit_contact(func):
    """联系表单限制: 5次/分钟"""
    return limiter.limit("5/minute")(func)


def rate_limit_general(func):
    """通用接口限制: 60次/分钟"""
    return limiter.limit("60/minute")(func)
