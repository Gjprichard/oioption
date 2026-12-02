'use client'

import { useEquityMarketUniverse } from '@/lib/market-data-api'
import { useMarketFilters } from '@/lib/market-filters'

/** Shared market capability/status surface for research and execution pages. */
export default function MarketCapabilityStrip() {
  const { market } = useMarketFilters()
  const universe = useEquityMarketUniverse(market === 'us_equity')

  if (market !== 'us_equity') return null

  const data = universe.data
  const status = universe.isError
    ? 'unavailable'
    : data?.stale
      ? 'stale'
      : data?.execution_allowed
        ? 'execution window open'
        : 'analysis only'
  const statusClass = status === 'execution window open'
    ? 'text-success'
    : status === 'unavailable' || status === 'stale'
      ? 'text-warning'
      : 'text-text-muted'

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border border-border-primary bg-bg-secondary/35 px-3 py-2 text-[10px] text-text-muted">
      <span className={`font-bold uppercase tracking-wide ${statusClass}`}>{status}</span>
      <span>Universe {data ? `${data.total}/${data.expected_total}` : '—'}</span>
      {data && !data.universe_complete && <span className="font-bold text-warning">Missing {data.missing_count}</span>}
      <span>Tradable {data?.tradable_count ?? '—'}</span>
      <span>Research {data?.analysis_only_count ?? '—'}</span>
      <span>Options {data?.option_data_count ?? '—'}</span>
      <span>Age {data ? `${Math.max(0, data.snapshot_age_seconds)}s` : '—'}</span>
      {data?.market_session && <span>{data.market_session}</span>}
      {data?.source && <span className="max-w-[280px] truncate">Source {data.source}</span>}
      {data?.universe_version && <span className="max-w-[190px] truncate font-mono">{data.universe_version}</span>}
    </div>
  )
}
