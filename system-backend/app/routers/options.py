"""Option data API router."""

from fastapi import APIRouter, Depends, Query
from typing import Optional

from app.dependencies import get_db_manager, get_current_user
from app.services.data_service import (
    get_recent_option_data,
    get_option_statistics,
    get_table_counts,
)

router = APIRouter(prefix="/data/options", tags=["Options"])


@router.get("/recent")
async def recent_options(
    days: int = Query(1, ge=1, le=30),
    user: dict = Depends(get_current_user),
):
    """Get recent option data. Cached TTL=120s on the frontend."""
    dm = get_db_manager()
    records = get_recent_option_data(dm, days=days)
    return {"data": records, "count": len(records)}


@router.get("/statistics")
async def option_statistics(
    user: dict = Depends(get_current_user),
):
    """Get enhanced option data statistics."""
    dm = get_db_manager()
    stats = get_option_statistics(dm)
    return stats


@router.get("/table-counts")
async def table_counts(
    user: dict = Depends(get_current_user),
):
    """Get row counts for key database tables."""
    dm = get_db_manager()
    counts = get_table_counts(dm)
    return counts
