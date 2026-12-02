"""Doomsday Options Signal API router."""

import json
import os
import logging
from fastapi import APIRouter, Depends, Query
from app.dependencies import get_current_user, _init_project_path, get_db_manager

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/data/signals/doomsday", tags=["Doomsday"])


def _load_trading_config() -> dict:
    _init_project_path()
    from app.config import get_settings
    root = get_settings().PROJECT_ROOT
    path = os.path.join(root, "configs/trading/trading_config.json")
    if os.path.exists(path):
        with open(path) as f:
            return json.load(f)
    return {}


def _evaluate_underlying(underlying: str, trading_config: dict) -> dict:
    """Run SignalGate + FatTailDetector for one underlying."""
    import sys
    from app.config import get_settings
    root = get_settings().PROJECT_ROOT
    if root not in sys.path:
        sys.path.insert(0, root)

    from signals.signal_gate import SignalGate

    gate = SignalGate(trading_config)
    gate_result = gate.evaluate(underlying=underlying)

    fat_result = getattr(gate_result, 'fat_tail', None)

    return {
        "underlying": underlying,
        # Gate
        "allowed": gate_result.allowed,
        "confidence": round(gate_result.confidence, 4),
        "direction": gate_result.direction,
        "reason": gate_result.reason,
        "s_macro": round(gate_result.s_macro, 4),
        "s_data": round(gate_result.s_data, 4),
        "s_tech": round(gate_result.s_tech, 4),
        "s_crypto": round(gate_result.s_crypto, 4),
        # FatTail
        "fts": round(fat_result.fts, 4) if fat_result else None,
        "position_multiplier": fat_result.position_multiplier if fat_result else None,
        "option_mode": fat_result.option_mode if fat_result else None,
        "otm_band_pct": fat_result.otm_band_pct if fat_result else None,
        "hedge_leverage": fat_result.hedge_leverage if fat_result else None,
        "skew_score": round(fat_result.skew_score, 4) if fat_result else None,
        "skew_direction": fat_result.skew_direction if fat_result else None,
        "funding_score": round(fat_result.funding_score, 4) if fat_result else None,
        "funding_direction": fat_result.funding_direction if fat_result else None,
        "fat_reason": fat_result.reason if fat_result else None,
    }


def _save_history(row: dict) -> None:
    """将评估结果写入历史表，失败只打 warning 不影响主流程。"""
    try:
        db_manager = get_db_manager()
        db_manager.save_doomsday_signal(row)
    except Exception as e:
        logger.warning(f"doomsday save history failed ({row.get('underlying')}): {e}")


@router.get("/evaluate")
async def evaluate_doomsday(
    underlyings: str = "BTC,ETH",
    user: dict = Depends(get_current_user),
):
    """
    实时评估末日期权信号。
    运行 SignalGate（四层门控）+ FatTailDetector（肥尾聚合）。
    """
    trading_config = _load_trading_config()
    symbols = [s.strip().upper() for s in underlyings.split(",") if s.strip()]
    results = []
    for sym in symbols:
        try:
            row = _evaluate_underlying(sym, trading_config)
            results.append(row)
            _save_history(row)
        except Exception as e:
            logger.error(f"doomsday evaluate {sym} failed: {e}")
            results.append({"underlying": sym, "error": str(e)})
    return {"data": results, "count": len(results)}


@router.get("/history")
async def get_doomsday_history(
    underlying: str = Query("BTC", description="标的，如 BTC 或 ETH"),
    limit: int = Query(50, ge=1, le=200),
    user: dict = Depends(get_current_user),
):
    """查询末日期权信号历史记录，按时间倒序。"""
    try:
        db_manager = get_db_manager()
        data = db_manager.get_doomsday_history(underlying=underlying, limit=limit)
        return {"data": data, "count": len(data), "underlying": underlying.upper()}
    except Exception as e:
        logger.error(f"doomsday history query failed: {e}")
        return {"data": [], "count": 0, "underlying": underlying.upper(), "error": str(e)}
