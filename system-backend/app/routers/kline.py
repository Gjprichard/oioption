"""K-line/OHLC data API router - provides real candle data via CCXT."""

import asyncio
import logging
from fastapi import APIRouter, Depends, Query, HTTPException

from app.dependencies import get_current_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/data/kline", tags=["Kline"])

# Allowed exchanges (whitelist to prevent arbitrary class instantiation)
ALLOWED_EXCHANGES = {"okx", "binance", "bybit", "bitget"}
ALLOWED_TIMEFRAMES = {"1m", "5m", "15m", "30m", "1h", "2h", "4h", "6h", "12h", "1d", "1w"}


def _fetch_ohlcv_sync(exchange: str, trading_pair: str, timeframe: str, limit: int):
    """Synchronous OHLCV fetch via ccxt (runs in thread pool)."""
    import ccxt
    ex_class = getattr(ccxt, exchange.lower(), None)
    if ex_class is None:
        raise ValueError(f"Exchange '{exchange}' not supported")
    ex = ex_class({"enableRateLimit": True, "timeout": 15000})
    return ex.fetch_ohlcv(trading_pair, timeframe=timeframe, limit=limit)


@router.get("/ohlcv")
async def get_ohlcv(
    symbol: str = Query("BTC", description="Base symbol e.g. BTC, ETH"),
    timeframe: str = Query("1h", description="Timeframe: 1m,5m,15m,1h,4h,1d"),
    limit: int = Query(100, ge=10, le=500),
    exchange: str = Query("okx", description="Exchange: okx, binance"),
    user: dict = Depends(get_current_user),
):
    """Fetch real OHLCV candle data from exchanges via CCXT."""
    # Validate exchange
    if exchange.lower() not in ALLOWED_EXCHANGES:
        raise HTTPException(status_code=400, detail=f"Exchange '{exchange}' not supported. Allowed: {ALLOWED_EXCHANGES}")

    # Validate timeframe
    if timeframe not in ALLOWED_TIMEFRAMES:
        raise HTTPException(status_code=400, detail=f"Timeframe '{timeframe}' not supported. Allowed: {ALLOWED_TIMEFRAMES}")

    try:
        import ccxt  # noqa: F401
    except ImportError:
        logger.warning("ccxt not installed")
        raise HTTPException(status_code=503, detail="ccxt library not available")

    # Map symbol to exchange trading pair
    pair_map = {
        "okx": {"BTC": "BTC/USDT:USDT", "ETH": "ETH/USDT:USDT", "SOL": "SOL/USDT:USDT"},
        "binance": {"BTC": "BTC/USDT", "ETH": "ETH/USDT", "SOL": "SOL/USDT"},
    }
    pairs = pair_map.get(exchange.lower(), pair_map["okx"])
    trading_pair = pairs.get(symbol.upper(), f"{symbol.upper()}/USDT")

    try:
        # Run synchronous ccxt call in thread pool to avoid blocking event loop
        loop = asyncio.get_event_loop()
        ohlcv = await loop.run_in_executor(
            None, _fetch_ohlcv_sync, exchange, trading_pair, timeframe, limit
        )

        data = []
        for candle in ohlcv:
            data.append({
                "timestamp": candle[0],
                "open": candle[1],
                "high": candle[2],
                "low": candle[3],
                "close": candle[4],
                "volume": candle[5],
            })

        # Calculate some basic signals
        if len(data) >= 3:
            for i in range(2, len(data)):
                prev_close = data[i - 1]["close"]
                curr_close = data[i]["close"]
                prev_prev = data[i - 2]["close"]
                if curr_close > prev_close > prev_prev:
                    data[i]["signal"] = "bullish"
                elif curr_close < prev_close < prev_prev:
                    data[i]["signal"] = "bearish"

        return {
            "data": data,
            "count": len(data),
            "symbol": symbol.upper(),
            "exchange": exchange.lower(),
            "timeframe": timeframe,
            "pair": trading_pair,
        }

    except Exception as e:
        logger.error(f"get_ohlcv failed: {e}")
        raise HTTPException(status_code=502, detail=f"Failed to fetch data from {exchange}: {str(e)}")
