"""
市场聚合与内存快照
"""
from __future__ import annotations

from collections import defaultdict
from datetime import timedelta
from typing import Iterable

from app.config import settings
from app.market.models import VenueQuote
from app.market.schemas import (
    AggregatedOptionQuote,
    AggregationWeights,
    MarketConnectionStatus,
    OptionsMetaResponse,
    OptionsSnapshotFilters,
    OptionsSnapshotResponse,
    OptionsSummaryResponse,
)
from app.market.utils import isoformat_z, utcnow


class MarketStore:
    def __init__(self) -> None:
        self._underlyings = ["BTC", "ETH"]
        self._option_types = ["all", "C", "P"]
        self._sort_options = ["oi", "volume24h", "iv", "spreadPct", "updatedAt"]

    def get_effective_stale_seconds(self) -> int:
        return max(
            settings.MARKET_STALE_SECONDS,
            settings.MARKET_UPSTREAM_REFRESH_SECONDS + settings.MARKET_UPSTREAM_REFRESH_JITTER_SECONDS + 60,
        )

    def get_weights(self) -> AggregationWeights:
        return AggregationWeights(
            okx=settings.MARKET_AGG_OKX_WEIGHT,
            deribit=settings.MARKET_AGG_DERIBIT_WEIGHT,
            binance=settings.MARKET_AGG_BINANCE_WEIGHT,
        )

    def get_meta(self, venue_statuses: dict[str, bool]) -> OptionsMetaResponse:
        now = isoformat_z(utcnow())
        return OptionsMetaResponse(
            underlyings=self._underlyings,
            option_types=self._option_types,
            sort_options=self._sort_options,
            stale_seconds=self.get_effective_stale_seconds(),
            weights=self.get_weights(),
            venues=[
                MarketConnectionStatus(venue="okx", connected=venue_statuses.get("okx", False), last_heartbeat=now),
                MarketConnectionStatus(venue="deribit", connected=venue_statuses.get("deribit", False), last_heartbeat=now),
                MarketConnectionStatus(venue="binance", connected=venue_statuses.get("binance", False), last_heartbeat=now),
            ],
        )

    def build_snapshot(
        self,
        quotes: list[VenueQuote],
        underlying: str,
        option_type: str,
        expiry: str,
        sort_by: str,
        hide_stale: bool,
        limit: int,
        venue_statuses: dict[str, bool],
        as_of: str | None = None,
    ) -> OptionsSnapshotResponse:
        rows = self._aggregate_quotes(quotes)
        snapshot_as_of = as_of or isoformat_z(utcnow())

        filtered_rows = [
            row for row in rows
            if row.underlying == underlying.upper()
            and (option_type == "all" or row.type == option_type.upper())
            and (expiry == "all" or row.expiry == expiry)
            and (not hide_stale or not row.stale)
        ]

        filtered_rows = self._sort_rows(filtered_rows, sort_by)[: min(limit, settings.MARKET_SNAPSHOT_LIMIT)]
        summary = self._build_summary(
            filtered_rows,
            quotes=quotes,
            underlying=underlying.upper(),
            venue_statuses=venue_statuses,
            as_of=snapshot_as_of,
        )
        filters = OptionsSnapshotFilters(
            underlying=underlying.upper(),
            option_type=option_type,
            expiry=expiry,
            sort_by=sort_by,
            hide_stale=hide_stale,
            limit=min(limit, settings.MARKET_SNAPSHOT_LIMIT),
        )
        return OptionsSnapshotResponse(
            as_of=snapshot_as_of,
            summary=summary,
            filters=filters,
            rows=filtered_rows,
        )

    def _aggregate_quotes(self, quotes: Iterable[VenueQuote]) -> list[AggregatedOptionQuote]:
        grouped: dict[str, list[VenueQuote]] = defaultdict(list)
        for quote in quotes:
            grouped[quote.key].append(quote)

        rows: list[AggregatedOptionQuote] = []
        now = utcnow()
        stale_threshold = timedelta(seconds=self.get_effective_stale_seconds())
        weights = {
            "okx": settings.MARKET_AGG_OKX_WEIGHT,
            "deribit": settings.MARKET_AGG_DERIBIT_WEIGHT,
            "binance": settings.MARKET_AGG_BINANCE_WEIGHT,
        }

        for key, entries in grouped.items():
            valid_entries = [entry for entry in entries if now - entry.updated_at <= stale_threshold]
            source_count = len(valid_entries)
            entries_for_calc = valid_entries if valid_entries else entries

            bid = self._weighted_average(entries_for_calc, "bid_usd", weights)
            ask = self._weighted_average(entries_for_calc, "ask_usd", weights)
            mark = self._weighted_average(entries_for_calc, "mark_usd", weights)
            last = self._weighted_average(entries_for_calc, "last_usd", weights)
            iv = self._weighted_average(entries_for_calc, "iv", weights)
            delta = self._weighted_average(entries_for_calc, "delta", weights)
            gamma = self._weighted_average(entries_for_calc, "gamma", weights)
            theta = self._weighted_average(entries_for_calc, "theta", weights)
            vega = self._weighted_average(entries_for_calc, "vega", weights)
            open_interest = self._weighted_average(entries_for_calc, "open_interest_usd", weights)
            volume_24h = self._weighted_average(entries_for_calc, "volume_24h_usd", weights)

            spread_pct = None
            if bid is not None and ask is not None and mark not in (None, 0):
                spread_pct = (ask - bid) / mark

            template = entries[0]
            updated_at = max(entry.updated_at for entry in entries_for_calc)
            rows.append(
                AggregatedOptionQuote(
                    key=key,
                    underlying=template.underlying,
                    expiry=template.expiry,
                    strike=template.strike,
                    type=template.option_type,
                    bid=bid,
                    ask=ask,
                    mark=mark,
                    last=last,
                    iv=iv,
                    delta=delta,
                    gamma=gamma,
                    theta=theta,
                    vega=vega,
                    openInterest=open_interest,
                    volume24h=volume_24h,
                    spreadPct=spread_pct,
                    updatedAt=isoformat_z(updated_at),
                    sourceCount=source_count,
                    stale=source_count == 0,
                )
            )

        return rows

    def _build_summary(
        self,
        rows: list[AggregatedOptionQuote],
        quotes: list[VenueQuote],
        underlying: str,
        venue_statuses: dict[str, bool],
        as_of: str,
    ) -> OptionsSummaryResponse:
        total_open_interest = sum(row.open_interest or 0 for row in rows)
        total_volume_24h = sum(row.volume_24h or 0 for row in rows)
        stale_rows = sum(1 for row in rows if row.stale)
        atm_iv = None
        reference_underlying_price = self._weighted_underlying_price(
            [quote for quote in quotes if quote.underlying == underlying]
        )
        iv_rows = [row for row in rows if row.iv is not None]
        if iv_rows and reference_underlying_price is not None:
            atm_row = min(iv_rows, key=lambda row: abs((row.strike or 0) - reference_underlying_price))
            atm_iv = atm_row.iv

        return OptionsSummaryResponse(
            as_of=as_of,
            underlying=underlying,
            aggregation_mode="weighted_average",
            sources_online=sum(1 for online in venue_statuses.values() if online),
            reference_underlying_price=reference_underlying_price,
            total_contracts=len(rows),
            atm_iv=atm_iv,
            total_open_interest=total_open_interest,
            total_volume_24h=total_volume_24h,
            stale_rows=stale_rows,
            weights=self.get_weights(),
        )

    def _weighted_underlying_price(self, quotes: list[VenueQuote]) -> float | None:
        weights = {
            "okx": settings.MARKET_AGG_OKX_WEIGHT,
            "deribit": settings.MARKET_AGG_DERIBIT_WEIGHT,
            "binance": settings.MARKET_AGG_BINANCE_WEIGHT,
        }
        weighted_sum = 0.0
        total_weight = 0.0
        for quote in quotes:
            if quote.underlying_price_usd is None:
                continue
            weight = weights.get(quote.venue, 0.0)
            if weight <= 0:
                continue
            weighted_sum += weight * quote.underlying_price_usd
            total_weight += weight
        if total_weight == 0:
            return None
        return weighted_sum / total_weight

    def _sort_rows(self, rows: list[AggregatedOptionQuote], sort_by: str) -> list[AggregatedOptionQuote]:
        key_map = {
            "oi": lambda row: row.open_interest or -1,
            "volume24h": lambda row: row.volume_24h or -1,
            "iv": lambda row: row.iv or -1,
            "spreadPct": lambda row: row.spread_pct or -1,
            "updatedAt": lambda row: row.updated_at or "",
        }
        sort_key = key_map.get(sort_by, key_map["oi"])
        return sorted(rows, key=sort_key, reverse=True)

    def _weighted_average(self, entries: list[VenueQuote], field: str, weights: dict[str, float]) -> float | None:
        weighted_sum = 0.0
        total_weight = 0.0
        for entry in entries:
            value = getattr(entry, field)
            if value is None:
                continue
            weight = weights.get(entry.venue, 0.0)
            if weight <= 0:
                continue
            weighted_sum += weight * float(value)
            total_weight += weight
        if total_weight == 0:
            return None
        return weighted_sum / total_weight
