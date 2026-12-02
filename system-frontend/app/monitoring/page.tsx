'use client'

import { useState, useMemo } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import MarketDataQualityStrip from '@/components/layout/MarketDataQualityStrip'
import EquityDataMonitoring from '@/components/equity/EquityDataMonitoring'
import { PageMetaStrip, PageSectionHeader } from '@/components/layout/PageMetaStrip'
import MetricCard from '@/components/ui/MetricCard'
import DataTable from '@/components/ui/DataTable'
import Tabs from '@/components/ui/Tabs'
import PlotlyChart from '@/components/charts/PlotlyChart'
import { PermissionNotice } from '@/components/ui/PermissionNotice'
import {
  CHART_COLORS,
  YAXIS2_DEFAULTS,
  hLine,
  vLine,
  chartAnnotation,
  ACTIVITY_COLORSCALE,
} from '@/components/charts/ChartTheme'
import { useOptionData, useOptionStatistics } from '@/lib/hooks/useOptionData'
import { useEquityOptionAnalysis } from '@/lib/market-data-api'
import { adaptEquityOptionAnalysis } from '@/lib/market-adapters'
import { normalizeExchangeDisplay } from '@/lib/utils/exchangeNormalization'
import { type ColumnDef } from '@tanstack/react-table'
import type { OptionRecord } from '@/lib/types'
import { Activity, Database, AlertTriangle, BarChart3, RefreshCw, Download, Eye } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'
import { useAuth } from '@/lib/auth'
import { useMarketFilters } from '@/lib/market-filters'

// ─── Constants ────────────────────────────────────────────────────────────────

const EXCHANGES = ['OKX', 'Deribit', 'Binance']
const UNDERLYINGS = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOT', 'LINK']
const ANOMALY_THRESHOLD = 3
const HIGH_ANOMALY_THRESHOLD = 5

// ─── Formatters ───────────────────────────────────────────────────────────────

const fmtK = (v: number) => {
  if (v >= 1e9) return `${(v / 1e9).toFixed(2)}B`
  if (v >= 1e6) return `${(v / 1e6).toFixed(2)}M`
  if (v >= 1e3) return `${(v / 1e3).toFixed(1)}K`
  return v.toLocaleString(undefined, { maximumFractionDigits: 2 })
}

const fmtPct = (v: number, d = 1) => `${v.toFixed(d)}%`

function anomalyBehaviorLabel(row: OptionRecord) {
  const mid = row.bid > 0 && row.ask > 0 ? (row.bid + row.ask) / 2 : row.mark_price || row.price || 0
  const spreadPct = mid > 0 && row.ask > row.bid ? (row.ask - row.bid) / mid : 0
  const strikeDistance = row.underlying_price > 0
    ? Math.abs(row.strike_price - row.underlying_price) / row.underlying_price
    : 1
  const absDelta = Math.abs(Number(row.delta || 0))
  const dte = Number(row.days_to_expiry || 0)
  if (spreadPct > 0.35 || Number(row.volume_ratio || 0) < ANOMALY_THRESHOLD) return 'liquidity_noise'
  if (strikeDistance < 0.015 && dte <= 7 && row.volume_ratio >= HIGH_ANOMALY_THRESHOLD) return 'roll_or_position_transfer'
  if (row.option_type === 'call' && absDelta <= 0.35 && dte <= 21) return 'speculative_call_sweep'
  if (row.option_type === 'put' && absDelta <= 0.45 && dte <= 30) return 'speculative_put_sweep'
  if (row.option_type === 'put' && (absDelta > 0.25 || dte > 30)) return 'hedge_demand'
  if (row.option_type === 'call' && dte > 21) return 'covered_call_or_yield'
  return row.option_type === 'put' ? 'hedge_demand' : 'liquidity_noise'
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function MonitoringPage() {
  const { market } = useMarketFilters()
  return market === 'us_equity' ? <EquityDataMonitoring /> : <CryptoMonitoringPage />
}

function CryptoMonitoringPage() {
  const { t } = useTranslation()
  const { canAccess } = useAuth()
  const marketFilters = useMarketFilters()
  const { market, underlying, expiry } = marketFilters
  const canViewAdvancedOptions = canAccess('net_position_advanced')

  const [selectedExchanges, setSelectedExchanges] = useState<string[]>(EXCHANGES)
  const [selectedUnderlyings, setSelectedUnderlyings] = useState<string[]>(['BTC', 'ETH'])
  const [days, setDays] = useState(3)

  const cryptoOptions = useOptionData(days, canViewAdvancedOptions, market)
  const equityOptions = useEquityOptionAnalysis(underlying, canViewAdvancedOptions && market === 'us_equity')
  const { data: stats } = useOptionStatistics(true, market, underlying)
  const equityChain = useMemo(() => adaptEquityOptionAnalysis(equityOptions.data), [equityOptions.data])
  const isLoading = market === 'us_equity' ? equityOptions.isLoading : cryptoOptions.isLoading
  const refetch = market === 'us_equity' ? equityOptions.refetch : cryptoOptions.refetch

  const restrictedNotice = !canViewAdvancedOptions ? (
    <PermissionNotice
      title={t('config.proRequired')}
      description={t('config.contactUpgrade')}
    />
  ) : null

  // ── Table Columns ────────────────────────────────────────────────────────

  const columns: ColumnDef<OptionRecord, any>[] = useMemo(() => [
    { accessorKey: 'underlying', header: t('monitoring.colUnderlying') },
    { accessorKey: 'exchange', header: t('monitoring.colExchange') },
    {
      accessorKey: 'option_type',
      header: t('monitoring.colType'),
      cell: ({ getValue }) => (
        <span className={getValue() === 'call' ? 'text-call font-medium' : 'text-put font-medium'}>
          {getValue()?.toUpperCase()}
        </span>
      ),
    },
    {
      accessorKey: 'strike_price',
      header: t('monitoring.colStrike'),
      cell: ({ getValue }) => Number(getValue()).toLocaleString(),
    },
    {
      accessorKey: 'volume',
      header: t('monitoring.colVolume'),
      cell: ({ getValue }) => fmtK(Number(getValue())),
    },
    {
      accessorKey: 'open_interest',
      header: t('monitoring.colOI'),
      cell: ({ getValue }) => fmtK(Number(getValue())),
    },
    {
      accessorKey: 'implied_volatility',
      header: 'IV',
      cell: ({ getValue }) => (getValue() ? `${(Number(getValue()) * 100).toFixed(1)}%` : '-'),
    },
    {
      accessorKey: 'volume_ratio',
      header: t('monitoring.colAnomalyRatio'),
      cell: ({ getValue }) => {
        const v = Number(getValue())
        return (
          <span className={v >= HIGH_ANOMALY_THRESHOLD ? 'text-put font-bold' : v >= ANOMALY_THRESHOLD ? 'text-warning' : ''}>
            {v.toFixed(1)}x
          </span>
        )
      },
    },
    {
      accessorKey: 'anomaly_score',
      header: t('monitoring.colAnomalyScore'),
      cell: ({ getValue }) => {
        const v = Number(getValue() ?? 0)
        return (
          <span className={v >= 0.7 ? 'text-put font-bold' : v >= 0.4 ? 'text-warning' : 'text-text-muted'}>
            {v.toFixed(2)}
          </span>
        )
      },
    },
    {
      accessorKey: 'is_anomaly',
      header: t('monitoring.colAnomaly'),
        cell: ({ getValue }) =>
        getValue() ? (
          <span className="text-put font-bold">⚠ {t('common.yes')}</span>
        ) : (
          <span className="text-text-muted">-</span>
        ),
    },
  ], [t])

  // ── Derived Data ──────────────────────────────────────────────────────────

  // Normalize raw data: backend stores exchange in various casings (okx/deribit/binance/Binance etc.),
  // underlying may also be lowercase. Normalize once so all downstream filtering/charts work.
  // Uses robust substring matching via normalizeExchangeDisplay to handle all variants.
  const normalizedData = useMemo(() => {
    const source = market === 'us_equity' ? equityChain.records : cryptoOptions.data?.data || []
    if (!source.length) return []
    return source.map((r) => ({
      ...r,
      exchange: normalizeExchangeDisplay(r.exchange),
      underlying: r.underlying?.toUpperCase() ?? r.underlying,
    }))
  }, [cryptoOptions.data, equityChain.records, market])

  const expiryOptions = useMemo(
    () => Array.from(new Set(normalizedData.map((row) => row.expiry_date).filter(Boolean) as string[])).sort(),
    [normalizedData],
  )

  const filteredData = useMemo(() => {
    if (normalizedData.length === 0) return []
    const activeUnderlyings = market === 'us_equity' ? [underlying] : selectedUnderlyings
    return normalizedData.filter(
      (r) => (market === 'us_equity' || selectedExchanges.includes(r.exchange))
        && activeUnderlyings.includes(r.underlying)
        && (expiry === 'all' || r.expiry_date === expiry)
    )
  }, [expiry, market, normalizedData, selectedExchanges, selectedUnderlyings, underlying])

  const anomalyData = useMemo(() => filteredData.filter((r) => r.is_anomaly), [filteredData])

  // ── 1. Anomaly Scatter (bubble by volume, color by anomaly_score) ─────────

  const anomalyScatterChart = useMemo(() => {
    if (anomalyData.length === 0) return { data: [], layout: {} }

    const maxVol = Math.max(...anomalyData.map((r) => r.volume), 1)
    const minSize = 6
    const maxSize = 40
    const maxScore = Math.max(...anomalyData.map((r) => r.anomaly_score ?? 0), 1)
    const callAnomalies = anomalyData.filter((r) => r.option_type === 'call')
    const putAnomalies = anomalyData.filter((r) => r.option_type === 'put')

    // Compute weighted average underlying_price for reference line
    const avgUnderlyingPrice =
      anomalyData.reduce((s, r) => s + r.underlying_price * r.volume, 0) /
      Math.max(anomalyData.reduce((s, r) => s + r.volume, 0), 1)

    const makeAnomalyTrace = (
      records: OptionRecord[],
      name: string,
      colorScale: [number, string][],
      showScale: boolean
    ) => ({
        type: 'scatter',
        mode: 'markers',
        x: records.map((r) => r.strike_price),
        y: records.map((r) => r.volume_ratio),
        customdata: records.map((r) => [
          r.underlying,
          r.exchange,
          r.option_type.toUpperCase(),
          r.volume,
          r.anomaly_score?.toFixed(3) ?? 'N/A',
          r.implied_volatility ? (r.implied_volatility * 100).toFixed(1) + '%' : 'N/A',
          r.underlying_price,
        ]),
        hovertemplate:
          '<b>%{customdata[0]} %{customdata[2]}</b> · %{customdata[1]}<br>' +
          'Strike: $%{x:,.0f}<br>' +
          'Volume Ratio: %{y:.1f}x<br>' +
          'Volume: %{customdata[3]:,.0f}<br>' +
          'Anomaly Score: %{customdata[4]}<br>' +
          'IV: %{customdata[5]}<br>' +
          'Underlying: $%{customdata[6]:,.0f}<extra></extra>',
        marker: {
          size: records.map((r) => minSize + ((r.volume / maxVol) * (maxSize - minSize))),
          color: records.map((r) => (r.anomaly_score ?? 0) / maxScore),
          colorscale: colorScale,
          cmin: 0,
          cmax: 1,
          showscale: showScale,
          colorbar: {
            title: { text: 'Score', font: { size: 10, color: CHART_COLORS.textMuted } },
            tickfont: { size: 9, color: CHART_COLORS.textMuted },
            len: 0.6,
            thickness: 12,
          },
          line: { width: 0.5, color: 'rgba(255,255,255,0.15)' },
          opacity: 0.85,
        },
        name,
      })

    const data: any[] = []
    if (callAnomalies.length > 0) {
      data.push(
        makeAnomalyTrace(
          callAnomalies,
          'Call Anomalies',
          [
            [0.0, 'rgba(46,125,50,0.35)'],
            [0.45, 'rgba(0,204,68,0.7)'],
            [1.0, CHART_COLORS.call],
          ],
          false
        )
      )
    }
    if (putAnomalies.length > 0) {
      data.push(
        makeAnomalyTrace(
          putAnomalies,
          'Put Anomalies',
          [
            [0.0, 'rgba(183,28,28,0.28)'],
            [0.45, 'rgba(255,82,82,0.72)'],
            [1.0, CHART_COLORS.put],
          ],
          false
        )
      )
    }

    const shapes: any[] = [
      hLine(ANOMALY_THRESHOLD, CHART_COLORS.warning, 'dot', 1),
      hLine(HIGH_ANOMALY_THRESHOLD, CHART_COLORS.put, 'dash', 1.5),
    ]
    const annotations: any[] = [
      chartAnnotation(t('monitoring.alertThreshold', { threshold: ANOMALY_THRESHOLD }), 1, ANOMALY_THRESHOLD, {
        xref: 'paper' as any,
        xanchor: 'right' as any,
        font: { size: 9, color: CHART_COLORS.warning },
      }),
      chartAnnotation(t('monitoring.criticalThreshold', { threshold: HIGH_ANOMALY_THRESHOLD }), 1, HIGH_ANOMALY_THRESHOLD, {
        xref: 'paper' as any,
        xanchor: 'right' as any,
        font: { size: 9, color: CHART_COLORS.put },
      }),
    ]

    if (avgUnderlyingPrice > 0) {
      shapes.push(vLine(avgUnderlyingPrice, CHART_COLORS.currentPrice, 'dashdot', 1.5))
      annotations.push(
        chartAnnotation(t('monitoring.avgUnderlying', { value: fmtK(avgUnderlyingPrice) }), avgUnderlyingPrice, 1, {
          yref: 'paper' as any,
          yanchor: 'bottom' as any,
          font: { size: 9, color: CHART_COLORS.currentPrice },
        })
      )
    }

    return {
      data,
      layout: {
        xaxis: { title: { text: t('charts.strikePrice') } },
        yaxis: { title: { text: t('charts.volumeRatio') } },
        height: 480,
        shapes,
        annotations,
        hovermode: 'closest' as const,
      },
    }
  }, [anomalyData, t])

  const anomalyBehaviorRadar = useMemo(() => {
    if (anomalyData.length === 0) return { rows: [], chart: { data: [], layout: {} } }
    const buckets: Record<string, { count: number; volume: number; score: number }> = {}
    anomalyData.forEach((row) => {
      const label = anomalyBehaviorLabel(row)
      if (!buckets[label]) buckets[label] = { count: 0, volume: 0, score: 0 }
      buckets[label].count += 1
      buckets[label].volume += Number(row.volume || 0)
      buckets[label].score += Number(row.anomaly_score || 0)
    })
    const labels = [
      'speculative_call_sweep',
      'speculative_put_sweep',
      'hedge_demand',
      'covered_call_or_yield',
      'roll_or_position_transfer',
      'liquidity_noise',
    ]
    const rows = labels.map((label) => {
      const bucket = buckets[label] || { count: 0, volume: 0, score: 0 }
      return {
        label,
        count: bucket.count,
        volume: bucket.volume,
        avgScore: bucket.count > 0 ? bucket.score / bucket.count : 0,
      }
    })
    const maxCount = Math.max(...rows.map((row) => row.count), 1)
    const theta = rows.map((row) => t(`monitoring.behavior.${row.label}`))
    const r = rows.map((row) => Math.round((row.count / maxCount) * 100))
    return {
      rows,
      chart: {
        data: [{
          type: 'scatterpolar' as const,
          mode: 'lines+markers' as const,
          r: [...r, r[0]],
          theta: [...theta, theta[0]],
          fill: 'toself' as const,
          name: t('monitoring.anomalyBehaviorRadar'),
          line: { color: CHART_COLORS.accent, width: 2 },
          marker: { color: CHART_COLORS.accent, size: 7 },
          hovertemplate: '%{theta}<br>Index: %{r}<extra></extra>',
        }],
        layout: {
          height: 360,
          polar: {
            radialaxis: { visible: true, range: [0, 100], tickfont: { color: CHART_COLORS.textMuted } },
            angularaxis: { tickfont: { color: CHART_COLORS.textMuted, size: 10 } },
          },
          showlegend: false,
        },
      },
    }
  }, [anomalyData, t])

  // ── 2. Activity Heatmap (Exchange × Hour) ─────────────────────────────────

  const activityHeatmapChart = useMemo(() => {
    if (filteredData.length === 0) return { data: [], layout: {} }

    const exchanges = Array.from(new Set(filteredData.map((r) => r.exchange))).sort()
    const hours = Array.from({ length: 24 }, (_, i) => i)

    const matrix = exchanges.map((ex) => {
      return hours.map((h) => {
        return filteredData.filter((r) => {
          if (r.exchange !== ex) return false
          const ts = r.timestamp || r.last_trade_time
          if (!ts) return false
          const hour = new Date(ts).getUTCHours()
          return hour === h
        }).length
      })
    })

    const data: any[] = [
      {
        type: 'heatmap',
        z: matrix,
        x: hours.map((h) => `${h.toString().padStart(2, '0')}:00`),
        y: exchanges,
        colorscale: ACTIVITY_COLORSCALE,
        hovertemplate:
          '<b>%{y}</b> · %{x} UTC<br>' +
          `${t('monitoring.activityRecords')}<extra></extra>`,
        colorbar: {
          title: { text: 'Records', font: { size: 10, color: CHART_COLORS.textMuted } },
          tickfont: { size: 9, color: CHART_COLORS.textMuted },
          len: 0.8,
          thickness: 12,
        },
      },
    ]

    return {
      data,
      layout: {
        xaxis: { title: { text: t('charts.hourUTC') }, dtick: 1 },
        yaxis: { title: { text: t('charts.exchange') } },
        height: 300,
      },
    }
  }, [filteredData, t])

  // ── 3. Volume Distribution (Call vs Put Histogram + Box Plot) ─────────────

  const volumeDistributionChart = useMemo(() => {
    if (filteredData.length === 0) return { data: [], layout: {} }

    const callVolumes = filteredData.filter((r) => r.option_type === 'call' && r.volume > 0).map((r) => r.volume)
    const putVolumes = filteredData.filter((r) => r.option_type === 'put' && r.volume > 0).map((r) => r.volume)

    if (callVolumes.length === 0 && putVolumes.length === 0) return { data: [], layout: {} }

    const data: any[] = [
      {
        type: 'histogram',
        x: callVolumes,
        name: 'Call Volume',
        marker: { color: CHART_COLORS.call, opacity: 0.65 },
        nbinsx: 50,
        hovertemplate: 'Call Volume<br>Range: %{x}<br>Count: %{y}<extra></extra>',
        xaxis: 'x',
        yaxis: 'y',
      },
      {
        type: 'histogram',
        x: putVolumes,
        name: 'Put Volume',
        marker: { color: CHART_COLORS.put, opacity: 0.65 },
        nbinsx: 50,
        hovertemplate: 'Put Volume<br>Range: %{x}<br>Count: %{y}<extra></extra>',
        xaxis: 'x',
        yaxis: 'y',
      },
      {
        type: 'box',
        x: callVolumes,
        name: 'Call',
        marker: { color: CHART_COLORS.call },
        line: { color: CHART_COLORS.call },
        boxpoints: false,
        xaxis: 'x',
        yaxis: 'y2',
      },
      {
        type: 'box',
        x: putVolumes,
        name: 'Put',
        marker: { color: CHART_COLORS.put },
        line: { color: CHART_COLORS.put },
        boxpoints: false,
        xaxis: 'x',
        yaxis: 'y2',
      },
    ]

    return {
      data,
      layout: {
        xaxis: { title: { text: t('charts.volume') } },
        yaxis: { title: { text: t('charts.count') }, domain: [0, 0.75] },
        yaxis2: {
          domain: [0.8, 1],
          showticklabels: false,
          showgrid: false,
        },
        barmode: 'overlay' as const,
        height: 420,
        hovermode: 'closest' as const,
      },
    }
  }, [filteredData, t])

  // ── 4. Strike vs IV Scatter ───────────────────────────────────────────────

  const strikeIVChart = useMemo(() => {
    if (filteredData.length === 0) return { data: [], layout: {} }

    const withIV = filteredData.filter((r) => r.implied_volatility > 0)
    const sample = withIV.slice(0, 800)
    if (sample.length === 0) return { data: [], layout: {} }

    const calls = sample.filter((r) => r.option_type === 'call')
    const puts = sample.filter((r) => r.option_type === 'put')

    const makeTrace = (records: OptionRecord[], name: string, color: string) => ({
      type: 'scatter' as const,
      mode: 'markers' as const,
      name,
      x: records.map((r) => r.strike_price),
      y: records.map((r) => r.implied_volatility * 100),
      customdata: records.map((r) => [
        r.underlying,
        r.exchange,
        fmtK(r.volume),
        fmtK(r.open_interest),
        r.days_to_expiry,
        r.underlying_price,
      ]),
      hovertemplate:
        `<b>${name}</b> · %{customdata[0]} · %{customdata[1]}<br>` +
        'Strike: $%{x:,.0f}<br>' +
        'IV: %{y:.1f}%<br>' +
        'Volume: %{customdata[2]}<br>' +
        'OI: %{customdata[3]}<br>' +
        'DTE: %{customdata[4]}d<br>' +
        'Underlying: $%{customdata[5]:,.0f}<extra></extra>',
      marker: {
        color,
        size: records.map((r) => Math.max(4, Math.min(Math.sqrt(r.volume) * 0.8, 18))),
        opacity: 0.6,
        line: { width: 0.3, color: 'rgba(255,255,255,0.2)' },
      },
    })

    const data: any[] = []
    if (calls.length > 0) data.push(makeTrace(calls, 'Call', CHART_COLORS.call))
    if (puts.length > 0) data.push(makeTrace(puts, 'Put', CHART_COLORS.put))

    // Average underlying price reference
    const avgUP = sample.reduce((s, r) => s + r.underlying_price, 0) / sample.length
    const shapes: any[] = []
    const annotations: any[] = []
    if (avgUP > 0) {
      shapes.push(vLine(avgUP, CHART_COLORS.currentPrice, 'dashdot', 1.5))
      annotations.push(
        chartAnnotation(`ATM ≈ $${fmtK(avgUP)}`, avgUP, 1, {
          yref: 'paper' as any,
          yanchor: 'bottom' as any,
          font: { size: 9, color: CHART_COLORS.currentPrice },
        })
      )
    }

    return {
      data,
      layout: {
        xaxis: { title: { text: t('charts.strikePrice') } },
        yaxis: { title: { text: t('charts.iv') } },
        height: 480,
        hovermode: 'closest' as const,
        shapes,
        annotations,
      },
    }
  }, [filteredData, t])

  // ── 5. Exchange Volume Bar with Percentage Labels ─────────────────────────

  const exchangeVolumeBarChart = useMemo(() => {
    if (filteredData.length === 0) return { data: [], layout: {} }

    const byExchange: Record<string, number> = {}
    filteredData.forEach((r) => {
      byExchange[r.exchange] = (byExchange[r.exchange] || 0) + r.volume
    })
    const totalVol = Object.values(byExchange).reduce((a, b) => a + b, 0)
    const exchanges = Object.keys(byExchange).sort((a, b) => byExchange[b] - byExchange[a])
    const volumes = exchanges.map((e) => byExchange[e])
    const pcts = volumes.map((v) => (totalVol > 0 ? (v / totalVol) * 100 : 0))

    const data: any[] = [
      {
        type: 'bar',
        x: exchanges,
        y: volumes,
        text: pcts.map((p) => fmtPct(p)),
        textposition: 'outside',
        textfont: { color: CHART_COLORS.accent, size: 12, family: 'Inter, sans-serif' },
        customdata: exchanges.map((e, i) => [fmtK(volumes[i]), fmtPct(pcts[i])]),
        hovertemplate:
          '<b>%{x}</b><br>' +
          'Volume: %{customdata[0]}<br>' +
          'Share: %{customdata[1]}<extra></extra>',
        marker: {
          color: exchanges.map((_, i) => CHART_COLORS.series[i % CHART_COLORS.series.length]),
          line: { width: 1, color: 'rgba(255,255,255,0.1)' },
        },
      },
    ]

    return {
      data,
      layout: {
        xaxis: { title: { text: t('charts.exchange') } },
        yaxis: { title: { text: t('charts.totalVolume') } },
        height: 380,
      },
    }
  }, [filteredData, t])

  // ── 6. OI vs Volume Bubble Chart (sized by price) ─────────────────────────

  const oiVolumeChart = useMemo(() => {
    if (filteredData.length === 0) return { data: [], layout: {} }

    const sample = filteredData.filter((r) => r.volume > 0 && r.open_interest > 0).slice(0, 600)
    if (sample.length === 0) return { data: [], layout: {} }

    const maxPrice = Math.max(...sample.map((r) => r.price), 1)
    const calls = sample.filter((r) => r.option_type === 'call')
    const puts = sample.filter((r) => r.option_type === 'put')

    const makeTrace = (records: OptionRecord[], name: string, color: string) => ({
      type: 'scatter' as const,
      mode: 'markers' as const,
      name,
      x: records.map((r) => r.volume),
      y: records.map((r) => r.open_interest),
      customdata: records.map((r) => [
        r.underlying,
        r.exchange,
        r.strike_price,
        (r.price ?? 0).toFixed(4),
        r.implied_volatility ? (r.implied_volatility * 100).toFixed(1) : 'N/A',
      ]),
      hovertemplate:
        `<b>${name}</b> · %{customdata[0]} · %{customdata[1]}<br>` +
        'Strike: $%{customdata[2]:,.0f}<br>' +
        'Volume: %{x:,.0f}<br>' +
        'Open Interest: %{y:,.0f}<br>' +
        'Price: $%{customdata[3]}<br>' +
        'IV: %{customdata[4]}%<extra></extra>',
      marker: {
        color,
        size: records.map((r) => Math.max(5, Math.min((r.price / maxPrice) * 35, 35))),
        opacity: 0.55,
        line: { width: 0.5, color: 'rgba(255,255,255,0.15)' },
      },
    })

    const data: any[] = []
    if (calls.length > 0) data.push(makeTrace(calls, 'Call', CHART_COLORS.call))
    if (puts.length > 0) data.push(makeTrace(puts, 'Put', CHART_COLORS.put))

    return {
      data,
      layout: {
        xaxis: { title: { text: t('charts.volume') }, type: 'log' as const },
        yaxis: { title: { text: t('charts.openInterest') }, type: 'log' as const },
        height: 460,
        hovermode: 'closest' as const,
      },
    }
  }, [filteredData, t])

  // ── 7. Volume Heatmap (Exchange × Option Type) ────────────────────────────

  const volumeHeatmapChart = useMemo(() => {
    if (filteredData.length === 0) return { data: [], layout: {} }

    const exchanges = Array.from(new Set(filteredData.map((r) => r.exchange))).sort()
    const underlyings = Array.from(new Set(filteredData.map((r) => r.underlying))).sort()

    // Matrix: exchange × underlying, values = total volume
    const matrix = exchanges.map((ex) =>
      underlyings.map((u) =>
        filteredData
          .filter((r) => r.exchange === ex && r.underlying === u)
          .reduce((s, r) => s + r.volume, 0)
      )
    )

    const textMatrix = matrix.map((row) => row.map((v) => fmtK(v)))

    const data: any[] = [
      {
        type: 'heatmap',
        z: matrix,
        x: underlyings,
        y: exchanges,
        text: textMatrix,
        texttemplate: '%{text}',
        textfont: { size: 10, color: '#fff' },
        colorscale: ACTIVITY_COLORSCALE,
        hovertemplate:
          '<b>%{y} · %{x}</b><br>' +
          'Volume: %{z:,.0f}<extra></extra>',
        colorbar: {
          title: { text: 'Volume', font: { size: 10, color: CHART_COLORS.textMuted } },
          tickfont: { size: 9, color: CHART_COLORS.textMuted },
          len: 0.8,
          thickness: 12,
        },
      },
    ]

    return {
      data,
      layout: {
        xaxis: { title: { text: t('charts.underlying') } },
        yaxis: { title: { text: t('charts.exchange') } },
        height: 300,
      },
    }
  }, [filteredData, t])

  // ── Volume by Underlying (Grouped Bar) ────────────────────────────────────

  const volumeByUnderlyingChart = useMemo(() => {
    if (filteredData.length === 0) return []
    const grouped: Record<string, Record<string, number>> = {}
    filteredData.forEach((r) => {
      if (!grouped[r.underlying]) grouped[r.underlying] = {}
      grouped[r.underlying][r.exchange] = (grouped[r.underlying][r.exchange] || 0) + r.volume
    })
    const underlyings = Object.keys(grouped).sort()
    const exchanges = Array.from(new Set(filteredData.map((r) => r.exchange))).sort()
    return exchanges.map((ex, i) => ({
      type: 'bar' as const,
      name: ex,
      x: underlyings,
      y: underlyings.map((u) => grouped[u]?.[ex] || 0),
      customdata: underlyings.map((u) => [fmtK(grouped[u]?.[ex] || 0)]),
      hovertemplate: `<b>${ex}</b> · %{x}<br>Volume: %{customdata[0]}<extra></extra>`,
      marker: { color: CHART_COLORS.series[i % CHART_COLORS.series.length] },
    }))
  }, [filteredData])

  // ── OI by Underlying (Call vs Put stacked) ────────────────────────────────

  const oiByUnderlyingChart = useMemo(() => {
    if (filteredData.length === 0) return []
    const callOI: Record<string, number> = {}
    const putOI: Record<string, number> = {}
    filteredData.forEach((r) => {
      if (r.option_type === 'call') callOI[r.underlying] = (callOI[r.underlying] || 0) + r.open_interest
      else putOI[r.underlying] = (putOI[r.underlying] || 0) + r.open_interest
    })
    const underlyings = Array.from(new Set([...Object.keys(callOI), ...Object.keys(putOI)])).sort()
    return [
      {
        type: 'bar' as const,
        name: 'Call OI',
        x: underlyings,
        y: underlyings.map((u) => callOI[u] || 0),
        customdata: underlyings.map((u) => [fmtK(callOI[u] || 0)]),
        hovertemplate: '<b>Call OI</b> · %{x}<br>OI: %{customdata[0]}<extra></extra>',
        marker: { color: CHART_COLORS.call },
      },
      {
        type: 'bar' as const,
        name: 'Put OI',
        x: underlyings,
        y: underlyings.map((u) => putOI[u] || 0),
        customdata: underlyings.map((u) => [fmtK(putOI[u] || 0)]),
        hovertemplate: '<b>Put OI</b> · %{x}<br>OI: %{customdata[0]}<extra></extra>',
        marker: { color: CHART_COLORS.put },
      },
    ]
  }, [filteredData])

  // ── Price Box Plot by Exchange / Type ─────────────────────────────────────

  const priceBoxData = useMemo(() => {
    if (filteredData.length === 0) return []
    const exchanges = Array.from(new Set(filteredData.map((r) => r.exchange))).sort()
    const traces: any[] = []
    exchanges.forEach((ex) => {
      const calls = filteredData.filter((r) => r.exchange === ex && r.option_type === 'call').map((r) => r.price)
      const puts = filteredData.filter((r) => r.exchange === ex && r.option_type === 'put').map((r) => r.price)
      if (calls.length > 0)
        traces.push({
          type: 'box' as const,
          name: `${ex} Call`,
          y: calls,
          marker: { color: CHART_COLORS.call },
          boxpoints: false,
          hoverinfo: 'y+name',
        })
      if (puts.length > 0)
        traces.push({
          type: 'box' as const,
          name: `${ex} Put`,
          y: puts,
          marker: { color: CHART_COLORS.put },
          boxpoints: false,
          hoverinfo: 'y+name',
        })
    })
    return traces
  }, [filteredData])

  // ── Exchange Summary Stats ────────────────────────────────────────────────

  const exchangeSummary = useMemo(() => {
    if (filteredData.length === 0) return []
    const map: Record<string, { totalVol: number; avgPrice: number; count: number; maxVol: number; currencies: Set<string>; totalOI: number }> = {}
    filteredData.forEach((r) => {
      if (!map[r.exchange])
        map[r.exchange] = { totalVol: 0, avgPrice: 0, count: 0, maxVol: 0, currencies: new Set(), totalOI: 0 }
      const e = map[r.exchange]
      e.totalVol += r.volume
      e.avgPrice += r.price
      e.count++
      e.maxVol = Math.max(e.maxVol, r.volume)
      e.totalOI += r.open_interest
      e.currencies.add(r.underlying)
    })
    return Object.entries(map).map(([exchange, d]) => ({
      exchange,
      totalVol: d.totalVol,
      avgPrice: d.count > 0 ? d.avgPrice / d.count : 0,
      count: d.count,
      maxVol: d.maxVol,
      currencyCount: d.currencies.size,
      totalOI: d.totalOI,
    }))
  }, [filteredData])

  // ── Market Heat Indicators ────────────────────────────────────────────────

  const heatIndicators = useMemo(() => {
    if (filteredData.length === 0) return { volumeHeat: 0, anomalyHeat: 0, priceVolatility: 0 }
    const volumes = filteredData.map((r) => r.volume)
    const totalVol = volumes.reduce((a, b) => a + b, 0)
    const maxVol = Math.max(...volumes)
    const volumeHeat = maxVol > 0 ? Math.min((totalVol / (maxVol * filteredData.length)) * 100, 100) : 0
    const anomalyRate = filteredData.length > 0 ? (anomalyData.length / filteredData.length) * 100 : 0
    const anomalyHeat = Math.min(anomalyRate * 5, 100)
    const prices = filteredData.map((r) => r.price).filter((p) => p > 0)
    const mean = prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0
    const variance = prices.length > 0 ? prices.reduce((a, b) => a + (b - mean) ** 2, 0) / prices.length : 0
    const cv = mean > 0 ? (Math.sqrt(variance) / mean) * 100 : 0
    const priceVolatility = Math.min(cv, 100)
    return { volumeHeat, anomalyHeat, priceVolatility }
  }, [filteredData, anomalyData])

  // ── Anomaly Score Distribution ────────────────────────────────────────────

  const anomalyScoreDistChart = useMemo(() => {
    if (anomalyData.length === 0) return { data: [], layout: {} }

    const scores = anomalyData.map((r) => r.anomaly_score ?? 0)

    const data: any[] = [
      {
        type: 'histogram',
        x: scores,
        nbinsx: 30,
        marker: {
          color: scores.map((s) => {
            if (s >= 0.7) return CHART_COLORS.put
            if (s >= 0.4) return CHART_COLORS.warning
            return CHART_COLORS.call
          }),
          opacity: 0.8,
        },
        hovertemplate: `${t('monitoring.scoreRange')}: %{x}<br>${t('charts.count')}: %{y}<extra></extra>`,
        name: t('monitoring.anomalyScoreDist'),
      },
    ]

    const shapes: any[] = [
      {
        type: 'line',
        x0: 0.4,
        x1: 0.4,
        xref: 'x',
        y0: 0,
        y1: 1,
        yref: 'paper',
        line: { color: CHART_COLORS.warning, width: 1.5, dash: 'dash' },
      },
      {
        type: 'line',
        x0: 0.7,
        x1: 0.7,
        xref: 'x',
        y0: 0,
        y1: 1,
        yref: 'paper',
        line: { color: CHART_COLORS.put, width: 1.5, dash: 'dash' },
      },
    ]
    const annotations: any[] = [
      chartAnnotation(t('monitoring.warning'), 0.4, 1, {
        yref: 'paper' as any,
        yanchor: 'bottom' as any,
        font: { size: 9, color: CHART_COLORS.warning },
      }),
      chartAnnotation(t('monitoring.critical'), 0.7, 1, {
        yref: 'paper' as any,
        yanchor: 'bottom' as any,
        font: { size: 9, color: CHART_COLORS.put },
      }),
    ]

    return {
      data,
      layout: {
        xaxis: { title: { text: t('charts.anomalyScore') } },
        yaxis: { title: { text: t('charts.count') } },
        height: 320,
        shapes,
        annotations,
      },
    }
  }, [anomalyData, t])

  // ── Tabs ──────────────────────────────────────────────────────────────────

  const TABS = [
    { key: 'anomaly', label: `${t('monitoring.tabAnomaly')} (${anomalyData.length})` },
    { key: 'volume', label: t('monitoring.tabVolume') },
    { key: 'price', label: t('monitoring.tabPrice') },
    { key: 'oi', label: t('monitoring.tabOI') },
    { key: 'exchange', label: t('monitoring.tabExchange') },
    { key: 'data', label: t('monitoring.tabAllData') },
  ]

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <AppLayout>
      <TopBar title={t('monitoring.title')} subtitle={t('monitoring.subtitle')} />

      <div className="p-6 space-y-6 animate-fade-in">
        <PageMetaStrip tag={t('nav.monitoring')} />
        <MarketScopeBar expiryOptions={expiryOptions} />
        <PageSectionHeader icon={<Activity size={14} className="text-accent" />} title={t('monitoring.title')} />
        {restrictedNotice}
        {cryptoOptions.error && market === 'crypto' && (
          <div className="professional-card border border-put/40 p-4 text-sm text-put">
            数据监控接口请求失败：{cryptoOptions.error.message}
          </div>
        )}
        <MarketDataQualityStrip quality={market === 'us_equity' ? equityChain.quality : null} />

        {market === 'crypto' && <>
        {/* ── Filters ──────────────────────────────────────────────────── */}
        <div className="professional-card p-4">
          <div className="flex flex-wrap gap-4 items-center">
            <div>
              <label className="text-xs text-text-secondary block mb-1">{t('monitoring.exchange')}</label>
              <div className="flex gap-2">
                {EXCHANGES.map((ex) => (
                  <button
                    key={ex}
                    onClick={() =>
                      setSelectedExchanges((prev) =>
                        prev.includes(ex) ? prev.filter((e) => e !== ex) : [...prev, ex]
                      )
                    }
                    className={`px-3 py-1 text-xs rounded-lg border transition-all ${
                      selectedExchanges.includes(ex)
                        ? 'bg-primary text-white border-primary-light'
                        : 'bg-transparent text-text-muted border-border-primary hover:border-primary'
                    }`}
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs text-text-secondary block mb-1">{t('monitoring.underlying')}</label>
              <div className="flex gap-1 flex-wrap">
                {UNDERLYINGS.map((u) => (
                  <button
                    key={u}
                    onClick={() =>
                      setSelectedUnderlyings((prev) =>
                        prev.includes(u) ? prev.filter((x) => x !== u) : [...prev, u]
                      )
                    }
                    className={`px-2 py-1 text-xs rounded border transition-all ${
                      selectedUnderlyings.includes(u)
                        ? 'bg-accent text-black border-accent font-semibold'
                        : 'bg-transparent text-text-muted border-border-primary hover:border-accent'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs text-text-secondary block mb-1">{t('monitoring.dataRange')}</label>
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="input-field text-sm py-1"
              >
                <option value={1}>{t('common.nDays', { n: 1 })}</option>
                <option value={3}>{t('common.nDays', { n: 3 })}</option>
                <option value={7}>{t('common.nDays', { n: 7 })}</option>
              </select>
            </div>
          </div>
        </div>

        </>}

        {/* ── Quick Actions ────────────────────────────────────────────── */}
        <div className="flex flex-wrap gap-3">
          <button onClick={() => refetch()} className="btn-primary flex items-center gap-2 text-sm">
            <RefreshCw size={14} /> {t('common.refresh')}
          </button>
          <button
            onClick={() => {
              const blob = new Blob([JSON.stringify(filteredData, null, 2)], { type: 'application/json' })
              const url = URL.createObjectURL(blob)
              const a = document.createElement('a')
              a.href = url
              a.download = `monitoring_data_${new Date().toISOString().slice(0, 10)}.json`
              a.click()
              URL.revokeObjectURL(url)
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[rgba(27,62,27,0.5)] text-text-primary border border-border-primary hover:border-accent transition-colors text-sm"
          >
            <Download size={14} /> {t('common.export')}
          </button>
        </div>

        {/* ── Status Bar ───────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <MetricCard label={t('monitoring.dataTotal')} value={filteredData.length.toLocaleString()} icon={<Database size={18} />} />
          <MetricCard
            label={t('monitoring.anomalyCount')}
            value={anomalyData.length.toLocaleString()}
            deltaType={anomalyData.length > 50 ? 'negative' : 'neutral'}
            icon={<AlertTriangle size={18} />}
          />
          <MetricCard label={t('monitoring.exchangeCount')} value={selectedExchanges.length} icon={<Activity size={18} />} />
          <MetricCard label={t('monitoring.underlyingCount')} value={selectedUnderlyings.length} icon={<Eye size={18} />} />
        </div>

        {/* ── Market Heat Indicators ───────────────────────────────────── */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: t('monitoring.volumeHeat'), value: heatIndicators.volumeHeat },
            { label: t('monitoring.anomalyActivity'), value: heatIndicators.anomalyHeat },
            { label: t('monitoring.priceVolatility'), value: heatIndicators.priceVolatility },
          ].map(({ label, value }) => (
            <div key={label} className="professional-card p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-text-secondary">{label}</span>
                <span className="text-xs font-mono text-white">{value.toFixed(0)}%</span>
              </div>
              <div className="w-full bg-[rgba(27,62,27,0.3)] rounded-full h-3">
                <div
                  className="h-3 rounded-full transition-all duration-500"
                  style={{
                    width: `${value}%`,
                    backgroundColor:
                      value > 70 ? CHART_COLORS.put : value > 40 ? CHART_COLORS.accent : CHART_COLORS.call,
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* ── Anomaly Alert ────────────────────────────────────────────── */}
        {anomalyData.length > 20 && (
          <div className="p-5 rounded-xl border-2 border-[rgba(255,7,58,0.4)] bg-gradient-to-r from-[rgba(255,7,58,0.1)] to-[rgba(255,7,58,0.05)]">
            <div className="flex items-center gap-3">
              <AlertTriangle size={28} className="text-put" />
              <div>
                <p className="text-lg font-bold text-put">{anomalyData.length} {t('monitoring.highRiskAnomaly')}</p>
                <p className="text-xs text-text-muted">{t('monitoring.anomalyAlertDesc')}</p>
              </div>
            </div>
          </div>
        )}

        {/* ── Loading State ────────────────────────────────────────────── */}
        {isLoading && (
          <div className="professional-card p-8 text-center">
            <div className="w-8 h-8 border-2 border-primary border-t-accent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-text-muted text-sm">{t('monitoring.dataLoading')}</p>
          </div>
        )}

        {/* ── Empty Data State ──────────────────────────────────────────── */}
        {!isLoading && filteredData.length === 0 && (
          <div className="professional-card p-8 text-center">
            <AlertTriangle size={48} className="mx-auto mb-4 text-warning opacity-60" />
            <h3 className="text-lg font-semibold text-white mb-2">{t('monitoring.noDataTitle')}</h3>
            <p className="text-text-muted text-sm mb-4">
              {t('monitoring.noDataDesc')}
            </p>
            <ul className="text-left text-text-muted text-sm space-y-1 max-w-md mx-auto mb-4">
              <li>• {t('monitoring.noDataHint1')}</li>
              <li>• {t('monitoring.noDataHint2')}</li>
              <li>• {t('monitoring.noDataHint3')}</li>
              <li>• {t('monitoring.noDataHint4')}</li>
            </ul>
            <div className="text-xs text-text-secondary mt-4">
              <p>{t('monitoring.rawDataCount')}: {normalizedData.length} {t('common.records')}</p>
              <p>{t('monitoring.filteredDataCount')}: {filteredData.length} {t('common.records')}</p>
            </div>
          </div>
        )}

        {/* ── Tabs ─────────────────────────────────────────────────────── */}
        {!isLoading && filteredData.length > 0 && (
          <Tabs tabs={TABS}>
            {(active) => {
              // ══════════════════════════════════════════════════════════════
              // TAB: Anomaly Monitoring
              // ══════════════════════════════════════════════════════════════
              if (active === 'anomaly') {
                return (
                  <div className="space-y-4">
                    {anomalyBehaviorRadar.chart.data.length > 0 && (
                      <div className="professional-card p-4">
                        <h3 className="text-sm font-semibold text-white mb-1">
                          {t('monitoring.anomalyBehaviorRadar')}
                        </h3>
                        <p className="text-xs text-text-muted mb-3">
                          {t('monitoring.anomalyBehaviorRadarDesc')}
                        </p>
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
                          <PlotlyChart data={anomalyBehaviorRadar.chart.data} layout={anomalyBehaviorRadar.chart.layout} />
                          <div className="overflow-hidden rounded-lg border border-border-secondary">
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="bg-bg-secondary/40 text-text-muted">
                                  <th className="px-3 py-2 text-left">{t('monitoring.behaviorType')}</th>
                                  <th className="px-3 py-2 text-right">{t('charts.count')}</th>
                                  <th className="px-3 py-2 text-right">{t('charts.volume')}</th>
                                  <th className="px-3 py-2 text-right">{t('charts.anomalyScore')}</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border-secondary">
                                {anomalyBehaviorRadar.rows.map((row) => (
                                  <tr key={row.label}>
                                    <td className="px-3 py-2 text-text-secondary">{t(`monitoring.behavior.${row.label}`)}</td>
                                    <td className="px-3 py-2 text-right font-mono text-text-primary">{row.count}</td>
                                    <td className="px-3 py-2 text-right font-mono text-text-primary">{fmtK(row.volume)}</td>
                                    <td className="px-3 py-2 text-right font-mono text-text-primary">{row.avgScore.toFixed(2)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Anomaly Bubble Scatter */}
                    {anomalyScatterChart.data.length > 0 && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-1">
                        {t('monitoring.anomalyScatter')}
                      </h3>
                      <p className="text-xs text-text-muted mb-3">
                        {t('monitoring.anomalyScatterDesc')}
                      </p>
                      <PlotlyChart data={anomalyScatterChart.data} layout={anomalyScatterChart.layout} />
                    </div>
                  )}

                  {/* Anomaly Score Distribution */}
                  {anomalyScoreDistChart.data.length > 0 && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-1">{t('monitoring.anomalyScoreDist')}</h3>
                      <p className="text-xs text-text-muted mb-3">
                        {t('monitoring.anomalyScoreDistDesc')}
                      </p>
                      <PlotlyChart data={anomalyScoreDistChart.data} layout={anomalyScoreDistChart.layout} />
                    </div>
                  )}

                    {/* Anomaly Data Table */}
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-3">{t('monitoring.anomalyRecordDetail')}</h3>
                      {anomalyData.length > 0 ? (
                        <DataTable data={anomalyData.slice(0, 200)} columns={columns} pageSize={20} />
                      ) : (
                        <div className="text-center py-8 text-text-muted text-sm">
                          {t('monitoring.noAnomalyRecords')}
                        </div>
                      )}
                    </div>
                  </div>
                )
              }

            // ══════════════════════════════════════════════════════════════
            // TAB: Volume Analysis
            // ══════════════════════════════════════════════════════════════
            if (active === 'volume') {
              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Exchange Volume Bar with % */}
                    {exchangeVolumeBarChart.data.length > 0 && (
                      <div className="professional-card p-4">
                        <h3 className="text-sm font-semibold text-white mb-1">{t('monitoring.exchangeVolumeDist')}</h3>
                        <p className="text-xs text-text-muted mb-3">{t('monitoring.exchangeVolumeDistDesc')}</p>
                        <PlotlyChart data={exchangeVolumeBarChart.data} layout={exchangeVolumeBarChart.layout} />
                      </div>
                    )}

                    {/* Grouped Bar by Underlying */}
                    {volumeByUnderlyingChart.length > 0 && (
                      <div className="professional-card p-4">
                        <h3 className="text-sm font-semibold text-white mb-1">{t('monitoring.underlyingVolume')}</h3>
                        <p className="text-xs text-text-muted mb-3">{t('monitoring.underlyingVolumeDesc')}</p>
                        <PlotlyChart
                          data={volumeByUnderlyingChart}
                          layout={{ barmode: 'group' as const, height: 380 }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Volume Distribution Histogram + Box */}
                  {volumeDistributionChart.data.length > 0 && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-1">{t('monitoring.volumeDistHistogram')}</h3>
                      <p className="text-xs text-text-muted mb-3">
                        {t('monitoring.volumeDistHistogramDesc')}
                      </p>
                      <PlotlyChart data={volumeDistributionChart.data} layout={volumeDistributionChart.layout} />
                    </div>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Activity Heatmap */}
                    {activityHeatmapChart.data.length > 0 && (
                      <div className="professional-card p-4">
                        <h3 className="text-sm font-semibold text-white mb-1">{t('monitoring.activityHeatmap')}</h3>
                        <p className="text-xs text-text-muted mb-3">{t('monitoring.activityHeatmapDesc')}</p>
                        <PlotlyChart data={activityHeatmapChart.data} layout={activityHeatmapChart.layout} />
                      </div>
                    )}

                    {/* Volume Heatmap */}
                    {volumeHeatmapChart.data.length > 0 && (
                      <div className="professional-card p-4">
                        <h3 className="text-sm font-semibold text-white mb-1">{t('monitoring.volumeHeatmap')}</h3>
                        <p className="text-xs text-text-muted mb-3">{t('monitoring.volumeHeatmapDesc')}</p>
                        <PlotlyChart data={volumeHeatmapChart.data} layout={volumeHeatmapChart.layout} />
                      </div>
                    )}
                  </div>
                </div>
              )
            }

            // ══════════════════════════════════════════════════════════════
            // TAB: Price / IV
            // ══════════════════════════════════════════════════════════════
            if (active === 'price') {
              return (
                <div className="space-y-4">
                  {/* Strike vs IV — critical */}
                  {strikeIVChart.data.length > 0 ? (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-1">
                        {t('monitoring.strikeVsIV')}
                      </h3>
                      <p className="text-xs text-text-muted mb-3">
                        {t('monitoring.strikeVsIVDesc')}
                      </p>
                      <PlotlyChart data={strikeIVChart.data} layout={strikeIVChart.layout} />
                    </div>
                  ) : (
                    <div className="professional-card p-4 text-center py-8">
                      <p className="text-text-muted text-sm">{t('monitoring.noIVData')}</p>
                    </div>
                  )}

                  {/* Price Box Plots */}
                  {priceBoxData.length > 0 && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-1">{t('monitoring.optionPriceDist')}</h3>
                      <p className="text-xs text-text-muted mb-3">{t('monitoring.optionPriceDistDesc')}</p>
                      <PlotlyChart
                        data={priceBoxData}
                        layout={{ height: 400, yaxis: { title: { text: t('charts.optionPrice') } } }}
                      />
                    </div>
                  )}
                </div>
              )
            }

            // ══════════════════════════════════════════════════════════════
            // TAB: Open Interest
            // ══════════════════════════════════════════════════════════════
            if (active === 'oi') {
              return (
                <div className="space-y-4">
                  {/* OI by Underlying */}
                  {oiByUnderlyingChart.length > 0 && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-1">{t('monitoring.callPutOIComparison')}</h3>
                      <p className="text-xs text-text-muted mb-3">{t('monitoring.callPutOIComparisonDesc')}</p>
                      <PlotlyChart
                        data={oiByUnderlyingChart}
                        layout={{ barmode: 'group' as const, height: 400 }}
                      />
                    </div>
                  )}

                  {/* OI vs Volume Bubble */}
                  {oiVolumeChart.data.length > 0 && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-1">{t('monitoring.oiVsVolumeBubble')}</h3>
                      <p className="text-xs text-text-muted mb-3">
                        {t('monitoring.oiVsVolumeBubbleDesc')}
                      </p>
                      <PlotlyChart data={oiVolumeChart.data} layout={oiVolumeChart.layout} />
                    </div>
                  )}
                </div>
              )
            }

            // ══════════════════════════════════════════════════════════════
            // TAB: Exchange Comparison
            // ══════════════════════════════════════════════════════════════
            if (active === 'exchange') {
              return (
                <div className="space-y-4">
                  {/* Exchange Summary Table */}
                  {exchangeSummary.length > 0 && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-3">{t('monitoring.exchangeSummary')}</h3>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-border-primary">
                              {[
                                t('monitoring.colExchange'),
                                t('monitoring.totalVolume'),
                                t('monitoring.totalOI'),
                                t('monitoring.avgPrice'),
                                t('monitoring.maxVolume'),
                                t('monitoring.activeOptions'),
                                t('monitoring.currencyCount'),
                              ].map(
                                (h) => (
                                  <th key={h} className="text-right py-2 px-3 text-accent text-xs first:text-left">
                                    {h}
                                  </th>
                                )
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {exchangeSummary.map((s) => (
                              <tr key={s.exchange} className="border-b border-border-secondary hover:bg-bg-hover">
                                <td className="py-2 px-3 text-white font-medium">{s.exchange}</td>
                                <td className="py-2 px-3 text-right text-text-primary">{fmtK(s.totalVol)}</td>
                                <td className="py-2 px-3 text-right text-text-primary">{fmtK(s.totalOI)}</td>
                                <td className="py-2 px-3 text-right text-text-primary">${s.avgPrice.toFixed(2)}</td>
                                <td className="py-2 px-3 text-right text-text-secondary">{fmtK(s.maxVol)}</td>
                                <td className="py-2 px-3 text-right text-text-secondary">{s.count.toLocaleString()}</td>
                                <td className="py-2 px-3 text-right text-accent">{s.currencyCount}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Pie + Active Count */}
                  {exchangeSummary.length > 0 && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="professional-card p-4">
                        <h3 className="text-sm font-semibold text-white mb-2">{t('monitoring.exchangeVolumePie')}</h3>
                        <PlotlyChart
                          data={[
                            {
                              type: 'pie',
                              labels: exchangeSummary.map((s) => s.exchange),
                              values: exchangeSummary.map((s) => s.totalVol),
                              marker: {
                                colors: exchangeSummary.map(
                                  (_, i) => CHART_COLORS.series[i % CHART_COLORS.series.length]
                                ),
                              },
                              hole: 0.45,
                              textinfo: 'label+percent',
                              textfont: { size: 11, color: '#fff' },
                              hovertemplate:
                                '<b>%{label}</b><br>' +
                                'Volume: %{value:,.0f}<br>' +
                                'Share: %{percent}<extra></extra>',
                            },
                          ]}
                          layout={{ height: 350 }}
                        />
                      </div>
                      <div className="professional-card p-4">
                        <h3 className="text-sm font-semibold text-white mb-2">{t('monitoring.activeOptionsByExchange')}</h3>
                        <PlotlyChart
                          data={[
                            {
                              type: 'bar',
                              x: exchangeSummary.map((s) => s.exchange),
                              y: exchangeSummary.map((s) => s.count),
                              text: exchangeSummary.map((s) => s.count.toLocaleString()),
                              textposition: 'outside',
                              textfont: { color: CHART_COLORS.accent, size: 11 },
                              hovertemplate: '<b>%{x}</b><br>Active Options: %{y:,}<extra></extra>',
                              marker: {
                                color: exchangeSummary.map(
                                  (_, i) => CHART_COLORS.series[i % CHART_COLORS.series.length]
                                ),
                              },
                            },
                          ]}
                          layout={{ height: 350 }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )
            }

            // ══════════════════════════════════════════════════════════════
            // TAB: All Data
            // ══════════════════════════════════════════════════════════════
            return (
              <DataTable data={filteredData.slice(0, 500)} columns={columns} pageSize={25} />
            )
          }}
          </Tabs>
        )}
      </div>
    </AppLayout>
  )
}
