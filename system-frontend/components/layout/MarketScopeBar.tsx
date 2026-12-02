'use client'

import { BarChart3, Bitcoin, Building2, Clock3 } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import {
  useMarketFilters,
  type MarketScope,
  type MarketTimeRange,
} from '@/lib/market-filters'
import { useEquityMarketUniverse } from '@/lib/market-data-api'
import { useTranslation } from '@/lib/i18n'

const CRYPTO_SYMBOLS = ['BTC', 'ETH']
const TIME_RANGES: MarketTimeRange[] = ['15m', '1h', '4h', '24h', '7d', '30d']

type CapabilityMode = 'research' | 'execution' | 'both'

interface MarketScopeBarProps {
  capability?: CapabilityMode
  showTimeRange?: boolean
  showUnderlying?: boolean
  expiryOptions?: string[]
  className?: string
}

export default function MarketScopeBar({
  capability = 'research',
  showTimeRange = true,
  showUnderlying = true,
  expiryOptions = [],
  className = '',
}: MarketScopeBarProps) {
  const { t } = useTranslation()
  const filters = useMarketFilters()
  const equityUniverse = useEquityMarketUniverse(filters.market === 'us_equity')
  const equitySymbols = useMemo(() => {
    const instruments = equityUniverse.data?.instruments || []
    return instruments.map((instrument) => instrument.symbol)
  }, [equityUniverse.data?.instruments])
  const symbols = filters.market === 'crypto' ? CRYPTO_SYMBOLS : equitySymbols

  useEffect(() => {
    if (!filters.hydrated || (filters.market === 'us_equity' && equityUniverse.isLoading)) return
    if (symbols.length > 0 && !symbols.includes(filters.underlying)) {
      filters.setUnderlying(symbols[0])
    } else if (symbols.length === 0 && filters.underlying !== '') {
      filters.setUnderlying('')
    }
  }, [equityUniverse.isLoading, filters, symbols])

  useEffect(() => {
    if (filters.expiry !== 'all' && expiryOptions.length > 0 && !expiryOptions.includes(filters.expiry)) {
      filters.setExpiry('all')
    }
  }, [expiryOptions, filters])

  const marketButton = (market: MarketScope, label: string) => (
    <button
      type="button"
      onClick={() => filters.setMarket(market)}
      className={`flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors ${
        filters.market === market
          ? 'bg-primary text-white'
          : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
      }`}
      aria-pressed={filters.market === market}
    >
      {market === 'crypto' ? <Bitcoin size={14} /> : <Building2 size={14} />}
      {label}
    </button>
  )

  const universeLabel = filters.market === 'us_equity'
    ? `${equityUniverse.data?.total ?? equitySymbols.length} ranked / ${equityUniverse.data?.tradable_count ?? 0} tradable / ${equityUniverse.data?.option_data_count ?? 0} chains`
    : t('marketScope.cryptoVenue')

  return (
    <section
      className={`border border-border-primary bg-bg-secondary/80 px-3 py-2 ${className}`}
      aria-label={t('marketScope.label')}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-text-muted">
          {t('marketScope.label')}
        </span>
        <div className="flex h-9 items-center rounded-md border border-border-primary bg-bg-primary p-0.5">
          {marketButton('crypto', t('marketScope.crypto'))}
          {marketButton('us_equity', t('marketScope.usEquities'))}
        </div>

        {showUnderlying && (
          <label className="flex h-9 min-w-[170px] items-center gap-2 rounded-md border border-border-primary bg-bg-primary px-2 text-xs text-text-muted">
            <BarChart3 size={14} />
            <span className="sr-only">{t('marketScope.underlying')}</span>
            <select
              value={filters.underlying}
              onChange={(event) => filters.setUnderlying(event.target.value)}
              disabled={(filters.market === 'us_equity' && equityUniverse.isLoading) || symbols.length === 0}
              className="min-w-0 flex-1 bg-transparent font-semibold text-text-primary outline-none disabled:opacity-60"
              aria-label={t('marketScope.underlying')}
            >
              {symbols.map((symbol) => {
                const instrument = equityUniverse.data?.instruments.find((item) => item.symbol === symbol)
                const status = instrument?.option_data_available === false
                  ? ' · chain pending'
                  : instrument && !instrument.tradable
                    ? ' · analysis only'
                    : ''
                return <option key={symbol} value={symbol}>{symbol}{status}</option>
              })}
              {!symbols.length && <option value="">{t('marketScope.noInstruments')}</option>}
            </select>
          </label>
        )}

        {showTimeRange && (
          <div className="flex h-9 max-w-full items-center gap-1 overflow-x-auto rounded-md border border-border-primary bg-bg-primary p-0.5">
            <Clock3 size={14} className="ml-1.5 shrink-0 text-text-muted" />
            {TIME_RANGES.map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => filters.setTimeRange(range)}
                className={`h-7 shrink-0 rounded px-2 text-[11px] font-semibold transition-colors ${
                  filters.timeRange === range
                    ? 'bg-bg-hover text-primary'
                    : 'text-text-muted hover:text-text-primary'
                }`}
                aria-pressed={filters.timeRange === range}
              >
                {range}
              </button>
            ))}
          </div>
        )}

        {expiryOptions.length > 0 && (
          <label className="flex h-9 min-w-[150px] items-center gap-2 rounded-md border border-border-primary bg-bg-primary px-2 text-xs text-text-muted">
            <span className="shrink-0">Expiry</span>
            <select
              value={expiryOptions.includes(filters.expiry) ? filters.expiry : 'all'}
              onChange={(event) => filters.setExpiry(event.target.value)}
              className="min-w-0 flex-1 bg-transparent font-semibold text-text-primary outline-none"
              aria-label="Expiry"
            >
              <option value="all">All expiries</option>
              {expiryOptions.map((expiry) => <option key={expiry} value={expiry}>{expiry}</option>)}
            </select>
          </label>
        )}

        <span className="ml-auto text-[10px] text-text-muted" aria-live="polite">
          {equityUniverse.isLoading && filters.market === 'us_equity' ? t('marketScope.loadingUniverse') : universeLabel}
        </span>
        {filters.market === 'us_equity' && equityUniverse.data?.stale && (
          <span className="w-full text-[11px] font-medium text-warning" role="status">
            {t('marketScope.staleEquitySnapshot')}
          </span>
        )}
      </div>
    </section>
  )
}
