from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime, timezone
from html.parser import HTMLParser
from typing import Iterable

import httpx

from app.market.utils import isoformat_z, utcnow
from app.onchain_whale.schemas import WhaleRankSnapshot, WhaleSnapshotAddress


BITINFOCHARTS_BTC_BASE_URL = "https://bitinfocharts.com"
BITINFOCHARTS_BTC_SOURCE_MODE = "bitinfocharts_public_rich_list"
BITINFOCHARTS_USER_AGENT = "Mozilla/5.0 (compatible; OIOptionResearchBot/1.0; +https://oioption.com)"


@dataclass(frozen=True)
class BitInfoChartsRow:
    rank: int
    address: str
    label: str
    balance_btc: str
    balance_usd: float | None
    supply_pct: float | None
    first_in: str | None
    last_in: str | None
    ins_count: int | None
    first_out: str | None
    last_out: str | None
    outs_count: int | None
    source_url: str


class _BitInfoChartsRichListParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self._in_row = False
        self._in_cell = False
        self._cell_chunks: list[str] = []
        self._cells: list[str] = []
        self._links: list[str] = []
        self.rows: list[tuple[list[str], list[str]]] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = dict(attrs)
        if tag == "tr":
            self._in_row = True
            self._cells = []
            self._links = []
            return
        if self._in_row and tag in {"td", "th"}:
            self._in_cell = True
            self._cell_chunks = []
            return
        if self._in_row and tag == "a":
            href = attr_map.get("href")
            if href:
                self._links.append(href)

    def handle_data(self, data: str) -> None:
        if self._in_cell:
            self._cell_chunks.append(data)

    def handle_endtag(self, tag: str) -> None:
        if self._in_row and self._in_cell and tag in {"td", "th"}:
            text = " ".join("".join(self._cell_chunks).split())
            self._cells.append(text)
            self._in_cell = False
            self._cell_chunks = []
            return
        if self._in_row and tag == "tr":
            if any("/bitcoin/address/" in link for link in self._links):
                self.rows.append((self._cells, self._links))
            self._in_row = False
            self._in_cell = False


def bitinfocharts_btc_page_url(page: int) -> str:
    if page <= 1:
        return f"{BITINFOCHARTS_BTC_BASE_URL}/top-100-richest-bitcoin-addresses.html"
    return f"{BITINFOCHARTS_BTC_BASE_URL}/top-100-richest-bitcoin-addresses-{page}.html"


def parse_bitinfocharts_btc_page(html: str, *, source_url: str) -> list[BitInfoChartsRow]:
    parser = _BitInfoChartsRichListParser()
    parser.feed(html)

    parsed: list[BitInfoChartsRow] = []
    for cells, links in parser.rows:
        if len(cells) < 10:
            continue
        address = _extract_address(links)
        if not address:
            continue
        rank = _parse_int(cells[0])
        if rank is None or rank < 1:
            continue
        balance_btc, balance_usd = _parse_balance(cells[2])
        if not balance_btc:
            continue
        parsed.append(
            BitInfoChartsRow(
                rank=rank,
                address=address,
                label=_extract_wallet_label(cells[1]),
                balance_btc=balance_btc,
                balance_usd=balance_usd,
                supply_pct=_parse_percent(cells[3]),
                first_in=_clean_optional_timestamp(cells[4]),
                last_in=_clean_optional_timestamp(cells[5]),
                ins_count=_parse_int(cells[6]),
                first_out=_clean_optional_timestamp(cells[7]),
                last_out=_clean_optional_timestamp(cells[8]),
                outs_count=_parse_int(cells[9]),
                source_url=source_url,
            )
        )
    return parsed


async def fetch_bitinfocharts_btc_snapshot(
    *,
    rank_limit: int = 1000,
    timeout_seconds: float = 20.0,
    page_delay_seconds: float = 0.0,
) -> WhaleRankSnapshot:
    if rank_limit < 1 or rank_limit > 1000:
        raise ValueError("BitInfoCharts BTC rank limit must be between 1 and 1000")

    pages = (rank_limit + 99) // 100
    fetched_rows: list[BitInfoChartsRow] = []
    response_last_modified: str | None = None
    async with httpx.AsyncClient(
        timeout=timeout_seconds,
        headers={"User-Agent": BITINFOCHARTS_USER_AGENT, "Accept": "text/html,application/xhtml+xml"},
        follow_redirects=True,
        trust_env=False,
    ) as client:
        for page in range(1, pages + 1):
            url = bitinfocharts_btc_page_url(page)
            response = await client.get(url)
            response.raise_for_status()
            if page == 1:
                response_last_modified = response.headers.get("last-modified")
            fetched_rows.extend(parse_bitinfocharts_btc_page(response.text, source_url=url))
            if page_delay_seconds > 0 and page < pages:
                import asyncio

                await asyncio.sleep(page_delay_seconds)

    rows_by_rank = {row.rank: row for row in fetched_rows if row.rank <= rank_limit}
    rows = [rows_by_rank[rank] for rank in sorted(rows_by_rank)]
    if len(rows) < min(rank_limit, 100):
        raise ValueError(f"BitInfoCharts BTC rich list returned too few rows: {len(rows)}")

    snapshot_time = _http_last_modified_to_iso(response_last_modified) or isoformat_z(utcnow())
    return WhaleRankSnapshot(
        chain="bitcoin",
        asset="BTC",
        snapshotBlock=0,
        snapshotTime=snapshot_time,
        rankLimit=rank_limit,
        sourceMode=BITINFOCHARTS_BTC_SOURCE_MODE,
        addresses=[_to_snapshot_address(row, snapshot_time=snapshot_time) for row in rows[:rank_limit]],
    )


def build_bitinfocharts_btc_snapshot_from_rows(
    rows: Iterable[BitInfoChartsRow],
    *,
    snapshot_time: str | None = None,
    rank_limit: int = 1000,
) -> WhaleRankSnapshot:
    selected = [row for row in sorted(rows, key=lambda item: item.rank) if row.rank <= rank_limit]
    if not selected:
        raise ValueError("BitInfoCharts BTC rows are empty")
    as_of = snapshot_time or isoformat_z(utcnow())
    return WhaleRankSnapshot(
        chain="bitcoin",
        asset="BTC",
        snapshotBlock=0,
        snapshotTime=as_of,
        rankLimit=rank_limit,
        sourceMode=BITINFOCHARTS_BTC_SOURCE_MODE,
        addresses=[_to_snapshot_address(row, snapshot_time=as_of) for row in selected[:rank_limit]],
    )


def _to_snapshot_address(row: BitInfoChartsRow, *, snapshot_time: str) -> WhaleSnapshotAddress:
    label = row.label or "unknown"
    category = _classify_wallet_label(label)
    label_confidence = 0.85 if label != "unknown" else 0.0
    return WhaleSnapshotAddress(
        address=row.address,
        rank=row.rank,
        balance=row.balance_btc,
        balanceUsd=row.balance_usd,
        label=label,
        labelConfidence=label_confidence,
        destinationClass=category,
        flowConfidence=0.35 if category != "unknown" else 0.0,
        flowEdges=[],
        evidence={
            "sourceName": "BitInfoCharts",
            "sourceMode": BITINFOCHARTS_BTC_SOURCE_MODE,
            "sourceUrl": row.source_url,
            "snapshotTime": snapshot_time,
            "supplyPct": row.supply_pct,
            "firstIn": row.first_in,
            "lastIn": row.last_in,
            "insCount": row.ins_count,
            "firstOut": row.first_out,
            "lastOut": row.last_out,
            "outsCount": row.outs_count,
            "limitations": [
                "Third-party public rich-list view, not raw node state.",
                "Address rank is not entity rank.",
                "Wallet labels are vendor annotations and require caution.",
            ],
        },
    )


def _extract_address(links: list[str]) -> str | None:
    for link in links:
        marker = "/bitcoin/address/"
        if marker not in link:
            continue
        return link.split(marker, 1)[1].split("?", 1)[0].strip("/")
    return None


def _extract_wallet_label(raw: str) -> str:
    match = re.search(r"wallet:\s*(.*?)\s*Balance:", raw, flags=re.IGNORECASE)
    if not match:
        return "unknown"
    value = " ".join(match.group(1).split())
    return value or "unknown"


def _parse_balance(raw: str) -> tuple[str | None, float | None]:
    match = re.search(r"([\d,]+(?:\.\d+)?)\s*BTC(?:\s*\(\$([\d,]+(?:\.\d+)?)\))?", raw)
    if not match:
        return None, None
    balance = match.group(1).replace(",", "")
    usd = float(match.group(2).replace(",", "")) if match.group(2) else None
    return balance, usd


def _parse_int(raw: str) -> int | None:
    value = re.sub(r"[^\d]", "", raw or "")
    if not value:
        return None
    return int(value)


def _parse_percent(raw: str) -> float | None:
    value = (raw or "").replace("%", "").strip()
    if not value:
        return None
    try:
        return float(value)
    except ValueError:
        return None


def _clean_optional_timestamp(raw: str) -> str | None:
    value = " ".join((raw or "").split())
    return value or None


def _classify_wallet_label(label: str) -> str:
    value = label.lower()
    if value == "unknown":
        return "unknown"
    if "binance" in value or "coinbase" in value or "bitfinex" in value or "kraken" in value:
        if "cold" in value:
            return "exchange_cold_wallet"
        return "exchange_hot_wallet"
    if "cold" in value:
        return "custody"
    if "wallet" in value:
        return "wallet_label"
    return "vendor_labeled_wallet"


def _http_last_modified_to_iso(raw: str | None) -> str | None:
    if not raw:
        return None
    try:
        from email.utils import parsedate_to_datetime

        parsed = parsedate_to_datetime(raw)
    except (TypeError, ValueError):
        return None
    if parsed.tzinfo is None:
        parsed = parsed.replace(tzinfo=timezone.utc)
    return isoformat_z(parsed.astimezone(timezone.utc))
