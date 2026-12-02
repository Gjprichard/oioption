"""Visualization data API router."""

from fastapi import APIRouter, Depends, Query
from typing import Optional

from app.dependencies import get_db_manager, get_current_user
from app.services.data_service import get_recent_option_data, get_vol_surface_models

router = APIRouter(prefix="/data/visualization", tags=["Visualization"])


@router.get("/anomalies")
async def anomaly_data(
    days: int = Query(1, ge=1, le=7),
    user: dict = Depends(get_current_user),
):
    """Get anomaly option data for visualization."""
    dm = get_db_manager()
    records = get_recent_option_data(dm, days=days)
    anomalies = [r for r in records if r.get("is_anomaly")]
    return {"data": anomalies, "count": len(anomalies)}


@router.get("/vol-surface")
async def vol_surface(
    underlying: str = Query("BTC"),
    exchange: str = Query("Deribit"),
    days: int = Query(7, ge=1, le=30),
    user: dict = Depends(get_current_user),
):
    """Get volatility surface model parameters."""
    dm = get_db_manager()
    records = get_vol_surface_models(dm, underlying=underlying, exchange=exchange, days=days)
    avg_rmse = round(sum(r.get('rmse', 0) or 0 for r in records) / len(records), 6) if records else 0.0
    avg_sample = round(sum(r.get('sample_size', 0) or 0 for r in records) / len(records), 1) if records else 0.0
    return {
        "data": records,
        "count": len(records),
        "generated_at": __import__('datetime').datetime.utcnow().isoformat() + "Z",
        "summary": {
            "underlying": underlying,
            "exchange": exchange,
            "days": days,
            "avg_rmse": avg_rmse,
            "avg_sample_size": avg_sample,
        },
    }
