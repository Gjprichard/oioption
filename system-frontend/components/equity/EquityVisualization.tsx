'use client'

import { useMemo } from 'react'
import { Activity, BarChart3, CalendarDays, Database, Gauge, Waves } from 'lucide-react'
import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import MarketDataQualityStrip from '@/components/layout/MarketDataQualityStrip'
import { PageMetaStrip, PageSectionHeader } from '@/components/layout/PageMetaStrip'
import PlotlyChart from '@/components/charts/PlotlyChart'
import { CHART_COLORS } from '@/components/charts/ChartTheme'
import MetricCard from '@/components/ui/MetricCard'
import { EmptyState, LoadingState } from '@/components/ui/LoadingEmpty'
import { PermissionNotice } from '@/components/ui/PermissionNotice'
import { useAuth } from '@/lib/auth'
import { useTranslation } from '@/lib/i18n'
import { useMarketFilters } from '@/lib/market-filters'
import { useEquityMonitoring, useEquityOptionAnalysis } from '@/lib/market-data-api'
import { formatAge, formatNumber, formatPercent, formatTimestamp } from './format'

function sum(values: Array<number | null>): number {
  return values.reduce<number>((total, value) => total + (value ?? 0), 0)
}

export default function EquityVisualization() {
  const { t } = useTranslation()
  const { canAccess } = useAuth()
  const { underlying, expiry } = useMarketFilters()
  const canView = canAccess('net_position_advanced')
  const analysisQuery = useEquityOptionAnalysis(underlying, canView && underlying.length > 0)
  const monitoringQuery = useEquityMonitoring(canView)
  const analysis = analysisQuery.data?.analysis
  const allRecords = analysis?.records ?? []
  const expiryOptions = useMemo(
    () => Array.from(new Set(allRecords.map((row) => row.expiry_date))).sort(),
    [allRecords],
  )
  const records = useMemo(
    () => allRecords.filter((row) => expiry === 'all' || row.expiry_date === expiry),
    [allRecords, expiry],
  )
  const incidentCount = useMemo(
    () => monitoringQuery.data?.incidents.filter((item) => item.underlying === underlying).length,
    [monitoringQuery.data?.incidents, underlying],
  )

  const oiByStrike = useMemo(() => {
    const grouped = new Map<number, { call: number; put: number }>()
    records.forEach((row) => {
      if (row.strike_price == null) return
      const entry = grouped.get(row.strike_price) ?? { call: 0, put: 0 }
      entry[row.option_kind] += row.open_interest ?? 0
      grouped.set(row.strike_price, entry)
    })
    const rows = Array.from(grouped.entries()).sort(([left], [right]) => left - right)
    return [
      { type: 'bar', name: 'Call OI', x: rows.map(([strike]) => strike), y: rows.map(([, value]) => value.call), marker: { color: CHART_COLORS.call } },
      { type: 'bar', name: 'Put OI', x: rows.map(([strike]) => strike), y: rows.map(([, value]) => -value.put), marker: { color: CHART_COLORS.put } },
    ]
  }, [records])

  const volumeByExpiry = useMemo(() => {
    const grouped = new Map<string, { call: number; put: number }>()
    records.forEach((row) => {
      const entry = grouped.get(row.expiry_date) ?? { call: 0, put: 0 }
      entry[row.option_kind] += row.session_volume ?? 0
      grouped.set(row.expiry_date, entry)
    })
    const rows = Array.from(grouped.entries()).sort(([left], [right]) => left.localeCompare(right))
    return [
      { type: 'bar', name: 'Call volume', x: rows.map(([date]) => date), y: rows.map(([, value]) => value.call), marker: { color: CHART_COLORS.call } },
      { type: 'bar', name: 'Put volume', x: rows.map(([date]) => date), y: rows.map(([, value]) => value.put), marker: { color: CHART_COLORS.put } },
    ]
  }, [records])

  const ivSmile = useMemo(() => {
    const expiries = Array.from(new Set(records.map((row) => row.expiry_date))).sort().slice(0, 4)
    return expiries.flatMap((date, expiryIndex) => (['call', 'put'] as const).map((kind) => {
      const rows = records
        .filter((row) => row.expiry_date === date && row.option_kind === kind && row.strike_price != null && row.implied_volatility != null)
        .sort((left, right) => Number(left.strike_price) - Number(right.strike_price))
      return {
        type: 'scatter',
        mode: 'lines+markers',
        name: `${date} ${kind.toUpperCase()}`,
        x: rows.map((row) => row.strike_price),
        y: rows.map((row) => row.implied_volatility),
        line: { color: kind === 'call' ? CHART_COLORS.series[expiryIndex] : CHART_COLORS.series[(expiryIndex + 4) % CHART_COLORS.series.length], dash: kind === 'call' ? 'solid' : 'dot' },
      }
    })).filter((trace) => trace.x.length > 0)
  }, [records])

  const spreadDistribution = useMemo(() => {
    const spreads = records.flatMap((row) => {
      if (row.bid_price == null || row.ask_price == null || row.bid_price <= 0 || row.ask_price < row.bid_price) return []
      const mid = (row.bid_price + row.ask_price) / 2
      return mid > 0 ? [(row.ask_price - row.bid_price) / mid] : []
    })
    return [{ type: 'histogram', x: spreads, nbinsx: 30, marker: { color: CHART_COLORS.warning } }]
  }, [records])

  const dteDistribution = useMemo(() => [{
    type: 'histogram',
    x: records.map((row) => row.days_to_expiry).filter((value) => Number.isFinite(value)),
    nbinsx: 24,
    marker: { color: CHART_COLORS.primary },
  }], [records])

  const gammaProxy = useMemo(() => {
    const rows = (analysis?.net_position_by_strike ?? []).slice().sort((left, right) => left.strike_price - right.strike_price)
    return [
      { type: 'bar', name: 'Call gamma proxy', x: rows.map((row) => row.strike_price), y: rows.map((row) => row.call_oi_weighted_gamma_proxy), marker: { color: CHART_COLORS.call } },
      { type: 'bar', name: 'Put gamma proxy', x: rows.map((row) => row.strike_price), y: rows.map((row) => row.put_oi_weighted_gamma_proxy == null ? null : -row.put_oi_weighted_gamma_proxy), marker: { color: CHART_COLORS.put } },
    ]
  }, [analysis?.net_position_by_strike])

  const callOi = sum(records.filter((row) => row.option_kind === 'call').map((row) => row.open_interest))
  const putOi = sum(records.filter((row) => row.option_kind === 'put').map((row) => row.open_interest))
  const quoted = records.filter((row) => row.bid_price != null && row.ask_price != null && row.bid_price > 0 && row.ask_price >= row.bid_price).length
  const quality = analysis ? {
    source: analysis.source,
    snapshotWrittenAt: analysis.snapshot_written_at,
    sourceAgeSeconds: analysis.source_age_seconds,
    snapshotState: analysis.snapshot_state,
    delayed: analysis.delayed,
    quality: analysis.analysis_quality,
    recordCount: records.length,
  } : null

  return (
    <AppLayout>
      <TopBar title={t('usEquity.visualizationTitle')} subtitle={t('usEquity.visualizationSubtitle')} />
      <div className="space-y-5 p-4 md:p-6 animate-fade-in">
        <PageMetaStrip tag={t('nav.visualization')} />
        <MarketScopeBar expiryOptions={expiryOptions} />
        <MarketDataQualityStrip quality={quality} />
        <PageSectionHeader title={`${t('usEquity.chainStructure')} · ${underlying || '-'}`} />

        {!canView ? <PermissionNotice title={t('config.proRequired')} description={t('config.contactUpgrade')} /> : null}
        {analysisQuery.isLoading ? <LoadingState /> : analysisQuery.isError || !analysis ? (
          <EmptyState title={t('usEquity.unavailable')} message={analysisQuery.error instanceof Error ? analysisQuery.error.message : t('usEquity.noSnapshots')} />
        ) : records.length === 0 ? <EmptyState title={t('usEquity.noContractsForFilter')} /> : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
              <MetricCard label={t('usEquity.contracts')} value={formatNumber(records.length, 0)} icon={<Database size={18} />} />
              <MetricCard label="Call OI" value={formatNumber(callOi, 0)} icon={<BarChart3 size={18} />} />
              <MetricCard label="Put OI" value={formatNumber(putOi, 0)} icon={<BarChart3 size={18} />} />
              <MetricCard label={t('usEquity.quoteCoverage')} value={formatPercent(records.length ? quoted / records.length : null)} icon={<Gauge size={18} />} />
              <MetricCard label={t('usEquity.expiries')} value={formatNumber(new Set(records.map((row) => row.expiry_date)).size, 0)} icon={<CalendarDays size={18} />} />
              <MetricCard label={t('usEquity.incidents')} value={incidentCount ?? '-'} icon={<Activity size={18} />} />
            </div>

            <section className="border border-border-primary bg-bg-secondary/45 px-4 py-3 text-xs text-text-muted">
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                <span>{t('usEquity.source')}: <strong className="text-text-primary">{analysis.source}</strong></span>
                <span>{t('usEquity.referenceSnapshot')}: <strong className="text-text-primary">{formatTimestamp(analysis.snapshot_written_at)}</strong></span>
                <span>{t('usEquity.age')}: <strong className="text-text-primary">{formatAge(analysis.source_age_seconds)}</strong></span>
                <span>{t('usEquity.analysisQuality')}: <strong className="text-text-primary">{analysis.analysis_quality}</strong></span>
              </div>
            </section>

            <div className="grid gap-4 xl:grid-cols-2">
              <ChartPanel title={t('usEquity.oiByStrike')} icon={<BarChart3 size={16} />} data={oiByStrike} layout={{ barmode: 'relative', xaxis: { title: { text: t('visualization.strikePrice') } }, yaxis: { title: { text: 'Open interest' } } }} emptyLabel={t('usEquity.unavailable')} />
              <ChartPanel title={t('usEquity.volumeByExpiry')} icon={<CalendarDays size={16} />} data={volumeByExpiry} layout={{ barmode: 'group', yaxis: { title: { text: t('visualization.volume') } } }} emptyLabel={t('usEquity.unavailable')} />
              <ChartPanel title={t('usEquity.ivSmile')} icon={<Waves size={16} />} data={ivSmile} layout={{ xaxis: { title: { text: t('visualization.strikePrice') } }, yaxis: { title: { text: 'IV' }, tickformat: '.1%' } }} emptyLabel={t('usEquity.unavailable')} />
              <ChartPanel title={t('usEquity.quoteSpreadDistribution')} icon={<Gauge size={16} />} data={spreadDistribution} layout={{ xaxis: { title: { text: t('usEquity.relativeSpread') }, tickformat: '.1%' }, yaxis: { title: { text: t('common.count') } } }} emptyLabel={t('usEquity.unavailable')} />
              <ChartPanel title={t('usEquity.dteDistribution')} icon={<CalendarDays size={16} />} data={dteDistribution} layout={{ xaxis: { title: { text: t('usEquity.daysToExpiry') } }, yaxis: { title: { text: t('common.count') } } }} emptyLabel={t('usEquity.unavailable')} />
              <ChartPanel title={t('usEquity.gammaProxyByStrike')} icon={<Activity size={16} />} data={gammaProxy} layout={{ barmode: 'relative', xaxis: { title: { text: t('visualization.strikePrice') } }, yaxis: { title: { text: analysis.net_position_by_strike[0]?.metric ?? t('usEquity.unavailable') } } }} emptyLabel={t('usEquity.unavailable')} />
            </div>
          </>
        )}
      </div>
    </AppLayout>
  )
}

function ChartPanel({ title, icon, data, layout, emptyLabel }: { title: string; icon: React.ReactNode; data: any[]; layout: Partial<Plotly.Layout>; emptyLabel: string }) {
  return (
    <section className="professional-card min-w-0 p-4">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">{icon}{title}</h2>
      {data.length === 0 || data.every((trace) => !trace.x?.length) ? <EmptyState title={emptyLabel} /> : <PlotlyChart data={data} layout={{ ...layout, height: 340, margin: { l: 58, r: 24, t: 20, b: 58 } }} className="h-[340px]" />}
    </section>
  )
}
