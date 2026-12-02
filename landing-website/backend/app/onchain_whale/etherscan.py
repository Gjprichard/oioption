from __future__ import annotations

import html
import json
import re
from dataclasses import dataclass
from html.parser import HTMLParser
from typing import Iterable

import httpx

from app.market.utils import isoformat_z, utcnow
from app.onchain_whale.schemas import WhaleRankSnapshot, WhaleSnapshotAddress


ETHERSCAN_BASE_URL = "https://etherscan.io"
ETHERSCAN_ETH_SOURCE_MODE = "etherscan_public_top_accounts"
ETHERSCAN_USER_AGENT = "Mozilla/5.0 (compatible; OIOptionResearchBot/1.0; +https://oioption.com)"


@dataclass(frozen=True)
class EtherscanAccountRow:
    rank: int
    address: str
    label: str
    balance_eth: str
    supply_pct: float | None
    txn_count: int | None
    source_url: str


class _EtherscanAccountsTableParser(HTMLParser):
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
            self._cells.append(" ".join("".join(self._cell_chunks).split()))
            self._in_cell = False
            self._cell_chunks = []
            return
        if self._in_row and tag == "tr":
            if any("/address/" in link for link in self._links):
                self.rows.append((self._cells, self._links))
            self._in_row = False
            self._in_cell = False


def etherscan_accounts_page_url(page: int, *, page_size: int = 100) -> str:
    if page <= 1:
        return f"{ETHERSCAN_BASE_URL}/accounts?ps={page_size}"
    return f"{ETHERSCAN_BASE_URL}/accounts/{page}?ps={page_size}"


def parse_etherscan_accounts_page(raw_html: str, *, source_url: str) -> list[EtherscanAccountRow]:
    quick_export = _parse_quick_export(raw_html, source_url=source_url)
    if quick_export:
        return quick_export
    return _parse_accounts_table(raw_html, source_url=source_url)


async def fetch_etherscan_eth_snapshot(
    *,
    rank_limit: int = 1000,
    timeout_seconds: float = 20.0,
    page_delay_seconds: float = 0.0,
) -> WhaleRankSnapshot:
    if rank_limit < 1 or rank_limit > 1000:
        raise ValueError("Etherscan ETH rank limit must be between 1 and 1000")

    page_size = 100
    pages = (rank_limit + page_size - 1) // page_size
    fetched_rows: list[EtherscanAccountRow] = []
    async with httpx.AsyncClient(
        timeout=timeout_seconds,
        headers={"User-Agent": ETHERSCAN_USER_AGENT, "Accept": "text/html,application/xhtml+xml"},
        follow_redirects=True,
        trust_env=False,
    ) as client:
        for page in range(1, pages + 1):
            url = etherscan_accounts_page_url(page, page_size=page_size)
            response = await client.get(url)
            response.raise_for_status()
            fetched_rows.extend(parse_etherscan_accounts_page(response.text, source_url=url))
            if page_delay_seconds > 0 and page < pages:
                import asyncio

                await asyncio.sleep(page_delay_seconds)

    rows_by_rank = {row.rank: row for row in fetched_rows if row.rank <= rank_limit}
    rows = [rows_by_rank[rank] for rank in sorted(rows_by_rank)]
    if len(rows) < min(rank_limit, 100):
        raise ValueError(f"Etherscan ETH top accounts returned too few rows: {len(rows)}")

    snapshot_time = isoformat_z(utcnow())
    return WhaleRankSnapshot(
        chain="ethereum",
        asset="ETH",
        snapshotBlock=0,
        snapshotTime=snapshot_time,
        rankLimit=rank_limit,
        sourceMode=ETHERSCAN_ETH_SOURCE_MODE,
        addresses=[_to_snapshot_address(row, snapshot_time=snapshot_time) for row in rows[:rank_limit]],
    )


def build_etherscan_eth_snapshot_from_rows(
    rows: Iterable[EtherscanAccountRow],
    *,
    snapshot_time: str | None = None,
    rank_limit: int = 1000,
) -> WhaleRankSnapshot:
    selected = [row for row in sorted(rows, key=lambda item: item.rank) if row.rank <= rank_limit]
    if not selected:
        raise ValueError("Etherscan ETH rows are empty")
    as_of = snapshot_time or isoformat_z(utcnow())
    return WhaleRankSnapshot(
        chain="ethereum",
        asset="ETH",
        snapshotBlock=0,
        snapshotTime=as_of,
        rankLimit=rank_limit,
        sourceMode=ETHERSCAN_ETH_SOURCE_MODE,
        addresses=[_to_snapshot_address(row, snapshot_time=as_of) for row in selected[:rank_limit]],
    )


def _parse_quick_export(raw_html: str, *, source_url: str) -> list[EtherscanAccountRow]:
    match = re.search(r"quickExportAccountsData\s*=\s*'(.+?)';", raw_html, flags=re.S)
    if not match:
        return []
    try:
        data = json.loads(html.unescape(match.group(1)))
    except json.JSONDecodeError:
        return []

    rows: list[EtherscanAccountRow] = []
    for index, item in enumerate(data, start=1):
        address = str(item.get("Address") or "").strip()
        if not address.startswith("0x"):
            continue
        balance = _parse_eth_balance(str(item.get("Balance") or ""))
        if not balance:
            continue
        rows.append(
            EtherscanAccountRow(
                rank=_rank_from_source_url(source_url, index),
                address=address,
                label=(str(item.get("NameTag") or "").strip() or "unknown"),
                balance_eth=balance,
                supply_pct=_parse_percent(str(item.get("Percentage") or "")),
                txn_count=_parse_int(str(item.get("TxnCount") or "")),
                source_url=source_url,
            )
        )
    return rows


def _parse_accounts_table(raw_html: str, *, source_url: str) -> list[EtherscanAccountRow]:
    parser = _EtherscanAccountsTableParser()
    parser.feed(raw_html)
    rows: list[EtherscanAccountRow] = []
    for cells, links in parser.rows:
        if len(cells) < 6:
            continue
        rank = _parse_int(cells[0])
        address = _extract_address(links)
        balance = _parse_eth_balance(cells[3])
        if rank is None or not address or not balance:
            continue
        rows.append(
            EtherscanAccountRow(
                rank=rank,
                address=address,
                label=cells[2] or "unknown",
                balance_eth=balance,
                supply_pct=_parse_percent(cells[4]),
                txn_count=_parse_int(cells[5]),
                source_url=source_url,
            )
        )
    return rows


def _to_snapshot_address(row: EtherscanAccountRow, *, snapshot_time: str) -> WhaleSnapshotAddress:
    category = _classify_eth_label(row.label)
    label_confidence = 0.9 if row.label != "unknown" else 0.0
    return WhaleSnapshotAddress(
        address=row.address,
        rank=row.rank,
        balance=row.balance_eth,
        balanceUsd=None,
        label=row.label,
        labelConfidence=label_confidence,
        destinationClass=category,
        flowConfidence=0.35 if category != "unknown" else 0.0,
        flowEdges=[],
        evidence={
            "sourceName": "Etherscan",
            "sourceMode": ETHERSCAN_ETH_SOURCE_MODE,
            "sourceUrl": row.source_url,
            "snapshotTime": snapshot_time,
            "supplyPct": row.supply_pct,
            "txnCount": row.txn_count,
            "limitations": [
                "Third-party public top-accounts view, not raw node state.",
                "Account rank is not entity rank.",
                "Top Accounts does not provide counterparty flow edges.",
            ],
        },
    )


def _rank_from_source_url(source_url: str, index: int) -> int:
    match = re.search(r"/accounts/(\d+)", source_url)
    if not match:
        return index
    page = int(match.group(1))
    return (page - 1) * 100 + index


def _extract_address(links: list[str]) -> str | None:
    for link in links:
        marker = "/address/"
        if marker not in link:
            continue
        return link.split(marker, 1)[1].split("?", 1)[0].strip("/")
    return None


def _parse_eth_balance(raw: str) -> str | None:
    cleaned = re.sub(r"<[^>]+>", "", raw or "")
    cleaned = re.sub(r"\s*\.\s*", ".", cleaned)
    match = re.search(r"([\d,]+(?:\.\d+)?)\s*ETH", cleaned)
    if not match:
        return None
    return match.group(1).replace(",", "")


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


def _classify_eth_label(label: str) -> str:
    value = label.lower()
    if value == "unknown":
        return "unknown"
    if any(name in value for name in ("binance", "coinbase", "kraken", "bitfinex", "gemini", "upbit", "deribit")):
        if "cold" in value or "custody" in value:
            return "exchange_cold_wallet"
        return "exchange_hot_wallet"
    if "bridge" in value or "portal" in value or "lockbox" in value:
        return "bridge_or_portal_contract"
    if "contract" in value or "wrapped ether" in value or "tornado" in value:
        return "contract"
    if "cold" in value or "custody" in value:
        return "custody"
    return "vendor_labeled_account"
