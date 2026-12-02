"""JWT and password helpers for the public community edition."""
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
from app.database.models import User

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
ACCESS_TOKEN_COOKIE = "community_access_token"
REFRESH_TOKEN_COOKIE = "community_refresh_token"
security = HTTPBearer(auto_error=False)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None, **_: object) -> str:
    payload = data.copy(); payload.update({"exp": datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)), "type": "access"})
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)

def create_refresh_token(data: dict, **_: object) -> str:
    payload = data.copy(); payload.update({"exp": datetime.now(timezone.utc) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS), "type": "refresh"})
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)

def decode_token(token: str) -> Optional[dict]:
    try: return jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    except JWTError: return None

def decode_token_by_type(token: str, expected_type: str) -> Optional[dict]:
    payload = decode_token(token)
    return payload if payload and payload.get("type") == expected_type and payload.get("sub") else None

def access_token_expires_in(_: bool = False) -> int: return settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
def refresh_token_expires_in(_: bool = False) -> int: return settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400

def access_token_from_request(request: Request, credentials: Optional[HTTPAuthorizationCredentials] = None) -> Optional[str]:
    return request.cookies.get(ACCESS_TOKEN_COOKIE) or (credentials.credentials if credentials else None)

def refresh_token_from_request(request: Request, payload=None) -> Optional[str]:
    return request.cookies.get(REFRESH_TOKEN_COOKIE) or (payload.refresh_token if payload else None)

def apply_auth_cookies(response: Response, access_token: str, refresh_token: str, *, access_max_age: int, refresh_max_age: int) -> Response:
    response.set_cookie(ACCESS_TOKEN_COOKIE, access_token, httponly=True, secure=not settings.DEBUG, samesite="lax", max_age=access_max_age)
    response.set_cookie(REFRESH_TOKEN_COOKIE, refresh_token, httponly=True, secure=not settings.DEBUG, samesite="lax", max_age=refresh_max_age)
    return response

def clear_auth_cookies(response: Response) -> Response:
    response.delete_cookie(ACCESS_TOKEN_COOKIE); response.delete_cookie(REFRESH_TOKEN_COOKIE); return response

async def get_current_user(request: Request, credentials: Optional[HTTPAuthorizationCredentials] = Depends(security), db: AsyncSession = Depends(get_db)) -> User:
    token = access_token_from_request(request, credentials); payload = decode_token_by_type(token, "access") if token else None
    if not payload: raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Authentication required")
    user = (await db.execute(select(User).where(User.id == int(payload["sub"]), User.is_active == True))).scalar_one_or_none()
    if not user: raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid user")
    return user

get_current_active_license = lambda: None
require_valid_license = get_current_user
