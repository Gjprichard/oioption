"""Pydantic schemas for net position endpoints."""

from pydantic import BaseModel
from typing import Optional, List, Any


class NetPositionRecord(BaseModel):
    analyzed_time: Optional[str] = None
    underlying: str
    exchange: str
    strike_price: float
    expiry_date: Optional[str] = None
    call_oi: float = 0
    put_oi: float = 0
    net_position: float = 0
    pcr_oi: float = 0
    pcr_volume: float = 0
    volume: float = 0
    label: str = ""
    meta_info: Any = None


class NetPositionListResponse(BaseModel):
    data: List[NetPositionRecord]
    count: int
    latest_timestamp: Optional[str] = None
