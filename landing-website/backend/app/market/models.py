"""
内部市场聚合模型
"""
from dataclasses import dataclass
from datetime import datetime
from typing import Optional


@dataclass
class VenueQuote:
    venue: str
    underlying: str
    expiry: str
    strike: float
    option_type: str
    inst_id: str
    underlying_price_usd: Optional[float]
    contract_multiplier: Optional[float]
    bid_usd: Optional[float]
    ask_usd: Optional[float]
    mark_usd: Optional[float]
    last_usd: Optional[float]
    iv: Optional[float]
    delta: Optional[float]
    gamma: Optional[float]
    theta: Optional[float]
    vega: Optional[float]
    open_interest_usd: Optional[float]
    volume_24h_usd: Optional[float]
    updated_at: datetime

    @property
    def key(self) -> str:
        strike_str = str(int(self.strike)) if float(self.strike).is_integer() else f"{self.strike:.8f}".rstrip("0").rstrip(".")
        return f"{self.underlying}|{self.expiry}|{strike_str}|{self.option_type}"
