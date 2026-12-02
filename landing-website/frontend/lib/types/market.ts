export interface AggregationWeights {
  okx: number
  deribit: number
  binance: number
}

export interface MarketConnectionStatus {
  venue: 'okx' | 'deribit' | 'binance'
  connected: boolean
  last_heartbeat?: string | null
}

export interface AggregatedOptionQuote {
  key: string
  underlying: string
  expiry: string
  strike: number
  type: 'C' | 'P'
  bid: number | null
  ask: number | null
  mark: number | null
  last: number | null
  iv: number | null
  delta: number | null
  gamma: number | null
  theta: number | null
  vega: number | null
  openInterest: number | null
  volume24h: number | null
  spreadPct: number | null
  updatedAt: string | null
  underlyingPrice?: number | null
  sourceCount: number
  stale: boolean
}

export interface OptionsMetaResponse {
  underlyings: string[]
  option_types: string[]
  sortOptions: string[]
  weights: AggregationWeights
  staleSeconds: number
  venues: MarketConnectionStatus[]
}

export interface OptionsSummaryResponse {
  asOf: string
  underlying: string
  aggregationMode: string
  sourcesOnline: number
  referenceUnderlyingPrice: number | null
  totalContracts: number
  atmIv: number | null
  totalOpenInterest: number
  totalVolume24h: number
  staleRows: number
  weights: AggregationWeights
}

export interface OptionsSnapshotFilters {
  underlying: string
  optionType: string
  expiry: string
  sortBy: string
  hideStale: boolean
  limit: number
}

export interface OptionsSnapshotResponse {
  asOf: string
  summary: OptionsSummaryResponse
  filters: OptionsSnapshotFilters
  rows: AggregatedOptionQuote[]
}

export interface StreamHeartbeat {
  at: string
  underlying: string
  status: string
}

export interface StreamState {
  status: 'idle' | 'live' | 'reconnecting' | 'degraded'
  lastHeartbeatAt?: string
}

export interface KlineCandle {
  timestamp: number
  open: number
  high: number
  low: number
  close: number
  volume: number
  signal?: 'bullish' | 'bearish' | null
  confidence?: number | null
}

export interface EquityOptionDecimalField {
  value: string | null
  quality: 'observed' | 'missing' | 'invalid' | 'source_unavailable'
}

export interface EquityOptionChainRow {
  instrument_id: string
  underlying: string
  option_kind: 'call' | 'put'
  expiry_date: string
  currency: string
  strike_price: EquityOptionDecimalField
  bid_price: EquityOptionDecimalField
  ask_price: EquityOptionDecimalField
  last_price: EquityOptionDecimalField
  session_volume: EquityOptionDecimalField
  open_interest: EquityOptionDecimalField
  implied_volatility: EquityOptionDecimalField
  underlying_price?: EquityOptionDecimalField
  greeks?: Record<string, EquityOptionDecimalField>
}

export interface EquityOptionUniverseResponse {
  schema_version: string
  universe_version: string
  source: string
  ranking_metric: string
  generated_at: string
  option_chain_verified: boolean
  expected_total: number
  missing_count: number
  universe_complete: boolean
  data: Array<{
    rank: number
    symbol: string
    last_price: string
    volume: string
    turnover_usd: string
    option_data_available?: boolean
    kline_available?: boolean
    kline_execution_symbol?: string | null
  }>
}

export interface EquityOptionChainResponse {
  source: string
  reference_market_only: boolean
  delayed: boolean
  source_age_seconds: number
  snapshot_written_at: string
  total_rows: number
  returned_rows: number
  truncated: boolean
  data: EquityOptionChainRow[]
}

export interface EquityOptionsMarketComponent {
  symbol: string
  rank: number
  turnoverUsd: number
  asOf: string
  delayed: boolean
  sourceAgeSeconds: number
  totalContracts: number
  totalOpenInterest: number
  sessionVolume: number
  callOpenInterest: number
  putOpenInterest: number
  atmIv: number | null
  stateScore: number
  direction: 'callHeavy' | 'putHeavy' | 'twoSided'
}

export interface EquityMarketCoverage {
  requested: number
  available: number
  symbols: string[]
}

export interface EquityOptionsMarketSummaryResponse {
  status: 'available' | 'partial' | 'unavailable'
  market: 'us_equity'
  methodology: 'top_3_turnover_equal_weight'
  source: 'qdp_equity_option_chain_breadth'
  asOf: string | null
  delayed: boolean
  coverage: EquityMarketCoverage
  summary: {
    stateScore: number
    direction: 'callHeavy' | 'putHeavy' | 'twoSided'
    regime: 'quiet' | 'balanced' | 'active' | 'stressed'
    totalContracts: number
    totalOpenInterest: number
    sessionVolume: number
    callOpenInterest: number
    putOpenInterest: number
    atmIv: number | null
    sourceAgeSeconds: number
  } | null
  components: EquityOptionsMarketComponent[]
  warning: string | null
}

export interface EquityMarketBenchmarkComponent {
  symbol: 'QQQ' | 'SPY' | 'DIA'
  indexName: string
  observedAt: string
  delayed: boolean
  stale: boolean
  latestPrice: number
  dayChangePct: number
  weekChangePct: number
  monthChangePct: number
  realizedVolatility: number
  volumeRatio: number
  stateScore: number
  direction: 'riskOn' | 'riskOff' | 'mixed'
}

export interface EquityMarketSummaryResponse {
  status: 'available' | 'partial' | 'unavailable'
  market: 'us_equity'
  methodology: 'qqq_spy_dia_equal_weight_price_regime'
  source: 'yahoo_delayed_benchmark_bars'
  asOf: string | null
  delayed: boolean
  coverage: EquityMarketCoverage
  summary: {
    stateScore: number
    direction: 'riskOn' | 'riskOff' | 'mixed'
    regime: 'quiet' | 'balanced' | 'active' | 'stressed'
    averageDayChangePct: number
    averageWeekChangePct: number
    averageMonthChangePct: number
    averageRealizedVolatility: number
    positiveBenchmarks: number
    negativeBenchmarks: number
  } | null
  benchmarks: EquityMarketBenchmarkComponent[]
  optionBreadth: EquityOptionsMarketSummaryResponse
  warning: string | null
}

export interface KlineResponse {
  data: KlineCandle[]
  count: number
  symbol: string
  exchange: 'okx' | 'binance' | 'yahoo'
  timeframe: string
  pair: string
  asOf: string
  cached: boolean
  stale: boolean
}

export interface WhaleEvidence {
  sourceMode: string
  snapshotBlock: number | null
  priorSnapshotBlock: number | null
  reason: string
  notes: string[]
}

export interface WhaleFlowEdge {
  direction: 'inflow' | 'outflow'
  counterpartyAddress: string
  counterpartyDisplay: string | null
  counterpartyLabel: string
  counterpartyCategory: string
  amountNative: number | null
  amountUsd: number | null
  txHash: string | null
  confidence: number
  evidenceUrl: string | null
}

export interface WhaleTopMover {
  chain: string
  asset: string
  address: string
  addressDisplay: string
  label: string
  priorRank: number | null
  currentRank: number | null
  rankDelta: number | null
  priorBalance: number | null
  currentBalance: number | null
  priorBalanceUsd: number | null
  currentBalanceUsd: number | null
  balanceDelta: number | null
  balanceDeltaPct: number | null
  balanceDeltaUsd: number | null
  changeType: 'increase' | 'decrease' | 'unchanged' | 'entered_top' | 'exited_top' | 'baseline'
  inflowNative: number
  outflowNative: number
  inflowUsd: number | null
  outflowUsd: number | null
  destinationClass: string
  flowConfidence: number
  flowEdges: WhaleFlowEdge[]
  evidence: WhaleEvidence
}

export interface WhaleCoverage {
  rankLimit: number
  snapshotMode: string
  confidence: number
  indexedAddresses: number
  hasYesterdayAnchor: boolean
}

export interface WhaleAssetRadar {
  available: boolean
  rankMomentumScore: number
  exchangeInflowPressure: number
  custodyMigrationScore: number
  confidence: number
  coverage: WhaleCoverage
  topMovers: WhaleTopMover[]
  warnings: string[]
}

export interface WhalePublicResponse {
  asOf: string
  stale: boolean
  cacheTtlSeconds: number
  sourceMode: string
  delayHours: number
  btc: WhaleAssetRadar
  eth: WhaleAssetRadar
  methodology: {
    addressRankIsNotEntityRank: boolean
    exchangeInflowIsNotConfirmedSelling: boolean
    delayedResearchView: boolean
    directRpcCannotListTopAddresses: boolean
  }
  storagePolicy: {
    storageMode: string
    indexStateInTradingDb: boolean
    rawChainDataInBusinessDb: boolean
    dailySnapshotRetentionDays: number
    cacheRetentionHours: number
    databaseRedlineMb: number
  }
  warnings: string[]
}
