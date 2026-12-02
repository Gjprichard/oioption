'use client'

import { useEffect, useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import Link from '@/components/i18n/LocalizedLink'
import AggregatedOptionsTable from '@/components/market/AggregatedOptionsTable'
import MarketCrowdingThermometer from '@/components/market/MarketCrowdingThermometer'
import MarketHero from '@/components/market/MarketHero'
import MarketToolbar from '@/components/market/MarketToolbar'
import UnderlyingTabs from '@/components/market/UnderlyingTabs'
import { useAggregatedOptionSnapshot } from '@/lib/hooks/useAggregatedOptionSnapshot'
import { useAggregatedOptionStream } from '@/lib/hooks/useAggregatedOptionStream'
import { useMarketMeta, useMarketSummary } from '@/lib/hooks/useMarketSummary'
import { useI18n } from '@/lib/i18n'
import { toAggregatedEquityOptionRows } from '@/lib/equity-options-adapter'
import { getEquityOptionChain, getEquityOptionUniverse } from '@/lib/market-api'
import type { EquityOptionChainResponse, EquityOptionUniverseResponse } from '@/lib/types/market'

function getShanghaiToday() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
  }).format(new Date())
}

function compareExpiries(a: string, b: string, today: string) {
  if (a === b) return 0
  if (a === today) return -1
  if (b === today) return 1
  return a.localeCompare(b)
}

export default function OptionsMarketPage() {
  const [market, setMarket] = useState<'crypto' | 'us_equity'>('crypto')
  const [underlying, setUnderlying] = useState('BTC')
  const [equityUniverse, setEquityUniverse] = useState<EquityOptionUniverseResponse | null>(null)
  const [equityChain, setEquityChain] = useState<EquityOptionChainResponse | null>(null)
  const [equitySymbol, setEquitySymbol] = useState('NVDA')
  const [equityLoading, setEquityLoading] = useState(false)
  const [equitySelectedExpiry, setEquitySelectedExpiry] = useState<string | null>(null)
  const [selectedExpiry, setSelectedExpiry] = useState<string | null>(null)
  const [hideStale, setHideStale] = useState(true)
  const limit = 1500
  const { messages } = useI18n()
  const today = useMemo(() => getShanghaiToday(), [])

  const streamParams = useMemo(
    () => ({ underlying, type: 'all', expiry: 'all', sortBy: 'oi', hideStale: false, limit }),
    [underlying]
  )

  const { data: meta } = useMarketMeta()
  const { data: summary } = useMarketSummary(underlying)
  const { data: snapshot, isLoading, error, setData } = useAggregatedOptionSnapshot(streamParams)
  const summaryView = summary ?? snapshot?.summary ?? null
  const marketCopy = messages.markets.options
  const navCopy = messages.nav
  const pricing = messages.pricing
  const expiryOptions = useMemo(() => {
    const sourceRows = snapshot?.rows || []
    const liveRows = sourceRows.filter((row) => !row.stale && row.sourceCount > 0)
    const rowsForOptions = hideStale && liveRows.length > 0 ? liveRows : sourceRows
    return Array.from(new Set(rowsForOptions.map((row) => row.expiry))).sort((a, b) => compareExpiries(a, b, today))
  }, [hideStale, snapshot, today])
  const allVisibleRows = useMemo(() => {
    const sourceRows = snapshot?.rows || []
    return sourceRows.filter((row) => {
      if (hideStale && row.stale) return false
      return true
    })
  }, [hideStale, snapshot])
  const frontExpiry = expiryOptions[0] ?? null
  const activeExpiry = selectedExpiry && expiryOptions.includes(selectedExpiry) ? selectedExpiry : frontExpiry
  const primaryRows = useMemo(() => {
    if (!activeExpiry) return []
    return allVisibleRows.filter((row) => row.expiry === activeExpiry)
  }, [activeExpiry, allVisibleRows])
  const showLoadingState = isLoading && (snapshot?.rows?.length ?? 0) === 0
  const featuredCycle = pricing.billingCycles?.[0]
  const basicPlan = pricing.plans?.find((plan) => plan.id === 'basic')
  const professionalPlan = pricing.plans?.find((plan) => plan.id === 'professional')
  const enterprisePlan = pricing.plans?.find((plan) => plan.id === 'enterprise')
  const basicTrialPrice =
    basicPlan && featuredCycle && basicPlan.prices ? basicPlan.prices[featuredCycle.key as keyof typeof basicPlan.prices] : null
  const proTrialPrice =
    professionalPlan && featuredCycle && professionalPlan.prices
      ? professionalPlan.prices[featuredCycle.key as keyof typeof professionalPlan.prices]
      : null
  const purchasePlans = [
    basicPlan
      ? {
          id: basicPlan.id,
          name: basicPlan.name,
          price: basicTrialPrice != null && featuredCycle ? `$${basicTrialPrice} / ${featuredCycle.label}` : '$99',
          includedCount: basicPlan.features.filter((feature) => feature.included).length,
          href: '/checkout?plan=basic&cycle=7days',
          featured: false,
        }
      : null,
    professionalPlan
      ? {
          id: professionalPlan.id,
          name: professionalPlan.name,
          price: proTrialPrice != null && featuredCycle ? `$${proTrialPrice} / ${featuredCycle.label}` : '$199',
          includedCount: professionalPlan.features.filter((feature) => feature.included).length,
          href: '/checkout?plan=professional&cycle=7days',
          featured: true,
        }
      : null,
    enterprisePlan
      ? {
          id: 'enterprise',
          name: enterprisePlan.name,
          price: marketCopy.buyGuide.customPrice,
          includedCount: enterprisePlan.features.filter((feature) => feature.included).length,
          href: '/contact',
          featured: false,
        }
      : null,
  ].filter(Boolean) as Array<{
    id: string
    name: string
    price: string
    includedCount: number
    href: string
    featured: boolean
  }>

  const streamState = useAggregatedOptionStream(streamParams, setData)

  useEffect(() => {
    if (!meta?.underlyings?.includes(underlying) && meta?.underlyings?.length) {
      setUnderlying(meta.underlyings[0])
    }
  }, [meta, underlying])

  useEffect(() => {
    if (market !== 'us_equity') return
    getEquityOptionUniverse()
      .then((result) => {
        setEquityUniverse(result)
        const available = result.data.filter((item) => item.option_data_available !== false)
        if (!available.some((item) => item.symbol === equitySymbol) && available[0]) {
          setEquitySymbol(available[0].symbol)
        }
      })
      .catch(() => setEquityUniverse(null))
  }, [market, equitySymbol])

  useEffect(() => {
    if (market !== 'us_equity') return
    let cancelled = false
    setEquityLoading(true)
    setEquityChain(null)
    setEquitySelectedExpiry(null)
    getEquityOptionChain(equitySymbol)
      .then((result) => !cancelled && setEquityChain(result))
      .catch(() => !cancelled && setEquityChain(null))
      .finally(() => !cancelled && setEquityLoading(false))
    return () => { cancelled = true }
  }, [market, equitySymbol])

  const equityExpiries = useMemo(
    () => Array.from(new Set((equityChain?.data || []).map((row) => row.expiry_date))).sort(),
    [equityChain],
  )
  const activeEquityExpiry =
    equitySelectedExpiry && equityExpiries.includes(equitySelectedExpiry) ? equitySelectedExpiry : equityExpiries[0] ?? null
  const equityReferencePrice = useMemo(() => {
    const selected = equityUniverse?.data.find((item) => item.symbol === equitySymbol)
    const value = Number(selected?.last_price)
    return Number.isFinite(value) && value > 0 ? value : null
  }, [equitySymbol, equityUniverse])
  const equityRows = useMemo(() => {
    return toAggregatedEquityOptionRows(equityChain).filter((row) => row.expiry === activeEquityExpiry)
  }, [activeEquityExpiry, equityChain])

  return (
    <main className="min-h-screen bg-black text-white">
      <Header />
      <div className="pt-20 pb-16">
        <div className="container-main space-y-8">
          <section className="flex flex-wrap items-center gap-2">
            <button onClick={() => setMarket('crypto')} className={`rounded-lg border px-4 py-2 text-sm font-semibold ${market === 'crypto' ? 'border-call bg-call/15 text-call' : 'border-white/15 text-white/65'}`}>BTC / ETH</button>
            <button onClick={() => setMarket('us_equity')} className={`rounded-lg border px-4 py-2 text-sm font-semibold ${market === 'us_equity' ? 'border-call bg-call/15 text-call' : 'border-white/15 text-white/65'}`}>US equities</button>
          </section>
          {market === 'us_equity' ? (
            <section className="border border-white/10 bg-white/[0.025] p-5 sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-call">{marketCopy.chain.eyebrow}</p>
                  <h1 className="mt-2 text-2xl font-bold">{navCopy.usEquityOptions}</h1>
                  <p className="mt-2 text-sm text-white/55">{navCopy.usEquityOptionsDesc}</p>
                </div>
                <select value={equitySymbol} onChange={(event) => setEquitySymbol(event.target.value)} className="rounded-lg border border-white/15 bg-black px-3 py-2 text-sm text-white">
                  {(equityUniverse?.data || []).filter((item) => item.option_data_available !== false).map((item) => <option key={item.symbol} value={item.symbol}>{item.symbol} #{item.rank}</option>)}
                </select>
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-white/45"><span>Source: {equityChain?.source || 'unavailable'}</span><span>Age: {equityChain ? `${equityChain.source_age_seconds}s` : '—'}</span><span>Front expiry: {equityExpiries[0] || '—'}</span></div>
              <div className="mt-5">
                <MarketCrowdingThermometer
                  rows={equityRows}
                  summary={null}
                  referencePrice={equityReferencePrice}
                  activeExpiry={activeEquityExpiry}
                  underlying={equitySymbol}
                />
              </div>
              {equityExpiries.length ? (
                <div className="mt-5">
                  <MarketToolbar
                    expiry={activeEquityExpiry}
                    expiries={equityExpiries}
                    hideStale={false}
                    showAllOption={false}
                    showHideStale={false}
                    onExpiryChange={setEquitySelectedExpiry}
                    onHideStaleChange={() => {}}
                  />
                </div>
              ) : null}
              <div className="relative left-1/2 mt-5 w-screen -translate-x-1/2 px-3 sm:px-5 lg:px-8">
                <div className="mx-auto max-w-[1800px]">
                  <AggregatedOptionsTable
                    rows={equityRows}
                    isLoading={equityLoading}
                    referencePrice={equityReferencePrice}
                    sortMode="strike"
                    highlightNearest={equityReferencePrice != null}
                    activeExpiry={activeEquityExpiry}
                    underlying={equitySymbol}
                  />
                </div>
              </div>
            </section>
          ) : <>
          <MarketHero
            streamState={streamState}
            lastUpdated={snapshot?.asOf ?? summary?.asOf ?? null}
            summary={summaryView}
            expiryCount={expiryOptions.length}
          />

          <section className="flex justify-start">
            <UnderlyingTabs
              underlyings={meta?.underlyings || ['BTC', 'ETH']}
              value={underlying}
              onChange={(next) => {
                setUnderlying(next)
                setSelectedExpiry(null)
              }}
            />
          </section>

          <MarketCrowdingThermometer
            rows={primaryRows}
            summary={summaryView}
            activeExpiry={activeExpiry}
            underlying={underlying}
          />

          <MarketToolbar
            expiry={activeExpiry}
            expiries={expiryOptions}
            hideStale={hideStale}
            showAllOption={false}
            onExpiryChange={setSelectedExpiry}
            onHideStaleChange={setHideStale}
          />

          {error ? (
            <div className="rounded-[28px] border border-error/30 bg-error/10 px-6 py-4 text-sm text-error">{error}</div>
          ) : null}

          <section className="relative left-1/2 w-screen -translate-x-1/2 px-3 sm:px-5 lg:px-8">
            <div className="mx-auto max-w-[1800px]">
              <AggregatedOptionsTable
                rows={primaryRows}
                isLoading={showLoadingState}
                referencePrice={summaryView?.referenceUnderlyingPrice ?? null}
                sortMode="strike"
                highlightNearest
                activeExpiry={activeExpiry}
                underlying={underlying}
              />
            </div>
          </section>
          </>}

          <section className="grid gap-4 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div className="rounded-[30px] border border-white/10 bg-black px-6 py-6 shadow-[0_24px_72px_rgba(0,0,0,0.35)]">
              <p className="text-[11px] uppercase tracking-[0.24em] text-white/35">{marketCopy.buyGuide.eyebrow}</p>
              <h2 className="mt-3 text-2xl font-bold tracking-[-0.02em] text-white md:text-3xl">{marketCopy.buyGuide.title}</h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-white/60">{marketCopy.buyGuide.subtitle}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/checkout?plan=professional&cycle=7days" className="btn-primary">
                  {marketCopy.buyGuide.primary}
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center justify-center rounded-xl border border-white/12 bg-white/[0.03] px-6 py-3 text-sm font-semibold text-white transition-all hover:border-white/25 hover:bg-white/[0.06]"
                >
                  {marketCopy.buyGuide.secondary}
                </Link>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {purchasePlans.map((plan) => (
                <div
                  key={plan.id}
                  className={`rounded-[28px] border px-5 py-5 ${
                    plan.featured
                      ? 'border-call/25 bg-call/10 shadow-[0_0_0_1px_rgba(0,204,68,0.08)]'
                      : 'border-white/10 bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-base font-semibold text-white">{plan.name}</div>
                    {plan.featured ? (
                      <div className="rounded-full border border-call/25 bg-call/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-call">
                        {marketCopy.buyGuide.recommended}
                      </div>
                    ) : null}
                  </div>
                  <div className="mt-6 text-3xl font-bold text-white">{plan.price}</div>
                  <div className="mt-2 text-xs uppercase tracking-[0.18em] text-white/42">
                    {plan.includedCount} {marketCopy.buyGuide.featureCount}
                  </div>
                  <Link
                    href={plan.href}
                    className={`mt-6 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                      plan.featured
                        ? 'bg-white text-black hover:bg-white/90'
                        : 'border border-white/12 bg-white/[0.03] text-white hover:border-white/25 hover:bg-white/[0.06]'
                    }`}
                  >
                    {plan.id === 'enterprise' ? marketCopy.buyGuide.contact : marketCopy.buyGuide.instant}
                    <ArrowRight size={15} />
                  </Link>
                </div>
              ))}
            </div>
          </section>

        </div>
      </div>
      <Footer />
    </main>
  )
}
