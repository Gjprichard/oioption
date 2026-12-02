from __future__ import annotations

from typing import Any, Literal, Optional

from pydantic import BaseModel, Field


class WhaleFlowEdge(BaseModel):
    direction: Literal["inflow", "outflow"]
    counterparty_address: str = Field(alias="counterpartyAddress")
    counterparty_display: Optional[str] = Field(default=None, alias="counterpartyDisplay")
    counterparty_label: str = Field(default="unknown", alias="counterpartyLabel")
    counterparty_category: str = Field(default="unknown", alias="counterpartyCategory")
    amount_native: Optional[float] = Field(default=None, alias="amountNative")
    amount_usd: Optional[float] = Field(default=None, alias="amountUsd")
    tx_hash: Optional[str] = Field(default=None, alias="txHash")
    confidence: float = Field(default=0.0, ge=0.0, le=1.0)
    evidence_url: Optional[str] = Field(default=None, alias="evidenceUrl")

    model_config = {"populate_by_name": True}


class WhaleSnapshotAddress(BaseModel):
    address: str
    rank: int = Field(ge=1)
    balance: str
    balance_usd: Optional[float] = Field(default=None, alias="balanceUsd")
    label: str = "unknown"
    label_confidence: float = Field(default=0.0, alias="labelConfidence", ge=0.0, le=1.0)
    destination_class: Optional[str] = Field(default=None, alias="destinationClass")
    flow_confidence: Optional[float] = Field(default=None, alias="flowConfidence", ge=0.0, le=1.0)
    flow_edges: list["WhaleFlowEdge"] = Field(default_factory=list, alias="flowEdges")
    evidence: dict[str, Any] = Field(default_factory=dict)

    model_config = {"populate_by_name": True}


class WhaleRankSnapshot(BaseModel):
    chain: Literal["bitcoin", "ethereum"]
    asset: Literal["BTC", "ETH"]
    snapshot_block: int = Field(alias="snapshotBlock", ge=0)
    snapshot_time: str = Field(alias="snapshotTime")
    rank_limit: int = Field(alias="rankLimit", ge=1, le=1000)
    source_mode: str = Field(default="direct_chain_index_cache", alias="sourceMode")
    addresses: list[WhaleSnapshotAddress]

    model_config = {"populate_by_name": True}


class WhaleCoverage(BaseModel):
    rank_limit: int = Field(alias="rankLimit")
    snapshot_mode: str = Field(alias="snapshotMode")
    confidence: float = Field(ge=0.0, le=1.0)
    indexed_addresses: int = Field(default=0, alias="indexedAddresses")
    has_yesterday_anchor: bool = Field(default=False, alias="hasYesterdayAnchor")

    model_config = {"populate_by_name": True}


class WhaleEvidence(BaseModel):
    source_mode: str = Field(alias="sourceMode")
    snapshot_block: Optional[int] = Field(default=None, alias="snapshotBlock")
    prior_snapshot_block: Optional[int] = Field(default=None, alias="priorSnapshotBlock")
    reason: str
    notes: list[str] = Field(default_factory=list)

    model_config = {"populate_by_name": True}


class WhaleTopMover(BaseModel):
    chain: str
    asset: str
    address: str
    address_display: str = Field(alias="addressDisplay")
    label: str
    prior_rank: Optional[int] = Field(default=None, alias="priorRank")
    current_rank: Optional[int] = Field(default=None, alias="currentRank")
    rank_delta: Optional[int] = Field(default=None, alias="rankDelta")
    prior_balance: Optional[float] = Field(default=None, alias="priorBalance")
    current_balance: Optional[float] = Field(default=None, alias="currentBalance")
    prior_balance_usd: Optional[float] = Field(default=None, alias="priorBalanceUsd")
    current_balance_usd: Optional[float] = Field(default=None, alias="currentBalanceUsd")
    balance_delta: Optional[float] = Field(default=None, alias="balanceDelta")
    balance_delta_pct: Optional[float] = Field(default=None, alias="balanceDeltaPct")
    balance_delta_usd: Optional[float] = Field(default=None, alias="balanceDeltaUsd")
    change_type: Literal["increase", "decrease", "unchanged", "entered_top", "exited_top", "baseline"] = Field(
        default="baseline",
        alias="changeType",
    )
    inflow_native: float = Field(default=0.0, alias="inflowNative")
    outflow_native: float = Field(default=0.0, alias="outflowNative")
    inflow_usd: Optional[float] = Field(default=None, alias="inflowUsd")
    outflow_usd: Optional[float] = Field(default=None, alias="outflowUsd")
    destination_class: str = Field(alias="destinationClass")
    flow_confidence: float = Field(alias="flowConfidence", ge=0.0, le=1.0)
    flow_edges: list[WhaleFlowEdge] = Field(default_factory=list, alias="flowEdges")
    evidence: WhaleEvidence

    model_config = {"populate_by_name": True}


class WhaleAssetRadar(BaseModel):
    available: bool
    rank_momentum_score: int = Field(alias="rankMomentumScore", ge=0, le=100)
    exchange_inflow_pressure: int = Field(alias="exchangeInflowPressure", ge=0, le=100)
    custody_migration_score: int = Field(alias="custodyMigrationScore", ge=0, le=100)
    confidence: float = Field(ge=0.0, le=1.0)
    coverage: WhaleCoverage
    top_movers: list[WhaleTopMover] = Field(default_factory=list, alias="topMovers")
    warnings: list[str] = Field(default_factory=list)

    model_config = {"populate_by_name": True}


class WhaleMethodology(BaseModel):
    address_rank_is_not_entity_rank: bool = Field(default=True, alias="addressRankIsNotEntityRank")
    exchange_inflow_is_not_confirmed_selling: bool = Field(
        default=True,
        alias="exchangeInflowIsNotConfirmedSelling",
    )
    delayed_research_view: bool = Field(default=True, alias="delayedResearchView")
    direct_rpc_cannot_list_top_addresses: bool = Field(default=True, alias="directRpcCannotListTopAddresses")

    model_config = {"populate_by_name": True}


class WhaleStoragePolicy(BaseModel):
    storage_mode: str = Field(alias="storageMode")
    index_state_in_trading_db: bool = Field(default=False, alias="indexStateInTradingDb")
    raw_chain_data_in_business_db: bool = Field(default=False, alias="rawChainDataInBusinessDb")
    daily_snapshot_retention_days: int = Field(alias="dailySnapshotRetentionDays")
    cache_retention_hours: int = Field(alias="cacheRetentionHours")
    database_redline_mb: int = Field(alias="databaseRedlineMb")

    model_config = {"populate_by_name": True}


class WhalePublicResponse(BaseModel):
    as_of: str = Field(alias="asOf")
    stale: bool
    cache_ttl_seconds: int = Field(alias="cacheTtlSeconds")
    source_mode: str = Field(alias="sourceMode")
    delay_hours: int = Field(alias="delayHours")
    btc: WhaleAssetRadar
    eth: WhaleAssetRadar
    methodology: WhaleMethodology
    storage_policy: WhaleStoragePolicy = Field(alias="storagePolicy")
    warnings: list[str] = Field(default_factory=list)

    model_config = {"populate_by_name": True}
