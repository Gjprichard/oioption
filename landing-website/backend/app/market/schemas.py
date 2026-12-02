"""
综合期权行情 schemas
"""
from typing import Literal, Optional
from pydantic import BaseModel, Field


class AggregationWeights(BaseModel):
    okx: float
    deribit: float
    binance: float


class MarketConnectionStatus(BaseModel):
    venue: Literal["okx", "deribit", "binance"]
    connected: bool
    last_heartbeat: Optional[str] = None


class AggregatedOptionQuote(BaseModel):
    key: str
    underlying: str
    expiry: str
    strike: float
    type: Literal["C", "P"]
    bid: Optional[float] = None
    ask: Optional[float] = None
    mark: Optional[float] = None
    last: Optional[float] = None
    iv: Optional[float] = None
    delta: Optional[float] = None
    gamma: Optional[float] = None
    theta: Optional[float] = None
    vega: Optional[float] = None
    open_interest: Optional[float] = Field(default=None, alias="openInterest")
    volume_24h: Optional[float] = Field(default=None, alias="volume24h")
    spread_pct: Optional[float] = Field(default=None, alias="spreadPct")
    updated_at: Optional[str] = Field(default=None, alias="updatedAt")
    source_count: int = Field(default=0, alias="sourceCount")
    stale: bool = False

    model_config = {
        "populate_by_name": True,
    }


class OptionsMetaResponse(BaseModel):
    underlyings: list[str]
    option_types: list[str]
    sort_options: list[str] = Field(alias="sortOptions")
    weights: AggregationWeights
    stale_seconds: int = Field(alias="staleSeconds")
    venues: list[MarketConnectionStatus]

    model_config = {
        "populate_by_name": True,
    }


class OptionsSummaryResponse(BaseModel):
    as_of: str = Field(alias="asOf")
    underlying: str
    aggregation_mode: str = Field(alias="aggregationMode")
    sources_online: int = Field(alias="sourcesOnline")
    reference_underlying_price: Optional[float] = Field(default=None, alias="referenceUnderlyingPrice")
    total_contracts: int = Field(alias="totalContracts")
    atm_iv: Optional[float] = Field(default=None, alias="atmIv")
    total_open_interest: float = Field(alias="totalOpenInterest")
    total_volume_24h: float = Field(alias="totalVolume24h")
    stale_rows: int = Field(alias="staleRows")
    weights: AggregationWeights

    model_config = {
        "populate_by_name": True,
    }


class OptionsSnapshotFilters(BaseModel):
    underlying: str
    option_type: str = Field(alias="optionType")
    expiry: str
    sort_by: str = Field(alias="sortBy")
    hide_stale: bool = Field(alias="hideStale")
    limit: int

    model_config = {
        "populate_by_name": True,
    }


class OptionsSnapshotResponse(BaseModel):
    as_of: str = Field(alias="asOf")
    summary: OptionsSummaryResponse
    filters: OptionsSnapshotFilters
    rows: list[AggregatedOptionQuote]

    model_config = {
        "populate_by_name": True,
    }


class KlineCandle(BaseModel):
    timestamp: int
    open: float
    high: float
    low: float
    close: float
    volume: float
    signal: Optional[Literal["bullish", "bearish"]] = None
    confidence: Optional[float] = None


class KlineResponse(BaseModel):
    data: list[KlineCandle]
    count: int
    symbol: str
    exchange: Literal["okx", "binance", "yahoo"]
    timeframe: str
    pair: str
    as_of: str = Field(alias="asOf")
    cached: bool = False
    stale: bool = False

    model_config = {
        "populate_by_name": True,
    }


class EquityMarketCoverage(BaseModel):
    requested: int
    available: int
    symbols: list[str]


class EquityOptionsMarketComponent(BaseModel):
    symbol: str
    rank: int
    turnover_usd: float = Field(alias="turnoverUsd")
    as_of: str = Field(alias="asOf")
    delayed: bool
    source_age_seconds: int = Field(alias="sourceAgeSeconds")
    total_contracts: int = Field(alias="totalContracts")
    total_open_interest: float = Field(alias="totalOpenInterest")
    session_volume: float = Field(alias="sessionVolume")
    call_open_interest: float = Field(alias="callOpenInterest")
    put_open_interest: float = Field(alias="putOpenInterest")
    atm_iv: Optional[float] = Field(default=None, alias="atmIv")
    state_score: int = Field(alias="stateScore")
    direction: Literal["callHeavy", "putHeavy", "twoSided"]

    model_config = {
        "populate_by_name": True,
    }


class EquityOptionsMarketMetrics(BaseModel):
    state_score: int = Field(alias="stateScore")
    direction: Literal["callHeavy", "putHeavy", "twoSided"]
    regime: Literal["quiet", "balanced", "active", "stressed"]
    total_contracts: int = Field(alias="totalContracts")
    total_open_interest: float = Field(alias="totalOpenInterest")
    session_volume: float = Field(alias="sessionVolume")
    call_open_interest: float = Field(alias="callOpenInterest")
    put_open_interest: float = Field(alias="putOpenInterest")
    atm_iv: Optional[float] = Field(default=None, alias="atmIv")
    source_age_seconds: int = Field(alias="sourceAgeSeconds")

    model_config = {
        "populate_by_name": True,
    }


class EquityOptionsMarketSummaryResponse(BaseModel):
    status: Literal["available", "partial", "unavailable"]
    market: Literal["us_equity"]
    methodology: Literal["top_3_turnover_equal_weight"]
    source: Literal["qdp_equity_option_chain_breadth"]
    as_of: Optional[str] = Field(default=None, alias="asOf")
    delayed: bool
    coverage: EquityMarketCoverage
    summary: Optional[EquityOptionsMarketMetrics] = None
    components: list[EquityOptionsMarketComponent]
    warning: Optional[str] = None

    model_config = {
        "populate_by_name": True,
    }


class EquityMarketBenchmarkComponent(BaseModel):
    symbol: Literal["QQQ", "SPY", "DIA"]
    index_name: str = Field(alias="indexName")
    observed_at: str = Field(alias="observedAt")
    delayed: bool
    stale: bool
    latest_price: float = Field(alias="latestPrice")
    day_change_pct: float = Field(alias="dayChangePct")
    week_change_pct: float = Field(alias="weekChangePct")
    month_change_pct: float = Field(alias="monthChangePct")
    realized_volatility: float = Field(alias="realizedVolatility")
    volume_ratio: float = Field(alias="volumeRatio")
    state_score: int = Field(alias="stateScore")
    direction: Literal["riskOn", "riskOff", "mixed"]

    model_config = {
        "populate_by_name": True,
    }


class EquityMarketBenchmarkMetrics(BaseModel):
    state_score: int = Field(alias="stateScore")
    direction: Literal["riskOn", "riskOff", "mixed"]
    regime: Literal["quiet", "balanced", "active", "stressed"]
    average_day_change_pct: float = Field(alias="averageDayChangePct")
    average_week_change_pct: float = Field(alias="averageWeekChangePct")
    average_month_change_pct: float = Field(alias="averageMonthChangePct")
    average_realized_volatility: float = Field(alias="averageRealizedVolatility")
    positive_benchmarks: int = Field(alias="positiveBenchmarks")
    negative_benchmarks: int = Field(alias="negativeBenchmarks")

    model_config = {
        "populate_by_name": True,
    }


class EquityMarketSummaryResponse(BaseModel):
    status: Literal["available", "partial", "unavailable"]
    market: Literal["us_equity"]
    methodology: Literal["qqq_spy_dia_equal_weight_price_regime"]
    source: Literal["yahoo_delayed_benchmark_bars"]
    as_of: Optional[str] = Field(default=None, alias="asOf")
    delayed: bool
    coverage: EquityMarketCoverage
    summary: Optional[EquityMarketBenchmarkMetrics] = None
    benchmarks: list[EquityMarketBenchmarkComponent]
    option_breadth: EquityOptionsMarketSummaryResponse = Field(alias="optionBreadth")
    warning: Optional[str] = None

    model_config = {
        "populate_by_name": True,
    }
