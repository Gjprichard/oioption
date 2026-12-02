'use client'

import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import PlotlyChart from '@/components/charts/PlotlyChart'
import Tabs from '@/components/ui/Tabs'
import MetricCard from '@/components/ui/MetricCard'
import {
  CHART_COLORS, YAXIS2_DEFAULTS, hLine, vLine, chartAnnotation,
} from '@/components/charts/ChartTheme'
import { useNetPositionSnapshot } from '@/lib/hooks/useNetPosition'
import { useEquityOptionAnalysis, useRealtimePrice } from '@/lib/market-data-api'
import { useMemo, useState } from 'react'
import { Target, BarChart3, Radar, Magnet, Activity, TrendingUp, Shield, AlertTriangle } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { useMarketFilters } from '@/lib/market-filters'

// ─── Helpers ─────────────────────────────────────────────────────────────────

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v))
}

function pctRank(arr: number[], v: number): number {
  const sorted = [...arr].sort((a, b) => a - b)
  const idx = sorted.findIndex((x) => x >= v)
  return idx < 0 ? 1 : idx / Math.max(sorted.length - 1, 1)
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function ReflexivityAnalysisPage() {
  const { t } = useTranslation()
  const marketFilters = useMarketFilters()
  const isUsEquity = marketFilters.market === 'us_equity'
  const symbol = marketFilters.underlying || (isUsEquity ? '' : 'BTC')
  const expiry = marketFilters.expiry
  const setSymbol = marketFilters.setUnderlying

  const REFLEXIVITY_TABS = useMemo(() => [
    { key: 'netpos', label: t('netPosition.netPosDistTab') },
    { key: 'magnetic', label: t('netPosition.magneticTab') },
    { key: 'radar', label: t('netPosition.radarTab') },
    { key: 'oi', label: t('netPosition.oiDistTab') },
  ], [t])

  const snapshotQuery = useNetPositionSnapshot(2000, !isUsEquity, marketFilters.market)
  const { data: snapshotResult } = snapshotQuery
  const realtimePrice = useRealtimePrice(symbol, !isUsEquity, marketFilters.market)
  const { data: equityAnalysis } = useEquityOptionAnalysis(symbol, isUsEquity)
  const allData = useMemo(() => isUsEquity
    ? (equityAnalysis?.analysis.records || []).flatMap((row) => {
        if (row.strike_price == null) return []
        return [{
          underlying: symbol,
          strike_price: row.strike_price,
          expiry_date: row.expiry_date,
          call_oi: row.option_kind === 'call' ? row.open_interest || 0 : 0,
          put_oi: row.option_kind === 'put' ? row.open_interest || 0 : 0,
          volume: row.session_volume || 0,
          exchange: 'qdp',
          label: `${symbol} ${row.strike_price}`,
          meta_info: {},
        }]
      })
    : (snapshotResult?.data || []).map((row) => ({
        ...row,
        underlying: String(row.underlying || '').toUpperCase(),
      })), [isUsEquity, equityAnalysis, symbol, snapshotResult])

  const expiryOptions = useMemo(
    () => Array.from(new Set(allData.map((row) => row.expiry_date).filter(Boolean) as string[])).sort(),
    [allData],
  )

  const symbols = useMemo(() => {
    const set = new Set(allData.map((r) => r.underlying))
    return Array.from(set).sort()
  }, [allData])

  const symbolData = useMemo(
    () => allData.filter((r) => r.underlying === symbol && (expiry === 'all' || r.expiry_date === expiry)),
    [allData, expiry, symbol]
  )

  // Aggregate net position by strike_price across all exchanges to avoid
  // the same strike appearing in both support and resistance lists.
  const sorted = useMemo(() => {
    if (symbolData.length === 0) return []
    const byStrike: Record<number, { call_oi: number; put_oi: number; volume: number; pcr_oi: number; count: number; strike_price: number; underlying: string; exchange: string; net_position: number; expiry_date?: string; pcr_volume: number; label: string; meta_info: any; analyzed_time?: string }> = {}
    symbolData.forEach((r) => {
      const sp = r.strike_price
      if (!byStrike[sp]) {
        byStrike[sp] = {
          ...r,
          call_oi: 0, put_oi: 0, volume: 0, net_position: 0,
          pcr_oi: 0, pcr_volume: 0, count: 0,
          exchange: 'all',
        }
      }
      byStrike[sp].call_oi += r.call_oi || 0
      byStrike[sp].put_oi += r.put_oi || 0
      byStrike[sp].volume += r.volume || 0
      byStrike[sp].count++
    })
    // Compute derived fields after aggregation
    return Object.values(byStrike).map((r) => ({
      ...r,
      net_position: r.call_oi - r.put_oi,
      pcr_oi: r.call_oi > 0 ? r.put_oi / r.call_oi : 0,
    })).sort((a, b) => a.strike_price - b.strike_price)
  }, [symbolData])

  // ─── Derived analytics ────────────────────────────────────────────────────

  // Align with the SR engine:
  // Support = put OI > call OI (net_position < 0)
  // Resistance = call OI > put OI (net_position > 0)
  const supports = useMemo(
    () => sorted.filter((r) => r.net_position < 0).sort((a, b) => a.net_position - b.net_position).slice(0, 8),
    [sorted]
  )
  const resistances = useMemo(
    () => sorted.filter((r) => r.net_position > 0).sort((a, b) => b.net_position - a.net_position).slice(0, 8),
    [sorted]
  )

  // Prefer the live market mark/last price. Fall back to the strike/volume estimate
  // only when realtime data is unavailable.
  const currentPrice = useMemo(() => {
    if (isUsEquity) {
      const prices = (equityAnalysis?.analysis.records || [])
        .map((row) => row.underlying_price)
        .filter((price): price is number => typeof price === 'number' && Number.isFinite(price) && price > 0)
      if (!prices.length) return 0
      return [...prices].sort((a, b) => a - b)[Math.floor(prices.length / 2)]
    }
    const livePrice = Number(
      realtimePrice.data?.mark_price ??
      realtimePrice.data?.last_price ??
      0
    )
    if (Number.isFinite(livePrice) && livePrice > 0) return livePrice
    if (sorted.length === 0) return 0
    const totalVol = sorted.reduce((s, r) => s + (r.volume || 0), 0)
    if (totalVol > 0) {
      const weighted = sorted.reduce((s, r) => s + r.strike_price * (r.volume || 0), 0)
      return weighted / totalVol
    }
    // Fallback: midpoint of strikes with highest OI
    const byOI = [...sorted].sort((a, b) => (b.call_oi + b.put_oi) - (a.call_oi + a.put_oi))
    return byOI[0]?.strike_price || 0
  }, [isUsEquity, equityAnalysis, realtimePrice.data, sorted])

  // Aggregate statistics
  const stats = useMemo(() => {
    if (sorted.length === 0) return null
    const totalCallOI = sorted.reduce((s, r) => s + r.call_oi, 0)
    const totalPutOI = sorted.reduce((s, r) => s + r.put_oi, 0)
    const totalVol = sorted.reduce((s, r) => s + (r.volume || 0), 0)
    const netPositions = sorted.map((r) => r.net_position)
    const maxNet = Math.max(...netPositions)
    const minNet = Math.min(...netPositions)
    const avgPCR = sorted.length > 0
      ? sorted.reduce((s, r) => s + (r.pcr_oi || 0), 0) / sorted.length
      : 0

    return {
      totalCallOI, totalPutOI, totalVol,
      pcrOI: totalCallOI > 0 ? totalPutOI / totalCallOI : 0,
      maxNet, minNet, avgPCR,
      topSupport: supports[0]?.strike_price || 0,
      topResistance: resistances[0]?.strike_price || 0,
    }
  }, [sorted, supports, resistances])

  // ─── Chart 1: Enhanced Net Position Bar ───────────────────────────────────

  const netPosChart = useMemo(() => {
    if (sorted.length === 0) return { data: [], shapes: [], annotations: [] }

    const data = [{
      type: 'bar' as const,
      x: sorted.map((r) => r.strike_price),
      y: sorted.map((r) => r.net_position),
      marker: {
        color: sorted.map((r) =>
          r.net_position >= 0
            ? `rgba(0, 204, 68, ${clamp(Math.abs(r.net_position) / (stats?.maxNet || 1), 0.3, 1)})`
            : `rgba(255, 7, 58, ${clamp(Math.abs(r.net_position) / Math.abs(stats?.minNet || 1), 0.3, 1)})`
        ),
        line: { width: 0.5, color: 'rgba(255,255,255,0.1)' },
      },
      hovertemplate: 'Strike: %{x:,.0f}<br>Net Position: %{y:,.0f}<extra></extra>',
      name: t('charts.netPosition'),
    }]

    // Shapes: current price vertical line + zero reference
    const shapes: any[] = [
      hLine(0, 'rgba(255,255,255,0.3)', 'solid', 1),
    ]
    if (currentPrice > 0) {
      shapes.push(vLine(currentPrice, CHART_COLORS.currentPrice, 'dash', 2))
    }

    // Annotations
    const annotations: any[] = []
    if (currentPrice > 0) {
      annotations.push(
        chartAnnotation(
          `Current ≈ ${currentPrice.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
          currentPrice, 1,
          { yref: 'paper' as any, yanchor: 'bottom' as any, font: { size: 10, color: CHART_COLORS.currentPrice } }
        )
      )
    }
    if (supports.length > 0) {
      annotations.push(
        chartAnnotation(
          `▲ S1: ${supports[0].strike_price.toLocaleString()}`,
          supports[0].strike_price,
          supports[0].net_position,
          { yanchor: 'top' as any, font: { size: 9, color: CHART_COLORS.support }, bgcolor: 'rgba(129,199,132,0.15)', bordercolor: CHART_COLORS.support }
        )
      )
    }
    if (resistances.length > 0) {
      annotations.push(
        chartAnnotation(
          `▼ R1: ${resistances[0].strike_price.toLocaleString()}`,
          resistances[0].strike_price,
          resistances[0].net_position,
          { yanchor: 'bottom' as any, font: { size: 9, color: CHART_COLORS.resistance }, bgcolor: 'rgba(229,115,115,0.15)', bordercolor: CHART_COLORS.resistance }
        )
      )
    }

    return { data, shapes, annotations }
  }, [sorted, currentPrice, supports, resistances, stats, t])

  // ─── Chart 2: Magnetic Levels Scatter ─────────────────────────────────────

  const magneticData = useMemo(() => {
    if (sorted.length === 0) return []

    // "Magnetic strength" = total OI at strike
    const withMagnet = sorted.map((r) => ({
      ...r,
      totalOI: r.call_oi + r.put_oi,
      magneticStrength: r.call_oi + r.put_oi,
    })).filter((r) => r.totalOI > 0)

    const maxOI = Math.max(...withMagnet.map((r) => r.totalOI), 1)

    const supportLevels = withMagnet.filter((r) => r.net_position < 0)
    const resistanceLevels = withMagnet.filter((r) => r.net_position > 0)

    const traces: any[] = []

    if (supportLevels.length > 0) {
      traces.push({
        type: 'scatter' as const,
        mode: 'markers' as const,
        name: t('netPosition.supportLabel'),
        x: supportLevels.map((r) => r.strike_price),
        y: supportLevels.map((r) => r.net_position),
        marker: {
          size: supportLevels.map((r) => clamp(Math.sqrt(r.totalOI / maxOI) * 35, 6, 40)),
          color: CHART_COLORS.support,
          symbol: 'triangle-up',
          opacity: 0.8,
          line: { width: 1, color: 'rgba(255,255,255,0.3)' },
        },
        text: supportLevels.map((r) =>
          `<b>${t('netPosition.supportLabel')}</b><br>Strike: ${r.strike_price.toLocaleString()}<br>Net: ${r.net_position.toLocaleString()}<br>Total OI: ${r.totalOI.toLocaleString()}<br>Call OI: ${r.call_oi.toLocaleString()}<br>Put OI: ${r.put_oi.toLocaleString()}`
        ),
        hoverinfo: 'text',
      })
    }

    if (resistanceLevels.length > 0) {
      traces.push({
        type: 'scatter' as const,
        mode: 'markers' as const,
        name: t('netPosition.resistanceLabel'),
        x: resistanceLevels.map((r) => r.strike_price),
        y: resistanceLevels.map((r) => r.net_position),
        marker: {
          size: resistanceLevels.map((r) => clamp(Math.sqrt(r.totalOI / maxOI) * 35, 6, 40)),
          color: CHART_COLORS.resistance,
          symbol: 'triangle-down',
          opacity: 0.8,
          line: { width: 1, color: 'rgba(255,255,255,0.3)' },
        },
        text: resistanceLevels.map((r) =>
          `<b>${t('netPosition.resistanceLabel')}</b><br>Strike: ${r.strike_price.toLocaleString()}<br>Net: +${r.net_position.toLocaleString()}<br>Total OI: ${r.totalOI.toLocaleString()}<br>Call OI: ${r.call_oi.toLocaleString()}<br>Put OI: ${r.put_oi.toLocaleString()}`
        ),
        hoverinfo: 'text',
      })
    }

    return traces
  }, [sorted, t])

  // ─── Chart 3: Reflexivity Radar ───────────────────────────────────────────

  const radarData = useMemo(() => {
    if (sorted.length === 0 || !stats) return { traces: [], dims: null }

    // Dimension 1: Cognitive Bias (PCR deviation from 1)
    const cognitiveBias = clamp(Math.abs(stats.pcrOI - 1) * 100, 0, 100)

    // Dimension 2: Feedback Strength (volume concentration at top 3 strikes)
    const byVolume = [...sorted].sort((a, b) => (b.volume || 0) - (a.volume || 0))
    const top3Vol = byVolume.slice(0, 3).reduce((s, r) => s + (r.volume || 0), 0)
    const feedbackStrength = stats.totalVol > 0
      ? clamp((top3Vol / stats.totalVol) * 100, 0, 100)
      : 0

    // Dimension 3: Reality Distortion (IV skew proxy — spread of net position)
    const absNetPositions = sorted.map((r) => Math.abs(r.net_position)).filter((v) => v > 0)
    const netSpread = absNetPositions.length > 1
      ? Math.max(...absNetPositions) / (absNetPositions.reduce((a, b) => a + b, 0) / absNetPositions.length)
      : 0
    const realityDistortion = clamp(netSpread * 15, 0, 100)

    // Dimension 4: Market Extremity (OI imbalance)
    const oiImbalance = (stats.totalCallOI + stats.totalPutOI) > 0
      ? Math.abs(stats.totalCallOI - stats.totalPutOI) / (stats.totalCallOI + stats.totalPutOI)
      : 0
    const marketExtremity = clamp(oiImbalance * 200, 0, 100)

    // Dimension 5: Magnetic Effect (price clustering — what % of OI in top 5 strikes)
    const byOI = [...sorted].sort((a, b) => (b.call_oi + b.put_oi) - (a.call_oi + a.put_oi))
    const totalOI = stats.totalCallOI + stats.totalPutOI
    const top5OI = byOI.slice(0, 5).reduce((s, r) => s + r.call_oi + r.put_oi, 0)
    const magneticEffect = totalOI > 0 ? clamp((top5OI / totalOI) * 100, 0, 100) : 0

    const dims = {
      cognitiveBias: Math.round(cognitiveBias),
      feedbackStrength: Math.round(feedbackStrength),
      realityDistortion: Math.round(realityDistortion),
      marketExtremity: Math.round(marketExtremity),
      magneticEffect: Math.round(magneticEffect),
      composite: Math.round((cognitiveBias + feedbackStrength + realityDistortion + marketExtremity + magneticEffect) / 5),
    }

    const categories = [
      t('netPosition.cognitiveBiasName'),
      t('netPosition.feedbackStrengthName'),
      t('netPosition.realityDistortionName'),
      t('netPosition.marketExtremityName'),
      t('netPosition.magneticEffectName'),
    ]

    const values = [cognitiveBias, feedbackStrength, realityDistortion, marketExtremity, magneticEffect]

    const traces = [
      // Warning threshold circle
      {
        type: 'scatterpolar' as const,
        r: [70, 70, 70, 70, 70, 70],
        theta: [...categories, categories[0]],
        fill: 'none' as const,
        mode: 'lines' as const,
        line: { color: CHART_COLORS.warning, width: 1.5, dash: 'dash' },
        name: t('netPosition.warningLine70'),
        hoverinfo: 'skip' as const,
      },
      // Actual values
      {
        type: 'scatterpolar' as const,
        r: [...values, values[0]],
        theta: [...categories, categories[0]],
        fill: 'toself' as const,
        fillcolor: 'rgba(255,193,7,0.15)',
        mode: 'lines+markers' as const,
        line: { color: CHART_COLORS.accent, width: 2 },
        marker: {
          size: 8,
          color: values.map((v) => v >= 70 ? CHART_COLORS.put : v >= 40 ? CHART_COLORS.warning : CHART_COLORS.call),
          line: { width: 1, color: 'rgba(255,255,255,0.4)' },
        },
        name: t('netPosition.reflexivityIndicator'),
        text: values.map((v, i) => `${categories[i]}: ${v.toFixed(0)}%`),
        hoverinfo: 'text' as const,
      },
    ]

    return { traces, dims }
  }, [sorted, stats, t])

  // ─── Chart 4: OI Distribution Bar (mirrored) ─────────────────────────────

  const oiDistributionData = useMemo(() => {
    if (sorted.length === 0) return { data: [], shapes: [], annotations: [] }

    const data = [
      {
        type: 'bar' as const,
        name: 'Call OI',
        x: sorted.map((r) => r.strike_price),
        y: sorted.map((r) => r.call_oi),
        marker: {
          color: CHART_COLORS.call,
          opacity: 0.8,
          line: { width: 0.5, color: 'rgba(255,255,255,0.1)' },
        },
        hovertemplate: 'Strike: %{x:,.0f}<br>Call OI: %{y:,.0f}<extra></extra>',
      },
      {
        type: 'bar' as const,
        name: 'Put OI',
        x: sorted.map((r) => r.strike_price),
        y: sorted.map((r) => -r.put_oi),
        marker: {
          color: CHART_COLORS.put,
          opacity: 0.8,
          line: { width: 0.5, color: 'rgba(255,255,255,0.1)' },
        },
        hovertemplate: 'Strike: %{x:,.0f}<br>Put OI: %{customdata:,.0f}<extra></extra>',
        customdata: sorted.map((r) => r.put_oi),
      },
    ]

    const shapes: any[] = [
      hLine(0, 'rgba(255,255,255,0.25)', 'solid', 1),
    ]
    if (currentPrice > 0) {
      shapes.push(vLine(currentPrice, CHART_COLORS.currentPrice, 'dash', 2))
    }

    const annotations: any[] = []
    if (currentPrice > 0) {
      annotations.push(
        chartAnnotation(
          `Current ≈ ${currentPrice.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
          currentPrice, 1,
          { yref: 'paper' as any, yanchor: 'bottom' as any, font: { size: 10, color: CHART_COLORS.currentPrice } }
        )
      )
    }

    return { data, shapes, annotations }
  }, [sorted, currentPrice])

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <AppLayout>
      <TopBar title={t('netPosition.reflexivityTitle')} subtitle={t('netPosition.reflexivitySubtitle')} />
      <div className="p-6 space-y-6 animate-fade-in">
        <MarketScopeBar expiryOptions={expiryOptions} />
        {snapshotQuery.error && !isUsEquity && (
          <div className="professional-card border border-put/40 p-4 text-sm text-put">
            净头寸数据接口请求失败：{snapshotQuery.error.message}
          </div>
        )}
        {isUsEquity && (
          <div className="border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
            US equity support and resistance use the QDP call-minus-put OI distribution. OI is positioning evidence, not a dealer-sign inference.
          </div>
        )}
        {/* Symbol selector */}
        <div className="flex gap-2 flex-wrap items-center">
          {symbols.map((s) => (
            <button
              key={s}
              onClick={() => setSymbol(s)}
              className={`px-4 py-1.5 text-xs rounded-lg border transition-all ${
                symbol === s
                  ? 'bg-accent text-black border-accent font-bold shadow-lg shadow-accent/20'
                  : 'border-border-primary text-text-muted hover:border-accent/50 hover:text-text-primary'
              }`}
            >
              {s}
            </button>
          ))}
          {stats && (
            <span className="ml-auto text-xs text-text-muted bg-surface-secondary px-3 py-1.5 rounded-lg">
              {sorted.length} strikes · PCR {stats.pcrOI.toFixed(3)}
            </span>
          )}
        </div>

        {/* Metric cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
            <MetricCard
              label={t('netPosition.dataRows')}
              value={symbolData.length}
              icon={<BarChart3 size={16} />}
              className="!p-3"
            />
            <MetricCard
              label={t('netPosition.estimatedPrice')}
              value={currentPrice > 0 ? currentPrice.toLocaleString(undefined, { maximumFractionDigits: 0 }) : '–'}
              icon={<Target size={16} />}
              className="!p-3"
            />
            <MetricCard
              label="Call OI"
              value={stats.totalCallOI.toLocaleString()}
              icon={<TrendingUp size={16} />}
              deltaType="positive"
              className="!p-3"
            />
            <MetricCard
              label="Put OI"
              value={stats.totalPutOI.toLocaleString()}
              icon={<Activity size={16} />}
              deltaType="negative"
              className="!p-3"
            />
            <MetricCard
              label={t('netPosition.strongestSupport')}
              value={stats.topSupport > 0 ? stats.topSupport.toLocaleString() : '–'}
              icon={<Shield size={16} />}
              delta={supports[0] ? `${t('charts.netPosition')}: ${Math.abs(supports[0].net_position).toLocaleString()}` : undefined}
              deltaType="neutral"
              className="!p-3"
            />
            <MetricCard
              label={t('netPosition.strongestResistance')}
              value={stats.topResistance > 0 ? stats.topResistance.toLocaleString() : '–'}
              icon={<AlertTriangle size={16} />}
              delta={resistances[0] ? `${t('charts.netPosition')}: ${Math.abs(resistances[0].net_position).toLocaleString()}` : undefined}
              deltaType="neutral"
              className="!p-3"
            />
          </div>
        )}

        {/* Tabs */}
        <Tabs tabs={REFLEXIVITY_TABS}>
          {(active) => {
            // ─── Net Position Tab ─────────────────────────────────────
            if (active === 'netpos') {
              return (
                <div className="space-y-4">
                  {netPosChart.data.length > 0 ? (
                    <div className="professional-card p-4">
                      <div className="flex items-center justify-between mb-3">
                        <div>
                          <h3 className="text-sm font-semibold text-white">{symbol} {t('netPosition.netPosDistribution')}</h3>
                          <p className="text-xs text-text-muted mt-0.5">
                            {t('netPosition.netPosDistDesc')}
                          </p>
                        </div>
                      </div>
                      <PlotlyChart
                        data={netPosChart.data}
                        layout={{
                          height: 480,
                          xaxis: { title: { text: t('charts.strikePrice') } },
                          yaxis: { title: { text: t('charts.netPosition') } },
                          shapes: netPosChart.shapes,
                          annotations: netPosChart.annotations,
                          hovermode: 'x' as const,
                          showlegend: false,
                        }}
                      />
                    </div>
                  ) : (
                    <div className="text-center py-20 text-text-muted">
                      <BarChart3 size={40} className="mx-auto mb-3 opacity-30" />
                      <p>{t('netPosition.noNetPosData')}</p>
                    </div>
                  )}

                  {/* Support / Resistance tables with strength bars */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-call mb-3 flex items-center gap-2">
                        <Shield size={14} /> {t('netPosition.supportLong')}
                      </h3>
                      <div className="space-y-1">
                        {supports.slice(0, 6).map((r, i) => {
                          const maxVal = Math.abs(supports[0]?.net_position || 1)
                          const pct = (Math.abs(r.net_position) / maxVal) * 100
                          return (
                            <div key={i} className="relative">
                              <div
                                className="absolute inset-0 bg-call/10 rounded"
                                style={{ width: `${pct}%` }}
                              />
                              <div className="relative flex justify-between py-2 px-2 text-sm">
                                <span className="text-text-primary font-medium">
                                  #{i + 1} · {r.strike_price.toLocaleString()}
                                </span>
                                <div className="flex gap-3">
                                  <span className="text-call font-mono text-xs">
                                    {r.net_position.toLocaleString()}
                                  </span>
                                  <span className="text-text-muted text-xs w-14 text-right">
                                    {pct.toFixed(0)}%
                                  </span>
                                </div>
                              </div>
                            </div>
                          )
                        })}
                        {supports.length === 0 && (
                          <p className="text-xs text-text-muted py-3 text-center">{t('netPosition.noObviousSupport')}</p>
                        )}
                      </div>
                    </div>
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-put mb-3 flex items-center gap-2">
                        <AlertTriangle size={14} /> {t('netPosition.resistanceShort')}
                      </h3>
                      <div className="space-y-1">
                        {resistances.slice(0, 6).map((r, i) => {
                          const maxVal = Math.abs(resistances[0]?.net_position || 1)
                          const pct = (Math.abs(r.net_position) / maxVal) * 100
                          return (
                            <div key={i} className="relative">
                              <div
                                className="absolute inset-0 bg-put/10 rounded"
                                style={{ width: `${pct}%` }}
                              />
                              <div className="relative flex justify-between py-2 px-2 text-sm">
                                <span className="text-text-primary font-medium">
                                  #{i + 1} · {r.strike_price.toLocaleString()}
                                </span>
                                <div className="flex gap-3">
                                  <span className="text-put font-mono text-xs">
                                    +{r.net_position.toLocaleString()}
                                  </span>
                                  <span className="text-text-muted text-xs w-14 text-right">
                                    {pct.toFixed(0)}%
                                  </span>
                                </div>
                              </div>
                            </div>
                          )
                        })}
                        {resistances.length === 0 && (
                          <p className="text-xs text-text-muted py-3 text-center">{t('netPosition.noObviousResistance')}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            }

            // ─── Magnetic Levels Tab ──────────────────────────────────
            if (active === 'magnetic') {
              return (
                <div className="professional-card p-4">
                  <div className="mb-3">
                    <h3 className="text-sm font-semibold text-white">{symbol} {t('netPosition.magneticAnalysis')}</h3>
                    <p className="text-xs text-text-muted mt-0.5">
                      {t('netPosition.magneticAnalysisDesc')}
                    </p>
                  </div>
                  {magneticData.length > 0 ? (
                    <PlotlyChart
                      data={magneticData}
                      layout={{
                        height: 520,
                        xaxis: { title: { text: t('charts.strikePrice') } },
                        yaxis: { title: { text: t('charts.netPosition') } },
                        shapes: [
                          hLine(0, 'rgba(255,255,255,0.2)', 'solid', 1),
                          ...(currentPrice > 0 ? [vLine(currentPrice, CHART_COLORS.currentPrice, 'dash', 2)] : []),
                        ],
                        annotations: currentPrice > 0 ? [
                          chartAnnotation(
                            `Current ≈ ${currentPrice.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
                            currentPrice, 1,
                            { yref: 'paper' as any, yanchor: 'bottom' as any, font: { size: 10, color: CHART_COLORS.currentPrice } }
                          ),
                        ] : [],
                        showlegend: true,
                        legend: {
                          bgcolor: 'rgba(18,40,18,0.7)',
                          font: { size: 10, color: CHART_COLORS.text },
                        },
                        hovermode: 'closest' as const,
                      }}
                    />
                  ) : (
                    <div className="text-center py-20 text-text-muted">
                      <Magnet size={40} className="mx-auto mb-3 opacity-30" />
                      <p>{t('netPosition.noMagneticData')}</p>
                    </div>
                  )}
                </div>
              )
            }

            // ─── Radar Tab ────────────────────────────────────────────
            if (active === 'radar') {
              return (
                <div className="space-y-4">
                  {radarData.traces.length > 0 && radarData.dims ? (
                    <>
                      {/* Dimension value cards */}
                      <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                        <MetricCard
                          label={t('netPosition.compositeReflexivity')}
                          value={`${radarData.dims.composite}%`}
                          icon={<Radar size={16} />}
                          delta={radarData.dims.composite >= 70 ? t('netPosition.highRisk') : radarData.dims.composite >= 40 ? t('netPosition.moderateRisk') : t('netPosition.lowRisk')}
                          deltaType={radarData.dims.composite >= 70 ? 'negative' : radarData.dims.composite >= 40 ? 'neutral' : 'positive'}
                          className="!p-3"
                        />
                        <MetricCard label={t('netPosition.cognitiveBias')} value={`${radarData.dims.cognitiveBias}%`} className="!p-2 !text-xs" />
                        <MetricCard label={t('netPosition.feedbackStrength')} value={`${radarData.dims.feedbackStrength}%`} className="!p-2 !text-xs" />
                        <MetricCard label={t('netPosition.realityDistortion')} value={`${radarData.dims.realityDistortion}%`} className="!p-2 !text-xs" />
                        <MetricCard label={t('netPosition.marketExtremity')} value={`${radarData.dims.marketExtremity}%`} className="!p-2 !text-xs" />
                        <MetricCard label={t('netPosition.magneticEffect')} value={`${radarData.dims.magneticEffect}%`} className="!p-2 !text-xs" />
                      </div>

                      {/* Radar chart */}
                      <div className="professional-card p-4">
                        <div className="mb-3">
                          <h3 className="text-sm font-semibold text-white">{symbol} {t('netPosition.reflexivityRadarPage')}</h3>
                          <p className="text-xs text-text-muted mt-0.5">
                            {t('netPosition.reflexivityRadarDesc')}
                          </p>
                        </div>
                        <PlotlyChart
                          data={radarData.traces}
                          layout={{
                            height: 500,
                            polar: {
                              bgcolor: 'rgba(0,0,0,0)',
                              radialaxis: {
                                visible: true,
                                range: [0, 100],
                                tickfont: { size: 9, color: CHART_COLORS.textMuted },
                                gridcolor: 'rgba(46,125,50,0.15)',
                                linecolor: 'rgba(46,125,50,0.2)',
                                ticksuffix: '%',
                              },
                              angularaxis: {
                                tickfont: { size: 9, color: CHART_COLORS.text },
                                gridcolor: 'rgba(46,125,50,0.15)',
                                linecolor: 'rgba(46,125,50,0.2)',
                              },
                            },
                            showlegend: true,
                            legend: {
                              bgcolor: 'rgba(18,40,18,0.7)',
                              font: { size: 10, color: CHART_COLORS.text },
                              x: 0.01, y: 0.99,
                            },
                            margin: { t: 30, b: 30, l: 60, r: 60 },
                          }}
                        />
                      </div>

                      {/* Dimension interpretation */}
                      <div className="professional-card p-4">
                        <h3 className="text-sm font-semibold text-white mb-3">{t('netPosition.dimensionInterpretation')}</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          {[
                            { name: t('netPosition.cognitiveBiasName'), val: radarData.dims.cognitiveBias, desc: t('netPosition.cognitiveBiasDesc') },
                            { name: t('netPosition.feedbackStrengthName'), val: radarData.dims.feedbackStrength, desc: t('netPosition.feedbackStrengthDesc') },
                            { name: t('netPosition.realityDistortionName'), val: radarData.dims.realityDistortion, desc: t('netPosition.realityDistortionDesc') },
                            { name: t('netPosition.marketExtremityName'), val: radarData.dims.marketExtremity, desc: t('netPosition.marketExtremityDesc') },
                            { name: t('netPosition.magneticEffectName'), val: radarData.dims.magneticEffect, desc: t('netPosition.magneticEffectDesc') },
                          ].map((dim) => (
                            <div key={dim.name} className="bg-surface-secondary rounded-lg p-3">
                              <div className="flex items-center justify-between mb-1">
                                <span className="text-xs font-medium text-text-primary">{dim.name}</span>
                                <span className={`text-xs font-bold ${dim.val >= 70 ? 'text-put' : dim.val >= 40 ? 'text-accent' : 'text-call'}`}>
                                  {dim.val}%
                                </span>
                              </div>
                              <div className="w-full bg-surface-primary rounded-full h-1.5 mb-2">
                                <div
                                  className={`h-1.5 rounded-full ${dim.val >= 70 ? 'bg-put' : dim.val >= 40 ? 'bg-accent' : 'bg-call'}`}
                                  style={{ width: `${dim.val}%` }}
                                />
                              </div>
                              <p className="text-xs text-text-muted leading-relaxed">{dim.desc}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-20 text-text-muted">
                      <Radar size={40} className="mx-auto mb-3 opacity-30" />
                      <p>{t('netPosition.noRadarData')}</p>
                    </div>
                  )}
                </div>
              )
            }

            // ─── OI Distribution Tab ──────────────────────────────────
            return (
              <div className="professional-card p-4">
                <div className="mb-3">
                  <h3 className="text-sm font-semibold text-white">{symbol} {t('netPosition.oiMirrorDist')}</h3>
                  <p className="text-xs text-text-muted mt-0.5">
                    {t('netPosition.oiMirrorDistDesc')}
                  </p>
                </div>
                {oiDistributionData.data.length > 0 ? (
                  <PlotlyChart
                    data={oiDistributionData.data}
                    layout={{
                      height: 500,
                      barmode: 'relative' as const,
                      xaxis: { title: { text: t('charts.strikePrice') } },
                      yaxis: { title: { text: t('charts.openInterest') } },
                      shapes: oiDistributionData.shapes,
                      annotations: oiDistributionData.annotations,
                      showlegend: true,
                      legend: {
                        bgcolor: 'rgba(18,40,18,0.7)',
                        font: { size: 10, color: CHART_COLORS.text },
                      },
                      hovermode: 'x' as const,
                    }}
                  />
                ) : (
                  <div className="text-center py-20 text-text-muted">
                    <BarChart3 size={40} className="mx-auto mb-3 opacity-30" />
                    <p>{t('netPosition.noOIDistData')}</p>
                  </div>
                )}
              </div>
            )
          }}
        </Tabs>
      </div>
    </AppLayout>
  )
}
