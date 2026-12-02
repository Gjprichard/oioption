"""
用户相关路由 - API配置、交易设置等
"""
import json
import os
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from pydantic import BaseModel, Field

from app.auth.jwt import get_current_user, require_valid_license
from app.database.connection import get_db
from app.database.models import User, License, UserAPISettings, UserTradingProfile
from app.config import settings, preferred_system_url
from app.security.crypto import (
    encrypt_api_credentials, 
    decrypt_api_credentials, 
    mask_api_key
)

router = APIRouter(prefix="/user", tags=["user"])


def _user_feature_denylist(user: User) -> set[str]:
    try:
        values = json.loads(user.feature_denylist_json or "[]")
    except (TypeError, ValueError):
        values = []
    if not isinstance(values, list):
        return set()
    return {item for item in values if isinstance(item, str)}


def _require_feature_enabled(user: User, feature: str) -> None:
    denied_features = _user_feature_denylist(user)
    if (
        feature in denied_features
        or (feature.startswith("quant_trading_") and "quant-trading" in denied_features)
        or (feature == "strategy-matrix" and "quant-trading" in denied_features)
        or (
            feature in {
                "api-config",
                "system-status",
                "cache-management",
                "data-export",
                "signal-config",
                "account-permissions",
                "comment-moderation",
                "outreach-campaigns",
                "control-center",
                "research-upload",
            }
            and "configuration" in denied_features
        )
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Feature '{feature}' is disabled for this account",
        )


def _env_flag(name: str) -> bool:
    return os.getenv(name, "").lower() in ("1", "true", "yes", "on")

def _main_system_user_profiles_path() -> str:
    return os.path.abspath(
        os.getenv(
            "LANDING_MAIN_SYSTEM_USER_PROFILES_PATH",
            os.path.join(os.path.dirname(__file__), "../../../../configs/user_profiles"),
        )
    )


def _main_system_default_config_path() -> str:
    return os.path.abspath(
        os.getenv(
            "LANDING_MAIN_SYSTEM_DEFAULT_CONFIG_PATH",
            os.path.join(
                os.path.dirname(__file__),
                "../../../../configs/trading/trading_config.json",
            ),
        )
    )


class DashboardInfoResponse(BaseModel):
    """用户Dashboard信息"""
    email: str
    name: str
    current_plan: Optional[str] = None
    plan_expires_at: Optional[datetime] = None
    is_active: bool
    is_admin: bool = False  # 是否为管理员
    has_active_license: bool
    system_url: str
    access_token: Optional[str] = None  # 用于跳转主系统的临时token
    configured_exchanges: List[str] = []  # 已配置的交易所列表


class APISettingsRequest(BaseModel):
    """API配置请求"""
    exchange: str = Field(..., description="交易所名称: okx, deribit, binance")
    api_key: str = Field(..., min_length=1)
    api_secret: str = Field(..., min_length=1)
    api_passphrase: Optional[str] = Field(None, description="OKX专用")
    # 交易配置
    leverage: int = Field(10, ge=1, le=125)
    initial_capital_usd: float = Field(500, ge=10)
    symbol: str = Field("BTC-USDT-SWAP")
    auto_trade_enabled: bool = False


class APISettingsResponse(BaseModel):
    """API配置响应（脱敏）"""
    exchange: str
    api_key_masked: str  # 只显示前4位和后4位
    is_configured: bool
    is_verified: bool
    last_verified_at: Optional[datetime] = None
    # 交易配置
    leverage: int = 10
    initial_capital_usd: float = 500
    symbol: str = "BTC-USDT-SWAP"
    auto_trade_enabled: bool = False
    config_synced: bool = False
    updated_at: Optional[datetime] = None


class TradingSettingsRequest(BaseModel):
    """交易配置请求"""
    exchange_name: str = "okx"
    symbol: str = "BTC-USDT-SWAP"
    leverage: int = Field(10, ge=1, le=125)
    initial_capital_usd: float = Field(500, ge=10)
    auto_trade_enabled: bool = False


class TradingSettingsResponse(BaseModel):
    """交易配置响应"""
    exchange_name: str
    symbol: str
    leverage: int
    initial_capital_usd: float
    auto_trade_enabled: bool


class TestConnectionRequest(BaseModel):
    """测试API连接请求"""
    exchange: str
    api_key: str
    api_secret: str
    api_passphrase: Optional[str] = None


class TestConnectionResponse(BaseModel):
    """测试连接响应"""
    success: bool
    message: str
    exchange: str
    account_info: Optional[dict] = None


def _get_user_email_safe(email: str) -> str:
    """将email转换为安全的文件夹名"""
    return email.replace("@", "_at_").replace(".", "_")


def _generate_user_trading_config(
    api_settings: UserAPISettings,
    api_key: str,
    api_secret: str,
    api_passphrase: Optional[str] = None
) -> dict:
    """
    根据用户API设置生成完整的trading_config
    
    使用主系统默认配置作为模板，覆盖用户特定设置
    """
    # 读取默认配置
    default_config = {}
    default_config_path = _main_system_default_config_path()
    if os.path.exists(default_config_path):
        try:
            with open(default_config_path, 'r', encoding='utf-8') as f:
                default_config = json.load(f)
        except Exception:
            pass
    
    # 深拷贝避免修改原始配置
    config = json.loads(json.dumps(default_config)) if default_config else {}
    
    # 更新交易所配置
    exchange = api_settings.exchange.lower()
    config.setdefault("exchange", {})
    config["exchange"]["name"] = exchange
    config["exchange"]["symbol"] = api_settings.symbol
    config["exchange"]["leverage"] = api_settings.leverage
    
    # 更新资本配置
    config.setdefault("capital", {})
    config["capital"]["initial_capital_usd"] = float(api_settings.initial_capital_usd)
    
    # 更新策略配置
    config.setdefault("strategy", {})
    config["strategy"]["auto_trade_enabled"] = api_settings.auto_trade_enabled
    
    # 只同步非敏感凭证绑定元数据，禁止把用户 API Key/Secret 明文落盘。
    config.setdefault("secrets", {})

    if exchange == "okx":
        trading_account = config["secrets"].get("trading_account") or {}
        trading_account["okx_api_key"] = ""
        trading_account["okx_api_secret"] = ""
        trading_account["okx_passphrase"] = ""
        trading_account["require_user_credentials"] = True
        config["secrets"]["trading_account"] = trading_account
        config["secrets"]["okx_api_key"] = ""
        config["secrets"]["okx_api_secret"] = ""
        config["secrets"]["okx_passphrase"] = ""
    elif exchange == "deribit":
        config["secrets"]["deribit_api_key"] = ""
        config["secrets"]["deribit_api_secret"] = ""
    elif exchange == "binance":
        config["secrets"]["binance_api_key"] = ""
        config["secrets"]["binance_api_secret"] = ""

    config["secrets"]["credential_source"] = "secure_db_runtime"
    config["secrets"]["credential_user_binding"] = {
        "exchange": exchange,
        "user_id": api_settings.user_id,
        "requires_runtime_injection": True,
        "has_passphrase": bool(api_passphrase),
    }
    
    return config


def _sync_config_to_main_system(user_email: str, config: dict) -> bool:
    """
    同步用户配置到主系统配置文件
    
    生成 configs/user_profiles/{user_email}/trading_config.json
    
    Returns:
        是否同步成功
    """
    try:
        # 创建用户配置目录
        safe_email = _get_user_email_safe(user_email)
        user_profile_dir = os.path.join(_main_system_user_profiles_path(), safe_email)
        os.makedirs(user_profile_dir, exist_ok=True)
        
        # 写入配置文件
        config_path = os.path.join(user_profile_dir, "trading_config.json")
        with open(config_path, 'w', encoding='utf-8') as f:
            json.dump(config, f, indent=2, ensure_ascii=False)
        
        return True
    except Exception as e:
        print(f"同步配置到主系统失败: {e}")
        return False


@router.get("/dashboard", response_model=DashboardInfoResponse)
async def get_dashboard_info(
    request: Request,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    获取用户Dashboard信息
    """
    # 查询用户的激活授权
    result = await db.execute(
        select(License)
        .where(License.user_id == user.id)
        .where(License.is_active == True)
        .where(License.start_date <= datetime.utcnow())
        .where(License.end_date > datetime.utcnow())
        .order_by(License.end_date.desc())
    )
    active_license = result.scalars().first()
    
    # 查询已配置的交易所列表
    api_result = await db.execute(
        select(UserAPISettings.exchange)
        .where(UserAPISettings.user_id == user.id)
        .where(UserAPISettings.is_active == True)
    )
    configured_exchanges = [row[0] for row in api_result.fetchall()]
    
    return DashboardInfoResponse(
        email=user.email,
        name=user.name,
        current_plan=active_license.plan_type if active_license else None,
        plan_expires_at=active_license.end_date if active_license else None,
        is_active=user.is_active,
        is_admin=user.is_admin,
        has_active_license=active_license is not None,
        system_url=preferred_system_url(request),
        access_token=None,  # TODO: 生成临时token
        configured_exchanges=configured_exchanges
    )


@router.post("/api-settings", response_model=dict)
async def save_api_settings(
    data: APISettingsRequest,
    user: User = Depends(get_current_user),
    _license: License = Depends(require_valid_license),
    db: AsyncSession = Depends(get_db)
):
    """
    保存API配置
    
    流程：
    1. 验证用户有效授权
    2. 加密存储API密钥到数据库
    3. 生成用户配置文件到主系统
    """
    _require_feature_enabled(user, "api-config")
    # 验证交易所名称
    valid_exchanges = ["okx", "deribit", "binance"]
    exchange = data.exchange.lower()
    if exchange not in valid_exchanges:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"不支持的交易所。支持: {', '.join(valid_exchanges)}"
        )
    
    # 验证用户有激活的授权
    result = await db.execute(
        select(License)
        .where(License.user_id == user.id)
        .where(License.is_active == True)
        .where(License.start_date <= datetime.utcnow())
        .where(License.end_date > datetime.utcnow())
    )
    active_license = result.scalars().first()
    
    if not active_license:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="您的授权已过期，请先续费"
        )
    
    # 加密API密钥
    encrypted_key, encrypted_secret, encrypted_passphrase = encrypt_api_credentials(
        user_id=user.id,
        api_key=data.api_key,
        api_secret=data.api_secret,
        api_passphrase=data.api_passphrase
    )
    
    # 查找是否已有该交易所的配置
    result = await db.execute(
        select(UserAPISettings)
        .where(UserAPISettings.user_id == user.id)
        .where(UserAPISettings.exchange == exchange)
    )
    existing_setting = result.scalar_one_or_none()
    
    if existing_setting:
        # 更新现有配置
        existing_setting.api_key_encrypted = encrypted_key
        existing_setting.api_secret_encrypted = encrypted_secret
        existing_setting.api_passphrase_encrypted = encrypted_passphrase
        existing_setting.leverage = data.leverage
        existing_setting.initial_capital_usd = data.initial_capital_usd
        existing_setting.symbol = data.symbol
        existing_setting.auto_trade_enabled = data.auto_trade_enabled
        existing_setting.is_verified = False  # 需要重新验证
        existing_setting.updated_at = datetime.utcnow()
        api_settings = existing_setting
    else:
        # 创建新配置
        api_settings = UserAPISettings(
            user_id=user.id,
            exchange=exchange,
            api_key_encrypted=encrypted_key,
            api_secret_encrypted=encrypted_secret,
            api_passphrase_encrypted=encrypted_passphrase,
            leverage=data.leverage,
            initial_capital_usd=data.initial_capital_usd,
            symbol=data.symbol,
            auto_trade_enabled=data.auto_trade_enabled
        )
        db.add(api_settings)
    
    await db.commit()
    await db.refresh(api_settings)
    
    # 生成用户配置并同步到主系统
    user_config = _generate_user_trading_config(
        api_settings=api_settings,
        api_key=data.api_key,
        api_secret=data.api_secret,
        api_passphrase=data.api_passphrase
    )
    
    config_synced = _sync_config_to_main_system(user.email, user_config)
    
    # 更新同步状态
    api_settings.config_synced = config_synced
    api_settings.config_synced_at = datetime.utcnow() if config_synced else None
    await db.commit()
    
    return {
        "success": True,
        "message": "API配置已保存" + ("并同步到主系统" if config_synced else "（同步到主系统失败）"),
        "exchange": exchange,
        "config_synced": config_synced
    }


@router.get("/api-settings/{exchange}", response_model=APISettingsResponse)
async def get_api_settings(
    exchange: str,
    user: User = Depends(get_current_user),
    _license: License = Depends(require_valid_license),
    db: AsyncSession = Depends(get_db)
):
    """
    获取API配置（脱敏）
    """
    _require_feature_enabled(user, "api-config")
    exchange = exchange.lower()
    
    result = await db.execute(
        select(UserAPISettings)
        .where(UserAPISettings.user_id == user.id)
        .where(UserAPISettings.exchange == exchange)
    )
    api_setting = result.scalar_one_or_none()
    
    if not api_setting:
        return APISettingsResponse(
            exchange=exchange,
            api_key_masked="****",
            is_configured=False,
            is_verified=False,
            last_verified_at=None
        )
    
    # 解密API Key用于脱敏显示
    api_key, _, _ = decrypt_api_credentials(
        user_id=user.id,
        encrypted_key=api_setting.api_key_encrypted,
        encrypted_secret=api_setting.api_secret_encrypted
    )
    
    return APISettingsResponse(
        exchange=exchange,
        api_key_masked=mask_api_key(api_key) if api_key else "****",
        is_configured=True,
        is_verified=api_setting.is_verified,
        last_verified_at=api_setting.last_verified_at,
        leverage=api_setting.leverage,
        initial_capital_usd=float(api_setting.initial_capital_usd),
        symbol=api_setting.symbol,
        auto_trade_enabled=api_setting.auto_trade_enabled,
        config_synced=api_setting.config_synced,
        updated_at=api_setting.updated_at
    )


@router.get("/api-settings", response_model=List[APISettingsResponse])
async def get_all_api_settings(
    user: User = Depends(get_current_user),
    _license: License = Depends(require_valid_license),
    db: AsyncSession = Depends(get_db)
):
    """
    获取用户所有交易所的API配置（脱敏）
    """
    _require_feature_enabled(user, "api-config")
    result = await db.execute(
        select(UserAPISettings)
        .where(UserAPISettings.user_id == user.id)
        .where(UserAPISettings.is_active == True)
    )
    api_settings = result.scalars().all()
    
    responses = []
    for setting in api_settings:
        api_key, _, _ = decrypt_api_credentials(
            user_id=user.id,
            encrypted_key=setting.api_key_encrypted,
            encrypted_secret=setting.api_secret_encrypted
        )
        
        responses.append(APISettingsResponse(
            exchange=setting.exchange,
            api_key_masked=mask_api_key(api_key) if api_key else "****",
            is_configured=True,
            is_verified=setting.is_verified,
            last_verified_at=setting.last_verified_at,
            leverage=setting.leverage,
            initial_capital_usd=float(setting.initial_capital_usd),
            symbol=setting.symbol,
            auto_trade_enabled=setting.auto_trade_enabled,
            config_synced=setting.config_synced,
            updated_at=setting.updated_at
        ))
    
    return responses


@router.post("/test-connection", response_model=TestConnectionResponse)
async def test_api_connection(
    data: TestConnectionRequest,
    user: User = Depends(get_current_user),
    _license: License = Depends(require_valid_license),
    db: AsyncSession = Depends(get_db)
):
    """
    测试API连接有效性
    
    如果测试成功，更新数据库中的验证状态
    """
    _require_feature_enabled(user, "api-config")
    exchange_name = data.exchange.lower()

    async def _mark_verification_status(success: bool):
        result = await db.execute(
            select(UserAPISettings)
            .where(UserAPISettings.user_id == user.id)
            .where(UserAPISettings.exchange == exchange_name)
        )
        api_setting = result.scalar_one_or_none()
        if api_setting:
            api_setting.is_verified = success
            api_setting.last_verified_at = datetime.utcnow() if success else None
            await db.commit()

    if _env_flag("LANDING_TEST_CONNECTION_STUB"):
        account_info = {
            'exchange': data.exchange,
            'currencies': ['USDT', 'BTC', 'ETH'],
            'connected': True,
            'mode': 'stub',
        }
        await _mark_verification_status(True)

        return TestConnectionResponse(
            success=True,
            message="API连接成功（stub）",
            exchange=data.exchange,
            account_info=account_info
        )

    try:
        import ccxt

        # 根据交易所创建客户端
        exchange_class = getattr(ccxt, exchange_name, None)
        if not exchange_class:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"不支持的交易所: {data.exchange}"
            )
        
        # 配置客户端
        config = {
            'apiKey': data.api_key,
            'secret': data.api_secret,
            'enableRateLimit': True,
            'timeout': 10000,
        }

        https_proxy = os.getenv("HTTPS_PROXY") or os.getenv("https_proxy")
        
        if data.api_passphrase:  # OKX需要passphrase
            config['password'] = data.api_passphrase
        
        exchange = exchange_class(config)

        if https_proxy:
            exchange.httpsProxy = https_proxy
        
        # 测试连接 - 获取账户余额
        balance = exchange.fetch_balance()
        
        # 获取账户信息（简化）
        account_info = {
            'exchange': data.exchange,
            'currencies': list(balance.get('total', {}).keys())[:5],  # 只显示前5个币种
            'connected': True
        }
        
        await _mark_verification_status(True)
        
        return TestConnectionResponse(
            success=True,
            message="API连接成功",
            exchange=data.exchange,
            account_info=account_info
        )
        
    except ccxt.AuthenticationError as e:
        await _mark_verification_status(False)
        return TestConnectionResponse(
            success=False,
            message=f"认证失败: {str(e)}",
            exchange=data.exchange
        )
    except ccxt.NetworkError as e:
        await _mark_verification_status(False)
        return TestConnectionResponse(
            success=False,
            message=f"网络错误: {str(e)}",
            exchange=data.exchange
        )
    except Exception as e:
        await _mark_verification_status(False)
        return TestConnectionResponse(
            success=False,
            message=f"连接失败: {str(e)}",
            exchange=data.exchange
        )


@router.post("/sync-config", response_model=dict)
async def sync_config_to_system(
    exchange: str,
    user: User = Depends(get_current_user),
    _license: License = Depends(require_valid_license),
    db: AsyncSession = Depends(get_db)
):
    """
    手动同步用户配置到主系统
    
    用于配置同步失败后重试
    """
    _require_feature_enabled(user, "api-config")
    exchange = exchange.lower()
    
    # 获取API配置
    result = await db.execute(
        select(UserAPISettings)
        .where(UserAPISettings.user_id == user.id)
        .where(UserAPISettings.exchange == exchange)
    )
    api_setting = result.scalar_one_or_none()
    
    if not api_setting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"未找到{exchange}的API配置"
        )
    
    # 解密API密钥
    api_key, api_secret, api_passphrase = decrypt_api_credentials(
        user_id=user.id,
        encrypted_key=api_setting.api_key_encrypted,
        encrypted_secret=api_setting.api_secret_encrypted,
        encrypted_passphrase=api_setting.api_passphrase_encrypted
    )
    
    if not api_key or not api_secret:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="无法解密API密钥"
        )
    
    # 生成配置并同步
    user_config = _generate_user_trading_config(
        api_settings=api_setting,
        api_key=api_key,
        api_secret=api_secret,
        api_passphrase=api_passphrase
    )
    
    config_synced = _sync_config_to_main_system(user.email, user_config)
    
    # 更新同步状态
    api_setting.config_synced = config_synced
    api_setting.config_synced_at = datetime.utcnow() if config_synced else None
    await db.commit()
    
    if config_synced:
        return {
            "success": True,
            "message": "配置已同步到主系统"
        }
    else:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="同步配置到主系统失败"
        )


@router.delete("/api-settings/{exchange}", response_model=dict)
async def delete_api_settings(
    exchange: str,
    user: User = Depends(get_current_user),
    _license: License = Depends(require_valid_license),
    db: AsyncSession = Depends(get_db)
):
    """
    删除指定交易所的API配置
    """
    _require_feature_enabled(user, "api-config")
    exchange = exchange.lower()
    
    result = await db.execute(
        select(UserAPISettings)
        .where(UserAPISettings.user_id == user.id)
        .where(UserAPISettings.exchange == exchange)
    )
    api_setting = result.scalar_one_or_none()
    
    if not api_setting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"未找到{exchange}的API配置"
        )
    
    # 软删除
    api_setting.is_active = False
    await db.commit()
    
    # 可选：删除主系统配置文件
    # safe_email = _get_user_email_safe(user.email)
    # config_path = os.path.join(MAIN_SYSTEM_USER_PROFILES_PATH, safe_email, "trading_config.json")
    # if os.path.exists(config_path):
    #     os.remove(config_path)
    
    return {
        "success": True,
        "message": f"{exchange}的API配置已删除"
    }


@router.post("/trading-settings", response_model=dict)
async def save_trading_settings(
    data: TradingSettingsRequest,
    user: User = Depends(get_current_user),
    _license: License = Depends(require_valid_license),
    db: AsyncSession = Depends(get_db)
):
    """
    保存交易配置
    """
    _require_feature_enabled(user, "quant_trading_basic")
    exchange = data.exchange_name.lower()
    
    # 查找API配置
    result = await db.execute(
        select(UserAPISettings)
        .where(UserAPISettings.user_id == user.id)
        .where(UserAPISettings.exchange == exchange)
    )
    api_setting = result.scalar_one_or_none()
    
    if not api_setting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"请先配置{exchange}的API密钥"
        )
    
    # 更新交易配置
    api_setting.symbol = data.symbol
    api_setting.leverage = data.leverage
    api_setting.initial_capital_usd = data.initial_capital_usd
    api_setting.auto_trade_enabled = data.auto_trade_enabled
    api_setting.updated_at = datetime.utcnow()
    
    await db.commit()
    
    # 重新同步配置到主系统
    api_key, api_secret, api_passphrase = decrypt_api_credentials(
        user_id=user.id,
        encrypted_key=api_setting.api_key_encrypted,
        encrypted_secret=api_setting.api_secret_encrypted,
        encrypted_passphrase=api_setting.api_passphrase_encrypted
    )
    
    user_config = _generate_user_trading_config(
        api_settings=api_setting,
        api_key=api_key,
        api_secret=api_secret,
        api_passphrase=api_passphrase
    )
    
    config_synced = _sync_config_to_main_system(user.email, user_config)
    api_setting.config_synced = config_synced
    api_setting.config_synced_at = datetime.utcnow() if config_synced else None
    await db.commit()
    
    return {
        "success": True,
        "message": "交易配置已保存" + ("并同步到主系统" if config_synced else "（同步到主系统失败）"),
        "config_synced": config_synced
    }


@router.get("/trading-settings", response_model=TradingSettingsResponse)
async def get_trading_settings(
    user: User = Depends(get_current_user),
    _license: License = Depends(require_valid_license),
    db: AsyncSession = Depends(get_db)
):
    """
    获取交易配置（从最近配置的交易所读取）
    """
    _require_feature_enabled(user, "quant_trading_basic")
    # 获取最近更新的API配置
    result = await db.execute(
        select(UserAPISettings)
        .where(UserAPISettings.user_id == user.id)
        .where(UserAPISettings.is_active == True)
        .order_by(UserAPISettings.updated_at.desc())
    )
    api_setting = result.scalar_one_or_none()
    
    if not api_setting:
        # 返回默认配置
        return TradingSettingsResponse(
            exchange_name="okx",
            symbol="BTC-USDT-SWAP",
            leverage=10,
            initial_capital_usd=500,
            auto_trade_enabled=False
        )
    
    return TradingSettingsResponse(
        exchange_name=api_setting.exchange,
        symbol=api_setting.symbol,
        leverage=api_setting.leverage,
        initial_capital_usd=float(api_setting.initial_capital_usd),
        auto_trade_enabled=api_setting.auto_trade_enabled
    )
