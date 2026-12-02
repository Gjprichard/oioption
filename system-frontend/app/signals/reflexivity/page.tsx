'use client'

import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import { PageMetaStrip, PageSectionHeader } from '@/components/layout/PageMetaStrip'
import EquityMacroContext from '@/components/macro/EquityMacroContext'
import PlotlyChart from '@/components/charts/PlotlyChart'
import MetricCard from '@/components/ui/MetricCard'
import {
  CHART_COLORS,
  YAXIS2_DEFAULTS,
  hLine,
  chartAnnotation,
} from '@/components/charts/ChartTheme'
import { LoadingState } from '@/components/ui/LoadingEmpty'
import { PermissionNotice } from '@/components/ui/PermissionNotice'
import { useOptionData } from '@/lib/hooks/useOptionData'
import { useNetPositionSnapshot } from '@/lib/hooks/useNetPosition'
import { useMemo } from 'react'
import { useAuth } from '@/lib/auth'
import { canonicalUnderlying } from '@/lib/utils/market'
import { useEquityOptionAnalysis } from '@/lib/market-data-api'
import { Activity, TrendingUp, BarChart3, Gauge, Compass } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { useMarketFilters } from '@/lib/market-filters'

export default function ReflexivityWorkflowPage() {
  const { t } = useTranslation()
  const { canAccess } = useAuth()
  const marketFilters = useMarketFilters()
  const { market } = marketFilters
  const isUsEquity = market === 'us_equity'
  const symbol = marketFilters.underlying || (isUsEquity ? '' : 'BTC')
  const expiry = marketFilters.expiry
  const canViewAdvancedOptions = canAccess('net_position_advanced')
  const { data: optionResult, isLoading: isLoadingOptions } = useOptionData(3, canViewAdvancedOptions && !isUsEquity, market)
  const { data: equityAnalysis, isLoading: isLoadingEquity } = useEquityOptionAnalysis(symbol, canViewAdvancedOptions && isUsEquity)
  const { data: netPosResult, isLoading: isLoadingNetPos } = useNetPositionSnapshot(1000, canViewAdvancedOptions && !isUsEquity, market)

  const cryptoOptions = useMemo(
    () =>
      (optionResult?.data || []).map((row) => ({
        ...row,
        underlying: canonicalUnderlying(row.underlying),
      })),
    [optionResult?.data],
  )
  const equityOptions = useMemo(
    () =>
      (equityAnalysis?.analysis.records || []).flatMap((row) => {
        if (row.strike_price == null) return []
        const underlying = symbol || canonicalUnderlying(row.underlying)
        return [{
          underlying,
          strike_price: row.strike_price,
          expiry_date: row.expiry_date,
          option_type: row.option_kind,
          open_interest: row.open_interest || 0,
          call_oi: row.option_kind === 'call' ? row.open_interest || 0 : 0,
          put_oi: row.option_kind === 'put' ? row.open_interest || 0 : 0,
          volume: row.session_volume || 0,
          exchange: 'qdp',
          label: `${underlying} ${row.strike_price}`,
          meta_info: { source: 'equity_option_analysis' },
        }]
      }),
    [equityAnalysis?.analysis.records, symbol],
  )
  const options = useMemo(
    () => (isUsEquity ? equityOptions : cryptoOptions),
    [cryptoOptions, equityOptions, isUsEquity],
  )
  const netPositions = useMemo(
    () => (isUsEquity ? (equityAnalysis?.analysis.records || []) : (netPosResult?.data || [])),
    [equityAnalysis?.analysis.records, isUsEquity, netPosResult?.data],
  )
  const expiryOptions = useMemo(
    () => Array.from(new Set(options.map((row) => row.expiry_date).filter(Boolean).map((value) => String(value).slice(0, 10)))).sort(),
    [options],
  )
  const visibleOptions = useMemo(
    () => options.filter((row) => expiry === 'all' || String(row.expiry_date || '').slice(0, 10) === expiry),
    [expiry, options],
  )
  const isLoading = isUsEquity ? isLoadingEquity : (isLoadingOptions || isLoadingNetPos)

  if (!canViewAdvancedOptions) {
    return (
      <AppLayout>
        <TopBar title={t('signals.reflexivityTitle')} subtitle={t('signals.reflexivitySubtitle')} />
        <div className="p-6">
          <MarketScopeBar expiryOptions={expiryOptions} />
          <PermissionNotice
            title={t('config.proRequired')}
            description={t('config.contactUpgrade')}
          />
        </div>
      </AppLayout>
    )
  }

  // ── Group by underlying for reflexivity overview ───────────────────────

  const underlyingSummary = useMemo(() => {
    const map: Record<
      string,
      { callOI: number; putOI: number; callVol: number; putVol: number; volume: number; count: number }
    > = {}
    visibleOptions.forEach((r) => {
      if (!map[r.underlying])
        map[r.underlying] = { callOI: 0, putOI: 0, callVol: 0, putVol: 0, volume: 0, count: 0 }
      const entry = map[r.underlying]
      entry.volume += r.volume
      entry.count++
      if (r.option_type === 'call') {
        entry.callOI += r.open_interest
        entry.callVol += r.volume
      } else {
        entry.putOI += r.open_interest
        entry.putVol += r.volume
      }
    })
    return Object.entries(map).map(([symbol, data]) => ({
      symbol,
      ...data,
      pcr: data.callOI > 0 ? data.putOI / data.callOI : 0,
      totalOI: data.callOI + data.putOI,
      netOI: data.callOI - data.putOI,
      oiImbalance: (data.callOI + data.putOI) > 0
        ? ((data.callOI - data.putOI) / (data.callOI + data.putOI)) * 100
        : 0,
    }))
  }, [visibleOptions])

  // Keep chart focus on the most relevant symbols for cleaner layout.
  const chartSummary = useMemo(
    () => [...underlyingSummary].sort((a, b) => b.totalOI - a.totalOI).slice(0, 12),
    [underlyingSummary],
  )

  // ── Aggregate stats ───────────────────────────────────────────────────

  const aggStats = useMemo(() => {
    if (underlyingSummary.length === 0)
      return { avgPCR: 0, totalVolume: 0, totalOI: 0, maxImbalance: 0, symbolCount: 0 }
    const avgPCR =
      underlyingSummary.reduce((s, d) => s + d.pcr, 0) / underlyingSummary.length
    const totalVolume = underlyingSummary.reduce((s, d) => s + d.volume, 0)
    const totalOI = underlyingSummary.reduce((s, d) => s + d.totalOI, 0)
    const maxImbalanceEntry = underlyingSummary.reduce((max, d) =>
      Math.abs(d.oiImbalance) > Math.abs(max.oiImbalance) ? d : max,
    )
    return {
      avgPCR,
      totalVolume,
      totalOI,
      maxImbalance: maxImbalanceEntry.oiImbalance,
      maxImbalanceSymbol: maxImbalanceEntry.symbol,
      symbolCount: underlyingSummary.length,
    }
  }, [underlyingSummary])

  // ── Chart 1: PCR bar with threshold, annotations, zone colors ─────────

  const pcrChart = useMemo(() => {
    if (chartSummary.length === 0) return []
    return [
      {
        type: 'bar' as const,
        x: chartSummary.map((s) => s.symbol),
        y: chartSummary.map((s) => s.pcr),
        marker: {
          color: chartSummary.map((s) =>
            s.pcr > 1.3
              ? CHART_COLORS.put
              : s.pcr > 0.7
                ? CHART_COLORS.accent
                : CHART_COLORS.call,
          ),
          line: { color: 'rgba(0,0,0,0.3)', width: 0.5 },
        },
        text: chartSummary.map((s) => s.pcr.toFixed(3)),
        textposition: 'outside' as const,
        textfont: { size: 10, color: CHART_COLORS.text },
        hovertemplate:
          '<b>%{x}</b><br>PCR: %{y:.4f}<br>Zone: %{customdata}<extra></extra>',
        customdata: chartSummary.map((s) =>
          s.pcr > 1.3 ? t('signals.bearishHover') : s.pcr > 0.7 ? t('signals.neutralHover') : t('signals.bullishHover'),
        ),
        name: 'PCR',
      },
    ]
  }, [chartSummary, t])

  // ── Chart 2: OI Comparison bar + net position overlay ─────────────────

  const oiChart = useMemo(() => {
    if (chartSummary.length === 0) return []
    return [
      {
        type: 'bar' as const,
        name: 'Call OI',
        x: chartSummary.map((s) => s.symbol),
        y: chartSummary.map((s) => s.callOI),
        marker: {
          color: CHART_COLORS.call,
          line: { color: 'rgba(0,204,68,0.4)', width: 0.5 },
        },
        yaxis: 'y' as const,
        hovertemplate:
          '<b>%{x}</b><br>Call OI: %{y:,.0f}<extra>Call OI</extra>',
      },
      {
        type: 'bar' as const,
        name: 'Put OI',
        x: chartSummary.map((s) => s.symbol),
        y: chartSummary.map((s) => s.putOI),
        marker: {
          color: CHART_COLORS.put,
          line: { color: 'rgba(255,7,58,0.4)', width: 0.5 },
        },
        yaxis: 'y' as const,
        hovertemplate:
          '<b>%{x}</b><br>Put OI: %{y:,.0f}<extra>Put OI</extra>',
      },
      {
        type: 'scatter' as const,
        mode: 'lines+markers' as const,
        name: t('signals.netPositionCallPut'),
        x: chartSummary.map((s) => s.symbol),
        y: chartSummary.map((s) => s.netOI),
        line: {
          color: CHART_COLORS.netPosition,
          width: 2.5,
        },
        marker: { size: 7, color: CHART_COLORS.netPosition, symbol: 'diamond' },
        yaxis: 'y2' as const,
        hovertemplate:
          `<b>%{x}</b><br>${t('charts.netPosition')}: %{y:,.0f}<extra>${t('charts.netPosition')}</extra>`,
      },
    ]
  }, [chartSummary, t])

  const pcrGaugeTargets = useMemo(() => {
    return [...chartSummary].slice(0, 2)
  }, [chartSummary])

  // ── Chart 4: Reflexivity Summary Radar ────────────────────────────────

  const radarChart = useMemo(() => {
    if (underlyingSummary.length === 0) return []

    // Normalize each dimension across symbols to 0-100 scale
    const maxPCR = Math.max(...underlyingSummary.map((s) => Math.abs(s.pcr - 1)), 0.01)
    const maxVol = Math.max(...underlyingSummary.map((s) => s.volume), 1)
    const maxOIImb = Math.max(...underlyingSummary.map((s) => Math.abs(s.oiImbalance)), 0.01)
    const maxCount = Math.max(...underlyingSummary.map((s) => s.count), 1)

    const dimensions = [t('signals.pcrDeviation'), t('signals.volumeIntensity'), t('signals.oiImbalanceDegree'), t('signals.contractWeight')]

    // Take top symbols by total OI (max 6 for readability)
    const topSymbols = [...underlyingSummary]
      .sort((a, b) => b.totalOI - a.totalOI)
      .slice(0, 6)

    return topSymbols.map((s, i) => ({
      type: 'scatterpolar' as const,
      r: [
        (Math.abs(s.pcr - 1) / maxPCR) * 100,
        (s.volume / maxVol) * 100,
        (Math.abs(s.oiImbalance) / maxOIImb) * 100,
        (s.count / maxCount) * 100,
        (Math.abs(s.pcr - 1) / maxPCR) * 100, // close the polygon
      ],
      theta: [...dimensions, dimensions[0]],
      fill: 'toself' as const,
      fillcolor: `${CHART_COLORS.series[i % CHART_COLORS.series.length]}20`,
      name: s.symbol,
      line: {
        color: CHART_COLORS.series[i % CHART_COLORS.series.length],
        width: 2,
      },
      marker: { size: 4 },
      hovertemplate:
        `<b>${s.symbol}</b><br>%{theta}: %{r:.1f}<extra></extra>`,
    }))
  }, [underlyingSummary, t])

  // ── Chart 5: Volume Distribution bar with percentage labels ───────────

  const volumeChart = useMemo(() => {
    if (chartSummary.length === 0) return []
    const totalVol = chartSummary.reduce((s, d) => s + d.volume, 0)
    const sorted = [...chartSummary].sort((a, b) => b.volume - a.volume)
    return [
      {
        type: 'bar' as const,
        x: sorted.map((s) => s.symbol),
        y: sorted.map((s) => s.volume),
        marker: {
          color: sorted.map((_, i) =>
            CHART_COLORS.series[i % CHART_COLORS.series.length],
          ),
          line: { color: 'rgba(0,0,0,0.2)', width: 0.5 },
        },
        text: sorted.map(
          (s) =>
            `${((s.volume / totalVol) * 100).toFixed(1)}%`,
        ),
        textposition: 'outside' as const,
        textfont: { size: 10, color: CHART_COLORS.text },
        hovertemplate:
          `<b>%{x}</b><br>${t('signals.volumeLabel')}: %{y:,.0f}<br>${t('signals.shareLabel')}: %{text}<extra></extra>`,
        name: t('signals.volumeLabel'),
      },
    ]
  }, [chartSummary, t])

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <AppLayout>
      <TopBar title={t('signals.reflexivityTitle')} subtitle={t('signals.reflexivitySubtitle')} />

      <div className="p-6 space-y-6 animate-fade-in">
        <MarketScopeBar expiryOptions={expiryOptions} />
        {isLoading && <LoadingState message={t('common.loading')} />}
        <PageMetaStrip tag={t('nav.signalsReflexivity')} />
        <PageSectionHeader icon={<Compass size={14} className="text-accent" />} title={t('signals.reflexivityTitle')} />
        {isUsEquity && <EquityMacroContext />}
        {/* ── Row 1: Summary Metrics ──────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <MetricCard
            label={t('signals.avgPCR')}
            value={aggStats.avgPCR.toFixed(3)}
            deltaType={
              aggStats.avgPCR > 1.3
                ? 'negative'
                : aggStats.avgPCR < 0.7
                  ? 'positive'
                  : 'neutral'
            }
            delta={
              aggStats.avgPCR > 1.3
                ? t('signals.bearishBias')
                : aggStats.avgPCR < 0.7
                  ? t('signals.bullishBias')
                  : t('signals.neutralZone')
            }
            icon={<Gauge size={18} />}
          />
          <MetricCard
            label={t('signals.totalVolumeLabel')}
            value={aggStats.totalVolume.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            icon={<BarChart3 size={18} />}
          />
          <MetricCard
            label={t('signals.totalOILabel')}
            value={aggStats.totalOI.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            icon={<TrendingUp size={18} />}
          />
          <MetricCard
            label={t('signals.maxOIImbalance')}
            value={`${aggStats.maxImbalance?.toFixed(1) ?? '0'}%`}
            delta={('maxImbalanceSymbol' in aggStats ? (aggStats as any).maxImbalanceSymbol : '') || '-'}
            deltaType={Math.abs(aggStats.maxImbalance) > 30 ? 'negative' : 'neutral'}
            icon={<Activity size={18} />}
          />
          <MetricCard
            label={t('signals.netPositionData')}
            value={t('signals.nRecords', { n: netPositions.length })}
            delta={t('signals.nUnderlyings', { n: underlyingSummary.length })}
            deltaType="neutral"
          />
        </div>

        {/* ── Row 2: PCR Bar + OI Comparison ──────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              PCR (Put/Call Ratio){' '}
              <span className="text-text-muted font-normal">with zones</span>
            </h3>
            <PlotlyChart
              data={pcrChart}
              layout={{
                height: 370,
                xaxis: { title: { text: t('charts.underlying') }, tickangle: -30 },
                yaxis: { title: { text: 'PCR' } },
                shapes: [
                  hLine(1, CHART_COLORS.accent, 'solid', 2),
                  hLine(0.7, CHART_COLORS.call, 'dot', 1),
                  hLine(1.3, CHART_COLORS.put, 'dot', 1),
                ],
                annotations: [
                  chartAnnotation(t('signals.pcrEquilibrium'), 1, 1, {
                    xref: 'paper' as any,
                    yref: 'y' as any,
                    xanchor: 'right' as any,
                    font: { size: 9, color: CHART_COLORS.accent },
                  }),
                  chartAnnotation(t('signals.bullishZoneLabel'), 0, 0.7, {
                    xref: 'paper' as any,
                    yref: 'y' as any,
                    xanchor: 'left' as any,
                    font: { size: 8, color: CHART_COLORS.call },
                    bgcolor: 'rgba(0,204,68,0.15)',
                  }),
                  chartAnnotation(t('signals.bearishZoneLabel'), 0, 1.3, {
                    xref: 'paper' as any,
                    yref: 'y' as any,
                    xanchor: 'left' as any,
                    font: { size: 8, color: CHART_COLORS.put },
                    bgcolor: 'rgba(255,7,58,0.15)',
                  }),
                ],
                showlegend: false,
              }}
            />
          </div>
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              {t('signals.callVsPutOI')}{' '}
              <span className="text-text-muted font-normal">+ Net Position Overlay</span>
            </h3>
            <PlotlyChart
              data={oiChart}
              layout={{
                height: 370,
                barmode: 'group' as const,
                xaxis: { title: { text: t('charts.underlying') }, tickangle: -30 },
                yaxis: { title: { text: t('charts.openInterest') } },
                yaxis2: {
                  ...YAXIS2_DEFAULTS,
                  title: {
                    text: t('charts.netPosition'),
                    font: { color: CHART_COLORS.netPosition, size: 11 },
                  },
                },
                shapes: [
                  hLine(0, CHART_COLORS.textMuted, 'dot', 1),
                ],
              }}
            />
          </div>
        </div>

        {/* ── Row 3: PCR Gauges (leading symbols) ─────────────────────── */}
        {pcrGaugeTargets.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-white mb-3">
              {t('signals.pcrDashboard')}{' '}
              <span className="text-text-muted font-normal">Real-time Gauges (top OI symbols)</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pcrGaugeTargets.map((s) => (
                <div key={s.symbol} className="professional-card p-4">
                  <h4 className="text-sm text-accent font-semibold mb-2">{s.symbol}</h4>
                  <PlotlyChart
                    data={[
                      {
                        type: 'indicator' as const,
                        mode: 'gauge+number' as const,
                        value: s.pcr,
                        number: {
                          font: { size: 24, color: CHART_COLORS.text },
                          suffix: '',
                          valueformat: '.3f',
                        },
                        gauge: {
                          axis: {
                            range: [0, Math.max(2, s.pcr * 1.3)],
                            tickfont: { size: 10, color: CHART_COLORS.textMuted },
                            dtick: 0.5,
                          },
                          bar: { color: CHART_COLORS.accent, thickness: 0.3 },
                          bgcolor: 'rgba(0,0,0,0)',
                          borderwidth: 0,
                          steps: [
                            { range: [0, 0.7], color: 'rgba(0,204,68,0.2)' },
                            { range: [0.7, 1.3], color: 'rgba(255,193,7,0.15)' },
                            { range: [1.3, Math.max(2, s.pcr * 1.3)], color: 'rgba(255,7,58,0.2)' },
                          ],
                          threshold: {
                            line: { color: CHART_COLORS.text, width: 2 },
                            thickness: 0.75,
                            value: 1,
                          },
                        },
                      },
                    ]}
                    layout={{
                      height: 220,
                      margin: { t: 10, r: 12, b: 10, l: 12 },
                    }}
                  />
                  <p className="text-xs text-text-muted mt-2">
                    {s.pcr < 0.7 ? t('signals.bullish') : s.pcr > 1.3 ? t('signals.bearish') : t('signals.neutral')}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Row 4: Reflexivity Radar + Volume Distribution ──────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {radarChart.length > 0 && (
            <div className="professional-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">
                {t('signals.reflexivityRadarChart')}{' '}
                <span className="text-text-muted font-normal">4-Dimension Analysis</span>
              </h3>
              <PlotlyChart
                data={radarChart}
                layout={{
                  height: 400,
                  polar: {
                    bgcolor: 'rgba(0,0,0,0)',
                    radialaxis: {
                      visible: true,
                      range: [0, 100],
                      gridcolor: CHART_COLORS.grid,
                      tickfont: { size: 8, color: CHART_COLORS.textMuted },
                      linecolor: CHART_COLORS.grid,
                    },
                    angularaxis: {
                      gridcolor: CHART_COLORS.grid,
                      tickfont: { size: 10, color: CHART_COLORS.text },
                      linecolor: CHART_COLORS.grid,
                    },
                  },
                  legend: {
                    font: { size: 10 },
                    orientation: 'h' as const,
                    y: -0.1,
                    x: 0.5,
                    xanchor: 'center' as const,
                  },
                }}
              />
            </div>
          )}

          {volumeChart.length > 0 && (
            <div className="professional-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">
                {t('signals.volumeDistLabel')}{' '}
                <span className="text-text-muted font-normal">Volume Share by Symbol</span>
              </h3>
              <PlotlyChart
                data={volumeChart}
                layout={{
                  height: 400,
                  xaxis: { title: { text: t('charts.underlying') }, tickangle: -30 },
                  yaxis: { title: { text: t('charts.volume') } },
                  showlegend: false,
                }}
              />
            </div>
          )}
        </div>

        {/* ── Row 5: Enhanced Summary Cards ───────────────────────────── */}
        <div>
          <h3 className="text-sm font-semibold text-white mb-3">
            {t('signals.underlyingReflexOverview')}{' '}
            <span className="text-text-muted font-normal">Per-Symbol Breakdown</span>
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {underlyingSummary
              .sort((a, b) => b.totalOI - a.totalOI)
              .slice(0, 8)
              .map((s) => {
                const totalOI = s.callOI + s.putOI
                const oiImbalancePct =
                  totalOI > 0
                    ? ((s.callOI - s.putOI) / totalOI) * 100
                    : 0
                const volShare =
                  aggStats.totalVolume > 0
                    ? (s.volume / aggStats.totalVolume) * 100
                    : 0
                return (
                  <div key={s.symbol} className="metric-card">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs text-text-secondary font-medium">
                        {s.symbol}
                      </p>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded ${
                          s.pcr > 1.3
                            ? 'bg-put/20 text-put'
                            : s.pcr < 0.7
                              ? 'bg-call/20 text-call'
                              : 'bg-accent/20 text-accent'
                        }`}
                      >
                        {s.pcr > 1.3 ? t('signals.bearish') : s.pcr < 0.7 ? t('signals.bullish') : t('signals.neutral')}
                      </span>
                    </div>
                    <p className="text-xl font-bold text-white">
                      {s.pcr.toFixed(3)}
                    </p>
                    <div className="flex justify-between mt-2 text-xs">
                      <span className="text-call">
                        Call: {(s.callOI / 1000).toFixed(0)}K
                      </span>
                      <span className="text-put">
                        Put: {(s.putOI / 1000).toFixed(0)}K
                      </span>
                    </div>
                    {/* OI Imbalance bar */}
                    <div className="mt-2">
                      <div className="flex justify-between text-[10px] text-text-muted mb-0.5">
                        <span>{t('signals.oiImbalanceLabel')}</span>
                        <span
                          className={
                            oiImbalancePct > 0 ? 'text-call' : 'text-put'
                          }
                        >
                          {oiImbalancePct > 0 ? '+' : ''}
                          {oiImbalancePct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1 bg-bg-secondary rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${oiImbalancePct > 0 ? 'bg-call' : 'bg-put'}`}
                          style={{
                            width: `${Math.min(Math.abs(oiImbalancePct), 100)}%`,
                            marginLeft:
                              oiImbalancePct < 0
                                ? `${100 - Math.min(Math.abs(oiImbalancePct), 100)}%`
                                : '0',
                          }}
                        />
                      </div>
                    </div>
                    <div className="flex justify-between mt-1.5 text-[10px] text-text-muted">
                      <span>
                        Vol: {s.volume.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </span>
                      <span className="text-accent">
                        {t('signals.shareLabel')}: {volShare.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                )
              })}
          </div>
        </div>

        {/* ── Row 6: Net Position Data Status ─────────────────────────── */}
        <div className="professional-card p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-text-secondary">
              {t('signals.netPosAnalysisData')}:{' '}
              <span className="text-accent font-bold">
                {netPositions.length}
              </span>{' '}
              {t('common.records')}
            </p>
            <p className="text-sm text-text-secondary">
              {t('signals.optionDataCoverage')}:{' '}
              <span className="text-accent font-bold">
                {underlyingSummary.length}
              </span>{' '}
              {t('charts.underlying')} ·{' '}
              <span className="text-info font-bold">
                {visibleOptions.length.toLocaleString()}
              </span>{' '}
              {t('signals.contractsLabel')}
            </p>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
