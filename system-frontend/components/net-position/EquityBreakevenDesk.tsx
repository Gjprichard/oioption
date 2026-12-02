'use client'

import { useMemo } from 'react'
import { Activity, Crosshair, DollarSign, Target, TrendingUp } from 'lucide-react'
import MetricCard from '@/components/ui/MetricCard'
import PlotlyChart from '@/components/charts/PlotlyChart'
import { LoadingState, EmptyState } from '@/components/ui/LoadingEmpty'
import { CHART_COLORS, NET_POSITION_COLORSCALE, chartAnnotation, vLine } from '@/components/charts/ChartTheme'
import { useEquityOptionAnalysis } from '@/lib/market-data-api'
import { useMarketFilters } from '@/lib/market-filters'
import { useTranslation } from '@/lib/i18n'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import { PageMetaStrip, PageSectionHeader } from '@/components/layout/PageMetaStrip'

type EquityBreakevenRow = {
  instrumentId: string
  optionKind: 'call' | 'put'
  expiryDate: string
  daysToExpiry: number
  strike: number
  premium: number
  breakeven: number
  openInterest: number
  volume: number
  quoteSource: 'mid' | 'last'
}

type StrikeAggregate = {
  strike: number
  callOI: number
  putOI: number
  callValue: number
  putValue: number
  net: number
  dteBucket: Record<number, number>
}

const usd = (value: number, maximumFractionDigits = 2) => `$${value.toLocaleString(undefined, { maximumFractionDigits })}`

const compact = (value: number) => {
  if (Math.abs(value) >= 1e9) return `${(value / 1e9).toFixed(2)}B`
  if (Math.abs(value) >= 1e6) return `${(value / 1e6).toFixed(2)}M`
  if (Math.abs(value) >= 1e3) return `${(value / 1e3).toFixed(1)}K`
  return value.toLocaleString(undefined, { maximumFractionDigits: 0 })
}

export default function EquityBreakevenDesk() {
  const { t } = useTranslation()
  const { underlying, expiry } = useMarketFilters()
  const { data, isLoading, isError } = useEquityOptionAnalysis(underlying, underlying.length > 0)

  const rows = useMemo<EquityBreakevenRow[]>(() => (data?.analysis.records || [])
    .flatMap((record) => {
      const strike = record.strike_price
      if (strike == null || !Number.isFinite(strike) || strike <= 0) return []
      const bid = record.bid_price
      const ask = record.ask_price
      const last = record.last_price
      const quotedPremium = bid != null && ask != null && Number.isFinite(bid) && Number.isFinite(ask) && bid >= 0 && ask >= bid
        ? (bid + ask) / 2
        : null
      const premium = quotedPremium ?? last
      if (premium == null || !Number.isFinite(premium) || premium <= 0) return []
      const breakeven = record.option_kind === 'call' ? strike + premium : strike - premium
      if (!Number.isFinite(breakeven) || breakeven <= 0) return []
      return [{
        instrumentId: record.instrument_id,
        optionKind: record.option_kind,
        expiryDate: record.expiry_date,
        daysToExpiry: Math.max(0, Math.floor(record.days_to_expiry || 0)),
        strike,
        premium,
        breakeven,
        openInterest: Math.max(0, record.open_interest || 0),
        volume: Math.max(0, record.session_volume || 0),
        quoteSource: quotedPremium != null ? ('mid' as const) : ('last' as const),
      }]
    })
    .filter((row) => expiry === 'all' || row.expiryDate === expiry)
    .sort((left, right) => right.openInterest - left.openInterest), [data, expiry])

  const expiryOptions = useMemo(
    () => Array.from(new Set((data?.analysis.records || []).map((row) => row.expiry_date))).sort(),
    [data],
  )
  const spot = data?.analysis.records.find((record) => (record.underlying_price || 0) > 0)?.underlying_price || 0

  const strikeData = useMemo<StrikeAggregate[]>(() => {
    const map = new Map<number, StrikeAggregate>()
    rows.forEach((row) => {
      const current = map.get(row.strike) || {
        strike: row.strike,
        callOI: 0,
        putOI: 0,
        callValue: 0,
        putValue: 0,
        net: 0,
        dteBucket: {},
      }
      const isCall = row.optionKind === 'call'
      if (isCall) {
        current.callOI += row.openInterest
        current.callValue += row.premium * row.openInterest
      } else {
        current.putOI += row.openInterest
        current.putValue += row.premium * row.openInterest
      }
      current.dteBucket[row.daysToExpiry] = (current.dteBucket[row.daysToExpiry] || 0) + (isCall ? row.openInterest : -row.openInterest)
      map.set(row.strike, current)
    })
    const apiNetByStrike = expiry === 'all'
      ? new Map((data?.analysis.net_position_by_strike || []).map((value) => [value.strike_price, value.net_call_minus_put_open_interest]))
      : new Map<number, number>()
    return Array.from(map.values())
      .map((value) => ({ ...value, net: apiNetByStrike.get(value.strike) ?? value.callOI - value.putOI }))
      .sort((left, right) => left.strike - right.strike)
  }, [data, expiry, rows])

  const weightedBreakeven = useMemo(() => {
    const totalOI = rows.reduce((sum, row) => sum + row.openInterest, 0)
    return totalOI > 0 ? rows.reduce((sum, row) => sum + row.breakeven * row.openInterest, 0) / totalOI : 0
  }, [rows])

  const summary = useMemo(() => {
    const calls = rows.filter((row) => row.optionKind === 'call')
    const puts = rows.filter((row) => row.optionKind === 'put')
    const callOI = calls.reduce((sum, row) => sum + row.openInterest, 0)
    const putOI = puts.reduce((sum, row) => sum + row.openInterest, 0)
    const callValue = calls.reduce((sum, row) => sum + row.premium * row.openInterest, 0)
    const putValue = puts.reduce((sum, row) => sum + row.premium * row.openInterest, 0)
    return { callOI, putOI, callAvgCost: callOI > 0 ? callValue / callOI : 0, putAvgCost: putOI > 0 ? putValue / putOI : 0 }
  }, [rows])

  const maxPainData = useMemo(() => {
    if (!strikeData.length) return { strikes: [] as number[], losses: [] as number[], strike: 0, loss: 0 }
    const strikes = strikeData.map((row) => row.strike)
    const losses = strikes.map((testStrike) => strikeData.reduce((total, row) => (
      total + Math.max(0, row.strike - testStrike) * row.callOI + Math.max(0, testStrike - row.strike) * row.putOI
    ), 0))
    const minimumIndex = losses.reduce((best, loss, index) => loss < losses[best] ? index : best, 0)
    return { strikes, losses, strike: strikes[minimumIndex], loss: losses[minimumIndex] }
  }, [strikeData])

  const heatmapData = useMemo(() => {
    if (!strikeData.length) return null
    const dtes = Array.from(new Set(rows.map((row) => row.daysToExpiry))).sort((left, right) => left - right)
    const activeStrikes = [...strikeData]
      .sort((left, right) => (right.callOI + right.putOI) - (left.callOI + left.putOI))
      .slice(0, 40)
      .sort((left, right) => left.strike - right.strike)
    return {
      x: dtes.map((dte) => `${dte}d`),
      y: activeStrikes.map((row) => row.strike),
      z: activeStrikes.map((strike) => dtes.map((dte) => strike.dteBucket[dte] || 0)),
    }
  }, [rows, strikeData])

  const breakevenScatter = useMemo(() => ({
    calls: strikeData.filter((row) => row.callOI > 0).map((row) => ({ strike: row.strike, breakeven: row.strike + row.callValue / row.callOI, oi: row.callOI, value: row.callValue })),
    puts: strikeData.filter((row) => row.putOI > 0).map((row) => ({ strike: row.strike, breakeven: row.strike - row.putValue / row.putOI, oi: row.putOI, value: row.putValue })),
  }), [strikeData])

  if (isLoading) return <LoadingState message={t('netPosition.equityLoading')} />
  if (isError) return <EmptyState title={t('netPosition.equityDataUnavailable')} message={t('netPosition.equityDataUnavailableDesc')} />
  if (!rows.length) return <EmptyState title={t('netPosition.equityNoObservedPremium')} message={t('netPosition.equityNoObservedPremiumDesc')} />

  const visible = rows.slice(0, 80)
  const costChartData = [
    { type: 'bar' as const, name: t('common.call'), x: [underlying], y: [summary.callAvgCost], marker: { color: CHART_COLORS.call }, hovertemplate: `<b>${underlying}</b><br>${t('netPosition.callAvgCost')}: $%{y:.4f}<extra></extra>` },
    { type: 'bar' as const, name: t('common.put'), x: [underlying], y: [summary.putAvgCost], marker: { color: CHART_COLORS.put }, hovertemplate: `<b>${underlying}</b><br>${t('netPosition.putAvgCost')}: $%{y:.4f}<extra></extra>` },
  ]
  const netPositionChartData = [{
    type: 'bar' as const,
    x: strikeData.map((row) => row.strike),
    y: strikeData.map((row) => row.net),
    marker: { color: strikeData.map((row) => row.net >= 0 ? CHART_COLORS.support : CHART_COLORS.resistance) },
    hovertemplate: `<b>${t('charts.strikePrice')}: $%{x:,.2f}</b><br>${t('charts.netPosition')}: %{y:,.0f}<extra></extra>`,
  }]
  const top10 = [...strikeData].sort((left, right) => Math.abs(right.net) - Math.abs(left.net)).slice(0, 10).reverse()

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <PageMetaStrip tag={t('nav.netPositionBreakeven')} />
      <MarketScopeBar expiryOptions={expiryOptions} />
      <PageSectionHeader icon={<Crosshair size={14} className="text-accent" />} title={t('netPosition.equityBreakevenTitle')} subtitle={t('netPosition.equityBreakevenSubtitle')} />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-muted">
        <span>{t('netPosition.equitySource')}: {data?.analysis.source}</span>
        <span>{t('netPosition.equitySnapshot')}: {data?.analysis.snapshot_written_at}</span>
        <span className={data?.analysis.delayed ? 'text-warning' : 'text-call'}>{data?.analysis.snapshot_state === 'last_available_snapshot' ? t('netPosition.equityLastSnapshot') : t('netPosition.equityCurrentSnapshot')}</span>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <MetricCard label={t('netPosition.observedPremiumContracts')} value={rows.length.toLocaleString()} icon={<Activity size={18} />} />
        <MetricCard label={t('netPosition.referenceSpot')} value={spot > 0 ? usd(spot) : t('common.na')} icon={<DollarSign size={18} />} />
        <MetricCard label={t('netPosition.oiWeightedBreakeven')} value={weightedBreakeven > 0 ? usd(weightedBreakeven) : t('common.na')} icon={<Target size={18} />} />
        <MetricCard label={t('netPosition.maxPain')} value={maxPainData.strike > 0 ? usd(maxPainData.strike) : t('common.na')} icon={<Crosshair size={18} />} />
        <MetricCard label={t('netPosition.pcrOI')} value={summary.callOI > 0 ? (summary.putOI / summary.callOI).toFixed(3) : t('common.na')} icon={<TrendingUp size={18} />} />
      </div>

      <section className="professional-card p-4">
        <h3 className="mb-2 text-sm font-semibold text-white">{t('netPosition.directionalAvgCost')} <span className="ml-2 font-normal text-text-muted">{t('netPosition.equityDirectionalAvgCostDesc')}</span></h3>
        <PlotlyChart data={costChartData} layout={{ height: 350, barmode: 'group', hovermode: 'x unified' as any }} />
      </section>

      <section className="professional-card p-4">
        <h3 className="mb-2 text-sm font-semibold text-white">{t('netPosition.equityNetPosition')} <span className="ml-2 font-normal text-text-muted">{t('netPosition.equityNetPositionDesc')}</span></h3>
        <PlotlyChart data={netPositionChartData} layout={{ height: 420, shapes: spot > 0 ? [vLine(spot, CHART_COLORS.currentPrice, 'dash', 2)] : [], annotations: spot > 0 ? [chartAnnotation(`${t('netPosition.spotLabel')} ${usd(spot)}`, spot, 1, { yref: 'paper' as any, font: { size: 10, color: CHART_COLORS.currentPrice } })] : [], xaxis: { title: { text: t('charts.strikePrice') } }, yaxis: { title: { text: t('charts.netPosition') } }, hovermode: 'x' as any }} />
        <p className="mt-2 text-xs text-text-muted">{t('netPosition.equityOiEvidence')}</p>
      </section>

      {heatmapData && <section className="professional-card p-4">
        <h3 className="mb-2 text-sm font-semibold text-white">{t('netPosition.equityHeatmap')} <span className="ml-2 font-normal text-text-muted">{t('netPosition.equityHeatmapDesc')}</span></h3>
        <PlotlyChart data={[{ type: 'heatmap' as const, x: heatmapData.x, y: heatmapData.y, z: heatmapData.z, colorscale: NET_POSITION_COLORSCALE, zmid: 0, colorbar: { title: { text: t('charts.netPosition'), font: { size: 10, color: CHART_COLORS.text } } }, hovertemplate: `<b>${t('charts.strikePrice')}: $%{y:,.2f}</b><br>${t('charts.daysToExpiry')}: %{x}<br>${t('charts.netPosition')}: %{z:,.0f}<extra></extra>` }]} layout={{ height: 500, xaxis: { title: { text: t('charts.daysToExpiry') } }, yaxis: { title: { text: t('charts.strikePrice') } }, hovermode: 'closest' as any }} />
      </section>}

      <section className="professional-card p-4">
        <h3 className="mb-2 text-sm font-semibold text-white">{t('netPosition.equityTop10')} <span className="ml-2 font-normal text-text-muted">{t('netPosition.equityTop10Desc')}</span></h3>
        <PlotlyChart data={[{ type: 'bar' as const, orientation: 'h' as const, x: top10.map((row) => row.net), y: top10.map((row) => usd(row.strike)), marker: { color: top10.map((row) => row.net >= 0 ? CHART_COLORS.support : CHART_COLORS.resistance) }, hovertemplate: `<b>${t('charts.strikePrice')}: %{y}</b><br>${t('charts.netPosition')}: %{x:,.0f}<extra></extra>` }]} layout={{ height: 380, xaxis: { title: { text: t('charts.netPosition') } }, yaxis: { autorange: true as any }, hovermode: 'y' as any }} />
      </section>

      <section className="professional-card p-4">
        <h3 className="mb-2 text-sm font-semibold text-white">{t('netPosition.equityMaxPainLossCurve')} <span className="ml-2 font-normal text-text-muted">{t('netPosition.equityMaxPainLossCurveDesc')}</span></h3>
        <PlotlyChart data={[{ type: 'scatter' as const, mode: 'lines' as const, x: maxPainData.strikes, y: maxPainData.losses, line: { color: CHART_COLORS.info, width: 2, shape: 'spline' as any }, fill: 'tozeroy' as any, fillcolor: 'rgba(33,150,243,0.08)', name: t('charts.totalLoss'), hovertemplate: `<b>${t('charts.strikePrice')}: $%{x:,.2f}</b><br>${t('charts.totalLoss')}: $%{y:,.0f}<extra></extra>` }, { type: 'scatter' as const, mode: 'markers' as const, x: [maxPainData.strike], y: [maxPainData.loss], marker: { symbol: 'star' as any, size: 16, color: CHART_COLORS.maxPain }, name: `${t('netPosition.maxPain')}: ${usd(maxPainData.strike)}`, hovertemplate: `<b>${t('netPosition.maxPain')}</b><br>${t('charts.strikePrice')}: $%{x:,.2f}<br>${t('charts.totalLoss')}: $%{y:,.0f}<extra></extra>` }]} layout={{ height: 400, shapes: [vLine(maxPainData.strike, CHART_COLORS.maxPain, 'dash', 2), ...(spot > 0 ? [vLine(spot, CHART_COLORS.currentPrice, 'dot', 1.5)] : [])], annotations: [chartAnnotation(`${t('netPosition.maxPain')}\n${usd(maxPainData.strike)}`, maxPainData.strike, 0.95, { yref: 'paper' as any, font: { color: CHART_COLORS.maxPain, size: 10 } })], xaxis: { title: { text: t('charts.settlementPrice') } }, yaxis: { title: { text: t('charts.totalLoss') } }, hovermode: 'x' as any, showlegend: true }} />
      </section>

      <section className="professional-card p-4">
        <h3 className="mb-2 text-sm font-semibold text-white">{t('netPosition.equityBreakevenNetPosition')} <span className="ml-2 font-normal text-text-muted">{t('netPosition.equityBreakevenNetPositionDesc')}</span></h3>
        <PlotlyChart data={[{ type: 'bar' as const, name: t('netPosition.callBreakevenNetPos'), x: breakevenScatter.calls.map((row) => row.breakeven), y: breakevenScatter.calls.map((row) => row.oi), marker: { color: CHART_COLORS.call }, customdata: breakevenScatter.calls.map((row) => [row.strike]), hovertemplate: `<b>${t('common.call')} ${t('netPosition.breakevenLabel')}</b><br>${t('charts.breakevenPrice')}: $%{x:,.2f}<br>${t('charts.openInterest')}: %{y:,.0f}<br>${t('charts.strikePrice')}: $%{customdata[0]:,.2f}<extra></extra>` }, { type: 'bar' as const, name: t('netPosition.putBreakevenNetPos'), x: breakevenScatter.puts.map((row) => row.breakeven), y: breakevenScatter.puts.map((row) => -row.oi), marker: { color: CHART_COLORS.put }, customdata: breakevenScatter.puts.map((row) => [row.strike, row.oi]), hovertemplate: `<b>${t('common.put')} ${t('netPosition.breakevenLabel')}</b><br>${t('charts.breakevenPrice')}: $%{x:,.2f}<br>${t('charts.openInterest')}: %{customdata[1]:,.0f}<br>${t('charts.strikePrice')}: $%{customdata[0]:,.2f}<extra></extra>` }]} layout={{ height: 420, barmode: 'relative' as const, shapes: spot > 0 ? [vLine(spot, CHART_COLORS.currentPrice, 'dash', 2)] : [], xaxis: { title: { text: t('charts.breakevenPrice') } }, yaxis: { title: { text: t('netPosition.netPositionAtBreakeven') }, zeroline: true }, hovermode: 'x' as any }} />
        <p className="mt-2 text-xs text-text-muted">{t('netPosition.equityBreakevenNetPositionHint')}</p>
      </section>

      <section className="professional-card p-4">
        <h3 className="mb-2 text-sm font-semibold text-white">{t('netPosition.equityBreakevenScatter')} <span className="ml-2 font-normal text-text-muted">{t('netPosition.equityBreakevenScatterDesc')}</span></h3>
        <PlotlyChart data={[{ type: 'scatter' as const, mode: 'markers' as const, name: t('common.call'), x: breakevenScatter.calls.map((row) => row.breakeven), y: breakevenScatter.calls.map((row) => row.oi), marker: { size: breakevenScatter.calls.map((row) => Math.min(Math.max(Math.sqrt(row.value / 100) * 0.5, 4), 35)), color: CHART_COLORS.call, opacity: 0.7 }, hovertemplate: `<b>${t('common.call')} ${t('netPosition.breakevenLabel')}</b><br>${t('charts.breakevenPrice')}: $%{x:,.2f}<br>${t('charts.openInterest')}: %{y:,.0f}<extra></extra>` }, { type: 'scatter' as const, mode: 'markers' as const, name: t('common.put'), x: breakevenScatter.puts.map((row) => row.breakeven), y: breakevenScatter.puts.map((row) => row.oi), marker: { size: breakevenScatter.puts.map((row) => Math.min(Math.max(Math.sqrt(row.value / 100) * 0.5, 4), 35)), color: CHART_COLORS.put, opacity: 0.7 }, hovertemplate: `<b>${t('common.put')} ${t('netPosition.breakevenLabel')}</b><br>${t('charts.breakevenPrice')}: $%{x:,.2f}<br>${t('charts.openInterest')}: %{y:,.0f}<extra></extra>` }]} layout={{ height: 420, shapes: spot > 0 ? [vLine(spot, CHART_COLORS.currentPrice, 'dash', 2)] : [], xaxis: { title: { text: t('charts.breakevenPrice') } }, yaxis: { title: { text: t('charts.openInterest') } }, hovermode: 'closest' as any, showlegend: true }} />
      </section>

      <section className="professional-card overflow-x-auto p-4">
        <h3 className="mb-3 text-sm font-semibold text-white">{t('netPosition.equitySummary')} <span className="ml-2 font-normal text-text-muted">{t('netPosition.equitySummaryDesc')}</span></h3>
        <table className="w-full min-w-[820px] text-left text-xs">
          <thead className="border-b border-border-primary text-text-muted"><tr><th className="p-3">{t('common.name')}</th><th>{t('common.type')}</th><th>{t('netPosition.expiryDate')}</th><th>{t('charts.strikePrice')}</th><th>{t('common.value')}</th><th>{t('netPosition.breakevenLabel')}</th><th>{t('charts.openInterest')}</th><th>{t('common.status')}</th></tr></thead>
          <tbody>{visible.map((row) => <tr key={row.instrumentId} className="border-b border-border-primary/60 text-text-secondary"><td className="p-3 font-mono">{row.instrumentId}</td><td className={row.optionKind === 'call' ? 'text-call' : 'text-put'}>{row.optionKind.toUpperCase()}</td><td>{row.expiryDate}</td><td>{usd(row.strike)}</td><td>{usd(row.premium)}</td><td className="font-semibold text-text-primary">{usd(row.breakeven)}</td><td>{compact(row.openInterest)}</td><td>{row.quoteSource === 'mid' ? t('netPosition.equityMidQuote') : t('netPosition.equityLastTrade')}</td></tr>)}</tbody>
        </table>
      </section>
    </div>
  )
}
