"""News articles API router."""

from fastapi import APIRouter, Depends, Query

from app.dependencies import get_db_manager, get_current_user
from app.services.data_service import get_news_articles

router = APIRouter(prefix="/data/news", tags=["News"])


@router.get("/recent")
async def recent_news(
    days: int = Query(7, ge=1, le=30),
    user: dict = Depends(get_current_user),
):
    """Get recent news articles."""
    dm = get_db_manager()
    records = get_news_articles(dm, days=days)
    return {"data": records, "count": len(records)}
