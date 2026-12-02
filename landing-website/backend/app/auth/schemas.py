"""
认证相关的 Pydantic 模型
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


# ========== 请求模型 ==========

class UserRegister(BaseModel):
    """用户注册请求"""
    email: EmailStr
    name: str = Field(..., min_length=2, max_length=100)
    password: str = Field(..., min_length=8, max_length=50)
    phone: Optional[str] = None
    verification_code: str = Field(..., min_length=6, max_length=6, pattern=r"^\d{6}$")
    captcha_id: str = Field(..., min_length=16, max_length=100)
    captcha_answer: str = Field(..., min_length=4, max_length=12)


class RegisterVerificationRequest(BaseModel):
    email: EmailStr
    name: str = Field(..., min_length=2, max_length=100)
    captcha_id: str = Field(..., min_length=16, max_length=100)
    captcha_answer: str = Field(..., min_length=4, max_length=12)


class RegisterVerificationResponse(BaseModel):
    success: bool
    message: str
    expires_in: Optional[int] = None
    retry_after: Optional[int] = None


class UserLogin(BaseModel):
    """用户登录请求"""
    email: EmailStr
    password: str


class PasswordReset(BaseModel):
    """密码重置请求（发送邮件）"""
    email: EmailStr


class PasswordResetConfirm(BaseModel):
    """密码重置确认（设置新密码）"""
    token: str
    new_password: str = Field(..., min_length=8, max_length=50)


class PasswordChange(BaseModel):
    """密码修改请求"""
    old_password: str
    new_password: str = Field(..., min_length=8, max_length=50)


class TokenRefresh(BaseModel):
    """刷新令牌请求"""
    refresh_token: Optional[str] = None


# ========== 响应模型 ==========

class Token(BaseModel):
    """令牌响应"""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class SessionEstablishedResponse(BaseModel):
    """仅表示浏览器会话已建立，不返回原始 token。"""
    session_established: bool = True
    token_type: str = "bearer"
    expires_in: int


class UserInfo(BaseModel):
    """用户信息响应"""
    id: int
    email: str
    name: str
    phone: Optional[str]
    is_verified: bool
    created_at: datetime
    
    class Config:
        from_attributes = True


class LicenseInfo(BaseModel):
    """授权信息响应"""
    id: int
    plan_type: str
    billing_cycle: str
    start_date: datetime
    end_date: datetime
    is_active: bool
    days_remaining: int
    
    class Config:
        from_attributes = True


class UserWithLicense(BaseModel):
    """用户信息（含授权）响应"""
    user: UserInfo
    license: Optional[LicenseInfo]


class MessageResponse(BaseModel):
    """通用消息响应"""
    message: str
    success: bool = True


class SSOCodeRequest(BaseModel):
    """生成SSO授权码请求"""
    target_url: Optional[str] = None  # 可选的目标URL


class SSOCodeResponse(BaseModel):
    """SSO授权码响应"""
    code: str
    expires_in: int = 30  # 有效期秒数
    redirect_url: str  # 完整的跳转URL


class SSOExchangeRequest(BaseModel):
    """SSO授权码换取Token请求"""
    code: str


class SSOExchangeResponse(BaseModel):
    """SSO授权码换取Token响应"""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserInfo
