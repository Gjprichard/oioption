"""
Binance 公共期权行情适配
"""
from __future__ import annotations

import asyncio
from datetime import datetime, timezone

import httpx

from app.market.models import VenueQuote
from app.market.utils import (
    normalize_iv,
    normalize_option_type,
    normalize_strike,
    parse_float,
    timestamp_ms_to_dt,
    utcnow,
)


class BinancePublicClient:
    BASE_URL = "https://eapi.binance.com/eapi/v1"

    async def fetch_options(self, client: httpx.AsyncClient, underlying: str) -> list[VenueQuote]:
        underlying_asset = underlying.upper()
        underlying_symbol = f"{underlying_asset}USDT"
        exchange_info_response, tickers_response, marks_response, index_response = await asyncio.gather(
            client.get(f"{self.BASE_URL}/exchangeInfo"),
            client.get(f"{self.BASE_URL}/ticker", params={"underlying": underlying_symbol}),
            client.get(f"{self.BASE_URL}/mark"),
            client.get(f"{self.BASE_URL}/index", params={"underlying": underlying_symbol}),
            return_exceptions=True,
        )

        exchange_info = self._extract_data(exchange_info_response)
        if exchange_info is None or not isinstance(exchange_info, dict):
            raise self._raise_response_error(exchange_info_response)

        symbols = exchange_info.get("optionSymbols") or []
        expirations = sorted(
            {
                str(item.get("symbol") or "").split("-")[1]
                for item in symbols
                if item.get("underlying") == underlying_symbol
                and len(str(item.get("symbol") or "").split("-")) >= 4
            }
        )
        open_interest_responses = await asyncio.gather(
            *(
                client.get(
                    f"{self.BASE_URL}/openInterest",
                    params={"underlyingAsset": underlying_asset, "expiration": expiration},
                )
                for expiration in expirations
            ),
            return_exceptions=True,
        )
        tickers = self._extract_data(tickers_response) or []
        marks = self._extract_data(marks_response) or []
        open_interests: list[dict] = []
        for response in open_interest_responses:
            try:
                payload = self._extract_data(response) or []
            except httpx.HTTPError:
                continue
            open_interests.extend(self._ensure_list(payload))
        index_payload = self._extract_data(index_response) or []

        mark_map = {item.get("symbol"): item for item in self._ensure_list(marks) if item.get("symbol")}
        open_interest_map = {
            item.get("symbol"): item
            for item in self._ensure_list(open_interests)
            if item.get("symbol")
        }
        tickers_map = {item.get("symbol"): item for item in self._ensure_list(tickers) if item.get("symbol")}
        spot_price = self._extract_index_price(index_payload)

        quotes: list[VenueQuote] = []
        for symbol_info in symbols:
            if symbol_info.get("underlying") != underlying_symbol:
                continue
            symbol = symbol_info.get("symbol")
            if not symbol:
                continue
            parsed = self._parse_symbol(
                underlying=underlying_asset,
                symbol_info=symbol_info,
                ticker=tickers_map.get(symbol) or {},
                mark=mark_map.get(symbol) or {},
                open_interest=open_interest_map.get(symbol) or {},
                spot_price=spot_price,
            )
            if parsed:
                quotes.append(parsed)
        return quotes

    def _parse_symbol(
        self,
        underlying: str,
        symbol_info: dict,
        ticker: dict,
        mark: dict,
        open_interest: dict,
        spot_price: float | None,
    ) -> VenueQuote | None:
        symbol = symbol_info.get("symbol", "")
        expiry, strike, option_type = self._parse_symbol_key(symbol)
        if not expiry or strike is None or not option_type:
            return None

        contract_unit = parse_float(symbol_info.get("unit")) or 1.0
        bid = parse_float(ticker.get("bidPrice"))
        ask = parse_float(ticker.get("askPrice"))
        last = parse_float(ticker.get("lastPrice"))
        mark_price = parse_float(mark.get("markPrice") or ticker.get("markPrice"))
        if mark_price is None and bid is not None and ask is not None:
            mark_price = (bid + ask) / 2.0
        elif mark_price is None:
            mark_price = last

        volume_24h_usd = parse_float(ticker.get("amount"))
        if volume_24h_usd is None:
            volume_contracts = parse_float(ticker.get("volume"))
            price_for_volume = mark_price or last or bid or ask
            if volume_contracts is not None and price_for_volume is not None:
                volume_24h_usd = volume_contracts * price_for_volume * contract_unit

        open_interest_usd = parse_float(open_interest.get("sumOpenInterestUsd"))
        if open_interest_usd is None:
            oi_contracts = parse_float(open_interest.get("sumOpenInterest"))
            reference_price = spot_price or parse_float(mark.get("underlyingPrice"))
            if oi_contracts is not None and reference_price is not None:
                open_interest_usd = oi_contracts * contract_unit * reference_price

        updated_at = (
            timestamp_ms_to_dt(mark.get("time") or ticker.get("closeTime") or ticker.get("time"))
            if any((mark.get("time"), ticker.get("closeTime"), ticker.get("time")))
            else utcnow()
        )

        iv = normalize_iv(parse_float(mark.get("markIV")))
        if iv is None:
            bid_iv = parse_float(mark.get("bidIV"))
            ask_iv = parse_float(mark.get("askIV"))
            if bid_iv is not None and ask_iv is not None:
                iv = normalize_iv((bid_iv + ask_iv) / 2.0)

        return VenueQuote(
            venue="binance",
            underlying=underlying,
            expiry=expiry,
            strike=strike,
            option_type=option_type,
            inst_id=symbol,
            underlying_price_usd=spot_price or parse_float(mark.get("underlyingPrice")),
            contract_multiplier=contract_unit,
            bid_usd=bid,
            ask_usd=ask,
            mark_usd=mark_price,
            last_usd=last,
            iv=iv,
            delta=parse_float(mark.get("delta")),
            gamma=parse_float(mark.get("gamma")),
            theta=parse_float(mark.get("theta")),
            vega=parse_float(mark.get("vega")),
            open_interest_usd=open_interest_usd,
            volume_24h_usd=volume_24h_usd,
            updated_at=updated_at,
        )

    def _parse_symbol_key(self, symbol: str) -> tuple[str | None, float | None, str | None]:
        parts = symbol.split("-")
        if len(parts) < 4:
            return None, None, None

        expiry_raw = parts[1]
        if len(expiry_raw) != 6:
            return None, None, None

        year = 2000 + int(expiry_raw[:2])
        month = int(expiry_raw[2:4])
        day = int(expiry_raw[4:6])
        expiry = datetime(year, month, day, tzinfo=timezone.utc).strftime("%Y-%m-%d")
        strike = normalize_strike(parse_float(parts[2]))
        option_type = normalize_option_type(parts[3])
        return expiry, strike, option_type

    @staticmethod
    def _extract_data(response: httpx.Response | Exception) -> dict | list | None:
        if isinstance(response, Exception):
            return None
        response.raise_for_status()
        payload = response.json()
        if isinstance(payload, list):
            return payload
        if isinstance(payload, dict) and "data" in payload:
            return payload.get("data")
        return payload

    @staticmethod
    def _raise_response_error(response: httpx.Response | Exception) -> Exception:
        if isinstance(response, Exception):
            return response
        response.raise_for_status()
        return RuntimeError("Binance exchange info response is empty")

    @staticmethod
    def _ensure_list(payload: dict | list) -> list[dict]:
        if isinstance(payload, list):
            return [item for item in payload if isinstance(item, dict)]
        if isinstance(payload, dict):
            return [payload]
        return []

    @staticmethod
    def _extract_index_price(payload: dict | list) -> float | None:
        if isinstance(payload, list):
            for item in payload:
                if isinstance(item, dict):
                    price = parse_float(item.get("indexPrice") or item.get("price"))
                    if price is not None:
                        return price
            return None
        if isinstance(payload, dict):
            return parse_float(payload.get("indexPrice") or payload.get("price"))
        return None
