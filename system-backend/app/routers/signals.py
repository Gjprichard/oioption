"""Signals API router."""

from fastapi import APIRouter, Depends, Query
from typing import Optional

from app.dependencies import get_db_manager, get_current_user
from app.services.data_service import get_recent_signals

router = APIRouter(prefix="/data/signals", tags=["Signals"])


@router.get("/recent")
async def recent_signals(
    limit: int = Query(50, ge=1, le=500),
    status: Optional[str] = None,
    user: dict = Depends(get_current_user),
):
    """Get recent signal events."""
    dm = get_db_manager()
    records = get_recent_signals(dm, limit=limit, status=status)
    return {"data": records, "count": len(records)}
