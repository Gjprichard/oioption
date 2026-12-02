from __future__ import annotations

from dataclasses import dataclass
from typing import Awaitable, Callable

from app.onchain_whale.bitinfocharts import fetch_bitinfocharts_btc_snapshot
from app.onchain_whale.etherscan import fetch_etherscan_eth_snapshot
from app.onchain_whale.schemas import WhaleRankSnapshot


SnapshotFetcher = Callable[..., Awaitable[WhaleRankSnapshot]]


@dataclass(frozen=True)
class WhaleSnapshotProvider:
    asset: str
    chain: str
    name: str
    fetcher: SnapshotFetcher


PROVIDERS: dict[str, WhaleSnapshotProvider] = {
    "BTC": WhaleSnapshotProvider(
        asset="BTC",
        chain="bitcoin",
        name="bitinfocharts_public_rich_list",
        fetcher=fetch_bitinfocharts_btc_snapshot,
    ),
    "ETH": WhaleSnapshotProvider(
        asset="ETH",
        chain="ethereum",
        name="etherscan_public_top_accounts",
        fetcher=fetch_etherscan_eth_snapshot,
    ),
}


def get_provider(asset: str) -> WhaleSnapshotProvider:
    normalized = asset.strip().upper()
    try:
        return PROVIDERS[normalized]
    except KeyError as exc:
        raise ValueError(f"Unsupported whale snapshot asset: {asset}") from exc
