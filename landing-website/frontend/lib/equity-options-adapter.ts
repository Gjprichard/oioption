import type {
  AggregatedOptionQuote,
  EquityOptionChainResponse,
  EquityOptionDecimalField,
} from './types/market'

function observedNumber(field?: EquityOptionDecimalField | null): number | null {
  if (!field || field.quality !== 'observed' || field.value == null) return null
  const value = Number(field.value)
  return Number.isFinite(value) ? value : null
}

function spreadPct(bid: number | null, ask: number | null): number | null {
  if (bid == null || ask == null || bid < 0 || ask <= 0 || ask < bid) return null
  const mid = (bid + ask) / 2
  if (mid <= 0) return null
  return (ask - bid) / mid
}

export function toAggregatedEquityOptionRows(chain: EquityOptionChainResponse | null): AggregatedOptionQuote[] {
  if (!chain) return []

  return chain.data.map((row) => {
    const bid = observedNumber(row.bid_price)
    const ask = observedNumber(row.ask_price)
    const last = observedNumber(row.last_price)
    const mark = last ?? (bid != null && ask != null ? (bid + ask) / 2 : null)

    return {
      key: row.instrument_id,
      underlying: row.underlying.replace(/\.US$/, ''),
      expiry: row.expiry_date,
      strike: observedNumber(row.strike_price) ?? 0,
      type: row.option_kind === 'call' ? 'C' : 'P',
      bid,
      ask,
      mark,
      last,
      iv: observedNumber(row.implied_volatility),
      delta: observedNumber(row.greeks?.delta),
      gamma: observedNumber(row.greeks?.gamma),
      theta: observedNumber(row.greeks?.theta),
      vega: observedNumber(row.greeks?.vega),
      openInterest: observedNumber(row.open_interest),
      volume24h: observedNumber(row.session_volume),
      spreadPct: spreadPct(bid, ask),
      updatedAt: chain.snapshot_written_at,
      underlyingPrice: observedNumber(row.underlying_price),
      sourceCount: 1,
      stale: false,
    }
  })
}
