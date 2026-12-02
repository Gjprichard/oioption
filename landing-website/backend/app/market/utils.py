"""
市场聚合工具函数
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def isoformat_z(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def parse_float(value: object) -> Optional[float]:
    if value in (None, "", "null"):
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def normalize_underlying(raw: str) -> str:
    base = (raw or "").strip().upper()
    if not base:
        return base
    return base.split("-")[0].split("_")[0]


def normalize_option_type(raw: str) -> str:
    value = (raw or "").strip().upper()
    if value.startswith("C"):
        return "C"
    if value.startswith("P"):
        return "P"
    return value


def normalize_iv(raw: Optional[float]) -> Optional[float]:
    if raw is None:
        return None
    if raw > 3:
        return raw / 100.0
    return raw


def normalize_strike(raw: Optional[float]) -> Optional[float]:
    if raw is None:
        return None
    if float(raw).is_integer():
        return float(int(raw))
    return round(float(raw), 8)


def timestamp_ms_to_dt(value: object) -> datetime:
    parsed = parse_float(value)
    if parsed is None:
        return utcnow()
    return datetime.fromtimestamp(parsed / 1000.0, tz=timezone.utc)
