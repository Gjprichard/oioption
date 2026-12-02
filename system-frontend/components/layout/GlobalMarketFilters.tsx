'use client'

import { BarChart3, Bitcoin, Building2, Clock3 } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { useMarketFilters, type MarketScope, type MarketTimeRange } from '@/lib/market-filters'
import { useEquityMarketUniverse } from '@/lib/market-data-api'
import { useTranslation } from '@/lib/i18n'

const CRYPTO_SYMBOLS = ['BTC', 'ETH']
const TIME_RANGES: MarketTimeRange[] = ['15m', '1h', '4h', '24h', '7d', '30d']
export default function GlobalMarketFilters() {
  const { t } = useTranslation()
  const filters = useMarketFilters()
  const { market, underlying, setUnderlying } = filters
  const equityUniverse = useEquityMarketUniverse()
  const equitySymbols = useMemo(
    () => (equityUniverse.data?.instruments || [])
      .map((instrument) => instrument.symbol),
    [equityUniverse.data],
  )
  const symbols = market === 'crypto' ? CRYPTO_SYMBOLS : equitySymbols

  useEffect(() => {
    if (market === 'us_equity' && equityUniverse.isLoading) return
    if (symbols.length && !symbols.includes(underlying)) {
      setUnderlying(symbols[0])
    } else if (!symbols.length && underlying !== '') {
      setUnderlying('')
    }
  }, [equityUniverse.isLoading, market, setUnderlying, symbols, underlying])

  const marketButton = (market: MarketScope, label: string) => (
    <button
      type="button"
      onClick={() => filters.setMarket(market)}
      className={`flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold transition-colors ${
        filters.market === market
          ? 'bg-primary text-white'
          : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
      }`}
    >
      {market === 'crypto' ? <Bitcoin size={14} /> : <Building2 size={14} />}
      {label}
    </button>
  )

  return (
    <div className="sticky top-0 z-30 border-b border-border-primary bg-bg-primary/95 px-4 py-2 backdrop-blur">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <div className="flex h-9 items-center rounded-md border border-border-primary bg-bg-secondary p-0.5">
          {marketButton('crypto', 'Crypto')}
          {marketButton('us_equity', 'US Equities')}
        </div>

        <label className="flex h-9 min-w-[170px] items-center gap-2 rounded-md border border-border-primary bg-bg-secondary px-2 text-xs text-text-muted">
          <BarChart3 size={14} />
          <select
            value={filters.underlying}
            onChange={(event) => filters.setUnderlying(event.target.value)}
            disabled={filters.market === 'us_equity' && equityUniverse.isLoading}
            className="min-w-0 flex-1 bg-transparent font-semibold text-text-primary outline-none"
            aria-label="Underlying"
          >
            {symbols.map((symbol) => <option key={symbol} value={symbol}>{symbol}</option>)}
            {!symbols.length && <option value="">No verified instruments</option>}
          </select>
        </label>

        <div className="flex h-9 max-w-full items-center gap-1 overflow-x-auto rounded-md border border-border-primary bg-bg-secondary p-0.5">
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
            >
              {range}
            </button>
          ))}
        </div>

        <div className="ml-auto text-[10px] text-text-muted">
          {market === 'us_equity'
            ? `${equitySymbols.length} verified option-chain symbols`
            : 'OKX USDT SWAP'}
        </div>
        {market === 'us_equity' && equityUniverse.data?.stale && (
          <div className="w-full text-[11px] font-medium text-warning" role="status">
            {t('marketScope.staleEquitySnapshot')}
          </div>
        )}
      </div>
    </div>
  )
}
