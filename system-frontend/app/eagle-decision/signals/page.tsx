'use client'

import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import { PageMetaStrip, PageSectionHeader } from '@/components/layout/PageMetaStrip'
import EquityMacroContext from '@/components/macro/EquityMacroContext'
import { useTranslation } from '@/lib/i18n'
import MetricCard from '@/components/ui/MetricCard'
import PlotlyChart from '@/components/charts/PlotlyChart'
import { CHART_COLORS, hLine, chartAnnotation, YAXIS2_DEFAULTS } from '@/components/charts/ChartTheme'
import { useEagleDecisionFusion } from '@/lib/hooks/useEagleDecision'
import { LoadingState, EmptyState } from '@/components/ui/LoadingEmpty'
import { isBearishSignal, isBullishSignal, normalizeRiskLevel } from '@/lib/utils/decisionNormalization'
import { useMemo } from 'react'
import { Bell, Target, TrendingUp, BarChart3 } from 'lucide-react'
import { useMarketFilters } from '@/lib/market-filters'
import EquityEagleDecision from '@/components/equity/EquityEagleDecision'

// ─── Signal classification helpers ──────────────────────────────────────────
function signalBadgeClass(sig: string): string {
  if (isBullishSignal(sig)) return 'bg-call/20 text-call'
  if (isBearishSignal(sig)) return 'bg-put/20 text-put'
  return 'bg-[rgba(255,193,7,0.15)] text-accent'
}

export default function IntelligentSignalsPage() {
  const { market } = useMarketFilters()
  return market === 'us_equity' ? <EquityEagleDecision mode="signals" /> : <CryptoIntelligentSignalsPage />
}

function CryptoIntelligentSignalsPage() {
  const { t } = useTranslation()
  const { market } = useMarketFilters()
  const isUsEquity = market === 'us_equity'
  const { data: result, isLoading } = useEagleDecisionFusion(50, market)
  const records = result?.data || []
  const fusionSummary = result?.summary

  const normalizedRecords = useMemo(() => {
    return records
      .map((r) => ({
        symbol: r.symbol,
        signal: r.investment_signal,
        confidence: r.confidence_level,
        fusionScore: r.fusion_score,
        pcr: r.pcr_oi,
        riskLevel: normalizeRiskLevel(r.risk_level),
        time: r.analysis_time,
        recommendation: r.strategy_recommendation,
        callOI: r.call_oi || 0,
        putOI: r.put_oi || 0,
        totalVolume: r.total_volume || 0,
        netPosFactor: r.net_pos_factor,
        anomalyFactor: r.anomaly_factor,
      }))
      .sort((a, b) => (b.time || '').localeCompare(a.time || ''))
  }, [records])

  // Prefer actionable signals, but fall back to latest observations so the page
  // does not collapse to "no data" when the model is simply low confidence.
  const signals = useMemo(() => {
    const actionable = normalizedRecords.filter((r) => r.confidence >= 0.5)
    return actionable.length > 0 ? actionable : normalizedRecords
  }, [normalizedRecords])

  const usingFallbackSignals = signals.length > 0 && signals.every((r) => r.confidence < 0.5)

  const actionableCount = useMemo(() => {
    return normalizedRecords.filter((r) => r.confidence >= 0.5).length
  }, [normalizedRecords])

  const highConfCount = useMemo(() => signals.filter((s) => s.confidence > 0.7).length, [signals])

  const bullCount = useMemo(() => fusionSummary?.bullish_count ?? signals.filter((s) => isBullishSignal(s.signal)).length, [signals, fusionSummary?.bullish_count])
  const avgConf = useMemo(() => signals.length > 0 ? signals.reduce((s, r) => s + r.confidence, 0) / signals.length : 0, [signals])

  const latestBySymbol = useMemo(() => {
    const map: Record<string, typeof signals[0]> = {}
    signals.forEach((s) => {
      if (!map[s.symbol] || (s.time || '') > (map[s.symbol].time || '')) map[s.symbol] = s
    })
    return Object.values(map)
  }, [signals])

  /*
    Historical note:
    the old UI hard-filtered confidence >= 0.5 here, which caused the whole page
    to show empty even when fresh eagle_decision_analysis rows existed.
  */

  // ── Chart 1: Confidence Trend (multi-symbol + 70% threshold) ─────────
  const confTrend = useMemo(() => {
    if (signals.length === 0) return { traces: [], xRange: [] as string[] }
    const sorted = [...signals].sort((a, b) => (a.time || '').localeCompare(b.time || ''))
    const bySymbol: Record<string, typeof sorted> = {}
    sorted.forEach((s) => {
      if (!bySymbol[s.symbol]) bySymbol[s.symbol] = []
      bySymbol[s.symbol].push(s)
    })
    const traces = Object.entries(bySymbol).map(([sym, data], i) => ({
      type: 'scatter' as const,
      mode: 'lines+markers' as const,
      name: sym,
      x: data.map((d) => d.time),
      y: data.map((d) => d.confidence * 100),
      line: { color: CHART_COLORS.series[i % CHART_COLORS.series.length], width: 2.5, shape: 'spline' as const },
      marker: { size: 5 },
      hovertemplate: `<b>${sym}</b><br>${t('eagleDecision.confidence')}: %{y:.1f}%<br>%{x}<extra></extra>`,
    }))
    const allTimes = sorted.map((s) => s.time || '')
    return { traces, xRange: allTimes }
  }, [signals])

  const focusSymbols = useMemo(
    () => latestBySymbol.slice(0, 2).map((row) => row.symbol),
    [latestBySymbol],
  )

  const pcrTrendPanels = useMemo(() => {
    return focusSymbols
      .map((symbol, index) => {
        const symbolSignals = signals.filter((s) => s.symbol.toUpperCase() === symbol.toUpperCase())
        if (symbolSignals.length === 0) return null
        const sorted = [...symbolSignals].sort((a, b) => (a.time || '').localeCompare(b.time || ''))
        const color = CHART_COLORS.series[index % CHART_COLORS.series.length]
        const latest = sorted[sorted.length - 1]
        return {
          symbol,
          traces: [
            {
              type: 'scatter' as const,
              mode: 'lines+markers' as const,
              name: `${symbol} PCR(OI)`,
              x: sorted.map((d) => d.time),
              y: sorted.map((d) => d.pcr),
              line: { color, width: 2.5, shape: 'spline' as const },
              marker: {
                size: 7,
                color: sorted.map((d) => d.pcr > 1.0 ? CHART_COLORS.put : CHART_COLORS.call),
                line: { width: 1, color: 'rgba(255,255,255,0.3)' },
              },
              fill: 'tozeroy' as const,
              fillcolor: `${color}18`,
              hovertemplate: `<b>${symbol}</b><br>PCR(OI): %{y:.3f}<br>%{x}<extra></extra>`,
            },
          ],
          annotations: sorted.length > 0 ? [
            chartAnnotation(
              `Latest: ${latest.pcr.toFixed(3)}`,
              1,
              latest.pcr,
              { xref: 'paper' as any, yref: 'y' as any, xanchor: 'right' as any, font: { size: 10, color } },
            ),
          ] : [],
        }
      })
      .filter((panel): panel is { symbol: string; traces: any[]; annotations: any[] } => panel !== null)
  }, [focusSymbols, signals])

  // ── Chart 3: Signal Strength Gauge per Symbol ───────────────────────
  const gaugeTraces = useMemo(() => {
    return latestBySymbol.slice(0, 6).map((s) => ({
      type: 'indicator' as const,
      mode: 'gauge+number+delta' as const,
      value: s.fusionScore,
      title: { text: s.symbol, font: { size: 13, color: CHART_COLORS.text } },
      number: { font: { color: CHART_COLORS.accent, size: 18 }, valueformat: '.3f' },
      delta: { reference: 0.5, valueformat: '.3f', increasing: { color: CHART_COLORS.call }, decreasing: { color: CHART_COLORS.put } },
      gauge: {
        axis: { range: [0, 1], tickwidth: 1, tickcolor: CHART_COLORS.textMuted, dtick: 0.2 },
        bar: { color: CHART_COLORS.accent, thickness: 0.3 },
        bgcolor: 'rgba(0,0,0,0)',
        borderwidth: 0,
        steps: [
          { range: [0, 0.2], color: 'rgba(128,128,128,0.25)' },
          { range: [0.2, 0.4], color: 'rgba(239,83,80,0.25)' },
          { range: [0.4, 0.6], color: 'rgba(255,235,59,0.2)' },
          { range: [0.6, 0.8], color: 'rgba(255,152,0,0.25)' },
          { range: [0.8, 1.0], color: 'rgba(0,204,68,0.25)' },
        ],
        threshold: { line: { color: CHART_COLORS.put, width: 2 }, thickness: 0.75, value: 0.7 },
      },
    }))
  }, [latestBySymbol])

  // ── Chart 4: OI Imbalance - Call vs Put with Net Overlay ────────────
  const oiChart = useMemo(() => {
    if (latestBySymbol.length === 0) return []
    const syms = latestBySymbol.map((s) => s.symbol)
    return [
      {
        type: 'bar' as const, name: 'Call OI',
        x: syms,
        y: latestBySymbol.map((s) => s.callOI),
        marker: { color: CHART_COLORS.call, opacity: 0.8 },
        hovertemplate: '<b>%{x}</b><br>Call OI: %{y:,.0f}<extra></extra>',
      },
      {
        type: 'bar' as const, name: 'Put OI',
        x: syms,
        y: latestBySymbol.map((s) => s.putOI),
        marker: { color: CHART_COLORS.put, opacity: 0.8 },
        hovertemplate: '<b>%{x}</b><br>Put OI: %{y:,.0f}<extra></extra>',
      },
      {
        type: 'scatter' as const, mode: 'lines+markers' as const, name: t('eagleDecision.netPosition'),
        x: syms,
        y: latestBySymbol.map((s) => s.callOI - s.putOI),
        yaxis: 'y2',
        line: { color: CHART_COLORS.netPosition, width: 2.5 },
        marker: { size: 8, symbol: 'diamond', color: CHART_COLORS.netPosition },
        hovertemplate: `<b>%{x}</b><br>${t('eagleDecision.netPosition')}: %{y:,.0f}<extra></extra>`,
      },
    ]
  }, [latestBySymbol])

  // ── Chart 5: Confidence Distribution Histogram ──────────────────────
  const confHistogram = useMemo(() => {
    if (signals.length === 0) return []
    return [{
      type: 'histogram' as const,
      x: signals.map((s) => s.confidence * 100),
      nbinsx: 15,
      marker: {
        color: signals.map((s) => s.confidence > 0.7 ? CHART_COLORS.call : s.confidence > 0.5 ? CHART_COLORS.accent : CHART_COLORS.put),
        line: { color: 'rgba(255,255,255,0.2)', width: 1 },
      },
      hovertemplate: `${t('eagleDecision.confidence')}: %{x:.1f}%<br>${t('common.count')}: %{y}<extra></extra>`,
    }]
  }, [signals])

  return (
    <AppLayout>
      <TopBar title={t('eagleDecision.signalsTitle')} subtitle={t('eagleDecision.signalsSubtitle')} />
      <div className="p-6 space-y-6 animate-fade-in">
        <MarketScopeBar />
        <PageMetaStrip tag={t('nav.eagleSignals')} />
        <PageSectionHeader title={t('eagleDecision.signalsTitle')} />
        {isUsEquity && <EquityMacroContext />}
        {isLoading && <LoadingState message={t('common.loading')} />}
        {!isLoading && signals.length === 0 && <EmptyState title={t('common.noData')} message={t('common.noData')} />}
        {!isLoading && usingFallbackSignals && (
          <div className="professional-card p-4 border border-[rgba(255,193,7,0.25)] bg-[rgba(255,193,7,0.06)]">
            <p className="text-sm font-semibold text-accent">{t('eagleDecision.fallbackNoticeTitle')}</p>
            <p className="text-xs text-text-muted mt-1">{t('eagleDecision.fallbackNoticeDesc')}</p>
          </div>
        )}
        {/* ── Metric Cards ──────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard label={t('eagleDecision.activeSignals')} value={signals.length} icon={<Bell size={18} />}
            delta={`${t('eagleDecision.bullish')} ${bullCount} / ${t('eagleDecision.bearish')} ${fusionSummary?.bearish_count ?? (signals.length - bullCount)}`} />
          <MetricCard label={t('eagleDecision.highConfidence')} value={highConfCount} icon={<Target size={18} />}
            delta={`>70% ${t('eagleDecision.threshold')}`} deltaType={highConfCount > 0 ? 'positive' : 'neutral'} />
          <MetricCard label={t('eagleDecision.avgConfidence')} value={`${(avgConf * 100).toFixed(1)}%`}
            deltaType={avgConf > 0.6 ? 'positive' : 'neutral'} icon={<TrendingUp size={18} />} />
          <MetricCard label={t('eagleDecision.coveredSymbols')} value={latestBySymbol.length} icon={<BarChart3 size={18} />}
            delta={usingFallbackSignals ? `${t('eagleDecision.actionableCount')}: ${actionableCount}` : undefined} />
        </div>

        {/* ── Row 1: Confidence Trend (full-width for better time-series readability) */}
        {confTrend.traces.length > 0 && (
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">{t('eagleDecision.confidenceTrend')}</h3>
            <PlotlyChart
              data={[
                ...confTrend.traces,
                // 70% threshold line
                {
                  type: 'scatter' as const, mode: 'lines' as const,
                  x: confTrend.xRange.length > 0 ? [confTrend.xRange[0], confTrend.xRange[confTrend.xRange.length - 1]] : [],
                  y: [70, 70],
                  line: { color: CHART_COLORS.put, dash: 'dash' as const, width: 1.5 },
                  name: `70% ${t('eagleDecision.threshold')}`, showlegend: true,
                },
              ]}
              layout={{
                height: 300,
                yaxis: { title: { text: `${t('eagleDecision.confidence')} (%)`, font: { size: 11 } }, range: [30, 105] },
                xaxis: { title: { text: t('charts.time'), font: { size: 11 } } },
                annotations: [
                  chartAnnotation(t('eagleDecision.highConfZone'), 1, 85, { xref: 'paper' as any, yref: 'y' as any, font: { size: 9, color: CHART_COLORS.call } }),
                  chartAnnotation(`${t('eagleDecision.threshold')} 70%`, 1, 70, { xref: 'paper' as any, yref: 'y' as any, font: { size: 9, color: CHART_COLORS.put } }),
                ],
              }}
            />
          </div>
        )}

        {/* ── Row 1b: PCR Analysis - split by leading symbols ────────────────────── */}
        {pcrTrendPanels.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {pcrTrendPanels.map((panel) => (
              <div key={panel.symbol} className="professional-card p-4">
                <h3 className="text-sm font-semibold text-white mb-1">{panel.symbol} — {t('eagleDecision.pcrAnalysis')}</h3>
                <p className="text-xs text-text-muted mb-2">{t('eagleDecision.pcrTrendDesc') || 'Put/Call ratio trend over time'}</p>
                <PlotlyChart
                  data={panel.traces}
                  layout={{
                    height: 280,
                    yaxis: { title: { text: 'PCR(OI)', font: { size: 11 } } },
                    xaxis: { title: { text: t('charts.time'), font: { size: 10 } } },
                    shapes: [hLine(1.0, CHART_COLORS.accent, 'dash', 1.5)],
                    annotations: [
                      chartAnnotation(t('eagleDecision.pcrEquilibrium'), 0, 1.0, { xref: 'paper' as any, yref: 'y' as any, xanchor: 'left' as any, font: { size: 9, color: CHART_COLORS.accent } }),
                      ...panel.annotations,
                    ],
                  }}
                />
              </div>
            ))}
          </div>
        )}

        {/* ── Row 2: Signal Strength Gauges (Top by Volume) ──────────── */}
        {gaugeTraces.length > 0 && (
          <div className="professional-card p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white">{t('eagleDecision.signalStrength')}</h3>
              <span className="text-[10px] text-text-muted font-mono">Top {gaugeTraces.length} by Volume</span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
              {gaugeTraces.map((g, i) => (
                <div key={i} className="min-h-[160px] rounded-lg bg-[rgba(15,15,15,0.3)] border border-border-secondary p-1">
                  <PlotlyChart data={[g]} layout={{ height: 155, margin: { t: 32, r: 15, b: 5, l: 15 } }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Row 3: OI Imbalance + Confidence Histogram ───────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">{t('eagleDecision.oiImbalance')}</h3>
            <PlotlyChart
              data={oiChart}
              layout={{
                height: 340,
                barmode: 'group' as const,
                yaxis: { title: { text: 'Open Interest', font: { size: 11 } } },
                yaxis2: { ...YAXIS2_DEFAULTS, title: { text: t('eagleDecision.netPosition'), font: { size: 11, color: CHART_COLORS.netPosition } } },
                shapes: [hLine(0, CHART_COLORS.textMuted, 'dot', 1)],
              }}
            />
          </div>
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">{t('eagleDecision.confidenceDistribution')}</h3>
            <PlotlyChart
              data={confHistogram}
              layout={{
                height: 340,
                xaxis: { title: { text: `${t('eagleDecision.confidence')} (%)`, font: { size: 11 } } },
                yaxis: { title: { text: t('eagleDecision.signalCount'), font: { size: 11 } } },
                shapes: [
                  { type: 'line', x0: 70, x1: 70, y0: 0, y1: 1, xref: 'x' as any, yref: 'paper' as any, line: { color: CHART_COLORS.call, width: 1.5, dash: 'dash' as any } },
                  { type: 'line', x0: 50, x1: 50, y0: 0, y1: 1, xref: 'x' as any, yref: 'paper' as any, line: { color: CHART_COLORS.accent, width: 1, dash: 'dot' as any } },
                ],
                annotations: [
                  chartAnnotation(t('eagleDecision.highConfidence'), 70, 1, { xref: 'x' as any, yref: 'paper' as any, yanchor: 'bottom' as any, font: { size: 9, color: CHART_COLORS.call } }),
                ],
              }}
            />
          </div>
        </div>

        {/* ── Signal Cards with strategy ────────────────────────────── */}
        <h2 className="text-lg font-semibold text-white">{t('eagleDecision.activeSignalDetails')}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {latestBySymbol.map((sig, i) => (
            <div key={i} className="metric-card">
              <div className="flex items-center justify-between mb-3">
                <span className="text-lg font-bold text-accent">{sig.symbol}</span>
                <span className={`text-sm font-bold px-2 py-1 rounded ${signalBadgeClass(sig.signal)}`}>
                  {sig.signal}
                </span>
              </div>
              {/* Confidence gauge bar */}
              <div className="mb-3">
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-text-secondary">{t('eagleDecision.confidence')}</span>
                  <span className={`font-bold ${sig.confidence > 0.7 ? 'text-call' : sig.confidence > 0.5 ? 'text-warning' : 'text-text-muted'}`}>
                    {(sig.confidence * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="w-full bg-[rgba(46,125,50,0.2)] rounded-full h-2.5">
                  <div className="h-2.5 rounded-full transition-all" style={{
                    width: `${sig.confidence * 100}%`,
                    backgroundColor: sig.confidence > 0.7 ? CHART_COLORS.call : sig.confidence > 0.5 ? CHART_COLORS.accent : CHART_COLORS.put,
                  }} />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs mb-3">
                <div><span className="text-text-secondary">{t('eagleDecision.fusionScore')}</span><p className="text-white font-mono">{sig.fusionScore.toFixed(3)}</p></div>
                <div><span className="text-text-secondary">PCR(OI)</span><p className="text-white font-mono">{sig.pcr.toFixed(3)}</p></div>
                <div>
                  <span className="text-text-secondary">{t('eagleDecision.risk')}</span>
                  <p
                    className={`font-medium ${
                      sig.riskLevel === 'veryHigh' || sig.riskLevel === 'high'
                        ? 'text-put'
                        : sig.riskLevel === 'medium'
                          ? 'text-warning'
                          : sig.riskLevel === 'low'
                            ? 'text-call'
                            : 'text-text-muted'
                    }`}
                  >
                    {sig.riskLevel === 'veryHigh'
                      ? t('eagleDecision.riskVeryHigh')
                      : sig.riskLevel === 'high'
                        ? t('eagleDecision.riskHigh')
                        : sig.riskLevel === 'medium'
                          ? t('eagleDecision.riskMedium')
                          : sig.riskLevel === 'low'
                            ? t('eagleDecision.riskLow')
                            : t('eagleDecision.riskUnknown')}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                <div><span className="text-text-secondary">Call OI</span><p className="text-call font-mono">{sig.callOI.toLocaleString()}</p></div>
                <div><span className="text-text-secondary">Put OI</span><p className="text-put font-mono">{sig.putOI.toLocaleString()}</p></div>
              </div>
              {/* Trading strategy */}
              <div className="pt-3 border-t border-border-secondary">
                {sig.recommendation ? (
                  <p className="text-xs text-text-muted">{sig.recommendation}</p>
                ) : (
                  <p className="text-xs text-text-muted">{t('eagleDecision.neutralStrategy')}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppLayout>
  )
}
