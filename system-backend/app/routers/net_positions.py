"""Net position analysis API router."""

from fastapi import APIRouter, Depends, Query
from typing import Optional

from app.dependencies import get_db_manager, get_current_user
from app.services.data_service import (
    get_net_position_snapshot,
    get_net_position_grid,
)

router = APIRouter(prefix="/data/net-positions", tags=["Net Positions"])


@router.get("/snapshot")
async def net_position_snapshot(
    limit: int = Query(5000, ge=1, le=10000),
    user: dict = Depends(get_current_user),
):
    """Get latest net position snapshot."""
    dm = get_db_manager()
    records = get_net_position_snapshot(dm, limit=limit)
    return {"data": records, "count": len(records)}


@router.get("/grid")
async def net_position_grid(
    underlying: Optional[str] = None,
    exchange: Optional[str] = None,
    window_minutes: int = Query(120, ge=10, le=1440),
    user: dict = Depends(get_current_user),
):
    """Get latest net position grid for a specific underlying/exchange."""
    dm = get_db_manager()
    records = get_net_position_grid(
        dm, underlying=underlying, exchange=exchange,
        window_minutes=window_minutes,
    )
    return {"data": records, "count": len(records)}
