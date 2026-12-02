"""
联系表单相关的 Pydantic 模型
"""
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class ContactRequest(BaseModel):
    """联系表单提交请求"""
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    subject: str = Field(..., min_length=2, max_length=120)
    message: str = Field(..., min_length=10, max_length=2000)
    company: Optional[str] = Field(None, max_length=255)

