'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Activity } from 'lucide-react'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import AggregatedOptionsTable from '@/components/market/AggregatedOptionsTable'
import MarketCrowdingThermometer from '@/components/market/MarketCrowdingThermometer'
import MarketToolbar from '@/components/market/MarketToolbar'
import { useI18n } from '@/lib/i18n'
import { toAggregatedEquityOptionRows } from '@/lib/equity-options-adapter'
import { getEquityOptionChain, getEquityOptionUniverse } from '@/lib/market-api'
import type { EquityOptionChainResponse, EquityOptionUniverseResponse } from '@/lib/types/market'

export default function UsEquityOptionsPage() {
  const searchParams = useSearchParams()
  const { localeTag, t } = useI18n()
  const [universe, setUniverse] = useState<EquityOptionUniverseResponse | null>(null)
  const [chain, setChain] = useState<EquityOptionChainResponse | null>(null)
  const [symbol, setSymbol] = useState(() => searchParams.get('symbol')?.toUpperCase() || 'NVDA')
  const [expiry, setExpiry] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const copy = {
    source: t('markets.options.usEquity.source'),
    rows: t('markets.options.usEquity.rows'),
    age: t('markets.options.usEquity.age'),
    snapshot: t('markets.options.usEquity.snapshot'),
    unavailable: t('markets.options.usEquity.unavailable'),
    universeError: t('markets.options.usEquity.universeError'),
    chainError: t('markets.options.usEquity.chainError'),
  }

  useEffect(() => {
    getEquityOptionUniverse()
      .then((result) => {
        setUniverse(result)
        const available = result.data.filter((item) => item.option_data_available !== false)
        if (available.length && !available.some((item) => item.symbol === symbol)) {
          setSymbol(available[0].symbol)
        }
      })
      .catch(() => setError(copy.universeError))
  }, [copy.universeError])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    setChain(null)
    getEquityOptionChain(symbol)
      .then((result) => {
        if (!cancelled) {
          setChain(result)
          setExpiry('')
        }
      })
      .catch(() => !cancelled && setError(copy.chainError))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [symbol, copy.chainError])

  const expiries = useMemo(
    () => Array.from(new Set((chain?.data || []).map((row) => row.expiry_date))).sort(),
    [chain],
  )
  const activeExpiry = expiry || expiries[0] || null
  const rows = useMemo(
    () => (activeExpiry ? toAggregatedEquityOptionRows(chain).filter((row) => row.expiry === activeExpiry) : []),
    [activeExpiry, chain],
  )
  const referencePrice = useMemo(() => {
    const selected = universe?.data.find((item) => item.symbol === symbol)
    const value = Number(selected?.last_price)
    return Number.isFinite(value) && value > 0 ? value : null
  }, [symbol, universe])

  return (
    <main className="min-h-screen bg-black text-white">
      <Header />
      <section className="pt-24 pb-16">
        <div className="container-main">
          <div className="flex flex-col gap-5 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
                {t('markets.options.chain.eyebrow')}
              </div>
              <h1 className="mt-3 text-3xl font-bold md:text-5xl">{t('nav.usEquityOptions')}</h1>
              <p className="mt-3 text-sm text-white/55">{t('nav.usEquityOptionsDesc')}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <label className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-xs">
                <Activity size={14} />
                <select value={symbol} onChange={(event) => setSymbol(event.target.value)} className="bg-transparent font-semibold outline-none">
                  {(universe?.data || []).filter((item) => item.option_data_available !== false).map((item) => <option key={item.symbol} value={item.symbol}>{item.symbol} #{item.rank}</option>)}
                </select>
              </label>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-4 text-xs text-white/45">
            <span>{copy.source}: {chain?.source || copy.unavailable}</span>
            <span>{copy.rows}: {rows.length}</span>
            <span>{copy.age}: {chain ? `${chain.source_age_seconds}s` : copy.unavailable}</span>
            <span>{copy.snapshot}: {chain?.snapshot_written_at ? new Date(chain.snapshot_written_at).toLocaleString(localeTag) : copy.unavailable}</span>
          </div>

          {error && <div className="mt-6 border border-red-400/25 bg-red-500/10 p-4 text-sm text-red-100">{error}</div>}
          <div className="mt-5">
            <MarketCrowdingThermometer
              rows={rows}
              summary={null}
              referencePrice={referencePrice}
              activeExpiry={activeExpiry}
              underlying={symbol}
            />
          </div>
          {expiries.length ? (
            <div className="mt-6">
              <MarketToolbar
                expiry={activeExpiry}
                expiries={expiries}
                hideStale={false}
                showAllOption={false}
                showHideStale={false}
                onExpiryChange={(value) => setExpiry(value ?? '')}
                onHideStaleChange={() => {}}
              />
            </div>
          ) : null}

          <section className="relative left-1/2 mt-6 w-screen -translate-x-1/2 px-3 sm:px-5 lg:px-8">
            <div className="mx-auto max-w-[1800px]">
              <AggregatedOptionsTable
                rows={rows}
                isLoading={loading}
                referencePrice={referencePrice}
                sortMode="strike"
                highlightNearest={referencePrice != null}
                activeExpiry={activeExpiry}
                underlying={symbol}
              />
            </div>
          </section>
        </div>
      </section>
      <Footer />
    </main>
  )
}
