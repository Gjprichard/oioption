'use client'

import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import { PageMetaStrip, PageSectionHeader } from '@/components/layout/PageMetaStrip'
import EquityMacroContext from '@/components/macro/EquityMacroContext'
import { useTranslation } from '@/lib/i18n'
import MetricCard from '@/components/ui/MetricCard'
import DataTable from '@/components/ui/DataTable'
import PlotlyChart from '@/components/charts/PlotlyChart'
import { CHART_COLORS, hLine, chartAnnotation, colorWithAlpha } from '@/components/charts/ChartTheme'
import { useEagleDecisionFusion } from '@/lib/hooks/useEagleDecision'
import { LoadingState, EmptyState } from '@/components/ui/LoadingEmpty'
import { normalizeRiskLevel, normalizeSignalDirection } from '@/lib/utils/decisionNormalization'
import { formatSGTDateTime } from '@/lib/utils/dateTime'
import { useMemo } from 'react'
import { type ColumnDef } from '@tanstack/react-table'
import type { EagleDecisionRecord } from '@/lib/types'
import { Brain, TrendingUp, Target, Activity } from 'lucide-react'
import { useMarketFilters } from '@/lib/market-filters'
import EquityEagleDecision from '@/components/equity/EquityEagleDecision'

// ─── Factor labels & colors ──────────────────────────────────────────────────
const FACTOR_KEYS = [
  { key: 'net_pos_factor', labelKey: 'eagleDecision.factorNetPos', color: CHART_COLORS.series[0] },
  { key: 'pcr_oi', labelKey: 'eagleDecision.factorPCR', color: CHART_COLORS.series[1] },
  { key: 'reflexivity_factor', labelKey: 'eagleDecision.factorReflexivity', color: CHART_COLORS.series[2] },
  { key: 'magnetic_strength', labelKey: 'eagleDecision.factorMagnetic', color: CHART_COLORS.series[3] },
  { key: 'anomaly_factor', labelKey: 'eagleDecision.factorAnomaly', color: CHART_COLORS.series[4] },
] as const

// ─── Signal color map ────────────────────────────────────────────────────────
function signalColor(sig: string): string {
  const direction = normalizeSignalDirection(sig)
  if (direction === 'bullish') return CHART_COLORS.call
  if (direction === 'bearish') return CHART_COLORS.put
  return CHART_COLORS.accent
}

// ─── Page Component ──────────────────────────────────────────────────────────
export default function FusionAnalysisPage() {
  const { market } = useMarketFilters()
  return market === 'us_equity' ? <EquityEagleDecision mode="fusion" /> : <CryptoFusionAnalysisPage />
}

function CryptoFusionAnalysisPage() {
  const { t } = useTranslation()
  const { market } = useMarketFilters()
  const isUsEquity = market === 'us_equity'
  const { data: result, isLoading } = useEagleDecisionFusion(50, market)

  const FACTORS = useMemo(() => FACTOR_KEYS.map((f) => ({ ...f, label: t(f.labelKey) })), [t])

  const columns: ColumnDef<EagleDecisionRecord, any>[] = useMemo(() => [
    { accessorKey: 'symbol', header: t('eagleDecision.symbol'), cell: ({ getValue }) => <span className="font-bold text-accent">{getValue()}</span> },
    { accessorKey: 'fusion_score', header: t('eagleDecision.fusionScore'), cell: ({ getValue }) => Number(getValue()).toFixed(3) },
    {
      accessorKey: 'investment_signal', header: t('eagleDecision.investmentSignal'),
      cell: ({ getValue }) => {
        const v = getValue() as string
        const direction = normalizeSignalDirection(v)
        return <span className={direction === 'bullish' ? 'text-call font-bold' : direction === 'bearish' ? 'text-put font-bold' : 'text-text-muted'}>{v}</span>
      },
    },
    { accessorKey: 'confidence_level', header: t('eagleDecision.confidence'), cell: ({ getValue }) => `${(Number(getValue()) * 100).toFixed(0)}%` },
    { accessorKey: 'pcr_oi', header: 'PCR', cell: ({ getValue }) => Number(getValue()).toFixed(3) },
    {
      accessorKey: 'risk_level',
      header: t('eagleDecision.riskLevel'),
      cell: ({ getValue }) => {
        const key = normalizeRiskLevel(getValue() as string)
        return key === 'veryHigh'
          ? t('eagleDecision.riskVeryHigh')
          : key === 'high'
            ? t('eagleDecision.riskHigh')
            : key === 'medium'
              ? t('eagleDecision.riskMedium')
              : key === 'low'
                ? t('eagleDecision.riskLow')
                : t('eagleDecision.riskUnknown')
      },
    },
    {
      accessorKey: 'analysis_time', header: t('eagleDecision.analysisTime'),
      cell: ({ getValue }) => formatSGTDateTime(getValue() as string, 'en-GB', '-'),
    },
  ], [t])
  const records = result?.data || []

  // Metrics
  const avgScore = useMemo(() => records.length > 0 ? records.reduce((s, r) => s + r.fusion_score, 0) / records.length : 0, [records])
  const activeSymbols = useMemo(() => new Set(records.map((r) => r.symbol)).size, [records])
  const highConfCount = useMemo(() => records.filter((r) => r.confidence_level > 0.7).length, [records])

  // ── Chart 1: Fusion + Confidence Trend (dual-axis, multi-symbol) ─────────
  const trendChart = useMemo(() => {
    if (records.length === 0) return { data: [], annotations: [] }
    const sorted = [...records].sort((a, b) => (a.analysis_time || '').localeCompare(b.analysis_time || ''))
    const bySymbol: Record<string, EagleDecisionRecord[]> = {}
    sorted.forEach((r) => {
      if (!bySymbol[r.symbol]) bySymbol[r.symbol] = []
      bySymbol[r.symbol].push(r)
    })
    const traces = Object.entries(bySymbol).flatMap(([sym, data], i) => {
      const color = CHART_COLORS.series[i % CHART_COLORS.series.length]
      return [
        {
          type: 'scatter' as const,
          mode: 'lines+markers' as const,
          name: `${sym} ${t('eagleDecision.fusionScore')}`,
          legendgroup: sym,
          x: data.map((d) => d.analysis_time),
          y: data.map((d) => d.fusion_score),
          line: { color, width: 2.5, shape: 'spline' as const },
          marker: { size: 5, symbol: 'circle' },
          hovertemplate: `<b>${sym}</b><br>${t('eagleDecision.fusionScore')}: %{y:.3f}<br>${t('charts.time')}: %{x}<extra></extra>`,
        },
        {
          type: 'scatter' as const,
          mode: 'lines+markers' as const,
          name: `${sym} ${t('eagleDecision.confidence')}`,
          legendgroup: sym,
          x: data.map((d) => d.analysis_time),
          y: data.map((d) => d.confidence_level),
          yaxis: 'y2' as const,
          line: { color: colorWithAlpha(color, 0.85), width: 2, dash: 'dot' as const, shape: 'spline' as const },
          marker: { size: 4, symbol: 'diamond' },
          hovertemplate: `<b>${sym}</b><br>${t('eagleDecision.confidence')}: %{y:.1%}<br>${t('charts.time')}: %{x}<extra></extra>`,
        },
      ]
    })
    // Latest-point annotations
    const annotations = Object.entries(bySymbol).map(([sym, data], i) => {
      const last = data[data.length - 1]
      return chartAnnotation(
        `${sym}: ${last.fusion_score.toFixed(3)}`,
        last.analysis_time || '',
        last.fusion_score,
        { xref: 'x' as any, yref: 'y' as any, font: { size: 9, color: CHART_COLORS.series[i % CHART_COLORS.series.length] } }
      )
    })
    return { data: traces, annotations }
  }, [records, t])

  // ── Chart 2: Factor Decomposition Stacked Area ──────────────────────────
  const factorAreaChart = useMemo(() => {
    if (records.length === 0) return []
    // Aggregate by time (use all records sorted)
    const sorted = [...records].sort((a, b) => (a.analysis_time || '').localeCompare(b.analysis_time || ''))
    // Group by analysis_time to average across symbols
    const timeMap: Record<string, { count: number; sums: Record<string, number> }> = {}
    sorted.forEach((r) => {
      const t = r.analysis_time || 'unknown'
      if (!timeMap[t]) {
        timeMap[t] = { count: 0, sums: {} }
        FACTORS.forEach((f) => { timeMap[t].sums[f.key] = 0 })
      }
      timeMap[t].count++
      FACTORS.forEach((f) => { timeMap[t].sums[f.key] += (r as any)[f.key] || 0 })
    })
    const times = Object.keys(timeMap).sort()
    return FACTORS.map((f) => ({
      type: 'scatter' as const,
      mode: 'lines' as const,
      name: f.label,
      x: times,
      y: times.map((t) => timeMap[t].sums[f.key] / timeMap[t].count),
      stackgroup: 'factors',
      line: { color: f.color, width: 0.5 },
      fillcolor: colorWithAlpha(f.color, 0.5),
      hovertemplate: `<b>${f.label}</b>: %{y:.3f}<extra></extra>`,
    }))
  }, [records, FACTORS])

  // ── Chart 3: Signal Distribution Donut ──────────────────────────────────
  const signalPie = useMemo(() => {
    const counts: Record<string, number> = {}
    records.forEach((r) => { counts[r.investment_signal] = (counts[r.investment_signal] || 0) + 1 })
    const entries = Object.entries(counts)
    if (entries.length === 0) return { data: [], total: 0 }
    return {
      data: [{
        type: 'pie' as const,
        labels: entries.map(([k]) => k),
        values: entries.map(([, v]) => v),
        marker: { colors: entries.map(([k]) => signalColor(k)) },
        hole: 0.55,
        textinfo: 'label+percent' as const,
        textposition: 'outside' as const,
        textfont: { size: 11, color: CHART_COLORS.text },
        hovertemplate: `<b>%{label}</b><br>${t('common.count')}: %{value}<br>${t('common.ratio')}: %{percent}<extra></extra>`,
        sort: false,
      }],
      total: records.length,
    }
  }, [records])

  // ── Chart 4: Fusion Score vs Confidence Scatter Bubble ──────────────────
  const scatterBubble = useMemo(() => {
    if (records.length === 0) return []
    // Group by signal type for coloring
    const bySignal: Record<string, EagleDecisionRecord[]> = {}
    records.forEach((r) => {
      const key = r.investment_signal
      if (!bySignal[key]) bySignal[key] = []
      bySignal[key].push(r)
    })
    return Object.entries(bySignal).map(([sig, data]) => {
      const maxVol = Math.max(...records.map((r) => r.total_volume || 1))
      return {
        type: 'scatter' as const,
        mode: 'markers' as const,
        name: sig,
        x: data.map((d) => d.fusion_score),
        y: data.map((d) => d.confidence_level),
        marker: {
          size: data.map((d) => Math.max(8, Math.min(40, ((d.total_volume || 1) / maxVol) * 40))),
          color: signalColor(sig),
          opacity: 0.7,
          line: { color: 'rgba(255,255,255,0.3)', width: 1 },
        },
        text: data.map((d) => `${d.symbol}<br>Vol: ${(d.total_volume || 0).toLocaleString()}`),
        hovertemplate: `<b>%{text}</b><br>${t('eagleDecision.fusionScore')}: %{x:.3f}<br>${t('eagleDecision.confidence')}: %{y:.2%}<extra></extra>`,
      }
    })
  }, [records])

  // ── Chart 5: Factor Correlation Heatmap ─────────────────────────────────
  const correlationHeatmap = useMemo(() => {
    const factorKeys = FACTORS.map((f) => f.key)
    const factorLabels = FACTORS.map((f) => f.label)
    if (records.length === 0) return []
    // Extract columns - ensure all values are finite numbers
    const cols = factorKeys.map((k) =>
      records.map((r) => {
        const v = Number((r as any)[k])
        return Number.isFinite(v) ? v : 0
      })
    )
    // If not enough samples, render a stable identity-style matrix instead of blank.
    if (records.length < 2) {
      const identityMatrix = factorKeys.map((_, i) =>
        factorKeys.map((_, j) => i === j ? 1.0 : 0.0)
      )
      const annotationText = identityMatrix.map((row) => row.map((v) => v.toFixed(2)))
      return [{
        type: 'heatmap' as const,
        z: identityMatrix,
        x: factorLabels,
        y: factorLabels,
        colorscale: [
          [0, '#ff073a'],
          [0.25, '#ff6b6b'],
          [0.5, '#ffffff'],
          [0.75, '#6bcf7f'],
          [1, '#00cc44'],
        ],
        zmin: -1,
        zmax: 1,
        text: annotationText,
        texttemplate: '%{text}',
        textfont: { size: 12, color: '#1a1a2e' },
        hovertemplate: `<b>%{y}</b> vs <b>%{x}</b><br>${t('eagleDecision.correlation')}: %{z:.3f}<extra></extra>`,
        colorbar: {
          title: { text: t('eagleDecision.correlation'), font: { color: CHART_COLORS.text, size: 11 } },
          tickfont: { color: CHART_COLORS.textMuted, size: 10 },
        },
        showscale: true,
      }]
    }
    // Check if at least one column has variance (not all identical values)
    const hasVariance = cols.some((col) => {
      const mean = col.reduce((s, v) => s + v, 0) / col.length
      return col.some((v) => Math.abs(v - mean) > 1e-10)
    })
    // If all factors are identical values (e.g. all 0), generate identity matrix
    if (!hasVariance && records.length >= 2) {
      const identityMatrix = factorKeys.map((_, i) =>
        factorKeys.map((_, j) => i === j ? 1.0 : 0.0)
      )
      const annotationText = identityMatrix.map((row) => row.map((v) => v.toFixed(2)))
      return [{
        type: 'heatmap' as const,
        z: identityMatrix,
        x: factorLabels,
        y: factorLabels,
        colorscale: [
          [0, '#ff073a'],
          [0.25, '#ff6b6b'],
          [0.5, '#ffffff'],
          [0.75, '#6bcf7f'],
          [1, '#00cc44'],
        ],
        zmin: -1,
        zmax: 1,
        text: annotationText,
        texttemplate: '%{text}',
        textfont: { size: 12, color: '#1a1a2e' },
        hovertemplate: `<b>%{y}</b> vs <b>%{x}</b><br>${t('eagleDecision.correlation')}: %{z:.3f}<extra></extra>`,
        colorbar: {
          title: { text: t('eagleDecision.correlation'), font: { color: CHART_COLORS.text, size: 11 } },
          tickfont: { color: CHART_COLORS.textMuted, size: 10 },
        },
        showscale: true,
      }]
    }
    // Pearson correlation with NaN protection
    function pearson(a: number[], b: number[]): number {
      const n = a.length
      if (n === 0) return 0
      const meanA = a.reduce((s, v) => s + v, 0) / n
      const meanB = b.reduce((s, v) => s + v, 0) / n
      let num = 0, denA = 0, denB = 0
      for (let i = 0; i < n; i++) {
        const da = a[i] - meanA, db = b[i] - meanB
        num += da * db
        denA += da * da
        denB += db * db
      }
      const den = Math.sqrt(denA * denB)
      if (den === 0 || !Number.isFinite(den)) return 0
      const corr = num / den
      return Number.isFinite(corr) ? corr : 0
    }
    const matrix = factorKeys.map((_, i) =>
      factorKeys.map((_, j) => parseFloat(pearson(cols[i], cols[j]).toFixed(3)))
    )
    // Annotation text
    const annotationText = matrix.map((row) => row.map((v) => v.toFixed(2)))
    return [{
      type: 'heatmap' as const,
      z: matrix,
      x: factorLabels,
      y: factorLabels,
      colorscale: [
        [0, '#ff073a'],
        [0.25, '#ff6b6b'],
        [0.5, '#ffffff'],
        [0.75, '#6bcf7f'],
        [1, '#00cc44'],
      ],
      zmin: -1,
      zmax: 1,
      text: annotationText,
      texttemplate: '%{text}',
      textfont: { size: 12, color: '#1a1a2e' },
      hovertemplate: `<b>%{y}</b> vs <b>%{x}</b><br>${t('eagleDecision.correlation')}: %{z:.3f}<extra></extra>`,
      colorbar: {
        title: { text: t('eagleDecision.correlation'), font: { color: CHART_COLORS.text, size: 11 } },
        tickfont: { color: CHART_COLORS.textMuted, size: 10 },
      },
      showscale: true,
    }]
  }, [records, FACTORS, t])

  return (
    <AppLayout>
      <TopBar title={t('eagleDecision.fusionTitle')} subtitle={t('eagleDecision.fusionSubtitle')} />
      <div className="p-6 space-y-6 animate-fade-in">
        <MarketScopeBar />
        <PageMetaStrip tag={t('nav.eagleFusion')} />
        <PageSectionHeader title={t('eagleDecision.fusionTitle')} />
        {isUsEquity && <EquityMacroContext />}
        {isLoading && <LoadingState message={t('common.loading')} />}
        {!isLoading && records.length === 0 && <EmptyState title={t('common.noData')} message={t('common.noData')} />}
        {/* ── Metric Cards ──────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard label={t('eagleDecision.analysisRecords')} value={records.length} icon={<Brain size={18} />} />
          <MetricCard label={t('eagleDecision.avgFusionScore')} value={avgScore.toFixed(3)} icon={<Target size={18} />}
            deltaType={avgScore > 0.6 ? 'positive' : avgScore > 0.3 ? 'neutral' : 'negative'} />
          <MetricCard label={t('eagleDecision.activeSymbols')} value={activeSymbols} icon={<Activity size={18} />} />
          <MetricCard label={t('eagleDecision.highConfSignals')} value={highConfCount} icon={<TrendingUp size={18} />}
            delta={`${t('common.ratio')} ${records.length > 0 ? ((highConfCount / records.length) * 100).toFixed(0) : 0}%`}
            deltaType={highConfCount > records.length * 0.5 ? 'positive' : 'neutral'} />
        </div>

        {/* ── Row 1: Fusion Trend + Factor Decomposition ────────────── */}
        {records.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="professional-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">{t('eagleDecision.fusionConfidenceTrend')}</h3>
              {trendChart.data.length > 0 ? (
                <PlotlyChart
                  data={trendChart.data}
                  layout={{
                    height: 340,
                    xaxis: { title: { text: t('charts.time'), font: { size: 11 } } },
                    yaxis: { title: { text: t('eagleDecision.fusionScore'), font: { size: 11 } }, range: [0, 1] },
                    yaxis2: {
                      title: { text: t('eagleDecision.confidence'), font: { size: 11 } },
                      overlaying: 'y',
                      side: 'right',
                      tickformat: '.0%',
                      range: [0, 1],
                    },
                    shapes: [
                      hLine(0.5, CHART_COLORS.accent, 'dot', 1),
                      {
                        type: 'line',
                        x0: 0,
                        x1: 1,
                        y0: 0.7,
                        y1: 0.7,
                        xref: 'paper' as const,
                        yref: 'y2' as const,
                        line: { color: CHART_COLORS.call, width: 1, dash: 'dot' as const },
                      },
                    ],
                    annotations: [
                      ...trendChart.annotations,
                      chartAnnotation(t('eagleDecision.neutralLine05'), 1, 0.5, { xref: 'paper' as any, yref: 'y' as any, xanchor: 'right' as any, font: { size: 9, color: CHART_COLORS.textMuted } }),
                      chartAnnotation(t('eagleDecision.highConfidence'), 1, 0.7, { xref: 'paper' as any, yref: 'y2' as any, xanchor: 'right' as any, font: { size: 9, color: CHART_COLORS.call } }),
                    ],
                  }}
                />
              ) : (
                <div className="flex items-center justify-center h-[340px] text-text-muted text-sm">{t('common.noData')}</div>
              )}
            </div>
            <div className="professional-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">{t('eagleDecision.factorDecomposition')}</h3>
              {factorAreaChart.length > 0 ? (
                <PlotlyChart
                  data={factorAreaChart}
                  layout={{
                    height: 340,
                    xaxis: { title: { text: t('charts.time'), font: { size: 11 } } },
                    yaxis: { title: { text: t('eagleDecision.factorContribution'), font: { size: 11 } } },
                  }}
                />
              ) : (
                <div className="flex items-center justify-center h-[340px] text-text-muted text-sm">{t('common.noData')}</div>
              )}
            </div>
          </div>
        )}

        {/* ── Row 2: Signal Donut + Scatter Bubble ──────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">{t('eagleDecision.signalDistribution')}</h3>
            <PlotlyChart
              data={signalPie.data}
              layout={{
                height: 340,
                annotations: [{
                  text: `<b>${signalPie.total}</b><br><span style="font-size:10px;color:${CHART_COLORS.textMuted}">${t('eagleDecision.totalSignals')}</span>`,
                  showarrow: false,
                  x: 0.5, y: 0.5,
                  font: { size: 22, color: CHART_COLORS.accent },
                }],
                showlegend: true,
              }}
            />
          </div>
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">{t('eagleDecision.fusionVsConfidence')}</h3>
            <PlotlyChart
              data={scatterBubble}
              layout={{
                height: 340,
                xaxis: { title: { text: t('eagleDecision.fusionScore'), font: { size: 11 } } },
                yaxis: { title: { text: t('eagleDecision.confidence'), font: { size: 11 } }, tickformat: '.0%' },
                shapes: [
                  hLine(0.7, CHART_COLORS.call, 'dot', 1),
                  { type: 'line', x0: 0.5, x1: 0.5, y0: 0, y1: 1, xref: 'x' as any, yref: 'paper' as any, line: { color: CHART_COLORS.accent, width: 1, dash: 'dot' as any } },
                ],
                annotations: [
                  chartAnnotation(t('eagleDecision.highConfidence'), 1, 0.7, { xref: 'paper' as any, yref: 'y' as any, xanchor: 'right' as any, font: { size: 9, color: CHART_COLORS.call } }),
                ],
              }}
            />
          </div>
        </div>

        {/* ── Row 3: Factor Correlation Heatmap ─────────────────────── */}
        <div className="professional-card p-4">
          <h3 className="text-sm font-semibold text-white mb-2">{t('eagleDecision.factorCorrelationMatrix')}</h3>
          {correlationHeatmap.length > 0 ? (
            <PlotlyChart
              data={correlationHeatmap}
              layout={{
                height: 380,
                xaxis: { side: 'bottom' as const, tickfont: { size: 11 } },
                yaxis: { autorange: 'reversed' as const, tickfont: { size: 11 } },
                margin: { t: 30, r: 80, b: 60, l: 80 },
              }}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-[380px] text-text-muted">
              <p className="text-sm">{t('common.noData')}</p>
              <p className="text-xs mt-1">
                {records.length < 2
                  ? `${t('eagleDecision.factorCorrelationMatrix')}: Need at least 2 records (current: ${records.length})`
                  : `${t('eagleDecision.factorCorrelationMatrix')}: Insufficient factor variance`}
              </p>
            </div>
          )}
        </div>

        {/* ── Per-Symbol Factor Detail Cards ────────────────────────── */}
        {records.length > 0 && (() => {
          const bySymbol: Record<string, EagleDecisionRecord> = {}
          records.forEach((r) => {
            if (!bySymbol[r.symbol] || (r.analysis_time || '') > (bySymbol[r.symbol].analysis_time || ''))
              bySymbol[r.symbol] = r
          })
          const latest = Object.values(bySymbol)
          if (latest.length === 0) return null
          return (
            <div>
              <h3 className="text-sm font-semibold text-white mb-3">{t('eagleDecision.symbolFactorDetails')}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {latest.map((r) => (
                  <div key={r.symbol} className="professional-card p-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-lg font-bold text-accent">{r.symbol}</span>
                      <span className={`text-xs px-2 py-1 rounded ${
                        normalizeSignalDirection(r.investment_signal) === 'bullish'
                          ? 'bg-call/20 text-call'
                          : normalizeSignalDirection(r.investment_signal) === 'bearish'
                            ? 'bg-put/20 text-put'
                            : 'bg-[rgba(255,193,7,0.1)] text-accent'
                      }`}>{r.investment_signal}</span>
                    </div>
                    {/* Mini factor bar chart */}
                    <div className="space-y-1.5 mb-3">
                      {FACTORS.map((f) => {
                        const val = (r as any)[f.key] || 0
                        const pct = Math.min(Math.max(val, 0), 1) * 100
                        return (
                          <div key={f.key}>
                            <div className="flex justify-between text-xs mb-0.5">
                              <span className="text-text-secondary">{f.label}</span>
                              <span className="text-white font-mono">{val.toFixed(3)}</span>
                            </div>
                            <div className="w-full bg-[rgba(46,125,50,0.15)] rounded-full h-1.5">
                              <div className="h-1.5 rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: f.color }} />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs border-t border-border-secondary pt-2">
                      <div><span className="text-text-secondary">{t('eagleDecision.fusionScore')}</span><p className="text-white font-bold">{r.fusion_score.toFixed(3)}</p></div>
                      <div><span className="text-text-secondary">{t('eagleDecision.confidence')}</span><p className="text-white font-bold">{(r.confidence_level * 100).toFixed(0)}%</p></div>
                      <div><span className="text-text-secondary">Call OI</span><p className="text-call font-mono">{r.call_oi?.toLocaleString() || 0}</p></div>
                      <div><span className="text-text-secondary">Put OI</span><p className="text-put font-mono">{r.put_oi?.toLocaleString() || 0}</p></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })()}

        {/* ── Data Table ────────────────────────────────────────────── */}
        <DataTable data={records} columns={columns} pageSize={20} />
      </div>
    </AppLayout>
  )
}
