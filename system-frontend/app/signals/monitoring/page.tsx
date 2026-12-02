'use client'

import { useMemo } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import EquitySignalWorkspace from '@/components/equity/EquitySignalWorkspace'
import { PageMetaStrip, PageSectionHeader } from '@/components/layout/PageMetaStrip'
import MetricCard from '@/components/ui/MetricCard'
import DataTable from '@/components/ui/DataTable'
import PlotlyChart from '@/components/charts/PlotlyChart'
import {
  CHART_COLORS,
  YAXIS2_DEFAULTS,
  ACTIVITY_COLORSCALE,
  hLine,
  chartAnnotation,
  TIME_XAXIS_DEFAULTS,
} from '@/components/charts/ChartTheme'
import { useRecentSignals } from '@/lib/hooks/useSignals'
import { useTableCounts } from '@/lib/hooks/useOptionData'
import { formatSGTDateTime } from '@/lib/utils/dateTime'
import { type ColumnDef } from '@tanstack/react-table'
import type { SignalRecord } from '@/lib/types'
import { Bell, TrendingUp, Target, Zap, Award, BarChart3, Shield } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { useMarketFilters } from '@/lib/market-filters'

// ─── Page Component ──────────────────────────────────────────────────────────

export default function SignalMonitoringPage() {
  const { market } = useMarketFilters()
  return market === 'us_equity' ? <EquitySignalWorkspace /> : <CryptoSignalMonitoringPage />
}

function CryptoSignalMonitoringPage() {
  const { t } = useTranslation()
  const { market } = useMarketFilters()
  const { data: signalResult, isLoading } = useRecentSignals(100, market)
  const { data: tableCounts } = useTableCounts(true, market)

  const signals = signalResult?.data || []

  // ── Table Columns ─────────────────────────────────────────────────────

  const columns: ColumnDef<SignalRecord, any>[] = useMemo(() => [
    {
      accessorKey: 'underlying',
      header: t('signals.colUnderlying'),
      cell: ({ getValue }) => (
        <span className="font-semibold text-accent">{getValue()}</span>
      ),
    },
    {
      accessorKey: 'source',
      header: t('signals.source'),
      cell: ({ getValue }) => (
        <span className="font-mono text-xs text-text-muted">
          {(getValue() as string) || '-'}
        </span>
      ),
    },
    { accessorKey: 'signal_type', header: t('signals.signalType') },
    {
      accessorKey: 'status',
      header: t('common.status'),
      cell: ({ getValue }) => {
        const s = getValue() as string
        return (
          <span
            className={
              s === 'active'
                ? 'text-call'
                : s === 'closed'
                  ? 'text-text-muted'
                  : 'text-warning'
            }
          >
            {s}
          </span>
        )
      },
    },
    {
      accessorKey: 'confidence_score',
      header: t('signals.confidence'),
      cell: ({ getValue }) => {
        const v = Number(getValue())
        return (
          <span
            className={
              v > 0.7
                ? 'text-call font-bold'
                : v > 0.4
                  ? 'text-warning'
                  : 'text-text-muted'
            }
          >
            {(v * 100).toFixed(0)}%
          </span>
        )
      },
    },
    {
      accessorKey: 'total_volume',
      header: t('signals.totalVolume'),
      cell: ({ getValue }) =>
        Number(getValue()).toLocaleString(undefined, { maximumFractionDigits: 0 }),
    },
    {
      accessorKey: 'total_oi',
      header: t('signals.totalOI'),
      cell: ({ getValue }) =>
        Number(getValue()).toLocaleString(undefined, { maximumFractionDigits: 0 }),
    },
    { accessorKey: 'trigger_count', header: t('signals.triggerCount') },
    { accessorKey: 'duration_minutes', header: t('signals.durationMinutes') },
    {
      accessorKey: 'trigger_time',
      header: t('signals.triggerTime'),
      cell: ({ getValue }) => {
        const v = getValue() as string
        if (!v) return '-'
        try {
          return formatSGTDateTime(v)
        } catch {
          return v
        }
      },
    },
  ], [t])

  // ── Derived Statistics ──────────────────────────────────────────────────

  const avgConfidence = useMemo(() => {
    if (signals.length === 0) return 0
    return signals.reduce((s, r) => s + r.confidence_score, 0) / signals.length
  }, [signals])

  const symbolCounts = useMemo(() => {
    const m: Record<string, number> = {}
    signals.forEach((s) => {
      m[s.underlying] = (m[s.underlying] || 0) + 1
    })
    return m
  }, [signals])

  const topSymbol = useMemo(() => {
    const entries = Object.entries(symbolCounts)
    if (entries.length === 0) return '-'
    entries.sort((a, b) => b[1] - a[1])
    return entries[0][0]
  }, [symbolCounts])

  // Performance metrics
  const perfMetrics = useMemo(() => {
    if (signals.length === 0)
      return { accuracy: 0, sharpe: 0, maxDrawdown: 0, winRate: 0 }
    const closed = signals.filter((s) => s.status === 'closed')
    const active = signals.filter((s) => s.status === 'active')
    const highConf = signals.filter((s) => s.confidence_score > 0.6)
    const accuracy = signals.length > 0 ? highConf.length / signals.length : 0
    const confValues = signals.map((s) => s.confidence_score)
    const mean = confValues.reduce((a, b) => a + b, 0) / confValues.length
    const variance =
      confValues.reduce((a, b) => a + (b - mean) ** 2, 0) / confValues.length
    const std = Math.sqrt(variance)
    const sharpe = std > 0 ? mean / std : 0
    const maxDrawdown =
      signals.length > 0 ? (1 - Math.min(...confValues)) * 100 : 0
    const winRate =
      closed.length > 0
        ? (closed.filter((s) => s.confidence_score > 0.5).length /
            closed.length) *
          100
        : active.length > 0
          ? (active.filter((s) => s.confidence_score > 0.5).length /
              active.length) *
            100
          : 0
    return {
      accuracy: accuracy * 100,
      sharpe,
      maxDrawdown,
      winRate,
    }
  }, [signals])

  // Symbol performance ranking
  const symbolRanking = useMemo(() => {
    const m: Record<
      string,
      { count: number; avgConf: number; totalVol: number; totalOI: number }
    > = {}
    signals.forEach((s) => {
      if (!m[s.underlying])
        m[s.underlying] = { count: 0, avgConf: 0, totalVol: 0, totalOI: 0 }
      const entry = m[s.underlying]
      entry.count++
      entry.avgConf += s.confidence_score
      entry.totalVol += s.total_volume
      entry.totalOI += s.total_oi
    })
    return Object.entries(m)
      .map(([symbol, data]) => ({
        symbol,
        count: data.count,
        avgConf: data.avgConf / data.count,
        totalVol: data.totalVol,
        totalOI: data.totalOI,
      }))
      .sort((a, b) => b.count - a.count)
  }, [signals])

  // ── Chart 1: Hourly Distribution with color intensity + mean line ─────

  const hourlyChart = useMemo(() => {
    const hours = Array(24).fill(0)
    signals.forEach((s) => {
      const eventTime = s.trigger_time || s.created_time
      if (eventTime) {
        try {
          const h = new Date(eventTime).getHours()
          if (!Number.isNaN(h) && h >= 0 && h <= 23) hours[h]++
        } catch {
          /* skip */
        }
      }
    })
    const maxCount = Math.max(...hours, 1)
    const meanCount = hours.reduce((a, b) => a + b, 0) / 24

    // Color intensity: lighter for low counts, brighter for peaks
    const barColors = hours.map((count) => {
      const intensity = count / maxCount
      if (intensity < 0.25) return 'rgba(255,193,7,0.25)'
      if (intensity < 0.5) return 'rgba(255,193,7,0.5)'
      if (intensity < 0.75) return 'rgba(255,193,7,0.75)'
      return 'rgba(255,193,7,1.0)'
    })

    return {
      traces: [
        {
          type: 'bar' as const,
          x: Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`),
          y: hours,
          marker: {
            color: barColors,
            line: { color: CHART_COLORS.accent, width: 0.5 },
          },
          hovertemplate:
            `<b>%{x}</b><br>${t('signals.signalCountShort')}: %{y}<extra></extra>`,
          name: t('signals.signalCount'),
        },
      ],
      meanCount,
    }
  }, [signals, t])

  // ── Chart 2: Symbol Distribution Donut with center annotation ─────────

  const symbolPie = useMemo(() => {
    const entries = Object.entries(symbolCounts)
    if (entries.length === 0) return []
    const total = entries.reduce((s, [, v]) => s + v, 0)
    return [
      {
        type: 'pie' as const,
        labels: entries.map(([k]) => k),
        values: entries.map(([, v]) => v),
        marker: {
          colors: CHART_COLORS.series.slice(0, entries.length),
          line: { color: 'rgba(0,0,0,0.3)', width: 1 },
        },
        textinfo: 'label+percent' as const,
        textfont: { size: 10, color: '#E8F5E8' },
        hole: 0.55,
        hovertemplate:
          `<b>%{label}</b><br>${t('charts.count')}: %{value}<br>${t('signals.shareLabel')}: %{percent}<extra></extra>`,
        name: '',
        sort: false,
        direction: 'clockwise' as const,
        // custom data for center annotation
        _total: total,
      },
    ]
  }, [symbolCounts, t])

  const totalSignalCount = useMemo(() => {
    return Object.values(symbolCounts).reduce((s, v) => s + v, 0)
  }, [symbolCounts])

  // ── Chart 3: Signal Trend (daily counts + avg confidence) ─────────────

  const trendChart = useMemo(() => {
    if (signals.length === 0) return []
    const daily: Record<string, { count: number; totalConf: number }> = {}
    signals.forEach((s) => {
      const eventTime = s.trigger_time || s.created_time
      if (eventTime) {
        try {
          const day = eventTime.slice(0, 10)
          if (day && day.length === 10) {
            if (!daily[day]) daily[day] = { count: 0, totalConf: 0 }
            daily[day].count++
            daily[day].totalConf += s.confidence_score
          }
        } catch {
          /* skip invalid time */
        }
      }
    })
    const days = Object.keys(daily).sort()
    return [
      {
        type: 'bar' as const,
        name: t('signals.signalCount'),
        x: days,
        y: days.map((d) => daily[d].count),
        marker: {
          color: CHART_COLORS.primary,
          line: { color: 'rgba(46,125,50,0.6)', width: 0.5 },
        },
        yaxis: 'y' as const,
        hovertemplate:
          `<b>%{x}</b><br>${t('signals.signalCountShort')}: %{y}<extra>${t('signals.signalCount')}</extra>`,
      },
      {
        type: 'scatter' as const,
        mode: 'lines+markers' as const,
        name: t('signals.avgConfidencePct'),
        x: days,
        y: days.map((d) => daily[d].totalConf / daily[d].count * 100),
        line: { color: CHART_COLORS.accent, width: 2.5, shape: 'spline' as const },
        marker: { size: 5, color: CHART_COLORS.accent },
        yaxis: 'y2' as const,
        hovertemplate:
          `<b>%{x}</b><br>${t('signals.avgConfidence')}: %{y:.1f}%<extra>${t('signals.confidence')}</extra>`,
      },
    ]
  }, [signals, t])

  // ── Chart 4: Signal Type Distribution (grouped by type, colored by status) ──

  const signalTypeChart = useMemo(() => {
    if (signals.length === 0) return []
    const typeStatusMap: Record<string, Record<string, number>> = {}
    signals.forEach((s) => {
      const signalLabel = s.source ? `${s.signal_type} · ${s.source}` : s.signal_type
      if (!typeStatusMap[signalLabel])
        typeStatusMap[signalLabel] = {}
      typeStatusMap[signalLabel][s.status] =
        (typeStatusMap[signalLabel][s.status] || 0) + 1
    })
    const signalTypes = Object.keys(typeStatusMap).sort()
    const statuses = Array.from(new Set(signals.map((s) => s.status)))
    const statusColors: Record<string, string> = {
      active: CHART_COLORS.call,
      closed: CHART_COLORS.textMuted,
      pending: CHART_COLORS.warning,
      expired: CHART_COLORS.put,
    }

    return statuses.map((status) => ({
      type: 'bar' as const,
      name: status,
      x: signalTypes,
      y: signalTypes.map((tp) => typeStatusMap[tp][status] || 0),
      marker: {
        color: statusColors[status] || CHART_COLORS.info,
        line: { color: 'rgba(0,0,0,0.2)', width: 0.5 },
      },
      hovertemplate:
        `<b>%{x}</b><br>${t('common.status')}: ${status}<br>${t('charts.count')}: %{y}<extra></extra>`,
    }))
  }, [signals, t])

  // ── Chart 5: Confidence Distribution Histogram ────────────────────────

  const confidenceHistogram = useMemo(() => {
    if (signals.length === 0) return []
    return [
      {
        type: 'histogram' as const,
        x: signals.map((s) => s.confidence_score * 100),
        nbinsx: 20,
        marker: {
          color: CHART_COLORS.info,
          line: { color: 'rgba(33,150,243,0.6)', width: 0.5 },
        },
        opacity: 0.85,
        hovertemplate:
          `${t('signals.confidence')}: %{x:.0f}%<br>${t('charts.count')}: %{y}<extra></extra>`,
        name: t('signals.signalCountShort'),
      },
    ]
  }, [signals, t])

  // ── Chart 6: Signal Heatmap (Symbol × Hour) ──────────────────────────

  const heatmapChart = useMemo(() => {
    if (signals.length === 0) return { traces: [], symbols: [], hours: [] }
    const symbolSet = new Set<string>()
    const hourLabels = Array.from({ length: 24 }, (_, i) =>
      `${String(i).padStart(2, '0')}:00`,
    )
    signals.forEach((s) => {
      const symbol = String(s.underlying || '').trim().toUpperCase()
      if (symbol) symbolSet.add(symbol)
    })
    const symbols = Array.from(symbolSet).sort()
    if (symbols.length === 0) return { traces: [], symbols: [], hours: hourLabels }

    // Build the matrix: symbols (y) × hours (x)
    const matrix: number[][] = symbols.map(() => Array(24).fill(0))
    signals.forEach((s) => {
      const symbol = String(s.underlying || '').trim().toUpperCase()
      if (!symbol) return
      const eventTime = s.trigger_time || s.created_time
      if (!eventTime) return
      const parsed = new Date(eventTime)
      const hour = parsed.getHours()
      const sIdx = symbols.indexOf(symbol)
      if (sIdx < 0 || Number.isNaN(hour) || hour < 0 || hour > 23) return
      matrix[sIdx][hour]++
    })
    const maxCount = Math.max(0, ...matrix.flat())

    return {
      traces: [
        {
          type: 'heatmap' as const,
          x: hourLabels,
          y: symbols,
          z: matrix,
          colorscale: ACTIVITY_COLORSCALE,
          zmin: 0,
          zmax: Math.max(1, maxCount),
          showscale: true,
          colorbar: {
            title: { text: t('signals.signalCountShort'), font: { size: 10, color: CHART_COLORS.text } },
            tickfont: { size: 9, color: CHART_COLORS.textMuted },
            len: 0.8,
          },
          hovertemplate:
            `<b>%{y}</b> @ %{x}<br>${t('signals.signalCountShort')}: %{z}<extra></extra>`,
          xgap: 1,
          ygap: 1,
        },
      ],
      symbols,
      hours: hourLabels,
    }
  }, [signals, t])

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <AppLayout>
      <TopBar title={t('signals.monitoringTitle')} subtitle={t('signals.monitoringSubtitle')} />

      <div className="p-6 space-y-6 animate-fade-in">
        <MarketScopeBar />
        <PageMetaStrip tag={t('nav.signalsMonitoring')} />
        <PageSectionHeader title={t('signals.monitoringTitle')} />
        {/* ── Row 1: Key Metrics ──────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <MetricCard
            label={t('signals.totalSignals')}
            value={signals.length}
            icon={<Bell size={18} />}
          />
          <MetricCard
            label={t('signals.signalEventsDB')}
            value={tableCounts?.signal_event?.toLocaleString() || '0'}
            icon={<Zap size={18} />}
          />
          <MetricCard
            label={t('signals.avgConfidence')}
            value={`${(avgConfidence * 100).toFixed(1)}%`}
            deltaType={avgConfidence > 0.6 ? 'positive' : 'neutral'}
            icon={<Target size={18} />}
          />
          <MetricCard
            label={t('signals.mostActiveUnderlying')}
            value={topSymbol}
            icon={<TrendingUp size={18} />}
          />
          <MetricCard
            label={t('signals.underlyingCount')}
            value={Object.keys(symbolCounts).length}
          />
        </div>

        {/* ── Row 2: Performance Metrics ──────────────────────────────── */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-3">
            {t('signals.performanceMetrics')}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <MetricCard
              label={t('signals.signalAccuracy')}
              value={`${perfMetrics.accuracy.toFixed(1)}%`}
              deltaType={perfMetrics.accuracy > 60 ? 'positive' : 'neutral'}
              icon={<Award size={18} />}
            />
            <MetricCard
              label={t('signals.sharpeRatio')}
              value={perfMetrics.sharpe.toFixed(2)}
              deltaType={perfMetrics.sharpe > 1 ? 'positive' : 'neutral'}
              icon={<BarChart3 size={18} />}
            />
            <MetricCard
              label={t('signals.maxDrawdown')}
              value={`${perfMetrics.maxDrawdown.toFixed(1)}%`}
              deltaType={perfMetrics.maxDrawdown < 20 ? 'positive' : 'negative'}
              icon={<TrendingUp size={18} />}
            />
            <MetricCard
              label={t('signals.winRate')}
              value={`${perfMetrics.winRate.toFixed(1)}%`}
              deltaType={perfMetrics.winRate > 50 ? 'positive' : 'negative'}
              icon={<Shield size={18} />}
            />
          </div>
        </div>

        {/* ── Row 3: Hourly Distribution + Symbol Donut ───────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              {t('signals.hourlyDistribution')}
            </h3>
            <PlotlyChart
              data={hourlyChart.traces}
              layout={{
                height: 320,
                xaxis: { title: { text: t('charts.hourUTC') }, tickangle: -45 },
                yaxis: { title: { text: t('signals.signalCount') } },
                shapes: [
                  hLine(hourlyChart.meanCount, CHART_COLORS.accent, 'dot', 2),
                ],
                annotations: [
                  chartAnnotation(
                    `${t('signals.mean')}: ${hourlyChart.meanCount.toFixed(1)}`,
                    1,
                    hourlyChart.meanCount,
                    { xref: 'paper' as any, yref: 'y' as any, xanchor: 'right' as any },
                  ),
                ],
                showlegend: false,
              }}
            />
          </div>
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              {t('signals.symbolDistribution')}
            </h3>
            <PlotlyChart
              data={symbolPie}
              layout={{
                height: 320,
                showlegend: true,
                legend: { font: { size: 10 } },
                annotations: [
                  {
                    text: `<b>${totalSignalCount}</b><br><span style="font-size:10px;color:#9E9E9E">${t('signals.totalSignals')}</span>`,
                    showarrow: false,
                    x: 0.5,
                    y: 0.5,
                    xref: 'paper' as any,
                    yref: 'paper' as any,
                    font: { size: 22, color: CHART_COLORS.text },
                  },
                ],
              }}
            />
          </div>
        </div>

        {/* ── Row 4: Signal Trend (dual-axis) ─────────────────────────── */}
        {trendChart.length > 0 && (
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              {t('signals.signalTrend')} <span className="text-text-muted font-normal">{t('signals.dailySignalConfidence')}</span>
            </h3>
            <PlotlyChart
              data={trendChart}
              layout={{
                height: 370,
                xaxis: {
                  tickformat: '%m-%d',
                  hoverformat: '%Y-%m-%d',
                  tickangle: -30,
                },
                yaxis: { title: { text: t('signals.signalCount') } },
                yaxis2: {
                  ...YAXIS2_DEFAULTS,
                  title: { text: t('charts.confidence'), font: { color: CHART_COLORS.accent, size: 11 } },
                  range: [0, 100],
                  ticksuffix: '%',
                },
                barmode: 'group' as const,
                shapes: [
                  hLine(70, CHART_COLORS.call, 'dot', 1.5),
                ],
                annotations: [
                  chartAnnotation(t('signals.highConfThreshold'), 1, 70, {
                    xref: 'paper' as any,
                    yref: 'y2' as any,
                    xanchor: 'right' as any,
                    font: { size: 9, color: CHART_COLORS.call },
                  }),
                ],
              }}
            />
          </div>
        )}

        {/* ── Row 5: Signal Type Distribution + Confidence Histogram ──── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {signalTypeChart.length > 0 && (
            <div className="professional-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">
                {t('signals.signalTypeDist')} <span className="text-text-muted font-normal">{t('signals.byTypeStatus')}</span>
              </h3>
              <PlotlyChart
                data={signalTypeChart}
                layout={{
                  height: 340,
                  barmode: 'group' as const,
                  xaxis: {
                    title: { text: t('signals.signalType') },
                    tickangle: -30,
                  },
                  yaxis: { title: { text: t('charts.count') } },
                  legend: { orientation: 'h' as const, y: 1.12, x: 0.5, xanchor: 'center' as const },
                }}
              />
            </div>
          )}

          {confidenceHistogram.length > 0 && (
            <div className="professional-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">
                {t('signals.confidenceDist')}
              </h3>
              <PlotlyChart
                data={confidenceHistogram}
                layout={{
                  height: 340,
                  xaxis: {
                    title: { text: t('charts.confidence') },
                    range: [0, 100],
                  },
                  yaxis: { title: { text: t('signals.signalCount') } },
                  shapes: [
                    {
                      type: 'line' as const,
                      x0: 40,
                      x1: 40,
                      y0: 0,
                      y1: 1,
                      yref: 'paper' as any,
                      line: { color: CHART_COLORS.warning, width: 1.5, dash: 'dash' as any },
                    },
                    {
                      type: 'line' as const,
                      x0: 70,
                      x1: 70,
                      y0: 0,
                      y1: 1,
                      yref: 'paper' as any,
                      line: { color: CHART_COLORS.call, width: 1.5, dash: 'dash' as any },
                    },
                  ],
                  annotations: [
                    chartAnnotation(t('signals.lowConf40'), 40, 1, {
                      yref: 'paper' as any,
                      yanchor: 'bottom' as any,
                      font: { size: 9, color: CHART_COLORS.warning },
                    }),
                    chartAnnotation(t('signals.highConf70'), 70, 1, {
                      yref: 'paper' as any,
                      yanchor: 'bottom' as any,
                      font: { size: 9, color: CHART_COLORS.call },
                    }),
                  ],
                  showlegend: false,
                }}
              />
            </div>
          )}
        </div>

        {/* ── Row 6: Signal Heatmap (Symbol × Hour) ───────────────────── */}
        {heatmapChart.traces.length > 0 && (
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              {t('signals.signalHeatmap')} <span className="text-text-muted font-normal">{t('signals.symbolHourConcentration')}</span>
            </h3>
            <PlotlyChart
              data={heatmapChart.traces}
              layout={{
                height: Math.max(300, heatmapChart.symbols.length * 35 + 80),
                xaxis: {
                  title: { text: t('charts.hourUTC') },
                  tickangle: -45,
                  side: 'bottom' as const,
                },
                yaxis: {
                  title: { text: '' },
                  automargin: true,
                },
              }}
            />
          </div>
        )}

        {/* ── Row 7: Symbol Performance Ranking ──────────────────────── */}
        {symbolRanking.length > 0 && (
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-3">
              {t('signals.symbolRanking')}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-primary">
                    <th className="text-left py-2 px-3 text-accent text-xs">
                      {t('signals.rank')}
                    </th>
                    <th className="text-left py-2 px-3 text-accent text-xs">
                      {t('charts.underlying')}
                    </th>
                    <th className="text-right py-2 px-3 text-accent text-xs">
                      {t('signals.signalCountShort')}
                    </th>
                    <th className="text-right py-2 px-3 text-accent text-xs">
                      {t('signals.avgConfidence')}
                    </th>
                    <th className="text-right py-2 px-3 text-accent text-xs">
                      {t('charts.totalVolume')}
                    </th>
                    <th className="text-right py-2 px-3 text-accent text-xs">
                      {t('signals.totalOI')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {symbolRanking.slice(0, 10).map((r, i) => (
                    <tr
                      key={r.symbol}
                      className="border-b border-border-secondary hover:bg-bg-hover"
                    >
                      <td className="py-2 px-3 text-accent font-bold">
                        #{i + 1}
                      </td>
                      <td className="py-2 px-3 text-white font-semibold">
                        {r.symbol}
                      </td>
                      <td className="py-2 px-3 text-right text-text-primary">
                        {r.count}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <span
                          className={
                            r.avgConf > 0.6 ? 'text-call' : 'text-warning'
                          }
                        >
                          {(r.avgConf * 100).toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right text-text-secondary">
                        {r.totalVol.toLocaleString(undefined, {
                          maximumFractionDigits: 0,
                        })}
                      </td>
                      <td className="py-2 px-3 text-right text-text-secondary">
                        {r.totalOI.toLocaleString(undefined, {
                          maximumFractionDigits: 0,
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Row 8: Signal Detail Table ──────────────────────────────── */}
        <div>
          <h2 className="text-lg font-semibold text-white mb-3">{t('signals.signalDetail')}</h2>
          <DataTable data={signals} columns={columns} pageSize={20} />
        </div>

        {isLoading && (
          <div className="text-center py-8">
            <div className="w-8 h-8 border-2 border-primary border-t-accent rounded-full animate-spin mx-auto" />
          </div>
        )}
      </div>
    </AppLayout>
  )
}
