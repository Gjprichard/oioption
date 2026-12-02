"""
JWT 认证处理
"""
from datetime import datetime, timedelta, timezone
from typing import Optional
from jose import JWTError, jwt
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, Request, Response, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.config import settings
from app.database.connection import get_db
from app.database.models import User, License
from app.i18n import get_request_locale, t


# 密码加密上下文
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# 认证 Cookie 名称
ACCESS_TOKEN_COOKIE = "landing_access_token"
REFRESH_TOKEN_COOKIE = "landing_refresh_token"

# Bearer Token 安全方案
security = HTTPBearer(auto_error=False)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """验证密码"""
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """生成密码哈希"""
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None, is_admin: bool = False) -> str:
    """创建访问令牌
    
    Args:
        data: token数据
        expires_delta: 自定义过期时间
        is_admin: 是否为管理员用户，管理员使用超长有效期
    """
    to_encode = data.copy()
    
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    elif is_admin:
        # 管理员使用超长有效期（默认365天）
        expire = datetime.utcnow() + timedelta(days=settings.ADMIN_TOKEN_EXPIRE_DAYS)
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode.update({"exp": expire, "type": "access", "is_admin": is_admin})
    
    encoded_jwt = jwt.encode(
        to_encode,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM
    )
    
    return encoded_jwt


def create_refresh_token(data: dict, is_admin: bool = False) -> str:
    """创建刷新令牌
    
    Args:
        data: token数据
        is_admin: 是否为管理员用户，管理员使用超长有效期
    """
    to_encode = data.copy()
    
    if is_admin:
        # 管理员使用超长有效期（默认365天）
        expire = datetime.utcnow() + timedelta(days=settings.ADMIN_TOKEN_EXPIRE_DAYS)
    else:
        expire = datetime.utcnow() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    
    to_encode.update({"exp": expire, "type": "refresh", "is_admin": is_admin})
    
    encoded_jwt = jwt.encode(
        to_encode,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM
    )
    
    return encoded_jwt


def decode_token(token: str) -> Optional[dict]:
    """解码令牌"""
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM]
        )
        return payload
    except JWTError:
        return None


def decode_token_by_type(token: str, expected_type: str) -> Optional[dict]:
    payload = decode_token(token)
    if payload is None or not _validate_token_claims(payload, expected_type):
        return None
    return payload


def _validate_token_claims(payload: dict, expected_type: str) -> bool:
    """Fail closed when core JWT claims are missing or malformed."""
    if payload.get("type") != expected_type:
        return False

    sub = payload.get("sub")
    if sub is None or str(sub).strip() == "":
        return False

    email = payload.get("email")
    if not isinstance(email, str) or "@" not in email:
        return False

    is_admin = payload.get("is_admin")
    if not isinstance(is_admin, bool):
        return False

    has_active_license = payload.get("has_active_license")
    if has_active_license is not None and not isinstance(has_active_license, bool):
        return False

    days_to_expiry = payload.get("days_to_expiry")
    if days_to_expiry is not None and not isinstance(days_to_expiry, (int, float)):
        return False

    expiry_date = payload.get("expiry_date")
    if expiry_date is not None and not isinstance(expiry_date, str):
        return False

    feature_denylist = payload.get("feature_denylist")
    if feature_denylist is not None:
        if not isinstance(feature_denylist, list):
            return False
        if any(not isinstance(item, str) for item in feature_denylist):
            return False

    return True


def _token_has_active_license(payload: dict) -> bool:
    if payload.get("is_admin") is True:
        return True
    if payload.get("has_active_license") is True:
        return True

    days_to_expiry = payload.get("days_to_expiry")
    if isinstance(days_to_expiry, (int, float)) and days_to_expiry > 0:
        return True

    expiry_date = payload.get("expiry_date")
    if isinstance(expiry_date, str) and expiry_date:
        try:
            normalized = expiry_date.replace("Z", "+00:00")
            expiry = datetime.fromisoformat(normalized)
            if expiry.tzinfo is None:
                expiry = expiry.replace(tzinfo=timezone.utc)
            return expiry > datetime.now(timezone.utc)
        except ValueError:
            return False

    return False


def access_token_expires_in(is_admin: bool) -> int:
    if is_admin:
        return settings.ADMIN_TOKEN_EXPIRE_DAYS * 24 * 60 * 60
    return settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60


def refresh_token_expires_in(is_admin: bool) -> int:
    if is_admin:
        return settings.ADMIN_TOKEN_EXPIRE_DAYS * 24 * 60 * 60
    return settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60


def auth_cookie_secure() -> bool:
    return not settings.DEBUG


def apply_auth_cookies(
    response: Response,
    access_token: str,
    refresh_token: str,
    *,
    access_max_age: int,
    refresh_max_age: int,
) -> Response:
    secure = auth_cookie_secure()
    response.set_cookie(
        ACCESS_TOKEN_COOKIE,
        access_token,
        httponly=True,
        secure=secure,
        samesite="lax",
        path="/",
        max_age=access_max_age,
    )
    response.set_cookie(
        REFRESH_TOKEN_COOKIE,
        refresh_token,
        httponly=True,
        secure=secure,
        samesite="lax",
        path="/",
        max_age=refresh_max_age,
    )
    return response


def clear_auth_cookies(response: Response) -> Response:
    secure = auth_cookie_secure()
    response.delete_cookie(
        ACCESS_TOKEN_COOKIE,
        path="/",
        httponly=True,
        secure=secure,
        samesite="lax",
    )
    response.delete_cookie(
        REFRESH_TOKEN_COOKIE,
        path="/",
        httponly=True,
        secure=secure,
        samesite="lax",
    )
    return response


def access_token_from_request(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials],
) -> Optional[str]:
    if credentials is not None:
        return credentials.credentials
    return request.cookies.get(ACCESS_TOKEN_COOKIE)


def refresh_token_from_request(request: Request) -> Optional[str]:
    return request.cookies.get(REFRESH_TOKEN_COOKIE)


async def get_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: AsyncSession = Depends(get_db)
) -> User:
    """获取当前用户"""
    locale = get_request_locale(request)
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=t(locale, "auth.credentials_invalid"),
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    token = access_token_from_request(request, credentials)
    if token is None:
        raise credentials_exception

    payload = decode_token_by_type(token, "access")
    
    if payload is None:
        raise credentials_exception
    
    user_id_str = payload.get("sub")
    if user_id_str is None:
        raise credentials_exception
    
    try:
        user_id = int(user_id_str)
    except (ValueError, TypeError):
        raise credentials_exception
    
    # 查询用户
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    
    if user is None:
        raise credentials_exception
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=t(locale, "auth.account_disabled")
        )
    
    return user


async def get_current_active_license(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> Optional[License]:
    """获取当前用户的有效授权"""
    result = await db.execute(
        select(License)
        .where(License.user_id == user.id)
        .where(License.is_active == True)
        .where(License.start_date <= datetime.utcnow())
        .where(License.end_date > datetime.utcnow())
        .order_by(License.end_date.desc())
    )
    
    return result.scalars().first()


async def require_valid_license(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
    license: Optional[License] = Depends(get_current_active_license)
) -> License:
    """要求有效授权"""
    token = access_token_from_request(request, credentials)
    payload = decode_token_by_type(token or "", "access")
    if payload is None or not _token_has_active_license(payload):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="授权已过期，请续费"
        )
    if license is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="授权已过期，请续费"
        )
    return license
