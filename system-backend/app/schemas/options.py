"""Pydantic schemas for option data endpoints."""

from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime


class OptionRecord(BaseModel):
    symbol: str
    underlying: str
    exchange: str
    option_type: str
    strike_price: float
    expiry_date: Optional[str] = None
    days_to_expiry: float = 0
    volume: float = 0
    price: float = 0
    price_usd: Optional[float] = None
    bid: float = 0
    ask: float = 0
    open_interest: float = 0
    underlying_price: float = 0
    implied_volatility: float = 0
    is_anomaly: bool = False
    volume_ratio: float = 1.0
    anomaly_score: float = 0.0
    last_trade_time: Optional[str] = None
    timestamp: Optional[str] = None


class OptionDataResponse(BaseModel):
    data: List[OptionRecord]
    count: int
    cached: bool = False


class OptionStatistics(BaseModel):
    total_records: int = 0
    recent_24h_records: int = 0
    anomaly_records: int = 0
    anomaly_detection_rate: float = 0
    high_volume_anomalies: int = 0
    total_volume_24h: float = 0
    avg_volume_24h: float = 0
    exchange_distribution: Dict[str, int] = {}
    symbol_distribution: Dict[str, Any] = {}
    option_type_distribution: Dict[str, Any] = {}
    data_freshness: str = "Unknown"
    risk_level: str = "Unknown"


class TableCounts(BaseModel):
    option_data: int = 0
    signal_event: int = 0
    reflexivity_analysis: int = 0
    net_position_result: int = 0
