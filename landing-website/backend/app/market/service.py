"""
综合期权行情 service
"""
from __future__ import annotations

import asyncio
import json
import logging
import math
import re
from xml.etree import ElementTree
from dataclasses import dataclass
from datetime import date
from datetime import datetime
from datetime import time
from datetime import timedelta
from datetime import timezone
from random import SystemRandom
from statistics import median
from zoneinfo import ZoneInfo

import httpx
from sqlalchemy import select

from app.config import settings
from app.database.connection import async_session_maker
from app.database.models import EquityMarketSnapshot
from app.market.exchanges.binance import BinancePublicClient
from app.market.exchanges.deribit import DeribitPublicClient
from app.market.exchanges.okx import OKXPublicClient
from app.market.models import VenueQuote
from app.market.schemas import (
    EquityMarketBenchmarkComponent,
    EquityMarketBenchmarkMetrics,
    EquityMarketCoverage,
    EquityMarketSummaryResponse,
    EquityOptionsMarketComponent,
    EquityOptionsMarketMetrics,
    EquityOptionsMarketSummaryResponse,
    KlineCandle,
    KlineResponse,
)
from app.market.store import MarketStore
from app.market.utils import isoformat_z, utcnow

logger = logging.getLogger(__name__)


ALLOWED_KLINE_EXCHANGES = {"okx", "binance", "yahoo"}
CRYPTO_KLINE_SYMBOLS = {"BTC", "ETH", "SOL"}
ALLOWED_KLINE_TIMEFRAMES = {"15m", "1h", "4h", "1d"}
EQUITY_KLINE_TIMEFRAMES = {"15m", "1h", "1d"}
PUBLIC_KLINE_LIMIT = 120
MAX_PUBLIC_EQUITY_OPTION_CHAIN_AGE_SECONDS = 45 * 60
MAX_CLOSED_EQUITY_OPTION_CHAIN_AGE_SECONDS = 7 * 24 * 60 * 60
US_EQUITY_REFERENCE_TIME_ZONE = ZoneInfo("America/New_York")
US_EQUITY_REGULAR_SESSION_START = time(9, 30)
US_EQUITY_OPENING_GRACE_END = time(9, 45)
US_EQUITY_DELAYED_COLLECTION_END = time(16, 15)
PUBLIC_EQUITY_OPTION_CHAIN_LIMIT = 20_000
PUBLIC_EQUITY_MARKET_BREADTH_SIZE = 3
PUBLIC_EQUITY_BENCHMARK_KLINE_LIMIT = 60
MAX_EQUITY_BENCHMARK_CANDLE_AGE_SECONDS = 7 * 24 * 60 * 60
EQUITY_MARKET_SNAPSHOT_KEY = "us_equity_market_summary"
EQUITY_MARKET_REFRESH_SECONDS = 900
EQUITY_MARKET_READINESS_MAX_AGE_SECONDS = 30 * 60
DEGRADED_CRYPTO_MARKET_RETRY_SECONDS = 30
MAX_DEGRADED_CRYPTO_MARKET_RETRY_SECONDS = 15 * 60
CRYPTO_MARKET_CIRCUIT_FAILURE_THRESHOLD = 3
PUBLIC_EQUITY_BENCHMARKS = {
    "QQQ": "Nasdaq-100",
    "SPY": "S&P 500",
    "DIA": "Dow Jones Industrial Average",
}
KLINE_PAIR_MAP = {
    "okx": {
        symbol: f"{symbol}/USDT:USDT" for symbol in CRYPTO_KLINE_SYMBOLS
    },
    "binance": {"BTC": "BTC/USDT", "ETH": "ETH/USDT", "SOL": "SOL/USDT"},
}
OKX_KLINE_INST_ID_MAP = {
    symbol: f"{symbol}-USDT-SWAP" for symbol in CRYPTO_KLINE_SYMBOLS
}
OKX_KLINE_BAR_MAP = {
    "15m": "15m",
    "1h": "1H",
    "4h": "4H",
    "1d": "1D",
}


@dataclass
class CachedMarketPayload:
    quotes: list[VenueQuote]
    venue_statuses: dict[str, bool]
    fetched_at: datetime
    refresh_after: datetime
    consecutive_failures: int = 0
    circuit_open_until: datetime | None = None


@dataclass
class CachedKlinePayload:
    response: KlineResponse
    fetched_at: datetime
    refresh_after: datetime


@dataclass
class CachedEquityOptionPayload:
    payload: dict
    refresh_after: datetime


@dataclass
class CachedSearchTrendPayload:
    payload: dict
    refresh_after: datetime


class MarketAggregationService:
    def __init__(self) -> None:
        self.store = MarketStore()
        self.deribit = DeribitPublicClient()
        self.okx = OKXPublicClient()
        self.binance = BinancePublicClient()
        self._cache: dict[str, CachedMarketPayload] = {}
        self._refresh_locks: dict[str, asyncio.Lock] = {}
        self._kline_cache: dict[str, CachedKlinePayload] = {}
        self._kline_refresh_locks: dict[str, asyncio.Lock] = {}
        self._equity_option_cache: dict[str, CachedEquityOptionPayload] = {}
        self._equity_option_refresh_locks: dict[str, asyncio.Lock] = {}
        self._search_trend_cache: dict[str, CachedSearchTrendPayload] = {}
        self._search_trend_refresh_locks: dict[str, asyncio.Lock] = {}
        self._kline_upstream_semaphore = asyncio.Semaphore(2)
        self._latest_venue_statuses = {"okx": False, "deribit": False, "binance": False}
        self._upstream_refresh_interval = timedelta(seconds=max(settings.MARKET_UPSTREAM_REFRESH_SECONDS, 1))
        self._upstream_refresh_jitter_seconds = max(settings.MARKET_UPSTREAM_REFRESH_JITTER_SECONDS, 0)
        self._stream_heartbeat_interval = max(settings.MARKET_SUMMARY_REFRESH_MS / 1000.0, 1.0)
        self._random = SystemRandom()

    async def get_meta(self):
        return self.store.get_meta(self._latest_venue_statuses)

    async def get_search_trends(self, geos: tuple[str, ...] = ("US", "GB")) -> dict:
        """Return a small, cached public search-attention snapshot.

        Google Trends' public RSS feed exposes ranked daily searches, but not a
        stable market-specific volume series. The endpoint therefore preserves
        the source and traffic label and leaves relevance matching to the
        narrative layer instead of presenting raw search rank as market flow.
        """
        cache_key = "+".join(sorted({geo.upper() for geo in geos if re.fullmatch(r"[A-Z]{2}", geo.upper())}))
        if not cache_key:
            cache_key = "US"
        cached = self._search_trend_cache.get(cache_key)
        if cached and cached.refresh_after > utcnow():
            return cached.payload

        lock = self._search_trend_refresh_locks.setdefault(cache_key, asyncio.Lock())
        async with lock:
            cached = self._search_trend_cache.get(cache_key)
            if cached and cached.refresh_after > utcnow():
                return cached.payload
            payload = await self._fetch_search_trends(tuple(cache_key.split("+")))
            self._search_trend_cache[cache_key] = CachedSearchTrendPayload(
                payload=payload,
                refresh_after=utcnow() + timedelta(minutes=15),
            )
            return payload

    async def _fetch_search_trends(self, geos: tuple[str, ...]) -> dict:
        entries: dict[str, dict] = {}
        errors: list[str] = []
        async with httpx.AsyncClient(
            timeout=8.0,
            trust_env=False,
            headers={"User-Agent": "OIOption-MarketNarrative/1.0"},
        ) as client:
            for geo in geos:
                try:
                    response = await client.get(
                        "https://trends.google.com/trending/rss",
                        params={"geo": geo},
                    )
                    response.raise_for_status()
                    root = ElementTree.fromstring(response.text)
                    for item in root.findall(".//item"):
                        title = (item.findtext("title") or "").strip()
                        if not title:
                            continue
                        traffic = (item.findtext("{http://www.google.com/trends/trendingsearches/2009}approx_traffic") or "").strip()
                        link = (item.findtext("link") or "").strip() or None
                        pub_date = (item.findtext("pubDate") or "").strip() or None
                        key = title.casefold()
                        current = entries.get(key)
                        if current is None:
                            entries[key] = {
                                "term": title,
                                "traffic": traffic or None,
                                "regions": [geo],
                                "rank": len(entries) + 1,
                                "observedAt": pub_date,
                                "url": link,
                            }
                        elif geo not in current["regions"]:
                            current["regions"].append(geo)
                except Exception as exc:
                    logger.info("Google Trends RSS unavailable for geo=%s: %s", geo, exc)
                    errors.append(geo)

        data = list(entries.values())[:30]
        return {
            "status": "available" if data else "unavailable",
            "source": "google_trends_daily_rss",
            "sourceLabel": "Google Trends daily search ranking",
            "dataPolicy": "ranked_public_search_attention; not_search_volume_or_trade_signal",
            "geos": list(geos),
            "data": data,
            "count": len(data),
            "warning": f"unavailable_geos={','.join(errors)}" if errors else None,
            "asOf": isoformat_z(utcnow()),
        }

    async def get_summary(self, underlying: str = "BTC"):
        payload = await self._get_market_payload(underlying)
        snapshot = self.store.build_snapshot(
            quotes=payload.quotes,
            underlying=underlying,
            option_type="all",
            expiry="all",
            sort_by="oi",
            hide_stale=False,
            limit=200,
            venue_statuses=payload.venue_statuses,
            as_of=isoformat_z(payload.fetched_at),
        )
        return snapshot.summary

    async def get_snapshot(
        self,
        underlying: str = "BTC",
        option_type: str = "all",
        expiry: str = "all",
        sort_by: str = "oi",
        hide_stale: bool = False,
        limit: int = 200,
    ):
        payload = await self._get_market_payload(underlying)
        return self._build_snapshot_from_payload(
            payload=payload,
            underlying=underlying,
            option_type=option_type,
            expiry=expiry,
            sort_by=sort_by,
            hide_stale=hide_stale,
            limit=limit,
        )

    async def stream_options(
        self,
        underlying: str = "BTC",
        option_type: str = "all",
        expiry: str = "all",
        sort_by: str = "oi",
        hide_stale: bool = False,
        limit: int = 200,
    ):
        initial_payload = await self._get_market_payload(underlying)
        initial = self._build_snapshot_from_payload(
            payload=initial_payload,
            underlying=underlying,
            option_type=option_type,
            expiry=expiry,
            sort_by=sort_by,
            hide_stale=hide_stale,
            limit=limit,
        )
        yield self._format_sse("snapshot", initial.model_dump(by_alias=True))
        last_snapshot_at = initial_payload.fetched_at

        while True:
            await asyncio.sleep(self._stream_heartbeat_interval)
            try:
                latest_payload = await self._get_market_payload(underlying)
                if latest_payload.fetched_at > last_snapshot_at:
                    latest = self._build_snapshot_from_payload(
                        payload=latest_payload,
                        underlying=underlying,
                        option_type=option_type,
                        expiry=expiry,
                        sort_by=sort_by,
                        hide_stale=hide_stale,
                        limit=limit,
                    )
                    yield self._format_sse("patch", latest.model_dump(by_alias=True))
                    last_snapshot_at = latest_payload.fetched_at
                heartbeat = {"at": isoformat_z(utcnow()), "underlying": underlying.upper(), "status": "live"}
            except Exception as exc:
                heartbeat = {
                    "at": isoformat_z(utcnow()),
                    "underlying": underlying.upper(),
                    "status": "degraded",
                    "error": str(exc),
                }
            yield self._format_sse("heartbeat", heartbeat)

    async def _get_market_payload(self, underlying: str) -> CachedMarketPayload:
        cache_key = underlying.upper()
        cached = self._cache.get(cache_key)
        now = utcnow()
        if cached and (
            now < cached.refresh_after
            or (cached.circuit_open_until is not None and now < cached.circuit_open_until)
        ):
            return cached

        lock = self._refresh_locks.setdefault(cache_key, asyncio.Lock())
        async with lock:
            cached = self._cache.get(cache_key)
            now = utcnow()
            if cached and (
                now < cached.refresh_after
                or (cached.circuit_open_until is not None and now < cached.circuit_open_until)
            ):
                return cached
            return await self._refresh_market_payload(cache_key, cached)

    async def _refresh_market_payload(
        self,
        cache_key: str,
        cached: CachedMarketPayload | None,
    ) -> CachedMarketPayload:
        underlying = cache_key.upper()

        venue_statuses = {"okx": False, "deribit": False, "binance": False}
        async with httpx.AsyncClient(timeout=10.0, headers={"User-Agent": "OIOption-Landing/1.0"}) as client:
            tasks = {
                "okx": self.okx.fetch_options(client, underlying),
                "deribit": self.deribit.fetch_options(client, underlying),
                "binance": self.binance.fetch_options(client, underlying),
            }
            results = await asyncio.gather(*tasks.values(), return_exceptions=True)

        fetched_at = utcnow()
        quotes = []
        for venue, result in zip(tasks.keys(), results):
            if isinstance(result, Exception):
                logger.warning(
                    "Crypto option-market refresh failed for underlying=%s venue=%s: %s",
                    underlying,
                    venue,
                    result,
                )
                venue_statuses[venue] = False
                continue
            venue_statuses[venue] = len(result) > 0
            quotes.extend(result)

        if quotes or any(venue_statuses.values()):
            payload = CachedMarketPayload(
                quotes=quotes,
                venue_statuses=venue_statuses,
                fetched_at=fetched_at,
                refresh_after=self._next_refresh_after(fetched_at),
                consecutive_failures=0,
                circuit_open_until=None,
            )
        elif cached:
            # Preserve stale data and back off progressively when every venue
            # fails. This keeps public requests fast during upstream rate limits
            # and opens a short circuit after repeated failures.
            consecutive_failures = cached.consecutive_failures + 1
            retry_seconds = min(
                DEGRADED_CRYPTO_MARKET_RETRY_SECONDS * (2 ** (consecutive_failures - 1)),
                MAX_DEGRADED_CRYPTO_MARKET_RETRY_SECONDS,
            )
            circuit_open_until = (
                fetched_at + timedelta(seconds=retry_seconds)
                if consecutive_failures >= CRYPTO_MARKET_CIRCUIT_FAILURE_THRESHOLD
                else None
            )
            payload = CachedMarketPayload(
                quotes=cached.quotes,
                venue_statuses=venue_statuses,
                fetched_at=cached.fetched_at,
                refresh_after=fetched_at + timedelta(seconds=retry_seconds),
                consecutive_failures=consecutive_failures,
                circuit_open_until=circuit_open_until,
            )
            logger.warning(
                "Serving stale crypto market cache underlying=%s failures=%s retry_in=%ss circuit_open=%s",
                underlying,
                consecutive_failures,
                retry_seconds,
                circuit_open_until is not None,
            )
        else:
            retry_seconds = DEGRADED_CRYPTO_MARKET_RETRY_SECONDS
            payload = CachedMarketPayload(
                quotes=[],
                venue_statuses=venue_statuses,
                fetched_at=fetched_at,
                refresh_after=fetched_at + timedelta(seconds=retry_seconds),
                consecutive_failures=1,
            )

        self._cache[cache_key] = payload
        self._latest_venue_statuses = venue_statuses.copy()
        return payload

    def _build_snapshot_from_payload(
        self,
        payload: CachedMarketPayload,
        underlying: str,
        option_type: str,
        expiry: str,
        sort_by: str,
        hide_stale: bool,
        limit: int,
    ):
        return self.store.build_snapshot(
            quotes=payload.quotes,
            underlying=underlying,
            option_type=option_type,
            expiry=expiry,
            sort_by=sort_by,
            hide_stale=hide_stale,
            limit=limit,
            venue_statuses=payload.venue_statuses,
            as_of=isoformat_z(payload.fetched_at),
        )

    async def get_kline_ohlcv(
        self,
        symbol: str = "BTC",
        timeframe: str = "1h",
        limit: int = 120,
        exchange: str = "okx",
    ) -> KlineResponse:
        exchange_key = exchange.strip().lower()
        symbol_key = symbol.strip().upper()
        execution_symbol = symbol_key

        if exchange_key not in ALLOWED_KLINE_EXCHANGES:
            raise ValueError(f"Exchange '{exchange}' not supported")
        is_equity = symbol_key not in CRYPTO_KLINE_SYMBOLS
        if is_equity:
            universe = await self.get_equity_option_universe()
            member = next(
                (item for item in universe["data"] if item["symbol"] == symbol_key),
                None,
            )
            if not member or member.get("kline_available") is not True:
                raise ValueError(f"Symbol '{symbol}' has no verified delayed K-line source")
            exchange_key = "yahoo"
            execution_symbol = str(member.get("kline_execution_symbol") or "").upper()
            if not execution_symbol:
                raise ValueError(f"Symbol '{symbol}' has no verified delayed K-line source")
        if timeframe not in ALLOWED_KLINE_TIMEFRAMES:
            raise ValueError(f"Timeframe '{timeframe}' not supported")
        if is_equity and timeframe not in EQUITY_KLINE_TIMEFRAMES:
            raise ValueError(f"Timeframe '{timeframe}' is not available for delayed US-equity K-lines")

        # Public marketing pages use a fixed window so query parameters cannot
        # multiply upstream exchange requests by bypassing cache keys.
        safe_limit = PUBLIC_KLINE_LIMIT
        cache_key = f"{exchange_key}:{symbol_key}:{timeframe}:{safe_limit}"
        now = utcnow()
        cached = self._kline_cache.get(cache_key)
        if cached and now < cached.refresh_after:
            return cached.response.model_copy(update={"cached": True})

        lock = self._kline_refresh_locks.setdefault(cache_key, asyncio.Lock())
        async with lock:
            cached = self._kline_cache.get(cache_key)
            now = utcnow()
            if cached and now < cached.refresh_after:
                return cached.response.model_copy(update={"cached": True})
            try:
                return await self._refresh_kline_with_fallback(
                    exchange=exchange_key,
                    symbol=symbol_key,
                    execution_symbol=execution_symbol,
                    timeframe=timeframe,
                    limit=safe_limit,
                    cache_key=cache_key,
                )
            except Exception:
                if cached:
                    logger.exception("K-line refresh failed; serving stale cache")
                    return cached.response.model_copy(update={"cached": True, "stale": True})
                raise

    async def _refresh_kline_with_fallback(
        self,
        exchange: str,
        symbol: str,
        timeframe: str,
        limit: int,
        cache_key: str,
        execution_symbol: str | None = None,
    ) -> KlineResponse:
        last_error: Exception | None = None
        for candidate in self._kline_exchange_candidates(exchange, symbol):
            try:
                return await self._refresh_kline_payload(
                    exchange=candidate,
                    symbol=symbol,
                    execution_symbol=execution_symbol or symbol,
                    timeframe=timeframe,
                    limit=limit,
                    cache_key=cache_key,
                )
            except Exception as exc:
                last_error = exc
                logger.warning(
                    "K-line refresh failed for %s %s %s; trying next upstream",
                    candidate,
                    symbol,
                    timeframe,
                    exc_info=True,
                )

        raise RuntimeError(f"K-line upstream unavailable for {symbol} {timeframe}") from last_error

    @staticmethod
    def _kline_exchange_candidates(exchange: str, symbol: str) -> list[str]:
        if symbol not in CRYPTO_KLINE_SYMBOLS:
            return ["yahoo"]
        candidates = [exchange]
        for fallback in ("okx", "binance"):
            if fallback not in candidates:
                candidates.append(fallback)
        return candidates

    async def get_equity_option_universe(self) -> dict:
        cache_key = "universe"
        cached = self._equity_option_cache.get(cache_key)
        now = utcnow()
        if cached and now < cached.refresh_after:
            return cached.payload
        lock = self._equity_option_refresh_locks.setdefault(cache_key, asyncio.Lock())
        async with lock:
            cached = self._equity_option_cache.get(cache_key)
            now = utcnow()
            if cached and now < cached.refresh_after:
                return cached.payload
            payload = await self._get_qdp_json("/v1/live/equity/options-universe", {})
            self._validate_equity_option_universe(payload)
            payload = self._augment_equity_option_universe(payload)
            self._equity_option_cache[cache_key] = CachedEquityOptionPayload(
                payload=payload,
                refresh_after=now + timedelta(seconds=60),
            )
            return payload

    @staticmethod
    def _augment_equity_option_universe(payload: dict) -> dict:
        data = payload.get("data")
        existing = {}
        if isinstance(data, list):
            for item in data:
                if not isinstance(item, dict) or not isinstance(item.get("symbol"), str):
                    continue
                symbol = item["symbol"].strip().upper()
                if symbol:
                    existing[symbol] = {**item, "symbol": symbol}

        ranked_items = sorted(
            existing.values(),
            key=lambda item: (
                int(item.get("rank") or 10**9),
                str(item.get("symbol") or ""),
            ),
        )

        augmented = []
        for rank, source_item in enumerate(ranked_items[:50], start=1):
            item = dict(source_item)
            item["rank"] = rank
            item["symbol"] = str(item.get("symbol") or "").strip().upper()
            item.setdefault("last_price", "0")
            item.setdefault("volume", "0")
            item.setdefault("turnover_usd", "0")
            item.setdefault("option_data_available", True)
            execution_symbol = MarketAggregationService._yahoo_equity_symbol(item["symbol"])
            item["kline_available"] = execution_symbol is not None
            item["kline_execution_symbol"] = execution_symbol
            augmented.append(item)

        return {**payload, "data": augmented}

    @staticmethod
    def _yahoo_equity_symbol(reference_symbol: str) -> str | None:
        normalized = reference_symbol.strip().upper()
        if normalized and all(character.isascii() and (character.isalnum() or character == ".") for character in normalized):
            return normalized.replace(".", "-")
        return None

    @staticmethod
    def _validate_equity_option_universe(payload: dict) -> None:
        data = payload.get("data")
        if (
            payload.get("schema_version") != "control.us_equity_top_turnover_universe.v1"
            or payload.get("source") != "nasdaq_screener"
            or payload.get("ranking_metric") != "last_price_times_session_volume_usd"
            or not payload.get("option_chain_verified")
            or not isinstance(data, list)
            or not data
            or payload.get("universe_complete") is not True
            or payload.get("missing_count") != 0
            or any(
                not isinstance(item, dict)
                or not isinstance(item.get("symbol"), str)
                or not item["symbol"].strip()
                for item in data
            )
        ):
            raise RuntimeError("QDP equity option universe failed integrity checks")

    async def get_equity_option_chain(self, symbol: str, limit: int = 2000) -> dict:
        symbol_key = symbol.strip().upper()
        if not symbol_key or len(symbol_key) > 8 or not symbol_key.replace(".", "").isalnum():
            raise ValueError(f"Symbol '{symbol}' not supported")
        universe = await self.get_equity_option_universe()
        allowed_symbols = {
            item["symbol"].strip().upper()
            for item in universe["data"]
            if item.get("option_data_available", True)
        }
        if symbol_key not in allowed_symbols:
            raise ValueError(f"Symbol '{symbol}' not in the verified option universe")
        # The public UI renders one expiry at a time. Bound each response and
        # coalesce concurrent reads per symbol to protect QDP from scrapers.
        bounded_limit = min(max(limit, 1), PUBLIC_EQUITY_OPTION_CHAIN_LIMIT)
        cache_key = f"chain:{symbol_key}:{bounded_limit}"
        cached = self._equity_option_cache.get(cache_key)
        now = utcnow()
        if cached and now < cached.refresh_after:
            return cached.payload
        lock = self._equity_option_refresh_locks.setdefault(cache_key, asyncio.Lock())
        async with lock:
            cached = self._equity_option_cache.get(cache_key)
            now = utcnow()
            if cached and now < cached.refresh_after:
                return cached.payload
            payload = await self._get_qdp_json(
                "/v1/live/equity/options-chain",
                {"instrument": f"{symbol_key}.US", "limit": str(bounded_limit)},
            )
            self._validate_equity_option_chain(payload)
            self._equity_option_cache[cache_key] = CachedEquityOptionPayload(
                payload=payload,
                refresh_after=now + timedelta(seconds=90),
            )
            return payload

    async def get_equity_options_turnover_breadth(self) -> EquityOptionsMarketSummaryResponse:
        cache_key = f"option-breadth:{PUBLIC_EQUITY_MARKET_BREADTH_SIZE}"
        cached = self._equity_option_cache.get(cache_key)
        now = utcnow()
        if cached and now < cached.refresh_after:
            return EquityOptionsMarketSummaryResponse.model_validate(cached.payload)

        lock = self._equity_option_refresh_locks.setdefault(cache_key, asyncio.Lock())
        async with lock:
            cached = self._equity_option_cache.get(cache_key)
            now = utcnow()
            if cached and now < cached.refresh_after:
                return EquityOptionsMarketSummaryResponse.model_validate(cached.payload)

            universe = await self.get_equity_option_universe()
            eligible = sorted(
                (
                    item
                    for item in universe["data"]
                    if item.get("option_data_available", True)
                ),
                key=lambda item: (
                    int(item.get("rank") or 10**9),
                    str(item.get("symbol") or ""),
                ),
            )[:PUBLIC_EQUITY_MARKET_BREADTH_SIZE]
            results = await asyncio.gather(
                *(
                    self.get_equity_option_chain(
                        str(item["symbol"]),
                        PUBLIC_EQUITY_OPTION_CHAIN_LIMIT,
                    )
                    for item in eligible
                ),
                return_exceptions=True,
            )

            components: list[EquityOptionsMarketComponent] = []
            for item, result in zip(eligible, results):
                symbol = str(item["symbol"]).strip().upper()
                if isinstance(result, asyncio.CancelledError):
                    raise result
                if isinstance(result, BaseException):
                    logger.warning(
                        "US-equity breadth chain unavailable for symbol=%s: %s",
                        symbol,
                        result,
                    )
                    continue
                try:
                    components.append(
                        self._summarize_equity_option_component(item, result)
                    )
                except (TypeError, ValueError, RuntimeError) as exc:
                    logger.warning(
                        "US-equity breadth chain unusable for symbol=%s: %s",
                        symbol,
                        exc,
                    )

            summary = (
                self._aggregate_equity_option_components(components)
                if len(components) >= 2
                else None
            )
            if len(components) == PUBLIC_EQUITY_MARKET_BREADTH_SIZE:
                status = "available"
                warning = None
            elif summary is not None:
                status = "partial"
                warning = "partial_verified_chain_coverage"
            else:
                status = "unavailable"
                warning = "insufficient_verified_chain_coverage"

            response = EquityOptionsMarketSummaryResponse(
                status=status,
                market="us_equity",
                methodology="top_3_turnover_equal_weight",
                source="qdp_equity_option_chain_breadth",
                as_of=min((item.as_of for item in components), default=None),
                delayed=any(item.delayed for item in components),
                coverage=EquityMarketCoverage(
                    requested=PUBLIC_EQUITY_MARKET_BREADTH_SIZE,
                    available=len(components),
                    symbols=[item.symbol for item in components],
                ),
                summary=summary,
                components=components,
                warning=warning,
            )
            payload = response.model_dump(by_alias=True)
            self._equity_option_cache[cache_key] = CachedEquityOptionPayload(
                payload=payload,
                refresh_after=now + timedelta(seconds=60),
            )
            return response

    async def get_equity_market_summary(self) -> EquityMarketSummaryResponse:
        cache_key = "equity-market-summary:qqq-spy-dia"
        cached = self._equity_option_cache.get(cache_key)
        now = utcnow()
        if cached and now < cached.refresh_after:
            return EquityMarketSummaryResponse.model_validate(cached.payload)

        lock = self._equity_option_refresh_locks.setdefault(cache_key, asyncio.Lock())
        async with lock:
            cached = self._equity_option_cache.get(cache_key)
            now = utcnow()
            if cached and now < cached.refresh_after:
                return EquityMarketSummaryResponse.model_validate(cached.payload)

            try:
                persisted = await self._load_persisted_equity_market_summary()
            except Exception as exc:
                logger.warning("Unable to read persisted US-equity market snapshot: %s", exc)
                persisted = None
            if persisted is not None:
                response, generated_at = persisted
                age_seconds = max(int((now - generated_at).total_seconds()), 0)
                if age_seconds <= EQUITY_MARKET_REFRESH_SECONDS + 2 * 60:
                    self._equity_option_cache[cache_key] = CachedEquityOptionPayload(
                        payload=response.model_dump(by_alias=True),
                        refresh_after=now + timedelta(seconds=60),
                    )
                    return response

            symbols = list(PUBLIC_EQUITY_BENCHMARKS)
            results = await asyncio.gather(
                *(self._get_equity_benchmark_kline(symbol) for symbol in symbols),
                self.get_equity_options_turnover_breadth(),
                return_exceptions=True,
            )

            components: list[EquityMarketBenchmarkComponent] = []
            for symbol, result in zip(symbols, results[: len(symbols)]):
                if isinstance(result, asyncio.CancelledError):
                    raise result
                if isinstance(result, BaseException):
                    logger.warning(
                        "US-equity benchmark unavailable for symbol=%s: %s",
                        symbol,
                        result,
                    )
                    continue
                try:
                    components.append(self._summarize_equity_benchmark(symbol, result))
                except (TypeError, ValueError, RuntimeError) as exc:
                    logger.warning(
                        "US-equity benchmark unusable for symbol=%s: %s",
                        symbol,
                        exc,
                    )

            option_result = results[-1]
            if isinstance(option_result, asyncio.CancelledError):
                raise option_result
            option_breadth = (
                self._empty_equity_option_breadth()
                if isinstance(option_result, BaseException)
                else option_result
            )
            if isinstance(option_result, BaseException):
                logger.warning("Auxiliary US-equity option breadth unavailable: %s", option_result)

            summary = (
                self._aggregate_equity_benchmark_components(components)
                if len(components) >= 2
                else None
            )
            if len(components) == len(symbols):
                status = "available"
                warning = None
            elif summary is not None:
                status = "partial"
                warning = "partial_benchmark_coverage"
            else:
                status = "unavailable"
                warning = "insufficient_benchmark_coverage"

            response = EquityMarketSummaryResponse(
                status=status,
                market="us_equity",
                methodology="qqq_spy_dia_equal_weight_price_regime",
                source="yahoo_delayed_benchmark_bars",
                as_of=min((item.observed_at for item in components), default=None),
                delayed=True,
                coverage=EquityMarketCoverage(
                    requested=len(symbols),
                    available=len(components),
                    symbols=[item.symbol for item in components],
                ),
                summary=summary,
                benchmarks=components,
                option_breadth=option_breadth,
                warning=warning,
            )
            await self._persist_equity_market_summary(response)
            self._equity_option_cache[cache_key] = CachedEquityOptionPayload(
                payload=response.model_dump(by_alias=True),
                refresh_after=now + timedelta(seconds=60),
            )
            return response

    async def refresh_equity_market_snapshot(self) -> EquityMarketSummaryResponse:
        """Refresh and durably record the benchmark market state.

        This is called by the landing worker on a fixed cadence so the public
        endpoint is backed by a shared snapshot instead of request timing.
        """

        return await self.get_equity_market_summary()

    async def get_equity_market_readiness(self) -> dict[str, object]:
        """Return the business readiness of the US-equity market data path."""

        if not settings.QDP_MARKET_API_TOKEN.strip():
            return {
                "ready": False,
                "reason": "qdp_market_api_token_missing",
                "snapshotAgeSeconds": None,
                "snapshotStatus": None,
            }

        try:
            persisted = await self._load_persisted_equity_market_summary()
        except Exception as exc:
            logger.warning("US-equity market readiness database check failed: %s", exc)
            return {
                "ready": False,
                "reason": "snapshot_store_unavailable",
                "snapshotAgeSeconds": None,
                "snapshotStatus": None,
            }

        if persisted is None:
            return {
                "ready": False,
                "reason": "market_snapshot_missing",
                "snapshotAgeSeconds": None,
                "snapshotStatus": None,
            }

        response, generated_at = persisted
        age_seconds = max(int((utcnow() - generated_at).total_seconds()), 0)
        ready = (
            response.status == "available"
            and age_seconds <= EQUITY_MARKET_READINESS_MAX_AGE_SECONDS
        )
        return {
            "ready": ready,
            "reason": "ok" if ready else "market_snapshot_stale_or_partial",
            "snapshotAgeSeconds": age_seconds,
            "snapshotStatus": response.status,
        }

    async def _load_persisted_equity_market_summary(
        self,
    ) -> tuple[EquityMarketSummaryResponse, datetime] | None:
        async with async_session_maker() as session:
            snapshot = await session.scalar(
                select(EquityMarketSnapshot).where(
                    EquityMarketSnapshot.snapshot_key == EQUITY_MARKET_SNAPSHOT_KEY
                )
            )
            if snapshot is None:
                return None
            try:
                response = EquityMarketSummaryResponse.model_validate(
                    json.loads(snapshot.payload_json)
                )
            except (TypeError, ValueError, json.JSONDecodeError) as exc:
                logger.warning("Persisted US-equity market snapshot is invalid: %s", exc)
                return None
            generated_at = snapshot.generated_at
            if generated_at.tzinfo is None:
                generated_at = generated_at.replace(tzinfo=timezone.utc)
            return response, generated_at

    async def _persist_equity_market_summary(
        self,
        response: EquityMarketSummaryResponse,
    ) -> None:
        payload_json = json.dumps(
            response.model_dump(by_alias=True),
            ensure_ascii=False,
            separators=(",", ":"),
        )
        observed_at = self._parse_snapshot_datetime(response.as_of)
        generated_at = utcnow().replace(tzinfo=None)
        try:
            async with async_session_maker() as session:
                snapshot = await session.scalar(
                    select(EquityMarketSnapshot).where(
                        EquityMarketSnapshot.snapshot_key == EQUITY_MARKET_SNAPSHOT_KEY
                    )
                )
                if snapshot is None:
                    snapshot = EquityMarketSnapshot(
                        snapshot_key=EQUITY_MARKET_SNAPSHOT_KEY,
                        status=response.status,
                        source=response.source,
                        observed_at=observed_at,
                        generated_at=generated_at,
                        payload_json=payload_json,
                    )
                    session.add(snapshot)
                else:
                    snapshot.status = response.status
                    snapshot.source = response.source
                    snapshot.observed_at = observed_at
                    snapshot.generated_at = generated_at
                    snapshot.payload_json = payload_json
                await session.commit()
        except Exception as exc:
            # A transient persistence failure must be visible to readiness and
            # operators, but should not turn a valid delayed public response
            # into a 5xx solely because the cache store is unavailable.
            logger.exception("Failed to persist US-equity market snapshot: %s", exc)

    @staticmethod
    def _parse_snapshot_datetime(value: str | None) -> datetime | None:
        if not value:
            return None
        try:
            parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            return None
        if parsed.tzinfo is not None:
            return parsed.astimezone(timezone.utc).replace(tzinfo=None)
        return parsed

    async def _get_equity_benchmark_kline(self, symbol: str) -> KlineResponse:
        symbol_key = symbol.strip().upper()
        if symbol_key not in PUBLIC_EQUITY_BENCHMARKS:
            raise ValueError(f"Benchmark symbol '{symbol}' not supported")

        cache_key = f"benchmark:yahoo:{symbol_key}:1d:{PUBLIC_EQUITY_BENCHMARK_KLINE_LIMIT}"
        cached = self._kline_cache.get(cache_key)
        now = utcnow()
        if cached and now < cached.refresh_after:
            return cached.response.model_copy(update={"cached": True})

        lock = self._kline_refresh_locks.setdefault(cache_key, asyncio.Lock())
        async with lock:
            cached = self._kline_cache.get(cache_key)
            now = utcnow()
            if cached and now < cached.refresh_after:
                return cached.response.model_copy(update={"cached": True})
            try:
                return await self._refresh_kline_payload(
                    exchange="yahoo",
                    symbol=symbol_key,
                    execution_symbol=symbol_key,
                    timeframe="1d",
                    limit=PUBLIC_EQUITY_BENCHMARK_KLINE_LIMIT,
                    cache_key=cache_key,
                )
            except Exception:
                if cached:
                    logger.exception(
                        "US-equity benchmark refresh failed; serving stale cache for %s",
                        symbol_key,
                    )
                    return cached.response.model_copy(update={"cached": True, "stale": True})
                raise

    @classmethod
    def _summarize_equity_benchmark(
        cls,
        symbol: str,
        payload: KlineResponse,
    ) -> EquityMarketBenchmarkComponent:
        candles = sorted(payload.data, key=lambda candle: candle.timestamp)
        if len(candles) < 21:
            raise RuntimeError("benchmark K-line requires at least 21 complete daily bars")
        if not payload.as_of:
            raise RuntimeError("benchmark K-line has no fetch timestamp")
        try:
            fetched_at = datetime.fromisoformat(payload.as_of.replace("Z", "+00:00"))
        except ValueError as exc:
            raise RuntimeError("benchmark K-line has an invalid fetch timestamp") from exc
        if fetched_at.tzinfo is None:
            fetched_at = fetched_at.replace(tzinfo=timezone.utc)
        latest_source_at = datetime.fromtimestamp(
            candles[-1].timestamp / 1000,
            tz=timezone.utc,
        )
        source_age_seconds = (fetched_at - latest_source_at).total_seconds()
        if (
            source_age_seconds < -15 * 60
            or source_age_seconds > MAX_EQUITY_BENCHMARK_CANDLE_AGE_SECONDS
        ):
            raise RuntimeError(
                "benchmark K-line is outside the permitted freshness window"
            )
        window = candles[-21:]
        closes = [float(candle.close) for candle in window]
        volumes = [float(candle.volume) for candle in window]
        if any(not math.isfinite(value) or value <= 0 for value in closes):
            raise RuntimeError("benchmark K-line contains invalid closing prices")
        if any(not math.isfinite(value) or value < 0 for value in volumes):
            raise RuntimeError("benchmark K-line contains invalid volumes")

        def percentage_change(previous: float, current: float) -> float:
            return (current / previous - 1) * 100

        day_change = percentage_change(closes[-2], closes[-1])
        week_change = percentage_change(closes[-6], closes[-1])
        month_change = percentage_change(closes[0], closes[-1])
        log_returns = [
            math.log(current / previous)
            for previous, current in zip(closes, closes[1:])
        ]
        return_mean = sum(log_returns) / len(log_returns)
        return_variance = sum(
            (value - return_mean) ** 2 for value in log_returns
        ) / max(len(log_returns) - 1, 1)
        realized_volatility = math.sqrt(return_variance) * math.sqrt(252) * 100
        prior_volume = sum(volumes[:-1]) / len(volumes[:-1])
        volume_ratio = volumes[-1] / prior_volume if prior_volume > 0 else 1.0
        normalized_momentum = (
            day_change * 0.45
            + (week_change / 5) * 0.30
            + (month_change / 20) * 0.25
        )
        direction = (
            "mixed"
            if abs(normalized_momentum) < 0.12
            else "riskOn" if normalized_momentum > 0 else "riskOff"
        )
        score = cls._bounded_equity_state_score(
            10
            + min(abs(day_change) / 3, 1) * 20
            + min(abs(week_change) / 6, 1) * 15
            + min(abs(month_change) / 12, 1) * 15
            + min(realized_volatility / 45, 1) * 30
            + min(max((volume_ratio - 0.5) / 1.5, 0), 1) * 10
        )
        observed_at = datetime.fromtimestamp(
            window[-1].timestamp / 1000,
            tz=timezone.utc,
        ).isoformat().replace("+00:00", "Z")
        return EquityMarketBenchmarkComponent(
            symbol=symbol,
            index_name=PUBLIC_EQUITY_BENCHMARKS[symbol],
            observed_at=observed_at,
            delayed=True,
            stale=payload.stale,
            latest_price=closes[-1],
            day_change_pct=round(day_change, 4),
            week_change_pct=round(week_change, 4),
            month_change_pct=round(month_change, 4),
            realized_volatility=round(realized_volatility, 4),
            volume_ratio=round(volume_ratio, 4),
            state_score=score,
            direction=direction,
        )

    @classmethod
    def _aggregate_equity_benchmark_components(
        cls,
        components: list[EquityMarketBenchmarkComponent],
    ) -> EquityMarketBenchmarkMetrics:
        count = len(components)
        if count < 2:
            raise ValueError("at least two benchmark components are required")
        state_score = cls._bounded_equity_state_score(
            sum(item.state_score for item in components) / count
        )
        risk_on = sum(item.direction == "riskOn" for item in components)
        risk_off = sum(item.direction == "riskOff" for item in components)
        direction = (
            "riskOn"
            if risk_on > count / 2
            else "riskOff" if risk_off > count / 2 else "mixed"
        )
        regime = (
            "stressed"
            if state_score >= 78
            else "active" if state_score >= 60
            else "balanced" if state_score >= 35
            else "quiet"
        )

        def average(field: str) -> float:
            return round(
                sum(float(getattr(item, field)) for item in components) / count,
                4,
            )

        return EquityMarketBenchmarkMetrics(
            state_score=state_score,
            direction=direction,
            regime=regime,
            average_day_change_pct=average("day_change_pct"),
            average_week_change_pct=average("week_change_pct"),
            average_month_change_pct=average("month_change_pct"),
            average_realized_volatility=average("realized_volatility"),
            positive_benchmarks=sum(item.month_change_pct > 0 for item in components),
            negative_benchmarks=sum(item.month_change_pct < 0 for item in components),
        )

    @staticmethod
    def _empty_equity_option_breadth() -> EquityOptionsMarketSummaryResponse:
        return EquityOptionsMarketSummaryResponse(
            status="unavailable",
            market="us_equity",
            methodology="top_3_turnover_equal_weight",
            source="qdp_equity_option_chain_breadth",
            as_of=None,
            delayed=True,
            coverage=EquityMarketCoverage(requested=3, available=0, symbols=[]),
            summary=None,
            components=[],
            warning="option_breadth_unavailable",
        )

    @staticmethod
    def _equity_option_field_value(row: dict, field: str) -> float | None:
        raw = row.get(field)
        if isinstance(raw, dict):
            if raw.get("quality", "observed") != "observed":
                return None
            raw = raw.get("value")
        try:
            value = float(raw)
        except (TypeError, ValueError):
            return None
        return value if math.isfinite(value) else None

    @staticmethod
    def _bounded_equity_state_score(value: float) -> int:
        return round(min(100.0, max(1.0, value)))

    @classmethod
    def _summarize_equity_option_component(
        cls,
        universe_member: dict,
        chain: dict,
    ) -> EquityOptionsMarketComponent:
        rows = chain.get("data")
        if not isinstance(rows, list) or not rows:
            raise RuntimeError("verified option chain has no rows")
        snapshot_written_at = str(chain.get("snapshot_written_at") or "").strip()
        if not snapshot_written_at:
            raise RuntimeError("verified option chain has no snapshot timestamp")

        observed_rows = [row for row in rows if isinstance(row, dict)]
        call_open_interest = sum(
            cls._equity_option_field_value(row, "open_interest") or 0.0
            for row in observed_rows
            if row.get("option_kind") == "call"
        )
        put_open_interest = sum(
            cls._equity_option_field_value(row, "open_interest") or 0.0
            for row in observed_rows
            if row.get("option_kind") == "put"
        )
        total_open_interest = call_open_interest + put_open_interest
        if total_open_interest <= 0:
            raise RuntimeError("verified option chain has no observed open interest")

        total_volume = sum(
            cls._equity_option_field_value(row, "session_volume") or 0.0
            for row in observed_rows
        )
        underlying_prices = [
            value
            for row in observed_rows
            if (value := cls._equity_option_field_value(row, "underlying_price"))
            is not None
            and value > 0
        ]
        fallback_price = cls._numeric_value(universe_member.get("last_price"))
        reference_price = (
            median(underlying_prices)
            if underlying_prices
            else fallback_price if fallback_price > 0 else None
        )
        atm_rows = (
            [
                row
                for row in observed_rows
                if (
                    (strike := cls._equity_option_field_value(row, "strike_price"))
                    is not None
                    and abs(strike - reference_price) / reference_price <= 0.025
                )
            ]
            if reference_price
            else observed_rows[:16]
        )
        atm_open_interest = sum(
            cls._equity_option_field_value(row, "open_interest") or 0.0
            for row in atm_rows
        )
        atm_iv_values = [
            value
            for row in atm_rows
            if (value := cls._equity_option_field_value(row, "implied_volatility"))
            is not None
        ]
        spreads = []
        for row in observed_rows:
            bid = cls._equity_option_field_value(row, "bid_price")
            ask = cls._equity_option_field_value(row, "ask_price")
            if bid is None or ask is None or bid < 0 or ask <= 0 or ask < bid:
                continue
            midpoint = (bid + ask) / 2
            if midpoint > 0:
                spreads.append((ask - bid) / midpoint * 100)

        skew = (call_open_interest - put_open_interest) / total_open_interest
        turnover = total_volume / total_open_interest
        atm_concentration = atm_open_interest / total_open_interest
        average_spread = sum(spreads) / len(spreads) if spreads else None
        spread_quality = (
            0.5
            if average_spread is None
            else min(1.0, max(0.0, 1 - average_spread / 12))
        )
        score = cls._bounded_equity_state_score(
            atm_concentration * 42
            + min(max(turnover * 75, 0), 24)
            + abs(skew) * 18
            + spread_quality * 8
            + 8
        )
        direction = (
            "twoSided"
            if abs(skew) < 0.12
            else "callHeavy" if skew > 0 else "putHeavy"
        )

        return EquityOptionsMarketComponent(
            symbol=str(universe_member["symbol"]).strip().upper(),
            rank=int(universe_member.get("rank") or 0),
            turnover_usd=cls._numeric_value(universe_member.get("turnover_usd")),
            as_of=snapshot_written_at,
            delayed=chain.get("delayed") is True,
            source_age_seconds=max(int(chain.get("source_age_seconds") or 0), 0),
            total_contracts=len(observed_rows),
            total_open_interest=total_open_interest,
            session_volume=total_volume,
            call_open_interest=call_open_interest,
            put_open_interest=put_open_interest,
            atm_iv=sum(atm_iv_values) / len(atm_iv_values) if atm_iv_values else None,
            state_score=score,
            direction=direction,
        )

    @staticmethod
    def _numeric_value(raw: object) -> float:
        try:
            value = float(raw)
        except (TypeError, ValueError):
            return 0.0
        return value if math.isfinite(value) else 0.0

    @classmethod
    def _aggregate_equity_option_components(
        cls,
        components: list[EquityOptionsMarketComponent],
    ) -> EquityOptionsMarketMetrics:
        state_score = cls._bounded_equity_state_score(
            sum(item.state_score for item in components) / len(components)
        )
        normalized_skews = [
            (item.call_open_interest - item.put_open_interest)
            / item.total_open_interest
            for item in components
        ]
        breadth_skew = sum(normalized_skews) / len(normalized_skews)
        direction = (
            "twoSided"
            if abs(breadth_skew) < 0.12
            else "callHeavy" if breadth_skew > 0 else "putHeavy"
        )
        regime = (
            "stressed"
            if state_score >= 78
            else "active" if state_score >= 60
            else "balanced" if state_score >= 35
            else "quiet"
        )
        atm_iv_values = [item.atm_iv for item in components if item.atm_iv is not None]
        return EquityOptionsMarketMetrics(
            state_score=state_score,
            direction=direction,
            regime=regime,
            total_contracts=sum(item.total_contracts for item in components),
            total_open_interest=sum(item.total_open_interest for item in components),
            session_volume=sum(item.session_volume for item in components),
            call_open_interest=sum(item.call_open_interest for item in components),
            put_open_interest=sum(item.put_open_interest for item in components),
            atm_iv=sum(atm_iv_values) / len(atm_iv_values) if atm_iv_values else None,
            source_age_seconds=max(item.source_age_seconds for item in components),
        )

    @staticmethod
    def _is_us_equity_reference_market_open(now: datetime) -> bool:
        eastern = now.astimezone(US_EQUITY_REFERENCE_TIME_ZONE)
        session_end = (
            time(13, 15)
            if MarketAggregationService._is_standard_early_close(eastern.date())
            else US_EQUITY_DELAYED_COLLECTION_END
        )
        return (
            MarketAggregationService._is_us_equity_trading_day(eastern.date())
            and US_EQUITY_REGULAR_SESSION_START <= eastern.time() < session_end
        )

    @staticmethod
    def _is_us_equity_opening_grace(now: datetime) -> bool:
        eastern = now.astimezone(US_EQUITY_REFERENCE_TIME_ZONE)
        return (
            MarketAggregationService._is_us_equity_trading_day(eastern.date())
            and US_EQUITY_REGULAR_SESSION_START <= eastern.time() < US_EQUITY_OPENING_GRACE_END
        )

    @staticmethod
    def _is_us_equity_trading_day(value: date) -> bool:
        return value.weekday() < 5 and not MarketAggregationService._is_us_market_holiday(value)

    @staticmethod
    def _is_us_market_holiday(value: date) -> bool:
        year = value.year
        fixed_holidays = ((1, 1), (6, 19), (7, 4), (12, 25))
        if any(
            MarketAggregationService._observed_fixed_holiday(year, month, day) == value
            for month, day in fixed_holidays
        ):
            return True
        return value in {
            MarketAggregationService._nth_weekday(year, 1, 0, 3),
            MarketAggregationService._nth_weekday(year, 2, 0, 3),
            MarketAggregationService._last_weekday(year, 5, 0),
            MarketAggregationService._nth_weekday(year, 9, 0, 1),
            MarketAggregationService._nth_weekday(year, 11, 3, 4),
            MarketAggregationService._good_friday(year),
        }

    @staticmethod
    def _is_standard_early_close(value: date) -> bool:
        year = value.year
        thanksgiving_friday = (
            MarketAggregationService._nth_weekday(year, 11, 3, 4) + timedelta(days=1)
        )
        return value in {
            thanksgiving_friday,
            date(year, 7, 3),
            date(year, 12, 24),
        } and MarketAggregationService._is_us_equity_trading_day(value)

    @staticmethod
    def _observed_fixed_holiday(year: int, month: int, day: int) -> date:
        actual = date(year, month, day)
        if actual.weekday() == 5:
            return actual - timedelta(days=1)
        if actual.weekday() == 6:
            return actual + timedelta(days=1)
        return actual

    @staticmethod
    def _nth_weekday(year: int, month: int, weekday: int, ordinal: int) -> date:
        first = date(year, month, 1)
        offset = (weekday - first.weekday()) % 7
        return first + timedelta(days=offset + 7 * (ordinal - 1))

    @staticmethod
    def _last_weekday(year: int, month: int, weekday: int) -> date:
        first_next_month = (
            date(year + 1, 1, 1) if month == 12 else date(year, month + 1, 1)
        )
        last = first_next_month - timedelta(days=1)
        return last - timedelta(days=(last.weekday() - weekday) % 7)

    @staticmethod
    def _good_friday(year: int) -> date:
        a = year % 19
        b = year // 100
        c = year % 100
        d = b // 4
        e = b % 4
        f = (b + 8) // 25
        g = (b - f + 1) // 3
        h = (19 * a + b - d - g + 15) % 30
        i = c // 4
        k = c % 4
        l = (32 + 2 * e + 2 * i - h - k) % 7
        m = (a + 11 * h + 22 * l) // 451
        month = (h + l - 7 * m + 114) // 31
        day = (h + l - 7 * m + 114) % 31 + 1
        return date(year, month, day) - timedelta(days=2)

    @classmethod
    def _maximum_public_equity_option_chain_age_seconds(cls, now: datetime) -> int:
        if cls._is_us_equity_reference_market_open(
            now
        ) and not cls._is_us_equity_opening_grace(now):
            return MAX_PUBLIC_EQUITY_OPTION_CHAIN_AGE_SECONDS
        return MAX_CLOSED_EQUITY_OPTION_CHAIN_AGE_SECONDS

    @classmethod
    def _validate_equity_option_chain(
        cls,
        payload: dict,
        now: datetime | None = None,
    ) -> None:
        data = payload.get("data")
        source_age_seconds = payload.get("source_age_seconds")
        observed_at = now or utcnow()
        maximum_age_seconds = cls._maximum_public_equity_option_chain_age_seconds(observed_at)
        if (
            payload.get("reference_market_only") is not True
            or payload.get("truncated") is True
            or not isinstance(source_age_seconds, int)
            or not 0 <= source_age_seconds <= maximum_age_seconds
            or not isinstance(data, list)
            or payload.get("total_rows") != len(data)
            or payload.get("returned_rows") != len(data)
        ):
            raise RuntimeError("QDP equity option chain failed integrity checks")

    async def _get_qdp_json(self, path: str, params: dict[str, str]) -> dict:
        headers = {}
        if settings.QDP_MARKET_API_TOKEN:
            headers["Authorization"] = f"Bearer {settings.QDP_MARKET_API_TOKEN}"
        async with httpx.AsyncClient(timeout=15.0, trust_env=False) as client:
            response = await client.get(
                f"{settings.QDP_MARKET_API_URL.rstrip('/')}{path}",
                params=params,
                headers=headers,
            )
            response.raise_for_status()
            payload = response.json()
        if not isinstance(payload, dict):
            raise RuntimeError("QDP returned a non-object response")
        return payload

    async def _refresh_kline_payload(
        self,
        exchange: str,
        symbol: str,
        execution_symbol: str,
        timeframe: str,
        limit: int,
        cache_key: str,
    ) -> KlineResponse:
        trading_pair = KLINE_PAIR_MAP.get(exchange, {}).get(
            execution_symbol,
            execution_symbol if exchange == "yahoo" else f"{execution_symbol}/USDT:USDT",
        )
        async with self._kline_upstream_semaphore:
            rows = await asyncio.to_thread(
                self._fetch_ohlcv_sync,
                exchange,
                execution_symbol,
                trading_pair,
                timeframe,
                limit,
            )
        fetched_at = utcnow()
        candles = self._build_kline_candles(rows)
        response = KlineResponse(
            data=candles,
            count=len(candles),
            symbol=symbol,
            exchange=exchange,
            timeframe=timeframe,
            pair=trading_pair,
            asOf=isoformat_z(fetched_at),
            cached=False,
            stale=False,
        )
        self._kline_cache[cache_key] = CachedKlinePayload(
            response=response,
            fetched_at=fetched_at,
            refresh_after=fetched_at + self._kline_cache_ttl(timeframe),
        )
        return response

    @staticmethod
    def _fetch_ohlcv_sync(exchange: str, symbol: str, trading_pair: str, timeframe: str, limit: int):
        if exchange == "okx":
            return MarketAggregationService._fetch_okx_ohlcv_sync(symbol, timeframe, limit)
        if exchange == "yahoo":
            return MarketAggregationService._fetch_yahoo_ohlcv_sync(symbol, timeframe, limit)

        import ccxt

        exchange_classes = {
            "binance": ccxt.binance,
        }
        exchange_class = exchange_classes[exchange]
        client = exchange_class({"enableRateLimit": True, "timeout": 10000})
        try:
            return client.fetch_ohlcv(trading_pair, timeframe=timeframe, limit=limit)
        finally:
            close = getattr(client, "close", None)
            if callable(close):
                close()

    @staticmethod
    def _fetch_yahoo_ohlcv_sync(symbol: str, timeframe: str, limit: int):
        interval = {"15m": "15m", "1h": "1h", "1d": "1d"}[timeframe]
        range_value = {"15m": "60d", "1h": "730d", "1d": "2y"}[timeframe]
        with httpx.Client(
            timeout=10.0,
            headers={"User-Agent": "OIOption-Landing/1.0"},
            trust_env=False,
        ) as client:
            response = client.get(
                f"https://query1.finance.yahoo.com/v8/finance/chart/{symbol}",
                params={"interval": interval, "range": range_value, "includePrePost": "false", "events": "div,splits"},
            )
            response.raise_for_status()
            payload = response.json()

        result = (payload.get("chart", {}).get("result") or [None])[0]
        if not isinstance(result, dict):
            raise RuntimeError(f"Yahoo Finance returned no K-line result for {symbol}")
        timestamps = result.get("timestamp") or []
        quote = ((result.get("indicators") or {}).get("quote") or [{}])[0]
        if not isinstance(quote, dict):
            raise RuntimeError(f"Yahoo Finance returned malformed K-line rows for {symbol}")
        rows = []
        for timestamp, open_price, high, low, close, volume in zip(
            timestamps,
            quote.get("open") or [],
            quote.get("high") or [],
            quote.get("low") or [],
            quote.get("close") or [],
            quote.get("volume") or [],
        ):
            if None in (timestamp, open_price, high, low, close, volume):
                continue
            rows.append([int(timestamp) * 1000, float(open_price), float(high), float(low), float(close), float(volume)])
        if not rows:
            raise RuntimeError(f"Yahoo Finance returned no complete K-line rows for {symbol}")
        return rows[-limit:]

    @staticmethod
    def _fetch_okx_ohlcv_sync(symbol: str, timeframe: str, limit: int):
        inst_id = OKX_KLINE_INST_ID_MAP.get(symbol, f"{symbol}-USDT-SWAP")
        bar = OKX_KLINE_BAR_MAP[timeframe]
        with httpx.Client(
            timeout=10.0,
            headers={"User-Agent": "OIOption-Landing/1.0"},
            trust_env=False,
        ) as client:
            response = client.get(
                f"{OKXPublicClient.BASE_URL}/market/candles",
                params={"instId": inst_id, "bar": bar, "limit": str(limit)},
            )
            response.raise_for_status()
            payload = response.json()

        rows = payload.get("data") or []
        normalized_rows = []
        for row in reversed(rows):
            if not isinstance(row, list) or len(row) < 6:
                continue
            normalized_rows.append(
                [
                    int(row[0]),
                    float(row[1]),
                    float(row[2]),
                    float(row[3]),
                    float(row[4]),
                    float(row[6] if len(row) > 6 else row[5]),
                ]
            )
        return normalized_rows

    @staticmethod
    def _build_kline_candles(rows) -> list[KlineCandle]:
        candles: list[KlineCandle] = []
        closes: list[float] = []
        for row in rows:
            if len(row) < 6:
                continue
            candle = KlineCandle(
                timestamp=int(row[0]),
                open=float(row[1]),
                high=float(row[2]),
                low=float(row[3]),
                close=float(row[4]),
                volume=float(row[5]),
            )
            candles.append(candle)
            closes.append(candle.close)

        for idx in range(2, len(candles)):
            prev_prev = closes[idx - 2]
            prev_close = closes[idx - 1]
            curr_close = closes[idx]
            denominator = max(abs(prev_prev), 1.0)
            impulse = min(abs(curr_close - prev_prev) / denominator * 20, 0.4)
            if curr_close > prev_close > prev_prev:
                candles[idx].signal = "bullish"
                candles[idx].confidence = round(0.55 + impulse, 4)
            elif curr_close < prev_close < prev_prev:
                candles[idx].signal = "bearish"
                candles[idx].confidence = round(0.55 + impulse, 4)
        return candles

    @staticmethod
    def _kline_cache_ttl(timeframe: str) -> timedelta:
        if timeframe == "15m":
            return timedelta(seconds=120)
        if timeframe == "1h":
            return timedelta(seconds=180)
        if timeframe == "4h":
            return timedelta(seconds=600)
        return timedelta(seconds=1800)

    def _next_refresh_after(self, fetched_at: datetime) -> datetime:
        if self._upstream_refresh_jitter_seconds <= 0:
            return fetched_at + self._upstream_refresh_interval
        jitter = timedelta(seconds=self._random.randint(0, self._upstream_refresh_jitter_seconds))
        return fetched_at + self._upstream_refresh_interval + jitter

    @staticmethod
    def _format_sse(event: str, payload: dict) -> str:
        return f"event: {event}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"


market_service = MarketAggregationService()
