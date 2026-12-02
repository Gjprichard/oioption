"""
认证路由
"""
import json
import secrets
import hashlib
import hmac
import re
from datetime import datetime, timedelta
from typing import Optional, Union
from fastapi import APIRouter, Depends, HTTPException, status, Request, Response
from fastapi.responses import JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete, func

from app.database.connection import get_db
from app.database.models import (
    User,
    License,
    PasswordResetToken,
    SSOToken,
    PaymentEmailVerification,
    PaymentCaptchaChallenge,
)
from app.auth.jwt import (
    get_password_hash,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
    decode_token_by_type,
    get_current_user,
    get_current_active_license,
    apply_auth_cookies,
    clear_auth_cookies,
    access_token_expires_in,
    refresh_token_expires_in,
    refresh_token_from_request,
)
from app.auth.schemas import (
    UserRegister,
    RegisterVerificationRequest,
    RegisterVerificationResponse,
    UserLogin,
    PasswordChange,
    PasswordReset,
    PasswordResetConfirm,
    TokenRefresh,
    Token,
    UserInfo,
    LicenseInfo,
    UserWithLicense,
    MessageResponse,
    SessionEstablishedResponse,
    SSOCodeRequest,
    SSOCodeResponse,
    SSOExchangeRequest,
    SSOExchangeResponse
)
from app.email.sender import send_password_reset_email
from app.email.sender import send_email
from app.config import (
    settings,
    preferred_frontend_url,
    preferred_system_url,
    safe_system_redirect_url,
)
from app.i18n import SupportedLocale, get_request_locale, t
from app.security.rate_limiter import login_limiter
from app.security.api_limiter import limiter
from app.security.ip_filter import client_ip_from_request

# SSO Token 配置
SSO_TOKEN_EXPIRE_SECONDS = 30  # 30秒有效期
SESSION_ONLY_HEADER = "x-session-only"
REGISTRATION_VERIFICATION_PEPPER = "registration-email-verification-v1"
REGISTRATION_CAPTCHA_PEPPER = "payment-captcha-v1"


router = APIRouter(prefix="/auth", tags=["认证"])


def _get_client_ip(request: Request) -> str:
    """获取客户端真实IP"""
    return client_ip_from_request(
        request,
        trust_proxy_headers=settings.TRUST_PROXY_HEADERS,
        trusted_proxy_ranges=settings.TRUSTED_PROXY_RANGES,
    )


def _session_only_requested(request: Request) -> bool:
    return request.headers.get(SESSION_ONLY_HEADER, "").lower() in ("1", "true", "yes")


def _registration_hash(value: str, pepper: str) -> str:
    key = settings.JWT_SECRET_KEY.encode("utf-8")
    return hmac.new(key, f"{pepper}:{value}".encode("utf-8"), hashlib.sha256).hexdigest()


def _normalize_captcha_answer(value: str) -> str:
    return re.sub(r"\s+", "", value or "").lower()


def _registration_email_content(code: str, locale: SupportedLocale) -> tuple[str, str, str]:
    if locale == "zh":
        subject = "OIOption — 注册邮箱验证码"
        text = f"您的 OIOption 注册验证码是 {code}，10 分钟内有效。如非本人操作，请忽略此邮件。"
        title, body, notice = "注册邮箱验证码", "请输入此验证码完成注册。验证码 10 分钟内有效。", "如非本人操作，请忽略此邮件。"
    else:
        subject = "OIOption — Registration verification code"
        text = f"Your OIOption registration code is {code}. It expires in 10 minutes. If this was not you, ignore this email."
        title, body, notice = "Registration verification code", "Enter this code to complete registration. It expires in 10 minutes.", "If you did not request this, you can safely ignore this email."
    html = f"""<html><body style='font-family:Arial,sans-serif;background:#0b1220;color:#e5e7eb;padding:24px;'><div style='max-width:560px;margin:0 auto;background:#111827;border:1px solid #243044;border-radius:8px;padding:28px;'><h2 style='color:#fff'>{title}</h2><p style='color:#cbd5e1'>{body}</p><div style='font-size:32px;letter-spacing:8px;font-weight:700;color:#38bdf8;background:#0f172a;border:1px solid #334155;border-radius:6px;padding:16px;text-align:center;margin:20px 0'>{code}</div><p style='font-size:13px;color:#94a3b8'>{notice}</p></div></body></html>"""
    return subject, html, text


def _token_payload(token: Token) -> dict:
    return {
        "access_token": token.access_token,
        "refresh_token": token.refresh_token,
        "token_type": token.token_type,
        "expires_in": token.expires_in,
    }


async def _get_active_license_for_user(db: AsyncSession, user_id: int) -> Optional[License]:
    result = await db.execute(
        select(License)
        .where(License.user_id == user_id)
        .where(License.is_active == True)
        .where(License.start_date <= datetime.utcnow())
        .where(License.end_date > datetime.utcnow())
        .order_by(License.end_date.desc())
    )
    return result.scalars().first()


def _license_claims(user: User, license: Optional[License]) -> dict:
    has_active_license = license is not None
    expiry_date = license.end_date.isoformat() if license else None
    days_to_expiry = (license.end_date - datetime.utcnow()).days if license else 0
    try:
        feature_denylist = json.loads(user.feature_denylist_json or "[]")
    except (TypeError, ValueError):
        feature_denylist = []
    if not isinstance(feature_denylist, list):
        feature_denylist = []
    feature_denylist = [str(item) for item in feature_denylist if isinstance(item, str)]
    return {
        "sub": str(user.id),
        "email": user.email,
        "plan_type": license.plan_type if license else "basic",
        "has_active_license": has_active_license,
        "expiry_date": expiry_date,
        "days_to_expiry": days_to_expiry,
        "feature_denylist": feature_denylist,
    }


def _ensure_api_license(user: User, license: Optional[License], locale: SupportedLocale) -> None:
    if user.is_admin:
        return
    if not license:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=t(locale, "auth.license_expired"),
        )


def _session_payload(expires_in: int) -> dict:
    return {
        "session_established": True,
        "token_type": "bearer",
        "expires_in": expires_in,
    }


def _token_response_with_cookies(
    request: Request,
    token: Token,
    *,
    refresh_expires_in: int,
) -> JSONResponse:
    payload = _session_payload(token.expires_in) if _session_only_requested(request) else _token_payload(token)
    response = JSONResponse(content=payload)
    return apply_auth_cookies(
        response,
        token.access_token,
        token.refresh_token,
        access_max_age=token.expires_in,
        refresh_max_age=refresh_expires_in,
    )


@router.post("/register/verification/send", response_model=RegisterVerificationResponse)
@limiter.limit("3/minute")
async def send_registration_verification(
    request: Request,
    data: RegisterVerificationRequest,
    db: AsyncSession = Depends(get_db),
):
    locale = get_request_locale(request)
    email = str(data.email).strip().lower()
    now = datetime.utcnow()
    captcha_result = await db.execute(select(PaymentCaptchaChallenge).where(
        PaymentCaptchaChallenge.captcha_id == data.captcha_id,
        PaymentCaptchaChallenge.client_ip == _get_client_ip(request),
        PaymentCaptchaChallenge.expires_at > now,
        PaymentCaptchaChallenge.consumed_at.is_(None),
    ))
    captcha = captcha_result.scalars().first()
    if not captcha or not hmac.compare_digest(
        captcha.answer_hash,
        _registration_hash(_normalize_captcha_answer(data.captcha_answer), REGISTRATION_CAPTCHA_PEPPER),
    ):
        raise HTTPException(status_code=400, detail=t(locale, "auth.registration_captcha_invalid"))
    captcha.consumed_at = now
    recent_cutoff = now - timedelta(seconds=max(getattr(settings, "PAYMENT_EMAIL_CODE_COOLDOWN_SECONDS", 60), 10))
    hour_cutoff = now - timedelta(hours=1)

    recent = await db.execute(select(func.count(PaymentEmailVerification.id)).where(
        func.lower(PaymentEmailVerification.email) == email,
        PaymentEmailVerification.purpose == "registration",
        PaymentEmailVerification.sent_at >= recent_cutoff,
    ))
    if (recent.scalar() or 0) > 0:
        raise HTTPException(status_code=429, detail=t(locale, "auth.registration_verification_cooldown"))
    email_count = await db.execute(select(func.count(PaymentEmailVerification.id)).where(
        func.lower(PaymentEmailVerification.email) == email,
        PaymentEmailVerification.purpose == "registration",
        PaymentEmailVerification.sent_at >= hour_cutoff,
    ))
    if (email_count.scalar() or 0) >= 3:
        raise HTTPException(status_code=429, detail=t(locale, "auth.registration_verification_limited"))
    client_ip = _get_client_ip(request)
    ip_count = await db.execute(select(func.count(PaymentEmailVerification.id)).where(
        PaymentEmailVerification.client_ip == client_ip,
        PaymentEmailVerification.purpose == "registration",
        PaymentEmailVerification.sent_at >= hour_cutoff,
    ))
    if (ip_count.scalar() or 0) >= 10:
        raise HTTPException(status_code=429, detail=t(locale, "auth.registration_verification_limited"))

    code = f"{secrets.randbelow(1_000_000):06d}"
    ttl = max(getattr(settings, "PAYMENT_EMAIL_CODE_TTL_MINUTES", 10), 1)
    record = PaymentEmailVerification(
        email=email,
        code_hash=_registration_hash(code, REGISTRATION_VERIFICATION_PEPPER),
        purpose="registration",
        client_ip=client_ip,
        sent_at=now,
        expires_at=now + timedelta(minutes=ttl),
    )
    db.add(record)
    await db.commit()
    subject, html, text = _registration_email_content(code, locale)
    if not await send_email(email, subject, html, text):
        record.expires_at = datetime.utcnow()
        await db.commit()
        raise HTTPException(status_code=503, detail=t(locale, "auth.registration_verification_failed"))
    return RegisterVerificationResponse(success=True, message=t(locale, "auth.registration_verification_sent"), expires_in=ttl * 60, retry_after=getattr(settings, "PAYMENT_EMAIL_CODE_COOLDOWN_SECONDS", 60))


@router.post("/register", response_model=MessageResponse)
@limiter.limit("5/minute")
async def register(
    request: Request,
    data: UserRegister,
    locale: SupportedLocale = Depends(get_request_locale),
    db: AsyncSession = Depends(get_db)
):
    """Create a free community account and its baseline entitlement."""
    # 检查邮箱是否已存在
    result = await db.execute(select(User).where(User.email == data.email))
    if result.scalar_one_or_none():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t(locale, "auth.email_registered")
        )

    captcha = await db.execute(select(PaymentCaptchaChallenge).where(
        PaymentCaptchaChallenge.captcha_id == data.captcha_id,
        PaymentCaptchaChallenge.client_ip == _get_client_ip(request),
        PaymentCaptchaChallenge.expires_at > datetime.utcnow(),
        PaymentCaptchaChallenge.consumed_at.is_(None),
    ))
    challenge = captcha.scalars().first()
    if not challenge or not hmac.compare_digest(
        challenge.answer_hash,
        _registration_hash(_normalize_captcha_answer(data.captcha_answer), REGISTRATION_CAPTCHA_PEPPER),
    ):
        raise HTTPException(status_code=400, detail=t(locale, "auth.registration_captcha_invalid"))
    challenge.consumed_at = datetime.utcnow()

    verification = await db.execute(select(PaymentEmailVerification).where(
        func.lower(PaymentEmailVerification.email) == str(data.email).strip().lower(),
        PaymentEmailVerification.purpose == "registration",
        PaymentEmailVerification.verified_at.is_(None),
        PaymentEmailVerification.expires_at > datetime.utcnow(),
    ).order_by(PaymentEmailVerification.sent_at.desc(), PaymentEmailVerification.id.desc()))
    verification_record = verification.scalars().first()
    if not verification_record or verification_record.attempts >= 5:
        raise HTTPException(status_code=400, detail=t(locale, "auth.registration_verification_invalid"))
    verification_record.attempts += 1
    if not hmac.compare_digest(verification_record.code_hash, _registration_hash(data.verification_code, REGISTRATION_VERIFICATION_PEPPER)):
        await db.commit()
        raise HTTPException(status_code=400, detail=t(locale, "auth.registration_verification_invalid"))
    verification_record.verified_at = datetime.utcnow()
    
    # 创建用户
    user = User(
        email=data.email,
        name=data.name,
        phone=data.phone,
        password_hash=get_password_hash(data.password),
        is_active=True,
        is_verified=True,
        # Free accounts are research-only. The private execution and
        # configuration surfaces remain disabled at the backend boundary.
        feature_denylist_json='["quant-trading", "configuration"]',
    )

    db.add(user)
    await db.flush()

    # Keep the existing license gate as the single authorization contract.
    # Free accounts receive research access but never quant execution access.
    now = datetime.utcnow()
    db.add(License(
        user_id=user.id,
        plan_type="free",
        billing_cycle="permanent",
        start_date=now,
        end_date=datetime(2099, 12, 31),
        is_active=True,
    ))
    await db.commit()
    
    return MessageResponse(message=t(locale, "auth.register_success"))


@router.post("/login", response_model=Union[Token, SessionEstablishedResponse])
@limiter.limit("10/minute")
async def login(
    request: Request,
    response: Response,
    data: UserLogin,
    db: AsyncSession = Depends(get_db)
):
    """用户登录（含暴力破解防护）"""
    client_ip = _get_client_ip(request)
    locale = get_request_locale(request)
    
    # 检查速率限制
    allowed, error_msg, retry_after = login_limiter.check_rate_limit(client_ip, data.email)
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=error_msg or t(locale, "common.rate_limited"),
            headers={"Retry-After": str(retry_after)} if retry_after else None
        )
    
    # 查找用户
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()
    
    if not user or not verify_password(data.password, user.password_hash):
        # 记录失败尝试
        remaining, is_locked = login_limiter.record_failure(client_ip, data.email)
        
        if is_locked:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=t(locale, "auth.login_locked"),
                headers={"Retry-After": "900"}
            )
        
        detail = t(locale, "auth.invalid_credentials")
        if remaining > 0:
            detail = t(locale, "auth.invalid_credentials_remaining", remaining=remaining)
        
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=detail
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=t(locale, "auth.account_disabled")
        )

    if not user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=t(locale, "auth.registration_verification_required")
        )
    
    # 登录成功，清除失败记录
    login_limiter.record_success(client_ip, data.email)
    
    # 更新最后登录时间
    user.last_login = datetime.utcnow()
    await db.commit()
    
    license = await _get_active_license_for_user(db, user.id)
    
    # 生成令牌（管理员使用超长有效期）
    token_data = _license_claims(user, license)
    is_admin = user.is_admin
    access_token = create_access_token(token_data, is_admin=is_admin)
    refresh_token = create_refresh_token(token_data, is_admin=is_admin)
    
    expires_in = access_token_expires_in(is_admin)
    refresh_expires_in = refresh_token_expires_in(is_admin)
    token = Token(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=expires_in
    )
    return _token_response_with_cookies(request, token, refresh_expires_in=refresh_expires_in)


@router.post("/refresh", response_model=Union[Token, SessionEstablishedResponse])
async def refresh_token(
    request: Request,
    data: Optional[TokenRefresh] = None,
    db: AsyncSession = Depends(get_db)
):
    """刷新访问令牌"""
    locale = get_request_locale(request)
    refresh_token_value = (data.refresh_token if data else None) or refresh_token_from_request(request)
    payload = decode_token_by_type(refresh_token_value or "", "refresh")

    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=t(locale, "auth.invalid_refresh_token")
        )
    
    user_id_str = payload.get("sub")
    try:
        user_id = int(user_id_str)
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=t(locale, "auth.invalid_refresh_token")
        )
    
    # 验证用户存在
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=t(locale, "auth.user_missing_or_disabled")
        )
    
    license = await _get_active_license_for_user(db, user.id)

    # 生成新令牌（管理员使用超长有效期）
    token_data = _license_claims(user, license)
    is_admin = user.is_admin
    access_token = create_access_token(token_data, is_admin=is_admin)
    refresh_token = create_refresh_token(token_data, is_admin=is_admin)
    
    expires_in = access_token_expires_in(is_admin)
    refresh_expires_in = refresh_token_expires_in(is_admin)
    token = Token(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=expires_in
    )
    return _token_response_with_cookies(request, token, refresh_expires_in=refresh_expires_in)


@router.get("/me", response_model=UserWithLicense)
async def get_me(
    user: User = Depends(get_current_user),
    license: Optional[License] = Depends(get_current_active_license)
):
    """获取当前用户信息"""
    user_info = UserInfo.model_validate(user)
    
    license_info = None
    if license:
        days_remaining = (license.end_date - datetime.utcnow()).days
        license_info = LicenseInfo(
            id=license.id,
            plan_type=license.plan_type,
            billing_cycle=license.billing_cycle,
            start_date=license.start_date,
            end_date=license.end_date,
            is_active=license.is_active,
            days_remaining=max(0, days_remaining)
        )
    
    return UserWithLicense(user=user_info, license=license_info)


@router.post("/logout", response_model=MessageResponse)
async def logout(
    locale: SupportedLocale = Depends(get_request_locale),
):
    response = JSONResponse(content={"message": t(locale, "auth.logout_success"), "success": True})
    return clear_auth_cookies(response)


@router.post("/change-password", response_model=MessageResponse)
async def change_password(
    data: PasswordChange,
    user: User = Depends(get_current_user),
    locale: SupportedLocale = Depends(get_request_locale),
    db: AsyncSession = Depends(get_db)
):
    """修改密码"""
    if not verify_password(data.old_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t(locale, "auth.old_password_incorrect")
        )
    
    user.password_hash = get_password_hash(data.new_password)
    await db.commit()
    
    return MessageResponse(message=t(locale, "auth.password_changed"))


@router.get("/verify-access")
async def verify_system_access(
    request: Request,
    user: User = Depends(get_current_user),
    locale: SupportedLocale = Depends(get_request_locale),
    license: Optional[License] = Depends(get_current_active_license)
):
    """验证系统访问权限（用于跳转到OIOption系统前的验证）"""
    if not license:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=t(locale, "auth.license_expired"),
            headers={"X-Redirect": f"{preferred_frontend_url(request)}/pricing?error=license_expired"}
        )
    
    return {
        "allowed": True,
        "plan_type": license.plan_type,
        "expires_at": license.end_date.isoformat(),
        "system_url": preferred_system_url(request)
    }


@router.post("/forgot-password", response_model=MessageResponse)
@limiter.limit("3/minute")
async def forgot_password(
    request: Request,
    response: Response,
    data: PasswordReset,
    db: AsyncSession = Depends(get_db)
):
    """发送密码重置邮件（限制3次/分钟防止邮件轰炸）"""
    locale = get_request_locale(request)
    # 查找用户
    result = await db.execute(select(User).where(User.email == data.email))
    user = result.scalar_one_or_none()
    
    # 无论用户是否存在，都返回相同的消息（防止邮箱枚举攻击）
    if not user:
        return MessageResponse(message=t(locale, "auth.password_reset_sent"))
    
    # 生成重置令牌
    token = secrets.token_urlsafe(32)
    expire_minutes = 30
    expires_at = datetime.utcnow() + timedelta(minutes=expire_minutes)
    
    # 保存令牌到数据库
    reset_token = PasswordResetToken(
        user_id=user.id,
        token=token,
        expires_at=expires_at
    )
    db.add(reset_token)
    await db.commit()
    
    # 构建重置链接
    reset_url = f"{preferred_frontend_url(request)}/reset-password?token={token}"
    
    # 发送邮件
    email_sent = await send_password_reset_email(
        to_email=user.email,
        reset_url=reset_url,
        expire_minutes=expire_minutes,
        locale=locale,
    )
    
    if not email_sent:
        print(f"[WARN] 密码重置邮件发送失败: {user.email}")
    
    return MessageResponse(message=t(locale, "auth.password_reset_sent"))


@router.post("/reset-password", response_model=MessageResponse)
@limiter.limit("5/minute")
async def reset_password(
    request: Request,
    response: Response,
    data: PasswordResetConfirm,
    db: AsyncSession = Depends(get_db)
):
    """使用令牌重置密码（事务安全）"""
    locale = get_request_locale(request)
    # 使用 FOR UPDATE 锁定令牌记录，防止并发重复使用
    result = await db.execute(
        select(PasswordResetToken)
        .where(
            PasswordResetToken.token == data.token,
            PasswordResetToken.used == False,
            PasswordResetToken.expires_at > datetime.utcnow()
        )
        .with_for_update()  # 行级锁
    )
    reset_token = result.scalar_one_or_none()
    
    if not reset_token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t(locale, "auth.reset_link_invalid")
        )
    
    # 立即标记令牌为已使用（先标记，后更新密码，确保原子性）
    reset_token.used = True
    await db.flush()  # 立即写入但不提交
    
    # 获取用户
    result = await db.execute(select(User).where(User.id == reset_token.user_id))
    user = result.scalar_one_or_none()
    
    if not user:
        # 回滚令牌状态
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t(locale, "auth.user_not_found")
        )
    
    # 更新密码
    user.password_hash = get_password_hash(data.new_password)
    
    # 提交事务
    await db.commit()
    
    return MessageResponse(message=t(locale, "auth.password_reset_success"))


@router.post("/generate-sso-code", response_model=SSOCodeResponse)
async def generate_sso_code(
    request: Request,
    data: SSOCodeRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """
    生成一次性SSO授权码
    
    用于安全地跳转到主系统，避免在URL中暴露JWT Token。
    授权码有效期30秒，只能使用一次。
    """
    locale = get_request_locale(request)
    license = await _get_active_license_for_user(db, user.id)
    _ensure_api_license(user, license, locale)

    # 清理该用户的过期授权码
    await db.execute(
        delete(SSOToken).where(
            SSOToken.user_id == user.id,
            SSOToken.expires_at < datetime.utcnow()
        )
    )
    
    # 生成新的授权码
    code = secrets.token_urlsafe(32)
    expires_at = datetime.utcnow() + timedelta(seconds=SSO_TOKEN_EXPIRE_SECONDS)
    
    sso_token = SSOToken(
        user_id=user.id,
        code=code,
        expires_at=expires_at
    )
    db.add(sso_token)
    await db.commit()
    
    # 构建跳转URL
    target_url = safe_system_redirect_url(data.target_url, request)
    redirect_url = f"{target_url}?sso_code={code}"
    
    return SSOCodeResponse(
        code=code,
        expires_in=SSO_TOKEN_EXPIRE_SECONDS,
        redirect_url=redirect_url
    )


@router.post("/exchange-sso-code", response_model=Union[SSOExchangeResponse, SessionEstablishedResponse])
@limiter.limit("10/minute")
async def exchange_sso_code(
    request: Request,
    response: Response,
    data: SSOExchangeRequest,
    db: AsyncSession = Depends(get_db)
):
    """
    使用SSO授权码换取访问令牌
    
    授权码只能使用一次，使用后立即删除。
    主系统接收到sso_code后调用此接口获取用户Token。
    """
    # 查找并锁定授权码
    result = await db.execute(
        select(SSOToken)
        .where(
            SSOToken.code == data.code,
            SSOToken.used == False,
            SSOToken.expires_at > datetime.utcnow()
        )
        .with_for_update()
    )
    sso_token = result.scalar_one_or_none()
    
    if not sso_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="授权码无效或已过期"
        )
    
    # 立即标记为已使用
    sso_token.used = True
    await db.flush()
    
    # 获取用户
    result = await db.execute(select(User).where(User.id == sso_token.user_id))
    user = result.scalar_one_or_none()
    
    if not user or not user.is_active:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="用户不存在或已被禁用"
        )
    
    # 删除已使用的授权码
    await db.delete(sso_token)
    await db.commit()
    
    locale = get_request_locale(request)
    license = await _get_active_license_for_user(db, user.id)
    _ensure_api_license(user, license, locale)

    # 生成新的JWT Token（管理员使用超长有效期）
    token_data = _license_claims(user, license)
    is_admin = user.is_admin
    access_token = create_access_token(token_data, is_admin=is_admin)
    refresh_token = create_refresh_token(token_data, is_admin=is_admin)
    
    # 更新最后登录时间
    user.last_login = datetime.utcnow()
    await db.commit()
    
    user_info = UserInfo.model_validate(user)
    
    expires_in = access_token_expires_in(is_admin)
    refresh_expires_in = refresh_token_expires_in(is_admin)

    if _session_only_requested(request):
        token = Token(
            access_token=access_token,
            refresh_token=refresh_token,
            expires_in=expires_in,
        )
        return _token_response_with_cookies(request, token, refresh_expires_in=refresh_expires_in)

    return SSOExchangeResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=expires_in,
        user=user_info
    )
