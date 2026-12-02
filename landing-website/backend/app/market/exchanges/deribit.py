"""
Deribit 公共期权行情适配
"""
from __future__ import annotations

from datetime import datetime

import httpx

from app.market.models import VenueQuote
from app.market.utils import (
    utcnow,
    normalize_iv,
    normalize_option_type,
    normalize_strike,
)


MONTHS = {
    "JAN": 1,
    "FEB": 2,
    "MAR": 3,
    "APR": 4,
    "MAY": 5,
    "JUN": 6,
    "JUL": 7,
    "AUG": 8,
    "SEP": 9,
    "OCT": 10,
    "NOV": 11,
    "DEC": 12,
}


class DeribitPublicClient:
    BASE_URL = "https://www.deribit.com/api/v2/public"

    async def fetch_options(self, client: httpx.AsyncClient, underlying: str) -> list[VenueQuote]:
        response = await client.get(
            f"{self.BASE_URL}/get_book_summary_by_currency",
            params={"currency": underlying.upper(), "kind": "option"},
        )
        response.raise_for_status()
        payload = response.json()
        result = payload.get("result") or []

        quotes: list[VenueQuote] = []
        for item in result:
            parsed = self._parse_item(underlying.upper(), item)
            if parsed:
                quotes.append(parsed)
        return quotes

    def _parse_item(self, underlying: str, item: dict) -> VenueQuote | None:
        instrument_name = item.get("instrument_name", "")
        expiry, strike, option_type = self._parse_instrument_name(instrument_name)
        if not expiry or strike is None or not option_type:
            return None

        underlying_price = item.get("underlying_price")
        if underlying_price is None:
            underlying_price = item.get("estimated_delivery_price")
        if underlying_price is None:
            underlying_price = item.get("index_price")

        if underlying_price is not None:
            underlying_price = float(underlying_price)

        def to_usd(price: object) -> float | None:
            if price is None or underlying_price is None:
                return None
            return float(price) * underlying_price

        mark_price = item.get("mark_price")
        bid_price = item.get("bid_price")
        ask_price = item.get("ask_price")
        last_price = item.get("last")

        return VenueQuote(
            venue="deribit",
            underlying=underlying,
            expiry=expiry,
            strike=strike,
            option_type=option_type,
            inst_id=instrument_name,
            underlying_price_usd=underlying_price,
            contract_multiplier=1.0,
            bid_usd=to_usd(bid_price),
            ask_usd=to_usd(ask_price),
            mark_usd=to_usd(mark_price),
            last_usd=to_usd(last_price),
            iv=normalize_iv(item.get("mark_iv")),
            delta=item.get("greeks", {}).get("delta"),
            gamma=item.get("greeks", {}).get("gamma"),
            theta=item.get("greeks", {}).get("theta"),
            vega=item.get("greeks", {}).get("vega"),
            open_interest_usd=to_usd(item.get("open_interest")),
            volume_24h_usd=float(item.get("volume_usd")) if item.get("volume_usd") is not None else to_usd(item.get("volume")),
            updated_at=utcnow(),
        )

    def _parse_instrument_name(self, instrument_name: str) -> tuple[str | None, float | None, str | None]:
        parts = instrument_name.split("-")
        if len(parts) < 4:
            return None, None, None

        expiry_raw = parts[1].upper()
        strike = normalize_strike(float(parts[2]))
        option_type = normalize_option_type(parts[3])

        if len(expiry_raw) != 7:
            return None, strike, option_type

        day = int(expiry_raw[:2])
        month = MONTHS.get(expiry_raw[2:5])
        year = 2000 + int(expiry_raw[5:])
        if month is None:
            return None, strike, option_type

        expiry = datetime(year, month, day).strftime("%Y-%m-%d")
        return expiry, strike, option_type
