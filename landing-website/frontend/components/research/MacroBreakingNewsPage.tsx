'use client'

import { useEffect, useState } from 'react'
import { ChevronDown, ChevronUp, ExternalLink, Filter, RefreshCw } from 'lucide-react'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import { getPublicMacroBreakingNews } from '@/lib/market-api'
import type { PublicBreakingNews } from '@/lib/market-api'

const categories = [
  ['regulatory_legislative', 'Regulatory legislation'],
  ['regulatory_enforcement', 'Regulatory enforcement'],
  ['monetary_policy', 'Monetary policy'],
  ['political_breaking', 'Political'],
  ['financial_stability', 'Financial stability'],
] as const

export default function MacroBreakingNewsPage() {
  const [news, setNews] = useState<PublicBreakingNews[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [category, setCategory] = useState('')
  const [severity, setSeverity] = useState(55)
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('7d')
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(false)
    getPublicMacroBreakingNews({
      limit: 50,
      severityMin: severity,
      categories: category ? [category] : undefined,
      timeRange,
    }).then((response) => {
      if (cancelled) return
      setNews(response.status === 'available' ? response.data : [])
      setError(response.status === 'unavailable')
    }).catch(() => {
      if (!cancelled) setError(true)
    }).finally(() => {
      if (!cancelled) setLoading(false)
    })
    return () => { cancelled = true }
  }, [category, refreshKey, severity, timeRange])

  return (
    <main className="min-h-screen bg-bg-primary text-text-primary">
      <Header />
      <section className="border-b border-border-primary bg-bg-secondary/40 pt-28 pb-10 md:pt-36">
        <div className="container-main">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-light">Macro research</p>
          <h1 className="mt-4 text-4xl font-bold text-gradient md:text-5xl">Breaking event monitor</h1>
          <p className="mt-4 max-w-3xl text-base leading-7 text-text-secondary">
            Confirmed regulatory, policy, and financial-stability events with source context and clearly separated inference.
          </p>
        </div>
      </section>

      <section className="container-main py-8 md:py-10">
        <div className="flex flex-col gap-4 border-y border-border-primary py-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Filter size={16} className="mr-1 text-primary-light" />
            <select value={category} onChange={(event) => setCategory(event.target.value)} className="h-10 rounded border border-border-secondary bg-bg-card px-3 text-sm text-text-primary">
              <option value="">All categories</option>
              {categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            {(['24h', '7d', '30d'] as const).map((range) => (
              <button key={range} type="button" onClick={() => setTimeRange(range)} className={`h-10 rounded border px-3 text-sm ${timeRange === range ? 'border-primary/60 bg-primary/10 text-primary-light' : 'border-border-secondary text-text-muted'}`}>
                {range}
              </button>
            ))}
          </div>
          <div className="flex min-w-[240px] items-center gap-3 text-xs text-text-muted">
            <span>Minimum severity {severity}</span>
            <input aria-label="Minimum severity" type="range" min="0" max="100" step="5" value={severity} onChange={(event) => setSeverity(Number(event.target.value))} className="w-full accent-primary" />
            <button type="button" onClick={() => setRefreshKey((value) => value + 1)} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded border border-border-secondary text-text-muted hover:border-primary/50 hover:text-primary-light" title="Refresh">
              <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        <div className="mt-7 space-y-4">
          {loading ? <div className="flex h-40 items-center justify-center border border-border-primary bg-bg-card text-sm text-text-muted"><RefreshCw size={16} className="mr-2 animate-spin" />Loading events...</div> : null}
          {!loading && error ? <div className="border border-red-300/25 bg-red-300/[0.05] px-5 py-6 text-sm text-red-200">Breaking-event storage is temporarily unavailable.</div> : null}
          {!loading && !error && news.length === 0 ? <div className="border border-border-primary bg-bg-card px-5 py-10 text-center text-sm text-text-muted">No confirmed events match the selected filters.</div> : null}
          {!loading && !error ? news.map((item) => <BreakingNewsItem key={item.eventId} news={item} />) : null}
        </div>
      </section>
      <Footer />
    </main>
  )
}

function BreakingNewsItem({ news }: { news: PublicBreakingNews }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <article className="border border-border-primary bg-bg-card px-5 py-5 md:px-6">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap gap-2 text-[10px] uppercase tracking-[0.12em] text-text-muted">
            <span className="rounded border border-amber-300/30 px-2 py-1 text-amber-300">Severity {Math.round(news.severity)}</span>
            <span className="rounded border border-emerald-300/25 px-2 py-1 text-emerald-300">{news.confirmationState.replaceAll('_', ' ')}</span>
            <span>{news.category.replaceAll('_', ' ')}</span>
          </div>
          <h2 className="mt-3 text-base font-semibold leading-7 text-text-primary">{news.title}</h2>
          <p className="mt-2 text-xs text-text-muted">{news.source} · {new Date(news.observedAt).toLocaleString()}</p>
        </div>
        <button type="button" onClick={() => setExpanded((value) => !value)} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded border border-border-secondary text-text-muted hover:border-primary/50 hover:text-primary-light" aria-label={expanded ? 'Collapse' : 'Expand'}>
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>
      {expanded && news.explanation ? (
        <div className="mt-5 space-y-4 border-t border-border-secondary pt-5">
          <Detail label="Event background" value={news.explanation.eventBackground} />
          <Detail label="Institutional context" value={news.explanation.institutionalContext} />
          <Detail label="Market impact" value={news.explanation.marketImpactAnalysis} />
          <div className="grid gap-4 md:grid-cols-2">
            <DetailList label="Verified facts" items={news.explanation.factInferenceSplit.facts} />
            <DetailList label="Analysis inferences" items={news.explanation.factInferenceSplit.inferences} />
          </div>
          {news.sourceUrl ? <a href={news.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-primary-light hover:text-white"><ExternalLink size={14} />Open source</a> : null}
        </div>
      ) : null}
    </article>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-primary-light">{label}</p><p className="mt-2 text-sm leading-7 text-text-secondary">{value}</p></div>
}

function DetailList({ label, items }: { label: string; items: string[] }) {
  return <div className="border border-border-secondary px-4 py-4"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">{label}</p><ul className="mt-3 space-y-2 text-sm leading-6 text-text-secondary">{items.map((item) => <li key={item}>{item}</li>)}</ul></div>
}
