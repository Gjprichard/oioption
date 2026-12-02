"""Common Pydantic response models."""

from pydantic import BaseModel
from typing import Any, Optional, List


class PaginatedResponse(BaseModel):
    data: List[Any]
    total: int
    page: int = 1
    page_size: int = 50


class ErrorResponse(BaseModel):
    detail: str
    code: Optional[str] = None


class SuccessResponse(BaseModel):
    success: bool = True
    message: str = "OK"
