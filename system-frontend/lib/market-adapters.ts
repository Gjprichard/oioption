import type { OptionRecord } from '@/lib/types'
import type { EquityOptionAnalysisResponse } from '@/lib/market-data-api'

export interface MarketDataQuality {
  source: string
  snapshotWrittenAt: string
  sourceAgeSeconds: number
  snapshotState?: 'current_session' | 'last_available_snapshot'
  delayed: boolean
  quality: string
  recordCount: number
  rejectedRecordCount?: number
}

export interface AdaptedOptionChain {
  records: OptionRecord[]
  quality: MarketDataQuality | null
}

function finiteOrNull(value: number | null | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export function adaptEquityOptionAnalysis(
  response: EquityOptionAnalysisResponse | undefined,
): AdaptedOptionChain {
  if (!response) return { records: [], quality: null }

  const analysis = response.analysis
  let rejectedRecordCount = 0
  const records = analysis.records.flatMap((row) => {
    const strike = finiteOrNull(row.strike_price)
    const bid = finiteOrNull(row.bid_price)
    const ask = finiteOrNull(row.ask_price)
    const last = finiteOrNull(row.last_price)
    const volume = finiteOrNull(row.session_volume)
    const openInterest = finiteOrNull(row.open_interest)
    const underlyingPrice = finiteOrNull(row.underlying_price)
    const impliedVolatility = finiteOrNull(row.implied_volatility)
    if (
      strike == null || strike <= 0
      || bid == null || bid < 0
      || ask == null || ask < bid
      || volume == null || volume < 0
      || openInterest == null || openInterest < 0
      || underlyingPrice == null || underlyingPrice <= 0
      || impliedVolatility == null || impliedVolatility <= 0
    ) {
      rejectedRecordCount += 1
      return []
    }
    const mark = bid > 0 ? (bid + ask) / 2 : last
    if (mark == null || mark <= 0) {
      rejectedRecordCount += 1
      return []
    }
    const effectiveLast = last ?? mark
    return [{
      symbol: row.instrument_id,
      underlying: row.underlying,
      exchange: analysis.source,
      option_type: row.option_kind,
      strike_price: strike,
      expiry_date: row.expiry_date,
      days_to_expiry: row.days_to_expiry,
      volume,
      price: effectiveLast,
      bid,
      ask,
      last_price: effectiveLast,
      mark_price: mark,
      open_interest: openInterest,
      underlying_price: underlyingPrice,
      implied_volatility: impliedVolatility,
      delta: finiteOrNull(row.delta),
      gamma: finiteOrNull(row.gamma),
      theta: finiteOrNull(row.theta),
      vega: finiteOrNull(row.vega),
      contract_multiplier: finiteOrNull(row.contract_multiplier),
      contract_size: finiteOrNull(row.contract_size),
      is_anomaly: false,
      volume_ratio: 0,
      anomaly_score: 0,
      timestamp: analysis.snapshot_written_at,
    } satisfies OptionRecord]
  })

  return {
    records,
    quality: {
      source: analysis.source,
      snapshotWrittenAt: analysis.snapshot_written_at,
      sourceAgeSeconds: analysis.source_age_seconds,
      snapshotState: analysis.snapshot_state,
      delayed: analysis.delayed,
      quality: analysis.analysis_quality,
      recordCount: records.length,
      rejectedRecordCount,
    },
  }
}
