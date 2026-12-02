"""
Authentication router for system-backend.

Provides:
1. /api/auth/login       - Direct email/password login (proxies to landing-backend, re-signs JWT)
2. /api/auth/exchange-sso - SSO code exchange (proxies to landing-backend, re-signs JWT)
3. /api/auth/dev-login   - Quick dev-mode login (generates admin JWT directly)
"""

import os
from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from jose import jwt, JWTError

from app.config import get_settings
from app.dependencies import (
    ACCESS_TOKEN_COOKIE,
    REFRESH_TOKEN_COOKIE,
    get_current_user,
    _decode_token,
    _has_active_license,
    PRIMARY_ADMIN_EMAIL,
    is_primary_admin_identity,
)
from app.utils.utcnow import utcnow
from app.rate_limit import limiter

router = APIRouter(prefix="/auth", tags=["authentication"])


# ---------------------------------------------------------------------------
# Schemas
# ---------------------------------------------------------------------------

class LoginRequest(BaseModel):
    email: str
    password: str


class DevLoginRequest(BaseModel):
    """Dev mode: no password required, just an email."""
    email: str = PRIMARY_ADMIN_EMAIL


class SSOExchangeRequest(BaseModel):
    """SSO authorization code from landing website."""
    code: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class SessionEstablishedResponse(BaseModel):
    session_established: bool = True
    token_type: str = "bearer"
    expires_in: int


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _decode_landing_token(token: str, expected_type: str) -> dict:
    """
    Decode and validate a JWT payload from landing-backend.
    Uses LANDING_JWT_SECRET_KEY if set (preferred), otherwise falls back
    to the system-backend secret (both services share the same secret in
    the current single-tenant deployment).
    """
    settings = get_settings()
    landing_secret = os.getenv("LANDING_JWT_SECRET_KEY", settings.JWT_SECRET_KEY)
    try:
        payload = jwt.decode(
            token,
            landing_secret,
            algorithms=[settings.JWT_ALGORITHM],
        )
        if payload.get("type") != expected_type:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid landing token type: expected {expected_type}",
            )
        if not _valid_token_claims(payload, expected_type):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Landing-backend token claims 无效",
            )
        return payload
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Landing-backend token 验证失败",
        )


def _valid_token_claims(payload: dict, expected_type: str) -> bool:
    if payload.get("type") != expected_type:
        return False
    sub = payload.get("sub") or payload.get("user_id")
    if sub is None or str(sub).strip() == "":
        return False
    email = payload.get("email")
    if not isinstance(email, str) or "@" not in email:
        return False
    if not isinstance(payload.get("is_admin"), bool):
        return False
    plan_type = payload.get("plan_type")
    if not isinstance(plan_type, str) or not plan_type.strip():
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


def _resign_tokens(landing_access: str, landing_refresh: str) -> TokenResponse:
    """
    Extract user info from landing-backend JWT and generate new
    tokens signed with the system-backend's own JWT_SECRET_KEY.
    This ensures system-backend can validate its own tokens.
    """
    settings = get_settings()
    now = utcnow()

    payload = _decode_landing_token(landing_access, "access")

    user_id = payload.get("sub") or payload.get("user_id") or "1"
    email = payload.get("email", "")
    plan_type = payload.get("plan_type", "basic")
    is_admin = is_primary_admin_identity(payload)
    has_active_license = payload.get("has_active_license", False)
    expiry_date = payload.get("expiry_date")
    days_to_expiry = payload.get("days_to_expiry")
    feature_denylist = payload.get("feature_denylist", [])

    if not _has_active_license(payload):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Active subscription required for API access",
        )

    # Generate system-backend access token (24h)
    access_payload = {
        "sub": str(user_id),
        "email": email,
        "plan_type": plan_type,
        "is_admin": is_admin,
        "has_active_license": has_active_license,
        "expiry_date": expiry_date,
        "days_to_expiry": days_to_expiry,
        "feature_denylist": feature_denylist,
        "type": "access",
        "exp": now + timedelta(days=1),
    }
    access_token = jwt.encode(
        access_payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )

    # Generate system-backend refresh token (7 days)
    refresh_payload = {
        "sub": str(user_id),
        "email": email,
        "plan_type": plan_type,
        "expiry_date": expiry_date,
        "days_to_expiry": days_to_expiry,
        "has_active_license": has_active_license,
        "feature_denylist": feature_denylist,
        "type": "refresh",
        "is_admin": is_admin,
        "exp": now + timedelta(days=7),
    }
    refresh_token = jwt.encode(
        refresh_payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=24 * 3600,
    )


# ---------------------------------------------------------------------------
# /api/auth/login  — proxy to landing-backend, re-sign tokens
# ---------------------------------------------------------------------------

@router.post("/login", response_model=SessionEstablishedResponse)
@limiter.limit("5/minute")
async def login(request: Request, data: LoginRequest):
    """
    Authenticate via the landing-backend's /api/v1/auth/login endpoint.
    Then re-sign the returned JWT with the system-backend's own secret
    so that all subsequent API calls can be validated locally.
    """
    import httpx

    landing_url = os.getenv(
        "LANDING_API_URL",
        "http://localhost:8000/api/v1",
    )

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                f"{landing_url}/auth/login",
                json={"email": data.email, "password": data.password},
                headers={"Accept-Language": request.headers.get("accept-language", "en-US")},
            )
    except httpx.ConnectError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Landing backend 不可达，请确认 landing-website 后端已启动 (端口 8000)",
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Landing backend 请求失败: {str(e)}",
        )

    if resp.status_code != 200:
        # Forward the error from landing-backend
        try:
            detail = resp.json().get("detail", "登录失败")
        except Exception:
            detail = resp.text or "登录失败"
        raise HTTPException(status_code=resp.status_code, detail=detail)

    body = resp.json()

    # Re-sign tokens with system-backend's key and persist them as HttpOnly cookies
    return _token_response_with_cookies(_resign_tokens(body["access_token"], body["refresh_token"]))


# ---------------------------------------------------------------------------
# /api/auth/exchange-sso  — SSO code exchange via landing-backend
# ---------------------------------------------------------------------------

@router.post("/exchange-sso", response_model=SessionEstablishedResponse)
@limiter.limit("10/minute")
async def exchange_sso(request: Request, data: SSOExchangeRequest):
    """
    Exchange an SSO authorization code (from landing website redirect)
    via the landing-backend, then re-sign the tokens with system-backend's key.
    """
    import httpx

    landing_url = os.getenv(
        "LANDING_API_URL",
        "http://localhost:8000/api/v1",
    )

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.post(
                f"{landing_url}/auth/exchange-sso-code",
                json={"code": data.code},
                headers={"Accept-Language": request.headers.get("accept-language", "en-US")},
            )
    except httpx.ConnectError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Landing backend 不可达，无法完成 SSO 验证",
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"SSO exchange 失败: {str(e)}",
        )

    if resp.status_code != 200:
        try:
            detail = resp.json().get("detail", "SSO code exchange failed")
        except Exception:
            detail = resp.text or "SSO code exchange failed"
        raise HTTPException(status_code=resp.status_code, detail=detail)

    body = resp.json()

    # Re-sign tokens with system-backend's key and persist them as HttpOnly cookies
    return _token_response_with_cookies(_resign_tokens(body["access_token"], body["refresh_token"]))


# ---------------------------------------------------------------------------
# /api/auth/refresh  — refresh access token using refresh token
# ---------------------------------------------------------------------------

class RefreshRequest(BaseModel):
    refresh_token: Optional[str] = None


def _cookie_secure() -> bool:
    return not get_settings().DEV_MODE


def _apply_auth_cookies(response: JSONResponse, tokens: TokenResponse) -> JSONResponse:
    secure = _cookie_secure()
    response.set_cookie(
        ACCESS_TOKEN_COOKIE,
        tokens.access_token,
        httponly=True,
        secure=secure,
        samesite="lax",
        path="/",
        max_age=tokens.expires_in,
    )
    response.set_cookie(
        REFRESH_TOKEN_COOKIE,
        tokens.refresh_token,
        httponly=True,
        secure=secure,
        samesite="lax",
        path="/",
        max_age=7 * 24 * 3600,
    )
    return response


def _clear_auth_cookies(response: JSONResponse) -> JSONResponse:
    secure = _cookie_secure()
    response.delete_cookie(ACCESS_TOKEN_COOKIE, path="/", httponly=True, secure=secure, samesite="lax")
    response.delete_cookie(REFRESH_TOKEN_COOKIE, path="/", httponly=True, secure=secure, samesite="lax")
    return response


def _token_response_with_cookies(tokens: TokenResponse) -> JSONResponse:
    payload = {
        "session_established": True,
        "token_type": tokens.token_type,
        "expires_in": tokens.expires_in,
    }
    response = JSONResponse(content=payload)
    return _apply_auth_cookies(response, tokens)


@router.post("/refresh", response_model=SessionEstablishedResponse)
async def refresh_token(request: Request, data: Optional[RefreshRequest] = None):
    """
    Verify the refresh token and issue a new access + refresh token pair.
    The refresh token must have been signed by system-backend's own key.
    If verification fails, return 401 so the frontend can fall back to
    landing-backend or prompt re-login.
    """
    settings = get_settings()
    refresh_token_value = (data.refresh_token if data else None) or request.cookies.get(REFRESH_TOKEN_COOKIE)
    if not refresh_token_value:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token 无效或已过期",
        )

    try:
        payload = _decode_token(refresh_token_value, settings, expected_type="refresh")
    except HTTPException:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token 无效或已过期",
        )

    now = utcnow()
    user_id = payload.get("sub", "1")
    email = payload.get("email", "")
    is_admin = is_primary_admin_identity(payload)
    plan_type = payload.get("plan_type", "basic")
    has_active_license = payload.get("has_active_license", False)
    expiry_date = payload.get("expiry_date")
    days_to_expiry = payload.get("days_to_expiry")
    feature_denylist = payload.get("feature_denylist", [])

    if not _has_active_license(payload):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Active subscription required for API access",
        )

    # New access token (24h)
    access_payload = {
        "sub": str(user_id),
        "email": email,
        "plan_type": plan_type,
        "is_admin": is_admin,
        "has_active_license": has_active_license,
        "expiry_date": expiry_date,
        "days_to_expiry": days_to_expiry,
        "feature_denylist": feature_denylist,
        "type": "access",
        "exp": now + timedelta(days=1),
    }
    access_token = jwt.encode(
        access_payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )

    # New refresh token (7 days)
    refresh_payload = {
        "sub": str(user_id),
        "email": email,
        "plan_type": plan_type,
        "expiry_date": expiry_date,
        "days_to_expiry": days_to_expiry,
        "has_active_license": has_active_license,
        "feature_denylist": feature_denylist,
        "type": "refresh",
        "is_admin": is_admin,
        "exp": now + timedelta(days=7),
    }
    new_refresh_token = jwt.encode(
        refresh_payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )

    return _token_response_with_cookies(TokenResponse(
        access_token=access_token,
        refresh_token=new_refresh_token,
        expires_in=24 * 3600,
    ))


# ---------------------------------------------------------------------------
# /api/auth/dev-login  — dev-only quick login (no password)
# ---------------------------------------------------------------------------

@router.post("/dev-login", response_model=SessionEstablishedResponse)
async def dev_login(request: Request, data: DevLoginRequest = DevLoginRequest()):
    """
    Generate an admin JWT token directly — FOR LOCAL DEVELOPMENT ONLY.
    Skips the landing-backend entirely.

    Only available when DEV_MODE=true AND request comes from localhost.
    """
    dev_mode = os.getenv("DEV_MODE", "false").lower() in ("true", "1", "yes")
    if not dev_mode:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Dev login 仅在 DEV_MODE=true 时可用",
        )
    # Restrict to localhost only
    client_host = request.client.host if request.client else ""
    if client_host not in ("127.0.0.1", "::1", "localhost"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Dev login 仅允许本地访问",
        )
    if data.email.strip().lower() != PRIMARY_ADMIN_EMAIL:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Dev login is restricted to the primary administrator",
        )

    settings = get_settings()

    now = utcnow()
    # Generate access token (30 days for dev convenience)
    access_payload = {
        "sub": "1",
        "email": PRIMARY_ADMIN_EMAIL,
        "plan_type": "enterprise",
        "is_admin": True,
        "has_active_license": True,
        "feature_denylist": [],
        "type": "access",
        "exp": now + timedelta(days=30),
    }
    access_token = jwt.encode(
        access_payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )

    # Generate refresh token
    refresh_payload = {
        "sub": "1",
        "email": PRIMARY_ADMIN_EMAIL,
        "plan_type": "enterprise",
        "expiry_date": None,
        "days_to_expiry": None,
        "has_active_license": True,
        "feature_denylist": [],
        "type": "refresh",
        "is_admin": True,
        "exp": now + timedelta(days=7),
    }
    refresh_token = jwt.encode(
        refresh_payload,
        settings.JWT_SECRET_KEY,
        algorithm=settings.JWT_ALGORITHM,
    )

    return _token_response_with_cookies(TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=30 * 24 * 3600,
    ))


@router.get("/session")
async def session_info(user: dict = Depends(get_current_user)):
    """Return the authenticated browser session user."""
    return user


@router.post("/logout")
async def logout():
    """Clear auth cookies."""
    return _clear_auth_cookies(JSONResponse(content={"success": True}))
