"""
Data service layer - wraps UnifiedDataManager for FastAPI.

Converts pandas DataFrames to JSON-serializable dicts and handles
datetime serialization.
"""

import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional

import pandas as pd

from app.services.cache_service import cached, cache_get, cache_set
from app.utils.utcnow import utcnow

logger = logging.getLogger(__name__)


def _serialize_datetime(obj: Any) -> Any:
    """Convert datetime objects to ISO strings for JSON serialization."""
    if isinstance(obj, (datetime, pd.Timestamp)):
        return obj.isoformat()
    return obj


def _serialize_row(row: dict) -> dict:
    """Serialize a single row dict, converting datetimes."""
    return {k: _serialize_datetime(v) for k, v in row.items()}


def _sanitize_value(v: Any) -> Any:
    """Sanitize a value for JSON serialization (handle NaN, Inf, etc.)."""
    if isinstance(v, float):
        if pd.isna(v) or v != v:  # NaN check
            return None
        if v == float('inf') or v == float('-inf'):
            return None
    if isinstance(v, (datetime, pd.Timestamp)):
        return v.isoformat()
    return v


def _serialize_row_safe(row: dict) -> dict:
    """Serialize a single row dict, converting datetimes and handling NaN."""
    return {k: _sanitize_value(v) for k, v in row.items()}


def _normalize_price_to_usd(row: dict) -> Optional[float]:
    """Normalize option price to USD for cross-exchange comparison.

    OKX and Deribit quote option prices in BTC (e.g. 0.005 BTC).
    Binance quotes in USDT.  This converts all prices to USD using
    the underlying_price field.
    """
    try:
        exchange = str(row.get('exchange', '')).lower()
        price = float(row.get('price', 0) or 0)
        underlying_price = float(row.get('underlying_price', 0) or 0)
        if price <= 0:
            return None
        if exchange in ('okx', 'deribit'):
            if price < 1 and underlying_price > 100:
                return round(price * underlying_price, 4)
            elif price < 1:
                # underlying_price 无效，无法换算，不返回错误值
                return None
        return round(price, 4)
    except (TypeError, ValueError):
        return None


def _normalize_option_type_series(series: pd.Series) -> pd.Series:
    """Normalize option type values across exchanges to ``call`` / ``put``.

    OKX snapshots may store ``optType`` as ``C`` / ``P`` while other
    sources already use ``call`` / ``put``. Downstream stats should treat
    them as the same semantic type.
    """
    normalized = series.fillna("").astype(str).str.strip().str.lower()
    return normalized.replace({
        "c": "call",
        "p": "put",
        "call_option": "call",
        "put_option": "put",
    })


def df_to_records(df: pd.DataFrame, limit: int = 15000) -> List[dict]:
    """Convert a DataFrame to a list of JSON-safe dicts.
    
    Applies deduplication to ensure each unique option contract
    (symbol + exchange + strike_price + expiry_date) keeps only
    the most recent snapshot, preventing duplicates from inflating
    the result set and crowding out data from other exchanges.

    Adds ``price_usd`` – a normalised USD price for cross-exchange
    comparison (OKX/Deribit BTC-quoted prices are multiplied by
    underlying_price).
    """
    if df is None or df.empty:
        return []
    
    # Deduplicate: keep only the latest record per unique option contract
    dedup_cols = ['symbol', 'exchange', 'strike_price', 'expiry_date']
    existing_dedup_cols = [c for c in dedup_cols if c in df.columns]
    if existing_dedup_cols:
        # Sort by timestamp DESC so .drop_duplicates(keep='first') keeps the latest
        if 'timestamp' in df.columns:
            df = df.sort_values('timestamp', ascending=False)
        df = df.drop_duplicates(subset=existing_dedup_cols, keep='first')
    
    if len(df) > limit:
        df = df.head(limit)
    records = df.to_dict(orient="records")
    safe_records = [_serialize_row_safe(r) for r in records]

    for rec in safe_records:
        rec['price_usd'] = _normalize_price_to_usd(rec)

    return safe_records


# ---------------------------------------------------------------------------
# High-level service functions (called by routers)
# ---------------------------------------------------------------------------

def get_recent_option_data(dm, days: int = 1) -> List[dict]:
    """Fetch recent option data via UnifiedDataManager."""
    try:
        df = dm.get_recent_data(days=days)
        return df_to_records(df)
    except Exception as e:
        logger.error(f"get_recent_option_data failed: {e}")
        return []


def get_option_statistics(dm) -> dict:
    """Compute option statistics from recent data (cached 60s)."""
    # Check cache first
    cached_result = cache_get("option_statistics")
    if cached_result is not None:
        return cached_result

    try:
        # Try legacy methods first
        try:
            return dm.get_enhanced_statistics()
        except AttributeError:
            pass
        try:
            return dm.get_data_statistics()
        except AttributeError:
            pass

        # Compute statistics from raw data (3-day window for broader exchange coverage)
        df = dm.get_recent_data(days=3)
        if df is None or df.empty:
            return {
                "anomaly_records": 0,
                "anomaly_detection_rate": 0,
                "total_volume_24h": 0,
                "risk_level": "Low",
                "data_freshness": "无数据",
                "exchange_distribution": {},
                "total_records": 0,
                "avg_iv": 0,
                "total_oi": 0,
                "call_oi": 0,
                "put_oi": 0,
                "pcr": 0,
            }

        total = len(df)
        anomaly_col = "is_anomaly" if "is_anomaly" in df.columns else None
        if anomaly_col:
            df[anomaly_col] = df[anomaly_col].fillna(False).astype(bool)
            anomaly_count = int(df[anomaly_col].sum())
            # Fallback: if still 0 and anomaly_score column exists, derive from score
            if anomaly_count == 0 and "anomaly_score" in df.columns:
                anomaly_count = int((df["anomaly_score"].fillna(0) > 1.5).sum())
        else:
            anomaly_count = 0
        anomaly_rate = round(anomaly_count / total * 100, 2) if total > 0 else 0

        # Volume
        vol_col = "volume" if "volume" in df.columns else None
        total_volume = float(df[vol_col].sum()) if vol_col else 0

        # Open interest
        oi_col = "open_interest" if "open_interest" in df.columns else None
        total_oi = float(df[oi_col].sum()) if oi_col else 0

        # Call/Put OI
        type_col = "option_type" if "option_type" in df.columns else None
        call_oi = 0
        put_oi = 0
        if type_col and oi_col:
            normalized_type = _normalize_option_type_series(df[type_col])
            call_mask = normalized_type == "call"
            put_mask = normalized_type == "put"
            call_oi = float(df.loc[call_mask, oi_col].sum())
            put_oi = float(df.loc[put_mask, oi_col].sum())

        pcr = round(min(put_oi / call_oi, 10.0), 4) if call_oi > 0 else 0

        # IV
        iv_col = "implied_volatility" if "implied_volatility" in df.columns else None
        avg_iv = round(float(df[iv_col].mean()), 4) if iv_col and not df[iv_col].isna().all() else 0

        # Risk level
        if anomaly_rate > 30 or pcr > 1.5:
            risk_level = "High"
        elif anomaly_rate > 15 or pcr > 1.2:
            risk_level = "Medium"
        else:
            risk_level = "Low"

        # Exchange distribution
        exch_col = "exchange" if "exchange" in df.columns else None
        exchange_dist = {}
        if exch_col:
            exchange_dist = df[exch_col].value_counts().to_dict()
            exchange_dist = {str(k): int(v) for k, v in exchange_dist.items()}

        # Data freshness — prefer created_at (always UTC)
        ts_col = None
        for col in ["created_at", "timestamp", "last_trade_time"]:
            if col in df.columns:
                ts_col = col
                break
        if ts_col:
            try:
                latest = pd.to_datetime(df[ts_col]).max()
                latest_dt = latest.to_pydatetime()
                
                # Force naive UTC interpretation
                if latest_dt.tzinfo is not None:
                    latest_dt = latest_dt.replace(tzinfo=None)
                
                latest_utc = latest_dt.replace(tzinfo=timezone.utc)
                now_utc = datetime.utcnow().replace(tzinfo=timezone.utc)
                
                delta = now_utc - latest_utc
                mins = max(0, int(delta.total_seconds() / 60))
                if mins < 5:
                    freshness = "实时"
                elif mins < 60:
                    freshness = f"{mins}分钟前"
                else:
                    freshness = f"{mins // 60}小时前"
            except Exception:
                freshness = "未知"
        else:
            freshness = "未知"

        result = {
            "anomaly_records": anomaly_count,
            "anomaly_detection_rate": anomaly_rate,
            "total_volume_24h": total_volume,
            "risk_level": risk_level,
            "data_freshness": freshness,
            "exchange_distribution": exchange_dist,
            "total_records": total,
            "avg_iv": avg_iv,
            "total_oi": total_oi,
            "call_oi": call_oi,
            "put_oi": put_oi,
            "pcr": pcr,
        }
        cache_set("option_statistics", result, ttl=60)
        return result
    except Exception as e:
        logger.error(f"get_option_statistics failed: {e}")
        return {
            "anomaly_records": 0,
            "anomaly_detection_rate": 0,
            "total_volume_24h": 0,
            "risk_level": "Unknown",
            "data_freshness": "Error",
            "exchange_distribution": {},
            "total_records": 0,
            "avg_iv": 0,
            "total_oi": 0,
            "call_oi": 0,
            "put_oi": 0,
            "pcr": 0,
        }


def get_exchange_status(dm) -> List[dict]:
    """Get per-exchange connection status with data counts and freshness (cached 60s)."""
    EXCHANGES = ["Deribit", "OKX", "Binance"]
    EXCHANGE_ALIASES = {
        "Deribit": ["deribit"],
        "OKX": ["okx", "okex"],
        "Binance": ["binance"],
    }

    cached_result = cache_get("exchange_status")
    if cached_result is not None:
        return cached_result

    try:
        df = dm.get_recent_data(days=3)
        results = []
        for exchange in EXCHANGES:
            if df is None or df.empty:
                results.append({
                    "exchange": exchange,
                    "status": "no_data",
                    "record_count": 0,
                    "last_update": None,
                    "freshness_minutes": None,
                    "freshness_label": "无数据",
                    "call_count": 0,
                    "put_count": 0,
                    "underlyings": [],
                    "total_volume": 0,
                    "total_oi": 0,
                })
                continue

            exch_col = "exchange" if "exchange" in df.columns else None
            if not exch_col:
                results.append({
                    "exchange": exchange,
                    "status": "error",
                    "record_count": 0,
                    "last_update": None,
                    "freshness_minutes": None,
                    "freshness_label": "字段缺失",
                    "call_count": 0,
                    "put_count": 0,
                    "underlyings": [],
                    "total_volume": 0,
                    "total_oi": 0,
                })
                continue

            ex_series = df[exch_col].astype(str).str.lower()
            aliases = EXCHANGE_ALIASES.get(exchange, [exchange.lower()])
            ex_mask = ex_series.apply(lambda v: any(alias in v for alias in aliases))
            ex_data = df[ex_mask]
            count = len(ex_data)

            if count == 0:
                results.append({
                    "exchange": exchange,
                    "status": "no_data",
                    "record_count": 0,
                    "last_update": None,
                    "freshness_minutes": None,
                    "freshness_label": "无匹配数据",
                    "call_count": 0,
                    "put_count": 0,
                    "underlyings": [],
                    "total_volume": 0,
                    "total_oi": 0,
                })
                continue

            # Compute freshness — prefer created_at (always UTC)
            ts_col = None
            for col in ["created_at", "timestamp", "last_trade_time"]:
                if col in ex_data.columns:
                    ts_col = col
                    break

            freshness_minutes = None
            freshness_label = "未知"
            last_update = None
            if ts_col:
                try:
                    latest = pd.to_datetime(ex_data[ts_col]).max()
                    latest_dt = latest.to_pydatetime()
                    
                    # Force naive UTC interpretation:
                    # 1. Strip any timezone info (if present)
                    # 2. Assume the timestamp is UTC
                    if latest_dt.tzinfo is not None:
                        latest_dt = latest_dt.replace(tzinfo=None)
                    
                    # Now assume it's UTC
                    latest_utc = latest_dt.replace(tzinfo=timezone.utc)
                    
                    # Format as ISO string with Z suffix
                    last_update = latest_utc.isoformat().replace('+00:00', 'Z')
                    
                    # Compare with current UTC time
                    now_utc = datetime.utcnow().replace(tzinfo=timezone.utc)
                    delta = now_utc - latest_utc
                    
                    freshness_minutes = max(0, int(delta.total_seconds() / 60))
                    
                    # DEBUG PRINT
                    print(f"[DEBUG] {exchange}: latest_db={latest} => latest_utc={latest_utc}, now_utc={now_utc}, delta={delta}, mins={freshness_minutes}")
                    
                    if freshness_minutes <= 5:
                        freshness_label = "实时"
                    elif freshness_minutes <= 30:
                        freshness_label = f"{freshness_minutes}分钟前"
                    elif freshness_minutes <= 60:
                        freshness_label = f"{freshness_minutes}分钟前"
                    else:
                        freshness_label = f"{freshness_minutes // 60}小时前"
                except Exception:
                    pass

            # Determine status
            if freshness_minutes is not None:
                if freshness_minutes <= 5:
                    status = "connected"
                elif freshness_minutes <= 30:
                    status = "connected"
                elif freshness_minutes <= 120:
                    status = "stale"
                else:
                    status = "stale"
            else:
                status = "connected" if count > 0 else "no_data"

            # Call/Put counts
            type_col = "option_type" if "option_type" in ex_data.columns else None
            if type_col:
                normalized_type = _normalize_option_type_series(ex_data[type_col])
                call_count = int((normalized_type == "call").sum())
                put_count = int((normalized_type == "put").sum())
            else:
                call_count = 0
                put_count = 0

            # Underlyings
            underlying_col = "underlying" if "underlying" in ex_data.columns else None
            underlyings = sorted(ex_data[underlying_col].unique().tolist()) if underlying_col else []

            # Volume & OI
            vol_col = "volume" if "volume" in ex_data.columns else None
            oi_col = "open_interest" if "open_interest" in ex_data.columns else None
            total_volume = float(ex_data[vol_col].sum()) if vol_col else 0
            total_oi = float(ex_data[oi_col].sum()) if oi_col else 0

            results.append({
                "exchange": exchange,
                "status": status,
                "record_count": count,
                "last_update": last_update,
                "freshness_minutes": freshness_minutes,
                "freshness_label": freshness_label,
                "call_count": call_count,
                "put_count": put_count,
                "underlyings": underlyings,
                "total_volume": total_volume,
                "total_oi": total_oi,
            })

        cache_set("exchange_status", results, ttl=60)
        return results
    except Exception as e:
        logger.error(f"get_exchange_status failed: {e}")
        return [
            {
                "exchange": ex,
                "status": "error",
                "record_count": 0,
                "last_update": None,
                "freshness_minutes": None,
                "freshness_label": f"错误: {str(e)[:50]}",
                "call_count": 0,
                "put_count": 0,
                "underlyings": [],
                "total_volume": 0,
                "total_oi": 0,
            }
            for ex in EXCHANGES
        ]


def get_table_counts(dm) -> dict:
    """Count rows in key tables."""
    from database.models import OptionData, SignalEvent, NetPositionResult
    try:
        with dm.get_session() as sess:
            return {
                "option_data": sess.query(OptionData).count(),
                "signal_event": sess.query(SignalEvent).count(),
                "net_position_result": sess.query(NetPositionResult).count(),
            }
    except Exception as e:
        logger.error(f"get_table_counts failed: {e}")
        return {"option_data": 0, "signal_event": 0, "net_position_result": 0}


def get_recent_signals(dm, limit: int = 50, status: Optional[str] = None) -> List[dict]:
    """Fetch recent signal events."""
    try:
        signals = dm.get_recent_signals(limit=limit, status=status)
        return [_serialize_row(s) for s in (signals or [])]
    except Exception as e:
        logger.error(f"get_recent_signals failed: {e}")
        return []


# BTC-equivalent contract multipliers per exchange (OKX: BTC option ctVal=0.01, ETH=0.1)
_CONTRACT_MULTIPLIERS = {
    'okx': {'btc': 0.01, 'eth': 0.1},
    'deribit': {'btc': 1.0, 'eth': 1.0},
    'binance': {'btc': 1.0, 'eth': 1.0},
}


def _add_normalized_oi(records: List[dict]) -> List[dict]:
    """Inject BTC-equivalent OI fields for cross-exchange normalization."""
    for r in records:
        exchange = str(r.get('exchange', '')).lower()
        underlying = str(r.get('underlying', '')).lower()
        asset = 'eth' if 'eth' in underlying else 'btc'
        mult = _CONTRACT_MULTIPLIERS.get(exchange, {}).get(asset, 1.0)
        r['call_oi_btc'] = round((r.get('call_oi') or 0) * mult, 4)
        r['put_oi_btc'] = round((r.get('put_oi') or 0) * mult, 4)
        r['net_position_btc'] = round((r.get('net_position') or 0) * mult, 4)
    return records


def get_net_position_snapshot(dm, limit: int = 5000) -> List[dict]:
    """Fetch latest net position snapshot."""
    try:
        results = dm.get_recent_net_positions(limit=limit)
        serialized = [_serialize_row(r) for r in (results or [])]
        return _add_normalized_oi(serialized)
    except Exception as e:
        logger.error(f"get_net_position_snapshot failed: {e}")
        return []


def get_net_position_grid(
    dm, underlying: Optional[str] = None,
    exchange: Optional[str] = None,
    window_minutes: int = 120,
) -> List[dict]:
    """Fetch latest net position grid."""
    try:
        df = dm.get_latest_net_position_grid(
            underlying=underlying, exchange=exchange,
            window_minutes=window_minutes,
        )
        return df_to_records(df)
    except Exception as e:
        logger.error(f"get_net_position_grid failed: {e}")
        return []


def get_system_health(dm) -> dict:
    """Get system health check results."""
    try:
        raw = dm.health_check() or {}
        database_status = str(raw.get("database", "unknown")).lower()
        cache_status = str(raw.get("cache", "unknown")).lower()
        pool_status = str(raw.get("pool", "unknown")).lower()
        overall_health = str(raw.get("overall_health", "unknown")).lower()

        db_ok = database_status == "healthy"
        cache_ok = cache_status == "healthy"
        pool_ok = pool_status in {"healthy", "ok", "active"}

        status = "healthy" if db_ok else "degraded"
        if overall_health == "healthy" and db_ok:
            status = "healthy"

        normalized = {
            "status": status,
            "db_ok": db_ok,
            "cache_ok": cache_ok,
            "pool_ok": pool_ok,
            "database": raw.get("database", "unknown"),
            "cache": raw.get("cache", "unknown"),
            "pool": raw.get("pool", "unknown"),
            "integrity": raw.get("integrity", "unknown"),
            "overall_health": raw.get("overall_health", "unknown"),
            "timestamp": raw.get("timestamp"),
            "pool_stats": raw.get("pool_stats"),
            "cache_stats": raw.get("cache_stats"),
            "wal_size": raw.get("wal_size"),
        }

        # Preserve any extra legacy fields so older pages/tools keep working.
        normalized.update(raw)
        return normalized
    except Exception as e:
        logger.error(f"get_system_health failed: {e}")
        return {"status": "error", "detail": str(e)}


def _safe_isoformat(val) -> Optional[str]:
    """Safely convert a value to ISO format string."""
    if val is None:
        return None
    if isinstance(val, (datetime, pd.Timestamp)):
        return val.isoformat()
    # Handle string values that may already be ISO format or corrupted
    if isinstance(val, str):
        try:
            return datetime.fromisoformat(val).isoformat()
        except (ValueError, TypeError):
            return None
    return None


def get_eagle_decision_data(dm, limit: int = 50) -> List[dict]:
    """Fetch recent Eagle Decision analysis results using raw SQL to handle corrupt data."""
    try:
        from sqlalchemy import text
        with dm.get_session() as sess:
            # Use raw SQL to avoid ORM datetime deserialization errors on corrupt rows
            sql = text("""
                SELECT id, analysis_time, symbol,
                       net_pos_factor, pcr_oi,
                       reflexivity_factor, magnetic_strength,
                       anomaly_factor, fusion_score,
                       investment_signal, confidence_level,
                       call_oi, put_oi, total_volume,
                       strategy_recommendation, risk_level
                FROM eagle_decision_analysis
                ORDER BY id DESC
                LIMIT :lim
            """)
            rows = sess.execute(sql, {"lim": limit + 50}).fetchall()
            results = []
            for r in rows:
                try:
                    # r is a Row tuple
                    at_raw = r[1]
                    at = _safe_isoformat(at_raw)
                    # Skip rows with no valid timestamp
                    rec = {
                        "analysis_time": at,
                        "symbol": r[2] or "",
                        "net_pos_factor": float(r[3] or 0),
                        "pcr_oi": float(r[4] or 0),
                        "reflexivity_factor": float(r[5] or 0),
                        "magnetic_strength": float(r[6] or 0),
                        "anomaly_factor": float(r[7] or 0),
                        "fusion_score": float(r[8] or 0),
                        "investment_signal": r[9] or "",
                        "confidence_level": float(r[10] or 0),
                        "call_oi": float(r[11] or 0),
                        "put_oi": float(r[12] or 0),
                        "total_volume": float(r[13] or 0),
                        "strategy_recommendation": r[14],
                        "risk_level": r[15],
                    }
                    results.append(rec)
                except Exception as row_err:
                    logger.warning(f"Skipping corrupt eagle decision row: {row_err}")
                    continue
                if len(results) >= limit:
                    break
            return results
    except Exception as e:
        logger.error(f"get_eagle_decision_data failed: {e}")
        return []


def get_news_articles(dm, days: int = 7) -> List[dict]:
    """Fetch recent news articles."""
    from database.models import NewsArticle
    from sqlalchemy import or_
    try:
        cutoff = utcnow() - timedelta(days=days)
        with dm.get_session() as sess:
            rows = (
                sess.query(NewsArticle)
                .filter(NewsArticle.fetched_at >= cutoff)
                .filter(
                    or_(
                        NewsArticle.published_at.is_(None),
                        NewsArticle.published_at <= NewsArticle.fetched_at,
                    )
                )
                .order_by(NewsArticle.fetched_at.desc())
                .limit(200)
                .all()
            )
            return [
                {
                    "source": r.source,
                    "title": r.title,
                    "url": r.url,
                    "language": r.language,
                    "author": r.author,
                    "published_at": r.published_at.isoformat() if r.published_at else None,
                    "fetched_at": r.fetched_at.isoformat() if r.fetched_at else None,
                }
                for r in rows
            ]
    except Exception as e:
        logger.error(f"get_news_articles failed: {e}")
        return []


def get_vol_surface_models(dm, underlying: str, exchange: str, days: int = 7) -> List[dict]:
    """Fetch volatility surface model parameters."""
    try:
        df = dm.get_vol_surface_models(underlying=underlying, exchange=exchange, days=days)
        return df_to_records(df)
    except Exception as e:
        logger.error(f"get_vol_surface_models failed: {e}")
        return []
