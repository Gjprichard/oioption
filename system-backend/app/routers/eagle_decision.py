"""Eagle Decision analysis API router."""

from fastapi import APIRouter, Depends, Query

from app.dependencies import get_db_manager, get_current_user, require_feature
from app.services.data_service import get_eagle_decision_data

router = APIRouter(prefix="/data/eagle-decision", tags=["Eagle Decision"])


@router.get("/fusion")
async def fusion_analysis(
    limit: int = Query(50, ge=1, le=200),
    user: dict = Depends(require_feature("eagle_decision")),
):
    """Get fusion analysis results."""
    dm = get_db_manager()
    records = get_eagle_decision_data(dm, limit=limit)

    # Compute summary from records
    fusion_scores = [r["fusion_score"] for r in records if r.get("fusion_score") is not None]
    avg_fusion_score = round(sum(fusion_scores) / len(fusion_scores), 4) if fusion_scores else 0.0
    bullish_count = sum(1 for r in records if "涨" in str(r.get("investment_signal", "")))
    bearish_count = sum(1 for r in records if "跌" in str(r.get("investment_signal", "")))
    neutral_count = len(records) - bullish_count - bearish_count

    return {
        "data": records,
        "count": len(records),
        "generated_at": __import__('datetime').datetime.utcnow().isoformat() + "Z",
        "read_status": "ok",
        "summary": {
            "avg_fusion_score": avg_fusion_score,
            "bullish_count": bullish_count,
            "bearish_count": bearish_count,
            "neutral_count": neutral_count,
        },
    }
