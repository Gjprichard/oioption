"""Pydantic schemas for signal endpoints."""

from pydantic import BaseModel
from typing import Optional, List, Any
from datetime import datetime


class SignalRecord(BaseModel):
    signal_id: str
    signal_type: str
    status: str
    underlying: str
    strike_price_range: Any = None
    abnormal_contracts: Any = None
    total_volume: float = 0
    total_oi: float = 0
    trigger_time: Optional[str] = None
    duration_minutes: int = 0
    trigger_count: int = 1
    confidence_score: float = 0
    meta_info: Any = None
    created_time: Optional[str] = None


class SignalListResponse(BaseModel):
    data: List[SignalRecord]
    count: int
