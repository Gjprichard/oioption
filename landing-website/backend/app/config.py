"""
配置管理
"""
import os
import secrets
from typing import Any, Optional
from urllib.parse import urlparse, urlunparse
from dotenv import load_dotenv

# 在读取任何环境变量之前先加载 .env 文件
load_dotenv()

try:
    from pydantic_settings import BaseSettings
except ImportError:
    from pydantic import BaseSettings


def _get_jwt_secret() -> str:
    """获取JWT密钥，必须从环境变量读取，不允许使用默认值"""
    secret = os.getenv("JWT_SECRET_KEY", "")
    if not secret or secret == "your-super-secret-key-change-in-production":
        # 生产环境必须配置密钥
        if os.getenv("DEBUG", "").lower() not in ("true", "1", "yes"):
            raise ValueError(
                "🚨 安全错误: JWT_SECRET_KEY 未配置或使用了默认值！\n"
                "请在 .env 文件中设置强随机密钥，可使用以下命令生成:\n"
                f"  python -c \"import secrets; print(secrets.token_urlsafe(64))\"\n"
                "示例: JWT_SECRET_KEY=\"{secrets.token_urlsafe(64)}\""
            )
        # 开发模式下自动生成临时密钥并警告
        secret = secrets.token_urlsafe(64)
        print("⚠️  警告: JWT_SECRET_KEY 使用临时生成的密钥，仅适用于开发环境！")
    return secret


def _is_debug_env() -> bool:
    return os.getenv("DEBUG", "").lower() in ("true", "1", "yes")


def _get_credential_secret() -> str:
    """
    获取 landing 专用凭证加密主密钥。

    生产环境必须显式配置独立的 LANDING_CONFIG_CREDENTIAL_SECRET，避免
    API 密钥加密与 JWT 签名共用同一把 key。
    """
    secret = os.getenv("LANDING_CONFIG_CREDENTIAL_SECRET", "").strip()
    if len(secret) >= 32:
        return secret

    if _is_debug_env():
        fallback = os.getenv("JWT_SECRET_KEY", "").strip()
        if len(fallback) >= 32:
            print(
                "⚠️  警告: LANDING_CONFIG_CREDENTIAL_SECRET 未配置，"
                "开发模式回退到 JWT_SECRET_KEY。生产环境禁止此回退。"
            )
            return fallback

        generated = secrets.token_urlsafe(64)
        print(
            "⚠️  警告: LANDING_CONFIG_CREDENTIAL_SECRET 未配置，"
            "开发模式使用临时生成的凭证加密密钥。"
        )
        return generated

    raise ValueError(
        "🚨 安全错误: LANDING_CONFIG_CREDENTIAL_SECRET 未配置或长度不足！\n"
        "请在 .env 文件中设置独立于 JWT_SECRET_KEY 的强随机密钥，且长度至少 32 字节。\n"
        "可使用以下命令生成:\n"
        '  python -c "import secrets; print(secrets.token_urlsafe(64))"\n'
        '示例: LANDING_CONFIG_CREDENTIAL_SECRET="{secrets.token_urlsafe(64)}"'
    )


class Settings(BaseSettings):
    """应用配置"""
    
    # 应用
    APP_NAME: str = "OIOption Landing API"
    DEBUG: bool = False  # 生产环境默认关闭
    API_PREFIX: str = "/api/v1"
    APP_RELEASE_GIT_SHA: str = "unknown"
    APP_RELEASE_BUILD_DATE: str = "unknown"
    QDP_MARKET_API_URL: str = "http://market-api:8080"
    QDP_MARKET_API_TOKEN: str = ""
    
    # 数据库
    DATABASE_URL: str = "sqlite+aiosqlite:///./landing.db"
    
    # JWT - 必须从环境变量配置
    JWT_SECRET_KEY: str = _get_jwt_secret()
    JWT_ALGORITHM: str = "HS256"
    LANDING_CONFIG_CREDENTIAL_SECRET: str = _get_credential_secret()
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24小时
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    # 管理员专用：超长有效期 (默认365天，从环境变量可配置更长)
    ADMIN_TOKEN_EXPIRE_DAYS: int = 365
    
    # 邮件 (企业邮箱 SSL)
    SMTP_HOST: str = "mail.spacemail.com"
    SMTP_PORT: int = 465
    SMTP_USER: str = "richard@oioption.com"
    SMTP_PASSWORD: str = ""
    FROM_EMAIL: str = "richard@oioption.com"
    CONTACT_RECEIVER_EMAIL: str = "richard@oioption.com"
    IMAP_HOST: str = ""
    IMAP_PORT: int = 993
    IMAP_USER: str = ""
    IMAP_PASSWORD: str = ""
    IMAP_MAILBOX: str = "INBOX"
    OUTREACH_BOUNCE_MAILBOXES: str = "INBOX,Archive,Trash,Spam"
    OUTREACH_AUTO_BOUNCE_CLEANUP: bool = True
    OUTREACH_BOUNCE_LOOKBACK_DAYS: int = 14
    OUTREACH_BOUNCE_SCAN_LIMIT: int = 100
    OUTREACH_BOUNCE_DELETE_PROCESSED: bool = True
    OUTREACH_PROVIDER_GLOBAL_HOURLY_CAP: int = 45
    OUTREACH_PROVIDER_CAMPAIGN_HOURLY_CAP: int = 25
    OUTREACH_SMTP_BACKOFF_MINUTES: int = 180
    
    # 加密货币支付
    # BTC 收款地址
    BTC_WALLET_ADDRESS: str = ""
    # ETH/USDT 收款地址 (ERC20)
    ETH_WALLET_ADDRESS: str = ""
    # USDT TRC20 收款地址
    USDT_TRC20_ADDRESS: str = ""

    # OKLink API
    OKLINK_API_KEY: str = ""
    OKLINK_BASE_URL: str = "https://www.oklink.com"
    
    # TronGrid API（用于 TRC20 USDT 交易验证）
    # 可在 https://www.trongrid.io/ 免费申请
    TRONGRID_API_KEY: str = ""

    # 母/子钱包地址（用于链上核验）
    BTC_PARENT_ADDRESS: str = ""
    BTC_CHILD_ADDRESS: str = ""
    ETH_PARENT_ADDRESS: str = ""
    ETH_CHILD_ADDRESS: str = ""
    USDT_TRC20_PARENT_ADDRESS: str = ""
    USDT_TRC20_CHILD_ADDRESS: str = ""

    # 安全 - IP 访问控制
    # 允许访问注册/支付接口的 IP 或网段（CIDR），为空则不限制
    ALLOWED_IP_RANGES: list[str] = []
    # 显式封禁的 IP 或网段（优先级高于 allow）
    BLOCKED_IP_RANGES: list[str] = []
    # 是否信任代理头（X-Forwarded-For / X-Real-IP）
    TRUST_PROXY_HEADERS: bool = True
    # 只有请求来自这些可信代理网段时才信任 X-Forwarded-For / X-Real-IP。
    # 生产环境应收敛到 Nginx/LB 的固定内网 IP 或容器网段。
    TRUSTED_PROXY_RANGES: list[str] = [
        "127.0.0.1/32",
        "::1/128",
        "10.0.0.0/8",
        "172.16.0.0/12",
        "192.168.0.0/16",
    ]
    PAYMENT_EMAIL_CODE_TTL_MINUTES: int = 10
    PAYMENT_EMAIL_CODE_COOLDOWN_SECONDS: int = 60
    PAYMENT_EMAIL_CODE_MAX_PER_HOUR: int = 5
    PAYMENT_EMAIL_CODE_IP_MAX_PER_HOUR: int = 20
    PAYMENT_EMAIL_VERIFICATION_RETENTION_DAYS: int = 7
    PAYMENT_CAPTCHA_TTL_MINUTES: int = 10
    PAYMENT_CAPTCHA_MAX_ATTEMPTS: int = 5
    PAYMENT_CAPTCHA_IP_MAX_PER_HOUR: int = 60
    PAYMENT_CAPTCHA_RETENTION_DAYS: int = 1
    PAYMENT_ORDER_TOKEN_TTL_MINUTES: int = 20
    PAYMENT_PENDING_RETENTION_DAYS: int = 7
    PAYMENT_RISK_BLOCK_HIGH: bool = True
    PAYMENT_MX_CHECK_ENABLED: bool = True
    PAYMENT_MX_CHECK_TIMEOUT_SECONDS: float = 3.0

    # 退款手续费配置（已弃用，实际使用阶梯费率）
    # 阶梯费率: 24h内 30%服务费（退款70%）, 24-48h 50%服务费（退款50%）, >48h 不允许退款
    # 详见 payment/routes.py 中的 REFUND_POLICY
    REFUND_FEE_RATE: float = 0.30  # 默认显示最低档费率，仅用于前端展示
    
    # Telegram 通知配置
    # Bot Token: 从 @BotFather 获取
    TELEGRAM_BOT_TOKEN: str = ""
    # Chat ID: 接收通知的用户/群组 ID（可通过 @userinfobot 获取）
    TELEGRAM_CHAT_ID: str = ""

    # X / Twitter 自动发布
    X_POSTS_ENABLED: bool = False
    X_API_KEY: str = ""
    X_API_KEY_SECRET: str = ""
    X_ACCESS_TOKEN: str = ""
    X_ACCESS_TOKEN_SECRET: str = ""
    X_API_BASE_URL: str = "https://api.x.com"
    X_POST_DEFAULT_URL: str = ""
    X_HANDLE: str = ""
    X_POST_TIMEOUT_SECONDS: int = 15
    
    # 前端URL (本地测试: http://localhost:3000)
    FRONTEND_URL: str = "http://localhost:3000"

    # 主系统URL (本地测试: http://localhost:8501)
    HEIDEGGER_SYSTEM_URL: str = "http://localhost:8501"
    BACKUP_FRONTEND_URL: str = "https://heidegger.it.com"
    BACKUP_SYSTEM_URL: str = "https://heidegger.it.com/app"

    # 综合期权行情
    MARKET_AGG_OKX_WEIGHT: float = 0.34
    MARKET_AGG_DERIBIT_WEIGHT: float = 0.33
    MARKET_AGG_BINANCE_WEIGHT: float = 0.33
    MARKET_STALE_SECONDS: int = 10
    MARKET_UPSTREAM_REFRESH_SECONDS: int = 900
    MARKET_UPSTREAM_REFRESH_JITTER_SECONDS: int = 180
    MARKET_SUMMARY_REFRESH_MS: int = 5000
    MARKET_SNAPSHOT_LIMIT: int = 1500

    # 链上大户地址排行与资金流向雷达（营销官网 P0）
    # 自建索引状态和原始链上数据不得进入交易主库；公开 API 只读短周期缓存。
    ONCHAIN_WHALE_CACHE_DIR: str = "/data/onchain-whale-cache"
    ONCHAIN_WHALE_CACHE_RETENTION_HOURS: int = 48
    ONCHAIN_WHALE_DAILY_RETENTION_DAYS: int = 180
    ONCHAIN_WHALE_DATABASE_REDLINE_MB: int = 2048
    ONCHAIN_WHALE_RANK_LIMIT: int = 1000
    ONCHAIN_WHALE_INDEX_SNAPSHOT_DIR: str = "/data/onchain_whale_index_snapshots"
    ONCHAIN_WHALE_REFRESH_ENABLED: bool = False
    ONCHAIN_WHALE_REFRESH_SECONDS: int = 3600

    # 内容发布
    CONTENT_STORAGE_PATH: str = "/data/content_articles.json"
    CONTENT_ADMIN_TOKEN: str = ""
    INSTITUTIONAL_RFQ_UPLOAD_DIR: str = "/data/institutional_rfq_uploads"
    OUTREACH_DISCOVERY_DIR: str = "/data/outreach_discovery"
    PUBLIC_RESEARCH_NEWS_ENABLED: bool = True
    PUBLIC_RESEARCH_NEWS_CACHE_HOURS: int = 6
    PUBLIC_RESEARCH_NEWS_TIMEOUT_SECONDS: int = 8
    PUBLIC_RESEARCH_NEWS_MAX_ITEMS: int = 8
    PUBLIC_RESEARCH_EXTRA_RSS_FEEDS: str = ""
    PUBLIC_RESEARCH_YOUTUBE_CHANNEL_IDS: str = ""
    PUBLIC_RESEARCH_X_HANDLES: str = ""
    PUBLIC_RESEARCH_X_BEARER_TOKEN: str = ""
    
    class Config:
        env_file = ".env"
        case_sensitive = True
        extra = "ignore"


settings = Settings()


def normalized_origin(raw_url: str) -> str:
    value = (raw_url or "").strip()
    if not value:
        return value

    parsed = urlparse(value)
    return urlunparse(
        parsed._replace(path="", params="", query="", fragment="")
    ).rstrip("/")


def normalized_system_url(raw_url: str) -> str:
    value = (raw_url or "").strip()
    if not value:
        return value

    parsed = urlparse(value)
    path = parsed.path.rstrip("/")
    if path in ("", "/"):
        path = "/app"

    return urlunparse(
        parsed._replace(path=path, params="", query="", fragment="")
    )


def _request_host(request: Optional[Any]) -> str:
    if request is None:
        return ""

    forwarded_host = request.headers.get("x-forwarded-host", "")
    if forwarded_host:
        return forwarded_host.split(",")[0].strip().lower()

    host = request.headers.get("host", "")
    if host:
        return host.split(",")[0].strip().lower()

    return ""


def _request_scheme(request: Optional[Any], fallback: str) -> str:
    if request is None:
        return fallback

    forwarded_proto = request.headers.get("x-forwarded-proto", "")
    if forwarded_proto:
        return forwarded_proto.split(",")[0].strip()

    url = getattr(request, "url", None)
    if url and getattr(url, "scheme", None):
        return url.scheme

    return fallback


def preferred_frontend_url(request: Optional[Any] = None) -> str:
    primary_origin = normalized_origin(settings.FRONTEND_URL)
    backup_origin = normalized_origin(settings.BACKUP_FRONTEND_URL)
    origin_map = {
        urlparse(primary_origin).netloc.lower(): primary_origin,
        urlparse(backup_origin).netloc.lower(): backup_origin,
    }

    request_host = _request_host(request)
    matched_origin = origin_map.get(request_host)
    if not matched_origin:
        return primary_origin

    parsed = urlparse(matched_origin)
    return urlunparse(
        parsed._replace(
            scheme=_request_scheme(request, parsed.scheme or "https"),
            netloc=request_host,
            path="",
            params="",
            query="",
            fragment="",
        )
    ).rstrip("/")


def preferred_system_url(request: Optional[Any] = None) -> str:
    return normalized_system_url(f"{preferred_frontend_url(request)}/app")


def safe_system_redirect_url(raw_url: Optional[str], request: Optional[Any] = None) -> str:
    """Return an allowlisted system URL for SSO redirects.

    The browser normalizes the target URL too, but SSO code issuance is a
    backend trust boundary. A crafted API call must not be able to redirect a
    one-time code to an attacker-controlled origin.
    """
    fallback = preferred_system_url(request)
    candidate = normalized_system_url(raw_url or fallback)
    parsed = urlparse(candidate)
    path = parsed.path.rstrip("/") or "/app"

    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        return fallback

    if path != "/app" and not path.startswith("/app/"):
        return fallback

    allowed_origins = {
        normalized_origin(settings.FRONTEND_URL),
        normalized_origin(settings.BACKUP_FRONTEND_URL),
        normalized_origin(settings.HEIDEGGER_SYSTEM_URL),
        normalized_origin(settings.BACKUP_SYSTEM_URL),
        normalized_origin(preferred_frontend_url(request)),
        normalized_origin(fallback),
    }
    candidate_origin = normalized_origin(candidate)
    if candidate_origin not in allowed_origins:
        return fallback

    return urlunparse(parsed._replace(path=path, params="", query="", fragment=""))
