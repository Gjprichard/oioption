"""Chip analysis API router - wraps ProfessionalChipAnalyzer."""

import logging
from fastapi import APIRouter, Depends, Query
from typing import Optional, List

from app.dependencies import get_db_manager, get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/data/chip-analysis", tags=["ChipAnalysis"])


@router.get("/analyze")
async def chip_analysis(
    symbols: Optional[str] = Query("BTC,ETH", description="Comma-separated symbols"),
    exchanges: Optional[str] = Query(None, description="Comma-separated exchanges"),
    hours: int = Query(3, ge=1, le=24),
    days_to_expiry: int = Query(3, ge=1, le=7),
    user: dict = Depends(get_current_user),
):
    """Run chip analysis and return distribution, concentration, SR, PCR, skew data."""
    dm = get_db_manager()
    try:
        from utils.professional_chip_analyzer import ProfessionalChipAnalyzer
        analyzer = ProfessionalChipAnalyzer()

        sym_list = [s.strip() for s in symbols.split(",")] if symbols else ["BTC", "ETH"]
        ex_list = [e.strip() for e in exchanges.split(",")] if exchanges else None

        df = analyzer.get_latest_data(dm, symbols=sym_list, exchanges=ex_list, hours=hours, days_to_expiry=days_to_expiry)
        if df is None or df.empty:
            return {"data": {}, "count": 0, "status": "no_data"}

        metrics = analyzer.calculate_advanced_chip_metrics(df)

        # Convert to JSON-safe format
        result = {}
        for symbol, data in metrics.items():
            sym_result = {"symbol": symbol}

            # Chip distribution
            if "chip_distribution" in data and data["chip_distribution"] is not None:
                dist = data["chip_distribution"]
                if hasattr(dist, "to_dict"):
                    sym_result["chip_distribution"] = dist.to_dict("records")
                elif isinstance(dist, dict):
                    sym_result["chip_distribution"] = dist
                else:
                    sym_result["chip_distribution"] = []
            else:
                sym_result["chip_distribution"] = []

            # Concentration
            if "concentration_analysis" in data and data["concentration_analysis"] is not None:
                conc = data["concentration_analysis"]
                if isinstance(conc, dict):
                    # Convert numpy types to native
                    sym_result["concentration"] = {
                        k: float(v) if hasattr(v, 'item') else v
                        for k, v in conc.items()
                        if not callable(v)
                    }
                else:
                    sym_result["concentration"] = {}
            else:
                sym_result["concentration"] = {}

            # Support/Resistance
            if "support_resistance" in data and data["support_resistance"] is not None:
                sr = data["support_resistance"]
                if isinstance(sr, dict):
                    safe_sr = {}
                    for k, v in sr.items():
                        if hasattr(v, "to_dict"):
                            safe_sr[k] = v.to_dict("records")
                        elif isinstance(v, (list, dict, str, int, float, bool)):
                            safe_sr[k] = v
                        elif hasattr(v, 'item'):
                            safe_sr[k] = float(v)
                        else:
                            safe_sr[k] = str(v)
                    sym_result["support_resistance"] = safe_sr
                else:
                    sym_result["support_resistance"] = {}
            else:
                sym_result["support_resistance"] = {}

            # PCR analysis
            if "pcr_analysis" in data and data["pcr_analysis"] is not None:
                pcr = data["pcr_analysis"]
                if isinstance(pcr, dict):
                    sym_result["pcr_analysis"] = {
                        k: float(v) if hasattr(v, 'item') else v
                        for k, v in pcr.items()
                        if isinstance(v, (int, float, str, bool)) or hasattr(v, 'item')
                    }
                else:
                    sym_result["pcr_analysis"] = {}
            else:
                sym_result["pcr_analysis"] = {}

            # Vol skew
            if "vol_skew_analysis" in data and data["vol_skew_analysis"] is not None:
                skew = data["vol_skew_analysis"]
                if hasattr(skew, "to_dict"):
                    sym_result["vol_skew"] = skew.to_dict("records")
                elif isinstance(skew, dict):
                    sym_result["vol_skew"] = skew
                else:
                    sym_result["vol_skew"] = {}
            else:
                sym_result["vol_skew"] = {}

            result[symbol] = sym_result

        return {
            "data": result,
            "count": len(result),
            "status": "ok",
            "generated_at": __import__('datetime').datetime.utcnow().isoformat() + "Z",
            "summary": {
                "symbols": sym_list,
                "exchange_filter": ex_list or [],
                "hours": hours,
                "days_to_expiry": days_to_expiry,
                "lookback_days": 1,
            },
        }

    except ImportError:
        logger.warning("ProfessionalChipAnalyzer not available")
        return {"data": {}, "count": 0, "status": "module_not_available"}
    except Exception as e:
        logger.error(f"chip_analysis failed: {e}", exc_info=True)
        return {"data": {}, "count": 0, "status": f"error: {str(e)}"}
