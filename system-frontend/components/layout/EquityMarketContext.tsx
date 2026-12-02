'use client'

import { Activity, BarChart3, Clock3, Database, Sigma } from 'lucide-react'
import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useMarketFilters } from '@/lib/market-filters'
import { apiRequest } from '@/lib/api'
import { useEquityOptionAnalysis, useEquityOptionFactors } from '@/lib/market-data-api'
import { useEquityMarketUniverse } from '@/lib/market-data-api'
import { useTranslation } from '@/lib/i18n'

type StrategySignal = {
  strategy_name?: string
  direction?: string
  confidence?: number
  timestamp?: string
  status?: string
}

function compact(value: number | null | undefined): string {
  if (!Number.isFinite(value)) return '-'
  const numeric = Number(value)
  if (Math.abs(numeric) >= 1_000_000) return `${(numeric / 1_000_000).toFixed(1)}M`
  if (Math.abs(numeric) >= 1_000) return `${(numeric / 1_000).toFixed(1)}K`
  return numeric.toLocaleString(undefined, { maximumFractionDigits: 1 })
}

function useEquitySignals(symbol: string, enabled: boolean) {
  return useQuery({
    queryKey: ['equityStrategySignals', symbol],
    queryFn: async () => {
      const { data, error } = await apiRequest<{ data?: StrategySignal[] }>(
        `/data/trading/strategy-signals?market=us_equity&underlying=${encodeURIComponent(symbol)}&limit=5`,
      )
      if (error) throw new Error(error)
      return data?.data || []
    },
    enabled: enabled && symbol.length > 0,
    staleTime: 10_000,
    refetchInterval: 30_000,
    retry: false,
  })
}

export default function EquityMarketContext() {
  const { t } = useTranslation()
  const { market, underlying } = useMarketFilters()
  const enabled = market === 'us_equity' && underlying.length > 0
  const universe = useEquityMarketUniverse(enabled)
  const selectedInstrument = universe.data?.instruments.find((item) => item.symbol === underlying)
  const chainAvailable = universe.isSuccess && selectedInstrument?.option_data_available !== false
  const factors = useEquityOptionFactors(underlying, enabled && chainAvailable)
  const analysis = useEquityOptionAnalysis(underlying, enabled && chainAvailable)
  const signals = useEquitySignals(underlying, enabled)
  const latestSignal = signals.data?.[0]
  const expiryCount = useMemo(
    () => new Set((analysis.data?.analysis.records || []).map((row) => row.expiry_date)).size,
    [analysis.data],
  )

  if (!enabled) return null

  const factor = factors.data?.factors
  const snapshot = analysis.data?.analysis
  const sourceAge = snapshot?.source_age_seconds ?? factor?.source_age_seconds
  const loading = factors.isLoading || analysis.isLoading
  const chainStatus = universe.isLoading
    ? 'Loading ranked universe'
    : !selectedInstrument
      ? 'Symbol outside active universe'
      : !chainAvailable
    ? 'Ranked symbol; option chain pending'
    : factors.isError || analysis.isError
    ? 'Option chain unavailable'
    : snapshot?.source || factor?.source || (loading ? 'Loading verified option chain' : 'No verified option chain')
  const signalStatus = signals.isError
    ? 'Signal store unavailable'
    : latestSignal?.strategy_name || 'No persisted signal'

  return (
    <section className="border-b border-border-primary bg-bg-secondary px-4 py-3" aria-label="US equity market context">
      {universe.data?.stale && (
        <p className="mb-2 text-[11px] font-medium text-warning" role="status">
          {t('marketScope.staleEquitySnapshot')}
        </p>
      )}
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-6">
        <div className="min-w-0 border-r border-border-primary pr-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-text-primary"><BarChart3 size={14} /> {underlying}</div>
          <p className="mt-1 truncate text-[11px] text-text-muted">{chainStatus}</p>
        </div>
        <Metric icon={<Database size={14} />} label="Contracts" value={compact(factor?.contract_count)} />
        <Metric icon={<Clock3 size={14} />} label="Expiries" value={compact(expiryCount)} />
        <Metric icon={<Sigma size={14} />} label="PCR OI" value={factor?.put_call_open_interest_ratio?.toFixed(2) || '-'} />
        <Metric icon={<Activity size={14} />} label="Weighted IV" value={factor?.weighted_implied_volatility == null ? '-' : `${(factor.weighted_implied_volatility * 100).toFixed(1)}%`} />
        <div className="min-w-0 text-xs">
          <p className="text-text-muted">Signal / snapshot</p>
          <p className="mt-1 truncate font-semibold text-text-primary">
            {signalStatus}
            {latestSignal?.direction ? ` ${latestSignal.direction}` : ''}
          </p>
          <p className="mt-1 text-[11px] text-text-muted">{sourceAge == null ? 'age unavailable' : `${sourceAge}s old`}</p>
        </div>
      </div>
    </section>
  )
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="min-w-0 border-r border-border-primary pr-3 text-xs">
      <p className="flex items-center gap-1 text-text-muted">{icon}{label}</p>
      <p className="mt-1 truncate font-semibold text-text-primary">{value}</p>
    </div>
  )
}
