"""
OKX 公共期权行情适配
"""
from __future__ import annotations

import asyncio
from datetime import datetime

import httpx

from app.market.models import VenueQuote
from app.market.utils import (
    normalize_iv,
    normalize_option_type,
    normalize_strike,
    parse_float,
    timestamp_ms_to_dt,
)


class OKXPublicClient:
    BASE_URL = "https://www.okx.com/api/v5"

    async def fetch_options(self, client: httpx.AsyncClient, underlying: str) -> list[VenueQuote]:
        family = f"{underlying.upper()}-USD"
        instruments_response, tickers_response, spot_response, opt_summary_response = await asyncio.gather(
            client.get(
                f"{self.BASE_URL}/public/instruments",
                params={"instType": "OPTION", "instFamily": family},
            ),
            client.get(
                f"{self.BASE_URL}/market/tickers",
                params={"instType": "OPTION"},
            ),
            client.get(
                f"{self.BASE_URL}/market/ticker",
                params={"instId": f"{underlying.upper()}-USDT"},
            ),
            client.get(
                f"{self.BASE_URL}/public/opt-summary",
                params={"instFamily": family},
            ),
        )
        instruments_response.raise_for_status()
        tickers_response.raise_for_status()
        spot_response.raise_for_status()
        opt_summary_response.raise_for_status()

        instruments = {
            item.get("instId"): item
            for item in (instruments_response.json().get("data") or [])
        }
        summaries = {
            item.get("instId"): item
            for item in (opt_summary_response.json().get("data") or [])
            if item.get("instId")
        }
        tickers = tickers_response.json().get("data") or []
        spot_payload = spot_response.json().get("data") or []
        spot_price = parse_float(spot_payload[0].get("last")) if spot_payload else None

        prefix = f"{underlying.upper()}-USD-"
        quotes: list[VenueQuote] = []
        for ticker in tickers:
            inst_id = ticker.get("instId", "")
            if not inst_id.startswith(prefix):
                continue
            instrument = instruments.get(inst_id)
            summary = summaries.get(inst_id)
            parsed = self._parse_ticker(underlying.upper(), inst_id, ticker, instrument, summary, spot_price)
            if parsed:
                quotes.append(parsed)
        return quotes

    def _parse_ticker(
        self,
        underlying: str,
        inst_id: str,
        ticker: dict,
        instrument: dict | None,
        summary: dict | None,
        spot_price: float | None,
    ) -> VenueQuote | None:
        expiry, strike, option_type = self._parse_inst_id(inst_id)
        if not expiry or strike is None or not option_type:
            return None

        ct_val = parse_float((instrument or {}).get("ctVal"))
        if ct_val is None:
            ct_val = 0.01 if underlying == "BTC" else 0.1 if underlying == "ETH" else 1.0

        def to_usd(raw: object) -> float | None:
            value = parse_float(raw)
            if value is None or spot_price is None:
                return None
            return value * ct_val * spot_price

        bid_usd = to_usd(ticker.get("bidPx"))
        ask_usd = to_usd(ticker.get("askPx"))
        last_usd = to_usd(ticker.get("last"))
        mark_usd = None
        if bid_usd is not None and ask_usd is not None:
            mark_usd = (bid_usd + ask_usd) / 2.0
        elif last_usd is not None:
            mark_usd = last_usd

        vol24h = parse_float(ticker.get("vol24h"))
        volume_24h_usd = vol24h * ct_val * spot_price if vol24h is not None and spot_price is not None else None
        summary = summary or {}
        oi_value = self._pick_first_float(summary, "oiUsd", "openInterestUsd")
        if oi_value is None:
            oi_contracts = self._pick_first_float(summary, "oi", "openInterest")
            if oi_contracts is not None and spot_price is not None:
                oi_value = oi_contracts * ct_val * spot_price

        if volume_24h_usd is None:
            summary_volume = self._pick_first_float(summary, "vol24hUsd", "volume24hUsd")
            if summary_volume is not None:
                volume_24h_usd = summary_volume
            else:
                summary_contract_volume = self._pick_first_float(summary, "vol24h", "volume24h")
                if summary_contract_volume is not None and spot_price is not None:
                    volume_24h_usd = summary_contract_volume * ct_val * spot_price

        return VenueQuote(
            venue="okx",
            underlying=underlying,
            expiry=expiry,
            strike=strike,
            option_type=option_type,
            inst_id=inst_id,
            underlying_price_usd=spot_price,
            contract_multiplier=ct_val,
            bid_usd=bid_usd,
            ask_usd=ask_usd,
            mark_usd=mark_usd,
            last_usd=last_usd,
            iv=normalize_iv(self._pick_first_float(summary, "markVol", "markIv", "iv")),
            delta=self._pick_first_float(summary, "delta", "deltaBS"),
            gamma=self._pick_first_float(summary, "gamma", "gammaBS"),
            theta=self._pick_first_float(summary, "theta", "thetaBS"),
            vega=self._pick_first_float(summary, "vega", "vegaBS"),
            open_interest_usd=oi_value,
            volume_24h_usd=volume_24h_usd,
            updated_at=timestamp_ms_to_dt(summary.get("ts") or ticker.get("ts")),
        )

    def _parse_inst_id(self, inst_id: str) -> tuple[str | None, float | None, str | None]:
        parts = inst_id.split("-")
        if len(parts) < 5:
            return None, None, None

        expiry_raw = parts[2]
        if len(expiry_raw) != 6:
            return None, None, None

        year = 2000 + int(expiry_raw[:2])
        month = int(expiry_raw[2:4])
        day = int(expiry_raw[4:6])
        expiry = datetime(year, month, day).strftime("%Y-%m-%d")
        strike = normalize_strike(parse_float(parts[3]))
        option_type = normalize_option_type(parts[4])
        return expiry, strike, option_type

    @staticmethod
    def _pick_first_float(payload: dict | None, *keys: str) -> float | None:
        if not payload:
            return None
        for key in keys:
            value = parse_float(payload.get(key))
            if value is not None:
                return value
        return None
