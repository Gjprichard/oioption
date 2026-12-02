/**
 * Shared TypeScript types for the system frontend.
 */

export type JsonPrimitive = string | number | boolean | null
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[]
export type JsonObject = { [key: string]: JsonValue | undefined }

// Option data record (matches backend OptionRecord schema)
export interface OptionRecord {
  symbol: string
  underlying: string
  exchange: string
  option_type: 'call' | 'put'
  strike_price: number
  expiry_date?: string
  days_to_expiry: number
  volume: number
  price: number
  price_usd?: number | null
  bid: number
  ask: number
  last_price: number
  mark_price: number
  open_interest: number
  underlying_price: number
  implied_volatility: number
  delta: number | null
  gamma: number | null
  theta: number | null
  vega: number | null
  contract_multiplier?: number | null
  contract_size?: number | null
  is_anomaly: boolean
  volume_ratio: number
  anomaly_score: number
  last_trade_time?: string
  timestamp?: string
  created_at?: string | null
}

// Signal record
export interface SignalRecord {
  signal_id: string
  source?: string | null
  signal_type: string
  status: string
  underlying: string
  strike_price_range: JsonValue
  abnormal_contracts: JsonValue
  total_volume: number
  total_oi: number
  trigger_time?: string
  duration_minutes: number
  trigger_count: number
  confidence_score: number
  meta_info: JsonValue
  created_time?: string
}

export interface SignalHistoryPoint {
  bucket: string
  total_count: number
  bullish_count: number
  bearish_count: number
  avg_confidence: number
}

export interface PortfolioSnapshotResponse {
  total_value: number
  cash_balance: number
  positions_value: number
  unrealized_pnl: number
  realized_pnl: number
  daily_pnl: number
  position_count: number
  active_signals?: number | null
  timestamp?: string
}

// Net position record
export interface NetPositionRecord {
  analyzed_time?: string
  underlying: string
  exchange: string
  strike_price: number
  expiry_date?: string
  call_oi: number
  put_oi: number
  net_position: number
  pcr_oi: number
  pcr_volume: number
  volume: number
  label: string
  meta_info: JsonValue
}

// Eagle decision record
export interface EagleDecisionRecord {
  analysis_time?: string
  symbol: string
  market_scope: 'crypto' | 'us_equity'
  net_pos_factor: number
  pcr_oi: number
  reflexivity_factor: number
  magnetic_strength: number
  anomaly_factor: number | null
  fusion_score: number
  investment_signal: string
  confidence_level: number
  call_oi: number
  put_oi: number
  total_volume: number
  strategy_recommendation?: string
  risk_level?: string
  source_snapshot_id?: number | null
  source_snapshot_at?: string | null
  source_name?: string | null
  model_version: string
  stale: boolean
  factor_availability: Record<string, boolean>
  evidence: Record<string, unknown>
}

export interface ChipDistributionLevel {
  strike_price: number
  call_oi: number
  put_oi: number
  call_volume: number
  put_volume: number
  net_oi: number
  total_oi: number
}

export interface TopStrikeLevel {
  strike: number
  price: number
  oi: number
  percentage: number
}

export interface ConcentrationSnapshot {
  total_oi: number
  top5_concentration: number
  top_5_concentration: number
  top10_concentration: number
  top_10_concentration: number
  hhi: number
  herfindahl_index: number
  top_strikes: TopStrikeLevel[]
  strike_count: number
  active_strikes: number
}

export interface StrengthLevel {
  price: number
  strike: number
  oi: number
  strength: number
}

export interface SupportResistanceSnapshot {
  current_price: number
  mid_strike: number
  support_levels: StrengthLevel[]
  resistance_levels: StrengthLevel[]
  support_strength_sum: number
  resistance_strength_sum: number
}

export interface ExpiryPcrRecord {
  expiry_date: string
  call_oi: number
  put_oi: number
  pcr: number
}

export interface StrikePcrRecord {
  strike_price: number
  call_oi: number
  put_oi: number
  pcr: number
}

export interface PcrAnalysisSnapshot {
  pcr_oi: number
  overall_pcr: number
  call_oi: number
  put_oi: number
  total_call_oi: number
  total_put_oi: number
  expiry_pcr: ExpiryPcrRecord[]
  strike_pcr: StrikePcrRecord[]
  pcr_interpretation: string
}

export interface VolSkewPoint {
  strike_price: number
  implied_volatility: number
}

export interface VolSkewSnapshot {
  skew_25d: number
  atm_iv: number
  atm_strike: number
  put_wing_iv: number
  call_wing_iv: number
  skew_slope: number
  vol_smile: boolean
  vol_skew_data: VolSkewPoint[]
}

export interface ChipAnalysisSnapshot {
  symbol: string
  current_price: number
  chip_distribution: ChipDistributionLevel[]
  concentration: ConcentrationSnapshot
  support_resistance: SupportResistanceSnapshot
  pcr_analysis: PcrAnalysisSnapshot
  vol_skew: VolSkewSnapshot
}

export interface ChipAnalysisResponse {
  data: Record<string, ChipAnalysisSnapshot>
  count: number
  status: string
  generated_at: string
  summary: {
    symbols: string[]
    exchange_filter: string[]
    hours: number
    days_to_expiry: number
    lookback_days: number
  }
}

export interface EagleDecisionResponse {
  data: EagleDecisionRecord[]
  count: number
  generated_at: string
  read_status?: 'ok' | 'error' | 'unavailable' | string
  error_code?: string | null
  summary: {
    avg_fusion_score: number | null
    bullish_count: number
    bearish_count: number
    neutral_count: number
    stale_count: number
  }
}

export interface OptionScanRecord {
  instId: string
  underlying: string
  exchange: string
  strikePx: number
  expiry: string
  optType: string
  bid: number
  ask: number
  markPx: number
  vol24h: number
  iv: number
  oi: number
  delta: number
  gamma: number
  theta: number
  vega: number
  ctVal: number
  spread_pct: number
  dte: number
  score: number
}

export interface OptionScanResponse {
  backend: string
  underlying: string
  direction: string
  count: number
  contracts: OptionScanRecord[]
}

export interface OptionStatisticsResponse {
  schema_version?: 'option_statistics.v1' | string
  scope?: {
    market?: 'crypto' | 'us_equity' | string
    underlying?: string | null
  }
  observed_at?: string
  available?: boolean
  status?: 'available' | 'unavailable' | string
  as_of?: string | null
  ingested_at?: string | null
  freshness_basis?: string
  market?: 'crypto' | 'us_equity'
  underlying?: string
  anomaly_records: number | null
  anomaly_detection_rate: number | null
  total_volume_24h: number | null
  risk_level: string
  data_freshness: string
  exchange_distribution: Record<string, number>
  exchange_count?: number
  total_records: number | null
  avg_iv: number | null
  total_oi: number | null
  call_oi: number | null
  put_oi: number | null
  pcr: number | null
}

export interface KlineCandle {
  timestamp: number
  open: number
  high: number
  low: number
  close: number
  volume: number
  signal?: string | null
}

export interface KlineResponse {
  data: KlineCandle[]
  count: number
  symbol: string
  exchange: string
  timeframe: string
  pair: string
}

export interface ConfigFileResponse<T = Record<string, unknown>> {
  data: T
  status: string
  count?: number
  message?: string
}

export interface SignalSystemConfig {
  enabled?: boolean
  scan_interval?: number
}

export interface SignalManagerConfig {
  volume_threshold?: number
  oi_threshold?: number
  max_triggers_per_hour?: number
  cooling_period?: number
  signal_duration?: number
}

export interface CallSelectorConfig {
  min_volume?: number
  min_oi?: number
}

export interface SignalExecutionConfig {
  execution_mode?: string
  default_quantity?: number
  max_quantity?: number
  stop_loss_pct?: number
  take_profit_pct?: number
  daily_limit?: number
  max_slippage?: number
  position_limit?: number
}

export interface SignalRiskConfig {
  max_single_trade?: number
  max_daily_loss?: number
  max_position_size?: number
}

export interface SignalConfigData {
  signal_system?: SignalSystemConfig
  signal_manager?: SignalManagerConfig
  call_selector?: CallSelectorConfig
  execution_engine?: SignalExecutionConfig
  risk_management?: SignalRiskConfig
  [key: string]: unknown
}

export interface VolSurfaceModelRecord {
  underlying: string
  exchange: string
  expiry_date: string
  method: string
  params: JsonObject
  params_json: JsonObject
  rmse: number
  sample_size: number
  created_at?: string | null
}

export interface VolSurfaceResponse {
  data: VolSurfaceModelRecord[]
  count: number
  generated_at: string
  summary: {
    underlying: string
    exchange: string
    days: number
    avg_rmse: number
    avg_sample_size: number
  }
}

// Table counts
export interface TableCounts {
  option_data: number
  signal_event: number
  net_position_result: number
  reflexivity_analysis?: number
}

// System health
export interface SystemHealth {
  status: 'healthy' | 'degraded' | 'unknown' | string
  uptime?: string
  version?: string
  started_at?: string | null
  runtime_mode?: string
  analysis_mode?: boolean
  db_ok?: boolean
  okx_ok?: boolean
  scheduler?: string
  data_manager?: string
  tasks?: string
  okx_api?: string
  overall_score?: number
  database?: string
  cache?: string
  pool?: string
  overall_health?: string
  [key: string]: any
}

export interface SystemStats {
  table_counts: TableCounts | Record<string, number>
  cache_stats: Record<string, unknown> | null
  pool_stats: Record<string, any> | null
  distributed_cache: Record<string, any> | null
  runtime_config: Record<string, unknown> | null
}

export interface ControlPlaneAttentionTask {
  task_name: string
  status: string
  execution_group?: string
  last_error?: string | null
  last_success_at?: string | null
}

export interface SystemControlPlane {
  status: 'healthy' | 'guarded' | 'backpressure' | 'degraded' | string
  serving_mode: 'live' | 'guarded' | 'buffered' | 'degraded' | string
  ready: boolean
  readiness: {
    ready: boolean
    db_ok?: boolean
    scheduler_ready?: boolean
    scheduler_disabled?: boolean
    runtime_mode?: string
    scheduler_status?: string
    scheduler_role?: string
  }
  consistency: {
    status: 'consistent' | 'guarded' | 'buffered' | 'degraded' | string
    reasons: string[]
    attention_task_count?: number
    failing_task_count?: number
    deferred_task_count?: number
  }
  scheduler: {
    status?: string
    role?: string
    db_pressure_level?: string
    backlog_level?: string
    phase?: string
    active_task?: string | null
    active_tasks?: string[]
    attention_tasks?: ControlPlaneAttentionTask[]
    lanes?: Record<string, any>
  }
  data_plane: {
    queue_depth?: number
    queue_capacity?: number
    queue_utilization_pct?: number
    write_queue_depth?: number
    write_queue_capacity?: number
    write_queue_utilization_pct?: number
    market_data_write_queue_depth?: number
    market_data_write_queue_capacity?: number
    market_data_write_inflight?: number
    scheduler_heartbeat_queue_depth?: number
    system_log_queue_depth?: number
    market_data_pipeline_busy?: boolean
    dedicated_read_pool?: boolean
    write_pool?: Record<string, any> | null
    read_pool?: Record<string, any> | null
    effective_read_pool?: Record<string, any> | null
  }
  cache_plane: {
    redis_enabled?: boolean
    memory_cache_capacity?: number
  }
  frontend: {
    poll_hint_ms?: number
    show_degraded_banner?: boolean
    prefer_cached_reads?: boolean
  }
}

export interface SchedulerStatusResponse {
  running: boolean
  interval_seconds: number
  last_heartbeat: string | null
  total_cycles: number
  uptime_seconds: number
  runtime_mode: string
  role?: string
  leader?: {
    role?: string
    instance_id?: string
    lease_name?: string
    owner_id?: string | null
    lease_expires_at?: string | null
    last_refresh_at?: string | null
    lease_ttl_seconds?: number
    source?: string
  } | null
  backend?: string
  total_executions?: number
  success_rate?: number
  avg_duration_seconds?: number
  services?: Record<string, {
    ok: boolean
    status_code?: number | null
    error?: string | null
    payload?: {
      running?: boolean
      role?: string
      last_heartbeat?: string | null
      total_cycles?: number
    } | null
  }>
  _cache?: {
    source?: string
    stale?: boolean
    age_seconds?: number
    refreshed_at?: string
  }
}

export interface SchedulerTaskSummary {
  name: string
  task_name: string
  service?: string
  enabled: boolean
  priority: number
  interval: string
  interval_seconds: number
  status: string
  last_run: string | null
  last_started_at: string | null
  last_finished_at: string | null
  last_success_at: string | null
  timeout_seconds?: number
  retry_count?: number
  dependencies?: string[]
  last_error?: string | null
  attempt_count?: number
}

export interface SchedulerTasksResponse {
  tasks: SchedulerTaskSummary[]
  count: number
}

export interface SignalModulesStatusResponse {
  updated_at: string | null
  funding: Record<string, any> | null
  skew: Record<string, any> | null
  macro: Record<string, any> | null
  deduplication: {
    status: Record<string, any>
    last_source?: string
    kept?: number
    dropped?: number
  } | null
  block_trade: {
    status: Record<string, any>
    scan_summary: Array<Record<string, any>>
  } | null
}

// Exchange connection status
export interface ExchangeStatus {
  exchange: string
  status: 'connected' | 'stale' | 'no_data' | 'error'
  record_count: number
  last_update: string | null
  freshness_minutes: number | null
  freshness_label: string
  call_count: number
  put_count: number
  underlyings: string[]
  total_volume: number
  total_oi: number
}

// Page navigation item
export interface NavItem {
  key: string
  title: string
  icon: string
  href: string
  requiredFeature?: string
  children?: NavItem[]
}
