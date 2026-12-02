'use client'

import { Activity, BarChart3, Gauge, ShieldAlert } from 'lucide-react'
import { useMarketFilters } from '@/lib/market-filters'
import { useEquityOptionFactors } from '@/lib/market-data-api'

type MacroAggregate = {
  macroTemperature?: number
  policySurpriseRisk?: number
  inflationPressure?: number
}

function score(value: number | undefined): string {
  return Number.isFinite(value) ? `${Math.round(Number(value) * (Number(value) <= 1 ? 100 : 1))}/100` : '-'
}

export default function EquityMacroContext({ aggregate }: { aggregate?: MacroAggregate }) {
  const { market, underlying } = useMarketFilters()
  const enabled = market === 'us_equity' && underlying.length > 0
  const { data, isLoading, isError } = useEquityOptionFactors(underlying, enabled)
  if (!enabled) return null
  const factor = data?.factors
  const status = isError
    ? 'US-equity option input unavailable'
    : isLoading ? 'Loading verified option input' : `${factor?.snapshot_state === 'last_available_snapshot' ? 'Last available snapshot' : 'Current session snapshot'} · ${factor?.source || 'unknown source'} · ${factor?.source_age_seconds ?? '-'}s old`

  return (
    <section className="rounded-xl border border-border-primary bg-bg-card/80 p-5 shadow-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-text-primary">{underlying} macro transmission context</h2>
          <p className="mt-1 text-xs text-text-muted">{status}</p>
        </div>
        <span className="rounded border border-border-secondary px-2 py-1 text-[11px] text-text-muted">Delayed reference options</span>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <Stat icon={<BarChart3 size={16} />} label="PCR OI" value={factor?.put_call_open_interest_ratio?.toFixed(2) || '-'} />
        <Stat icon={<Activity size={16} />} label="PCR volume" value={factor?.put_call_volume_ratio?.toFixed(2) || '-'} />
        <Stat icon={<Gauge size={16} />} label="Weighted IV" value={factor?.weighted_implied_volatility == null ? '-' : `${(factor.weighted_implied_volatility * 100).toFixed(1)}%`} />
        <Stat icon={<Gauge size={16} />} label="ATM put-call IV skew" value={factor?.atm_put_call_iv_skew == null ? '-' : `${(factor.atm_put_call_iv_skew * 100).toFixed(1)}%`} />
        <Stat icon={<ShieldAlert size={16} />} label="Policy surprise" value={score(aggregate?.policySurpriseRisk)} />
        <Stat icon={<ShieldAlert size={16} />} label="Macro temperature" value={score(aggregate?.macroTemperature)} />
      </div>
    </section>
  )
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="border-l border-border-secondary pl-3"><p className="flex items-center gap-1 text-xs text-text-muted">{icon}{label}</p><p className="mt-1 text-lg font-semibold text-text-primary">{value}</p></div>
}
