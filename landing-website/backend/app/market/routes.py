"""
综合期权行情路由
"""
import logging

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse

from app.market.schemas import (
    EquityMarketSummaryResponse,
    EquityOptionsMarketSummaryResponse,
)
from app.market.service import PUBLIC_EQUITY_OPTION_CHAIN_LIMIT, market_service


router = APIRouter(prefix="/market", tags=["市场"])
logger = logging.getLogger(__name__)


@router.get("/options/meta")
async def options_meta():
    return await market_service.get_meta()


@router.get("/search-trends")
async def search_trends(
    geo: str = Query("US,GB", min_length=2, max_length=32),
):
    geos = tuple(
        value.strip().upper()
        for value in geo.split(",")
        if value.strip()
    )[:4]
    return await market_service.get_search_trends(geos)


@router.get("/options/summary")
async def options_summary(
    underlying: str = Query("BTC"),
):
    return await market_service.get_summary(underlying=underlying)


@router.get("/options/snapshot")
async def options_snapshot(
    underlying: str = Query("BTC"),
    option_type: str = Query("all", alias="type"),
    expiry: str = Query("all"),
    sort_by: str = Query("oi", alias="sortBy"),
    hide_stale: bool = Query(False, alias="hideStale"),
    limit: int = Query(1500, ge=1, le=2000),
):
    return await market_service.get_snapshot(
        underlying=underlying,
        option_type=option_type,
        expiry=expiry,
        sort_by=sort_by,
        hide_stale=hide_stale,
        limit=limit,
    )


@router.get("/options/stream")
async def options_stream(
    underlying: str = Query("BTC"),
    option_type: str = Query("all", alias="type"),
    expiry: str = Query("all"),
    sort_by: str = Query("oi", alias="sortBy"),
    hide_stale: bool = Query(False, alias="hideStale"),
    limit: int = Query(1500, ge=1, le=2000),
):
    generator = market_service.stream_options(
        underlying=underlying,
        option_type=option_type,
        expiry=expiry,
        sort_by=sort_by,
        hide_stale=hide_stale,
        limit=limit,
    )
    return StreamingResponse(
        generator,
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/kline/ohlcv")
async def kline_ohlcv(
    symbol: str = Query("BTC", min_length=2, max_length=8),
    timeframe: str = Query("1h", min_length=2, max_length=4),
    limit: int = Query(120, ge=50, le=300, description="Public endpoint normalizes to the production candle window."),
    exchange: str = Query("okx", min_length=2, max_length=16),
):
    try:
        response = await market_service.get_kline_ohlcv(
            symbol=symbol,
            timeframe=timeframe,
            limit=limit,
            exchange=exchange,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Public K-line endpoint failed")
        raise HTTPException(status_code=502, detail="K-line upstream unavailable") from exc
    return response.model_dump(by_alias=True)


@router.get("/equity/options-universe")
async def equity_options_universe():
    try:
        return await market_service.get_equity_option_universe()
    except Exception as exc:
        logger.exception("Public US-equity option universe endpoint failed")
        raise HTTPException(status_code=502, detail="US-equity option data unavailable") from exc


@router.get("/equity/options-chain")
async def equity_options_chain(
    symbol: str = Query(..., min_length=1, max_length=8),
    limit: int = Query(
        PUBLIC_EQUITY_OPTION_CHAIN_LIMIT,
        ge=1,
        le=PUBLIC_EQUITY_OPTION_CHAIN_LIMIT,
    ),
):
    try:
        return await market_service.get_equity_option_chain(symbol, limit)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Public US-equity option chain endpoint failed")
        raise HTTPException(status_code=502, detail="US-equity option data unavailable") from exc


@router.get(
    "/equity/market-summary",
    response_model=EquityMarketSummaryResponse,
)
async def equity_market_summary():
    try:
        return await market_service.get_equity_market_summary()
    except Exception as exc:
        logger.exception("Public US-equity market summary endpoint failed")
        raise HTTPException(status_code=502, detail="US-equity market data unavailable") from exc


@router.get(
    "/equity/options-turnover-breadth",
    response_model=EquityOptionsMarketSummaryResponse,
)
async def equity_options_turnover_breadth():
    try:
        return await market_service.get_equity_options_turnover_breadth()
    except Exception as exc:
        logger.exception("Public US-equity auxiliary option breadth endpoint failed")
        raise HTTPException(status_code=502, detail="US-equity option data unavailable") from exc
