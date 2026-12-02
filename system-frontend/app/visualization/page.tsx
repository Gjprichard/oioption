'use client'

import { useState, useMemo, useEffect } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import MarketDataQualityStrip from '@/components/layout/MarketDataQualityStrip'
import { PageMetaStrip, PageSectionHeader } from '@/components/layout/PageMetaStrip'
import { useTranslation } from '@/lib/i18n'
import MetricCard from '@/components/ui/MetricCard'
import Tabs from '@/components/ui/Tabs'
import DataTable from '@/components/ui/DataTable'
import PlotlyChart from '@/components/charts/PlotlyChart'
import { PermissionNotice } from '@/components/ui/PermissionNotice'
import {
  CHART_COLORS,
  ACTIVITY_COLORSCALE,
  YAXIS2_DEFAULTS,
  hLine,
  vLine,
  chartAnnotation,
} from '@/components/charts/ChartTheme'
import { useOptionData } from '@/lib/hooks/useOptionData'
import { useKlineData } from '@/lib/hooks/useAdvancedData'
import { useEquityOptionAnalysis } from '@/lib/market-data-api'
import { adaptEquityOptionAnalysis } from '@/lib/market-adapters'
import { normalizeExchangeDisplay } from '@/lib/utils/exchangeNormalization'
import { useAuth } from '@/lib/auth'
import { useMarketFilters } from '@/lib/market-filters'
import { type ColumnDef } from '@tanstack/react-table'
import type { OptionRecord } from '@/lib/types'
import { Eye, BarChart3, Activity, TrendingUp } from 'lucide-react'
import EquityVisualization from '@/components/equity/EquityVisualization'

// ─── Utility Functions ────────────────────────────────────────────────────────

/** Return the USD-normalised price (falls back to native price). */
function priceUsd(r: OptionRecord): number {
  return (r as any).price_usd ?? r.price
}

function arrMean(data: number[]): number {
  if (data.length === 0) return 0
  return data.reduce((s, v) => s + v, 0) / data.length
}

function arrStd(data: number[]): number {
  if (data.length < 2) return 1
  const m = arrMean(data)
  return Math.sqrt(data.reduce((s, v) => s + (v - m) ** 2, 0) / (data.length - 1))
}

function arrMedian(data: number[]): number {
  if (data.length === 0) return 0
  const sorted = [...data].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

/** Gaussian KDE with Silverman bandwidth */
function gaussianKDE(data: number[], nPoints = 200): { x: number[]; y: number[] } {
  if (data.length < 3) return { x: [], y: [] }
  const sorted = [...data].sort((a, b) => a - b)
  const min = sorted[0]
  const max = sorted[sorted.length - 1]
  const range = max - min
  if (range === 0) return { x: [min], y: [1] }
  const h = 1.06 * arrStd(data) * Math.pow(data.length, -0.2) || range / 20
  const pad = range * 0.05
  const step = (range + 2 * pad) / nPoints
  const xs: number[] = []
  const ys: number[] = []
  for (let i = 0; i <= nPoints; i++) {
    const x = min - pad + i * step
    xs.push(x)
    let sum = 0
    for (const d of data) sum += Math.exp(-0.5 * ((x - d) / h) ** 2)
    ys.push(sum / (data.length * h * Math.sqrt(2 * Math.PI)))
  }
  return { x: xs, y: ys }
}

/** Simple moving average with null fill for initial window */
function movingAvg(data: number[], window: number): (number | null)[] {
  return data.map((_, i) => {
    if (i < window - 1) return null
    let sum = 0
    for (let j = i - window + 1; j <= i; j++) sum += data[j]
    return sum / window
  })
}

/** OLS linear regression */
function linReg(x: number[], y: number[]): { slope: number; intercept: number } {
  const n = x.length
  if (n < 2) return { slope: 0, intercept: 0 }
  const sx = x.reduce((s, v) => s + v, 0)
  const sy = y.reduce((s, v) => s + v, 0)
  const sxy = x.reduce((s, v, i) => s + v * y[i], 0)
  const sx2 = x.reduce((s, v) => s + v * v, 0)
  const denom = n * sx2 - sx * sx
  if (Math.abs(denom) < 1e-10) return { slope: 0, intercept: sy / n }
  return { slope: (n * sxy - sx * sy) / denom, intercept: (sy - ((n * sxy - sx * sy) / denom) * sx) / n }
}

/** Format large numbers compactly */
function fmtNum(v: number): string {
  if (v >= 1e9) return (v / 1e9).toFixed(1) + 'B'
  if (v >= 1e6) return (v / 1e6).toFixed(1) + 'M'
  if (v >= 1e3) return (v / 1e3).toFixed(1) + 'K'
  return v.toFixed(0)
}

// ─── Tab Config ───────────────────────────────────────────────────────────────

// ─── Main Component ───────────────────────────────────────────────────────────

export default function VisualizationPage() {
  const { market } = useMarketFilters()
  return market === 'us_equity' ? <EquityVisualization /> : <CryptoVisualizationPage />
}

function CryptoVisualizationPage() {
  const { t } = useTranslation()
  const { canAccess } = useAuth()
  const marketFilters = useMarketFilters()
  const canViewAdvancedOptions = canAccess('net_position_advanced')

  const TABS = useMemo(() => [
    { key: 'anomaly', label: t('visualization.anomalyTab') },
    { key: 'volume', label: t('visualization.volumeTab') },
    { key: 'price', label: t('visualization.priceTab') },
    { key: 'exchange', label: t('visualization.exchangeTab') },
    { key: 'strike', label: t('visualization.strikeTab') },
    { key: 'kline', label: t('visualization.klineTab') },
  ], [t])
  const globalDays = marketFilters.timeRange === '30d' ? 30 : marketFilters.timeRange === '7d' ? 7 : 3
  const [days, setDays] = useState(globalDays)
  const klineSymbol = marketFilters.underlying || (marketFilters.market === 'crypto' ? 'BTC' : '')
  const setKlineSymbol = marketFilters.setUnderlying
  const globalTimeframe = ['15m', '1h', '4h'].includes(marketFilters.timeRange) ? marketFilters.timeRange : marketFilters.timeRange === '24h' ? '1h' : '4h'
  const [klineTimeframe, setKlineTimeframe] = useState<string>(globalTimeframe)
  const [klineExchange, setKlineExchange] = useState('okx')
  const [selectedUnderlyings, setSelectedUnderlyings] = useState<string[]>([])

  useEffect(() => {
    setDays(globalDays)
    setKlineTimeframe(globalTimeframe)
    if (marketFilters.market === 'us_equity') setKlineExchange('okx')
  }, [globalDays, globalTimeframe, marketFilters.market])

  const cryptoOptions = useOptionData(days, canViewAdvancedOptions, marketFilters.market)
  const equityOptions = useEquityOptionAnalysis(
    marketFilters.underlying,
    canViewAdvancedOptions && marketFilters.market === 'us_equity',
  )
  const { data: klineResult } = useKlineData(klineSymbol, klineTimeframe, 100, klineExchange, marketFilters.market)
  const equityChain = useMemo(() => adaptEquityOptionAnalysis(equityOptions.data), [equityOptions.data])
  const isLoading = marketFilters.market === 'us_equity' ? equityOptions.isLoading : cryptoOptions.isLoading

  // Normalize exchange names so Binance/binance/BINANCE all map to 'Binance' etc.
  const rawData: OptionRecord[] = useMemo(() => {
    const source = marketFilters.market === 'us_equity' ? equityChain.records : cryptoOptions.data?.data || []
    if (!source.length) return []
    return source.map((r) => ({
      ...r,
      exchange: normalizeExchangeDisplay(r.exchange),
      underlying: r.underlying?.toUpperCase() ?? r.underlying,
    }))
  }, [cryptoOptions.data, equityChain.records, marketFilters.market])

  // ─── Shared Computations ────────────────────────────────────────────

  const exchanges = useMemo(() => Array.from(new Set(rawData.map((r) => r.exchange))), [rawData])
  const availableUnderlyings = useMemo(() => Array.from(new Set(rawData.map((r) => r.underlying))).sort(), [rawData])
  const expiryOptions = useMemo(
    () => Array.from(new Set(rawData.map((r) => r.expiry_date).filter(Boolean) as string[])).sort(),
    [rawData],
  )

  // Initialize selected underlyings when data loads (select all by default)
  useEffect(() => {
    if (marketFilters.market === 'us_equity') {
      const next = marketFilters.underlying ? [marketFilters.underlying] : []
      if (next.join(',') !== selectedUnderlyings.join(',')) setSelectedUnderlyings(next)
      return
    }
    if (availableUnderlyings.length > 0 && selectedUnderlyings.length === 0) {
      setSelectedUnderlyings(availableUnderlyings)
    }
  }, [availableUnderlyings, marketFilters.market, marketFilters.underlying, selectedUnderlyings])

  // Filter data by selected underlyings
  const allData = useMemo(() => {
    return rawData.filter((r) => (selectedUnderlyings.length === 0 || selectedUnderlyings.includes(r.underlying))
      && (marketFilters.expiry === 'all' || r.expiry_date === marketFilters.expiry))
  }, [marketFilters.expiry, rawData, selectedUnderlyings])

  // Fallback: treat records with anomaly_score > 1.5 as anomalies if is_anomaly is not set
  const anomalies = useMemo(
    () => allData.filter((r) => r.is_anomaly || r.anomaly_score > 1.5),
    [allData]
  )

  const volumeByExchange = useMemo(() => {
    const m: Record<string, number> = {}
    allData.forEach((r) => { m[r.exchange] = (m[r.exchange] || 0) + r.volume })
    return m
  }, [allData])

  const volumeByUnderlying = useMemo(() => {
    const m: Record<string, number> = {}
    allData.forEach((r) => { m[r.underlying] = (m[r.underlying] || 0) + r.volume })
    return m
  }, [allData])

  const totalVolume = useMemo(() => allData.reduce((s, r) => s + r.volume, 0), [allData])

  // ═══════════════════════════════════════════════════════════════════════
  // ANOMALY TAB — Data
  // ═══════════════════════════════════════════════════════════════════════

  /** 1. Bubble scatter with continuous anomaly_score colorscale */
  const anomalyBubbleData = useMemo(() => {
    if (anomalies.length === 0) return []
    const maxScore = Math.max(...anomalies.map((r) => r.anomaly_score), 0.01)
    const maxVolume = Math.max(...anomalies.map((r) => r.volume), 1)
    const calls = anomalies.filter((r) => r.option_type === 'call')
    const puts = anomalies.filter((r) => r.option_type === 'put')

    const makeTrace = (
      rows: OptionRecord[],
      name: string,
      colorscale: [number, string][]
    ) => ({
      type: 'scatter' as const,
      mode: 'markers' as const,
      name,
      x: rows.map((r) => r.strike_price),
      y: rows.map((r) => r.volume_ratio),
      marker: {
        color: rows.map((r) => r.anomaly_score),
        colorscale,
        cmin: 0,
        cmax: maxScore,
        size: rows.map((r) => Math.max(Math.min((r.volume / maxVolume) * 28 + 6, 34), 6)),
        opacity: 0.82,
        line: { width: 0.5, color: 'rgba(255,255,255,0.25)' },
      },
      text: rows.map((r) => r.underlying),
      customdata: rows.map((r) => [r.exchange, r.option_type.toUpperCase(), r.volume, r.volume_ratio, r.anomaly_score]),
      hovertemplate: '<b>%{text}</b><br>Strike: $%{x:,.0f}<br>Volume Ratio: %{y:.1f}×<br>Exchange: %{customdata[0]}<br>Type: %{customdata[1]}<br>Volume: %{customdata[2]:,.0f}<br>Anomaly Score: %{customdata[4]:.2f}<extra></extra>',
    })

    const data: any[] = []
    if (calls.length > 0) {
      data.push(
        makeTrace(calls, 'Call Anomalies', [
          [0.0, 'rgba(46,125,50,0.35)'],
          [0.45, 'rgba(0,204,68,0.72)'],
          [1.0, CHART_COLORS.call],
        ])
      )
    }
    if (puts.length > 0) {
      data.push(
        makeTrace(puts, 'Put Anomalies', [
          [0.0, 'rgba(183,28,28,0.30)'],
          [0.45, 'rgba(255,82,82,0.74)'],
          [1.0, CHART_COLORS.put],
        ])
      )
    }

    return data
  }, [anomalies])

  /** 2. Anomaly count by hour — time-pattern bar chart */
  const anomalyByHourData = useMemo(() => {
    const hourCounts: number[] = new Array(24).fill(0)
    anomalies.forEach((r) => {
      const ts = r.timestamp || r.last_trade_time
      if (ts) { try { hourCounts[new Date(ts).getHours()]++ } catch { /* skip */ } }
    })
    const hours = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`)
    const maxCount = Math.max(...hourCounts, 1)
    return [{
      type: 'bar' as const,
      x: hours,
      y: hourCounts,
      marker: {
        color: hourCounts.map((c) => {
          const ratio = c / maxCount
          if (ratio > 0.75) return CHART_COLORS.put
          if (ratio > 0.5) return CHART_COLORS.warning
          if (ratio > 0.25) return CHART_COLORS.accent
          return CHART_COLORS.primary
        }),
        line: { width: 0.5, color: 'rgba(255,255,255,0.15)' },
      },
      hovertemplate: '<b>%{x}</b><br>Anomalies: %{y:,.0f}<extra></extra>',
    }]
  }, [anomalies])

  /** 3. Volume ratio distribution histogram with mean/median markers */
  const volRatioHistData = useMemo(() => {
    if (anomalies.length === 0) return { traces: [] as any[], annotations: [] as any[], shapes: [] as any[] }
    const ratios = anomalies.map((r) => r.volume_ratio)
    const m = arrMean(ratios)
    const med = arrMedian(ratios)
    return {
      traces: [{
        type: 'histogram' as const,
        x: ratios,
        nbinsx: 40,
        marker: { color: 'rgba(255,193,7,0.55)', line: { color: CHART_COLORS.accent, width: 1 } },
        hovertemplate: 'Ratio: %{x:.1f}×<br>Count: %{y:,.0f}<extra></extra>',
        name: 'Distribution',
      }],
      annotations: [
        chartAnnotation(`μ = ${m.toFixed(1)}×`, m, 1.02, { yref: 'paper' as any, font: { size: 10, color: CHART_COLORS.accent } }),
        chartAnnotation(`med = ${med.toFixed(1)}×`, med, 0.92, { yref: 'paper' as any, font: { size: 10, color: CHART_COLORS.info } }),
      ],
      shapes: [
        vLine(m, CHART_COLORS.accent, 'dash', 1.5),
        vLine(med, CHART_COLORS.info, 'dot', 1.5),
      ],
    }
  }, [anomalies])

  // ═══════════════════════════════════════════════════════════════════════
  // VOLUME TAB — Data
  // ═══════════════════════════════════════════════════════════════════════

  /** Call vs Put overlaid histograms with marginal stats */
  const volumeHistByType = useMemo(() => {
    if (allData.length === 0) return { traces: [] as any[], annotations: [] as any[] }
    const callVols = allData.filter((r) => r.option_type === 'call').map((r) => r.volume)
    const putVols = allData.filter((r) => r.option_type === 'put').map((r) => r.volume)
    const cMean = arrMean(callVols)
    const pMean = arrMean(putVols)
    const cMed = arrMedian(callVols)
    const pMed = arrMedian(putVols)
    return {
      traces: [
        {
          type: 'histogram' as const, x: callVols,
          name: `Call (n=${callVols.length.toLocaleString()})`,
          marker: { color: 'rgba(0,204,68,0.45)', line: { color: CHART_COLORS.call, width: 1 } },
          opacity: 0.75, nbinsx: 40,
          hovertemplate: 'Volume: %{x:,.0f}<br>Count: %{y}<extra>Call</extra>',
        },
        {
          type: 'histogram' as const, x: putVols,
          name: `Put (n=${putVols.length.toLocaleString()})`,
          marker: { color: 'rgba(255,7,58,0.45)', line: { color: CHART_COLORS.put, width: 1 } },
          opacity: 0.75, nbinsx: 40,
          hovertemplate: 'Volume: %{x:,.0f}<br>Count: %{y}<extra>Put</extra>',
        },
      ],
      annotations: [
        chartAnnotation(
          `Call — μ: ${fmtNum(cMean)}, med: ${fmtNum(cMed)}  |  Put — μ: ${fmtNum(pMean)}, med: ${fmtNum(pMed)}`,
          0.5, 1.08,
          { xref: 'paper' as any, yref: 'paper' as any, font: { size: 10 } },
        ),
      ],
    }
  }, [allData])

  /** Volume vs Strike scatter — log y-axis */
  const volStrikeData = useMemo(() => {
    if (allData.length === 0) return []
    const sample = allData.filter((r) => r.volume > 0).slice(0, 2000)
    return [{
      type: 'scatter' as const,
      mode: 'markers' as const,
      x: sample.map((r) => r.strike_price),
      y: sample.map((r) => r.volume),
      marker: {
        color: sample.map((r) => r.option_type === 'call' ? CHART_COLORS.call : CHART_COLORS.put),
        size: sample.map((r) => Math.max(Math.min(Math.log10(r.volume + 1) * 3, 12), 3)),
        opacity: 0.55,
        line: { width: 0.3, color: 'rgba(255,255,255,0.2)' },
      },
      customdata: sample.map((r) => [r.underlying, r.exchange, r.option_type.toUpperCase(), priceUsd(r)]),
      hovertemplate: '<b>%{customdata[0]}</b> (%{customdata[2]})<br>Strike: $%{x:,.0f}<br>Volume: %{y:,.0f}<br>Exchange: %{customdata[1]}<br>Price: $%{customdata[3]:.2f}<extra></extra>',
    }]
  }, [allData])

  /** Exchange donut with center total annotation */
  const exchangeDonutData = useMemo(() => {
    const entries = Object.entries(volumeByExchange).sort((a, b) => b[1] - a[1])
    if (entries.length === 0) return { traces: [] as any[], annotations: [] as any[] }
    return {
      traces: [{
        type: 'pie' as const,
        labels: entries.map(([k]) => k.toUpperCase()),
        values: entries.map(([, v]) => v),
        hole: 0.55,
        marker: { colors: CHART_COLORS.series },
        textinfo: 'label+percent' as const,
        textfont: { size: 10, color: CHART_COLORS.text },
        hovertemplate: '<b>%{label}</b><br>Volume: %{value:,.0f}<br>Share: %{percent}<extra></extra>',
        sort: false,
      }],
      annotations: [
        chartAnnotation(
          `Total Volume<br><b>${fmtNum(totalVolume)}</b>`,
          0.5, 0.5,
          { xref: 'paper' as any, yref: 'paper' as any, font: { size: 13, color: CHART_COLORS.accent }, bgcolor: 'rgba(0,0,0,0)', bordercolor: 'rgba(0,0,0,0)', borderwidth: 0 },
        ),
      ],
    }
  }, [volumeByExchange, totalVolume])

  /** Volume Heatmap — Exchange × Underlying (ACTIVITY_COLORSCALE) */
  const volumeHeatmapData = useMemo(() => {
    if (allData.length === 0 || exchanges.length === 0 || selectedUnderlyings.length === 0) return []
    const matrix: Record<string, Record<string, number>> = {}
    allData.forEach((r) => {
      if (!matrix[r.exchange]) matrix[r.exchange] = {}
      matrix[r.exchange][r.underlying] = (matrix[r.exchange][r.underlying] || 0) + r.volume
    })
    const z = exchanges.map((ex) => selectedUnderlyings.map((u) => matrix[ex]?.[u] || 0))
    const textVals = z.map((row) => row.map((v) => fmtNum(v)))
    return [{
      type: 'heatmap' as const,
      x: selectedUnderlyings,
      y: exchanges.map((e) => e.toUpperCase()),
      z,
      colorscale: ACTIVITY_COLORSCALE,
      text: textVals,
      texttemplate: '%{text}',
      textfont: { size: 10 },
      hovertemplate: '<b>%{y} × %{x}</b><br>Volume: %{z:,.0f}<extra></extra>',
      showscale: true,
      colorbar: { tickfont: { size: 9, color: CHART_COLORS.textMuted }, len: 0.6, thickness: 12 },
    }]
  }, [allData, exchanges, selectedUnderlyings])

  // ═══════════════════════════════════════════════════════════════════════
  // PRICE TAB — Data
  // ═══════════════════════════════════════════════════════════════════════

  /** Violin plots by exchange/type (replaces box plots) */
  const priceViolinData = useMemo(() => {
    if (allData.length === 0) return []
    const traces: any[] = []
    exchanges.forEach((ex) => {
      const calls = allData.filter((r) => r.exchange === ex && r.option_type === 'call').map((r) => priceUsd(r))
      const puts = allData.filter((r) => r.exchange === ex && r.option_type === 'put').map((r) => priceUsd(r))
      if (calls.length > 3) traces.push({
        type: 'violin' as const, name: `${ex.toUpperCase()} Call`, y: calls,
        box: { visible: true }, meanline: { visible: true },
        fillcolor: 'rgba(0,204,68,0.12)', line: { color: CHART_COLORS.call, width: 1.5 },
        hoverinfo: 'y+name' as const, spanmode: 'hard' as const,
        points: false,
      })
      if (puts.length > 3) traces.push({
        type: 'violin' as const, name: `${ex.toUpperCase()} Put`, y: puts,
        box: { visible: true }, meanline: { visible: true },
        fillcolor: 'rgba(255,7,58,0.12)', line: { color: CHART_COLORS.put, width: 1.5 },
        hoverinfo: 'y+name' as const, spanmode: 'hard' as const,
        points: false,
      })
    })
    return traces
  }, [allData, exchanges])

  /** Price vs Open Interest — log-log axes, volume-sized bubbles */
  const priceOIData = useMemo(() => {
    if (allData.length === 0) return []
    const sample = allData.filter((r) => priceUsd(r) > 0 && r.open_interest > 0).slice(0, 2000)
    if (sample.length === 0) return []
    const maxVol = Math.max(...sample.map((r) => r.volume), 1)
    return [{
      type: 'scatter' as const,
      mode: 'markers' as const,
      x: sample.map((r) => priceUsd(r)),
      y: sample.map((r) => r.open_interest),
      marker: {
        color: sample.map((r) => r.option_type === 'call' ? CHART_COLORS.call : CHART_COLORS.put),
        size: sample.map((r) => Math.max(Math.min(Math.sqrt(r.volume / maxVol) * 22, 20), 3)),
        opacity: 0.5,
        line: { width: 0.5, color: 'rgba(255,255,255,0.15)' },
      },
      customdata: sample.map((r) => [r.underlying, r.exchange, r.strike_price, r.volume, r.option_type.toUpperCase()]),
      hovertemplate: '<b>%{customdata[0]}</b> %{customdata[4]}<br>Price (USD): $%{x:,.2f}<br>OI: %{y:,.0f}<br>Strike: $%{customdata[2]:,.0f}<br>Volume: %{customdata[3]:,.0f}<br>Exchange: %{customdata[1]}<extra></extra>',
    }]
  }, [allData])

  /** Strike vs Price — faceted by option_type with OLS trend lines */
  const strikePriceFacetData = useMemo(() => {
    if (allData.length === 0) return []
    const sample = allData.filter((r) => priceUsd(r) > 0).slice(0, 3000)
    const calls = sample.filter((r) => r.option_type === 'call')
    const puts = sample.filter((r) => r.option_type === 'put')
    const traces: any[] = []

    if (calls.length > 0) {
      traces.push({
        type: 'scatter' as const, mode: 'markers' as const, name: 'Call',
        x: calls.map((r) => r.strike_price), y: calls.map((r) => priceUsd(r)),
        marker: { color: 'rgba(0,204,68,0.35)', size: 4 },
        hovertemplate: 'Strike: $%{x:,.0f}<br>Price (USD): $%{y:.2f}<extra>Call</extra>',
      })
      if (calls.length > 5) {
        const reg = linReg(calls.map((r) => r.strike_price), calls.map((r) => priceUsd(r)))
        const xs = calls.map((r) => r.strike_price)
        const xRange = [Math.min(...xs), Math.max(...xs)]
        traces.push({
          type: 'scatter' as const, mode: 'lines' as const, name: 'Call Trend',
          x: xRange, y: xRange.map((x) => reg.slope * x + reg.intercept),
          line: { color: CHART_COLORS.call, width: 2, dash: 'dash' },
          hoverinfo: 'skip' as const,
        })
      }
    }

    if (puts.length > 0) {
      traces.push({
        type: 'scatter' as const, mode: 'markers' as const, name: 'Put',
        x: puts.map((r) => r.strike_price), y: puts.map((r) => priceUsd(r)),
        marker: { color: 'rgba(255,7,58,0.35)', size: 4 },
        hovertemplate: 'Strike: $%{x:,.0f}<br>Price (USD): $%{y:.2f}<extra>Put</extra>',
      })
      if (puts.length > 5) {
        const reg = linReg(puts.map((r) => r.strike_price), puts.map((r) => priceUsd(r)))
        const xs = puts.map((r) => r.strike_price)
        const xRange = [Math.min(...xs), Math.max(...xs)]
        traces.push({
          type: 'scatter' as const, mode: 'lines' as const, name: 'Put Trend',
          x: xRange, y: xRange.map((x) => reg.slope * x + reg.intercept),
          line: { color: CHART_COLORS.put, width: 2, dash: 'dash' },
          hoverinfo: 'skip' as const,
        })
      }
    }

    return traces
  }, [allData])

  // ═══════════════════════════════════════════════════════════════════════
  // EXCHANGE TAB — Data
  // ═══════════════════════════════════════════════════════════════════════

  /** Exchange stats for the table */
  const exchangeStats = useMemo(() => {
    const map: Record<string, { vol: number; avgPrice: number; count: number; minStrike: number; maxStrike: number }> = {}
    allData.forEach((r) => {
      if (!map[r.exchange]) map[r.exchange] = { vol: 0, avgPrice: 0, count: 0, minStrike: Infinity, maxStrike: -Infinity }
      const e = map[r.exchange]
      e.vol += r.volume; e.avgPrice += priceUsd(r); e.count++
      e.minStrike = Math.min(e.minStrike, r.strike_price); e.maxStrike = Math.max(e.maxStrike, r.strike_price)
    })
    return Object.entries(map).map(([ex, d]) => ({
      exchange: ex, totalVol: d.vol,
      avgPrice: d.count > 0 ? d.avgPrice / d.count : 0,
      count: d.count,
      minStrike: d.minStrike === Infinity ? 0 : d.minStrike,
      maxStrike: d.maxStrike === -Infinity ? 0 : d.maxStrike,
    }))
  }, [allData])

  /** Market share donut with center annotation */
  const marketShareData = useMemo(() => {
    if (exchangeStats.length === 0) return { traces: [] as any[], annotations: [] as any[] }
    const total = exchangeStats.reduce((s, e) => s + e.count, 0)
    return {
      traces: [{
        type: 'pie' as const,
        labels: exchangeStats.map((e) => e.exchange.toUpperCase()),
        values: exchangeStats.map((e) => e.count),
        hole: 0.55,
        marker: { colors: CHART_COLORS.series },
        textinfo: 'label+percent' as const,
        textfont: { size: 10, color: CHART_COLORS.text },
        hovertemplate: '<b>%{label}</b><br>Contracts: %{value:,.0f}<br>Share: %{percent}<extra></extra>',
        sort: false,
      }],
      annotations: [
        chartAnnotation(
          `Contracts<br><b>${fmtNum(total)}</b>`,
          0.5, 0.5,
          { xref: 'paper' as any, yref: 'paper' as any, font: { size: 13, color: CHART_COLORS.accent }, bgcolor: 'rgba(0,0,0,0)', bordercolor: 'rgba(0,0,0,0)', borderwidth: 0 },
        ),
      ],
    }
  }, [exchangeStats])

  /** Exchange Activity Heatmap — Exchange × Hour */
  const exchangeHourHeatmap = useMemo(() => {
    if (allData.length === 0 || exchanges.length === 0) return []
    const matrix: Record<string, number[]> = {}
    exchanges.forEach((ex) => { matrix[ex] = new Array(24).fill(0) })
    allData.forEach((r) => {
      const ts = r.timestamp || r.last_trade_time
      if (!ts) return
      try { matrix[r.exchange][new Date(ts).getHours()] += r.volume } catch { /* skip */ }
    })
    const hours = Array.from({ length: 24 }, (_, i) => `${String(i).padStart(2, '0')}:00`)
    const z = exchanges.map((ex) => matrix[ex])
    const textVals = z.map((row) => row.map((v) => fmtNum(v)))
    return [{
      type: 'heatmap' as const,
      x: hours, y: exchanges.map((e) => e.toUpperCase()), z,
      colorscale: ACTIVITY_COLORSCALE,
      text: textVals, texttemplate: '%{text}', textfont: { size: 9 },
      hovertemplate: '<b>%{y} @ %{x}</b><br>Volume: %{z:,.0f}<extra></extra>',
      showscale: true,
      colorbar: { tickfont: { size: 9, color: CHART_COLORS.textMuted }, len: 0.5, thickness: 12 },
    }]
  }, [allData, exchanges])

  /** Exchange price violin (replaces box plot) */
  const exchangePriceViolin = useMemo(() => {
    if (allData.length === 0) return []
    return exchanges.map((ex, i) => {
      const prices = allData.filter((r) => r.exchange === ex).map((r) => priceUsd(r))
      if (prices.length < 3) return null
      return {
        type: 'violin' as const, y: prices, name: ex.toUpperCase(),
        box: { visible: true }, meanline: { visible: true },
        fillcolor: `${CHART_COLORS.series[i % CHART_COLORS.series.length]}20`,
        line: { color: CHART_COLORS.series[i % CHART_COLORS.series.length], width: 1.5 },
        hoverinfo: 'y+name' as const, spanmode: 'hard' as const, points: false,
      }
    }).filter(Boolean) as any[]
  }, [allData, exchanges])

  // ═══════════════════════════════════════════════════════════════════════
  // STRIKE TAB — Data
  // ═══════════════════════════════════════════════════════════════════════

  /** Strike histogram + KDE overlay */
  const strikeHistKDE = useMemo(() => {
    if (allData.length === 0) return { traces: [] as any[], annotations: [] as any[] }
    const strikes = allData.map((r) => r.strike_price)
    const meanStrike = arrMean(strikes)
    const kde = gaussianKDE(strikes, 150)

    // Scale KDE density → histogram count: count ≈ n × binWidth × density
    const range = Math.max(...strikes) - Math.min(...strikes)
    const nBins = 50
    const binWidth = range / nBins
    const n = strikes.length
    const scaledKDE = kde.y.map((v) => v * n * binWidth)

    return {
      traces: [
        {
          type: 'histogram' as const, x: strikes, nbinsx: nBins,
          marker: { color: 'rgba(46,125,50,0.45)', line: { color: CHART_COLORS.primary, width: 1 } },
          hovertemplate: 'Strike: $%{x:,.0f}<br>Count: %{y:,.0f}<extra></extra>',
          name: 'Distribution',
        },
        {
          type: 'scatter' as const, mode: 'lines' as const, name: 'KDE',
          x: kde.x, y: scaledKDE,
          line: { color: CHART_COLORS.accent, width: 2.5, shape: 'spline' as const },
          hoverinfo: 'skip' as const,
        },
      ],
      annotations: [
        chartAnnotation(`Mean: $${meanStrike.toLocaleString(undefined, { maximumFractionDigits: 0 })}`, meanStrike, 1.02, { yref: 'paper' as any }),
      ],
    }
  }, [allData])

  /** Underlying volume pie with center annotation */
  const underlyingPieData = useMemo(() => {
    const entries = Object.entries(volumeByUnderlying).sort((a, b) => b[1] - a[1])
    if (entries.length === 0) return { traces: [] as any[], annotations: [] as any[] }
    const tot = entries.reduce((s, [, v]) => s + v, 0)
    return {
      traces: [{
        type: 'pie' as const,
        labels: entries.map(([k]) => k), values: entries.map(([, v]) => v),
        hole: 0.55, marker: { colors: CHART_COLORS.series },
        textinfo: 'label+percent' as const, textfont: { size: 10, color: CHART_COLORS.text },
        hovertemplate: '<b>%{label}</b><br>Volume: %{value:,.0f}<br>Share: %{percent}<extra></extra>',
        sort: false,
      }],
      annotations: [
        chartAnnotation(
          `${entries.length} Assets<br><b>${fmtNum(tot)}</b>`,
          0.5, 0.5,
          { xref: 'paper' as any, yref: 'paper' as any, font: { size: 13, color: CHART_COLORS.accent }, bgcolor: 'rgba(0,0,0,0)', bordercolor: 'rgba(0,0,0,0)', borderwidth: 0 },
        ),
      ],
    }
  }, [volumeByUnderlying])

  /** Strike Heatmap — Underlying × Strike Range */
  const strikeHeatmapData = useMemo(() => {
    if (allData.length === 0 || selectedUnderlyings.length === 0) return []
    const strikes = allData.map((r) => r.strike_price)
    const minS = Math.min(...strikes)
    const maxS = Math.max(...strikes)
    const range = maxS - minS
    if (range === 0) return []
    const nBins = Math.min(12, Math.max(4, Math.ceil(Math.sqrt(allData.length / 30))))
    const binWidth = range / nBins
    const labels = Array.from({ length: nBins }, (_, i) => {
      const lo = minS + i * binWidth
      const hi = lo + binWidth
      return lo >= 1000 ? `${(lo / 1000).toFixed(0)}k–${(hi / 1000).toFixed(0)}k` : `${lo.toFixed(0)}–${hi.toFixed(0)}`
    })
    const z = selectedUnderlyings.map((u) =>
      Array.from({ length: nBins }, (_, i) => {
        const lo = minS + i * binWidth
        const hi = lo + binWidth
        return allData.filter((r) => r.underlying === u && r.strike_price >= lo && (i === nBins - 1 ? r.strike_price <= hi : r.strike_price < hi))
          .reduce((s, r) => s + r.volume, 0)
      })
    )
    const textVals = z.map((row) => row.map((v) => fmtNum(v)))
    return [{
      type: 'heatmap' as const,
      x: labels, y: selectedUnderlyings, z,
      colorscale: ACTIVITY_COLORSCALE,
      text: textVals, texttemplate: '%{text}', textfont: { size: 9 },
      hovertemplate: '<b>%{y} × %{x}</b><br>Volume: %{z:,.0f}<extra></extra>',
      showscale: true,
      colorbar: { tickfont: { size: 9, color: CHART_COLORS.textMuted }, len: 0.5, thickness: 12 },
    }]
  }, [allData, selectedUnderlyings])

  /** Symbol stats for table */
  const symbolStats = useMemo(() => {
    const map: Record<string, { vol: number; count: number; avgPrice: number; minStrike: number; maxStrike: number }> = {}
    allData.forEach((r) => {
      if (!map[r.underlying]) map[r.underlying] = { vol: 0, count: 0, avgPrice: 0, minStrike: Infinity, maxStrike: -Infinity }
      const e = map[r.underlying]
      e.vol += r.volume; e.count++; e.avgPrice += priceUsd(r)
      e.minStrike = Math.min(e.minStrike, r.strike_price); e.maxStrike = Math.max(e.maxStrike, r.strike_price)
    })
    return Object.entries(map).map(([sym, d]) => ({
      symbol: sym, totalVol: d.vol, count: d.count,
      avgPrice: d.count > 0 ? d.avgPrice / d.count : 0,
      minStrike: d.minStrike === Infinity ? 0 : d.minStrike,
      maxStrike: d.maxStrike === -Infinity ? 0 : d.maxStrike,
    })).sort((a, b) => b.totalVol - a.totalVol)
  }, [allData])

  // ─── Column Definitions ─────────────────────────────────────────────

  const anomalyColumns: ColumnDef<OptionRecord, any>[] = useMemo(() => [
    { accessorKey: 'underlying', header: t('visualization.underlying') },
    { accessorKey: 'exchange', header: t('visualization.exchange'), cell: ({ getValue }) => String(getValue()).toUpperCase() },
    { accessorKey: 'option_type', header: t('visualization.type'), cell: ({ getValue }) => <span className={getValue() === 'call' ? 'text-call' : 'text-put'}>{getValue()?.toUpperCase()}</span> },
    { accessorKey: 'strike_price', header: t('visualization.strikePrice'), cell: ({ getValue }) => `$${Number(getValue()).toLocaleString()}` },
    { accessorKey: 'volume', header: t('visualization.volume'), cell: ({ getValue }) => Number(getValue()).toLocaleString() },
    { accessorKey: 'volume_ratio', header: t('visualization.anomalyMultiple'), cell: ({ getValue }) => <span className="text-put font-bold">{Number(getValue()).toFixed(1)}×</span> },
    { accessorKey: 'anomaly_score', header: t('visualization.anomalyScore'), cell: ({ getValue }) => Number(getValue()).toFixed(2) },
    { accessorKey: 'implied_volatility', header: 'IV', cell: ({ getValue }) => `${(Number(getValue()) * 100).toFixed(1)}%` },
  ], [t])

  // ═══════════════════════════════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════════════════════════════

  return (
    <AppLayout>
      <TopBar title={t('visualization.title')} subtitle={t('visualization.subtitle')} />
      <div className="p-6 space-y-6 animate-fade-in">
        <PageMetaStrip tag={t('nav.visualization')} />
        <MarketScopeBar expiryOptions={expiryOptions} />
        <MarketDataQualityStrip quality={marketFilters.market === 'us_equity' ? equityChain.quality : null} />
        <PageSectionHeader title={t('visualization.title')} />
        {!canViewAdvancedOptions && (
          <PermissionNotice
            title={t('config.proRequired')}
            description={t('config.contactUpgrade')}
          />
        )}
        {/* Controls & Filters */}
        <div className="professional-card p-4 space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <label className="text-xs text-text-secondary block mb-1">{t('common.dataRange')}</label>
              <select value={days} onChange={(e) => setDays(Number(e.target.value))} className="input-field text-sm">
                {[1, 3, 7].map((d) => <option key={d} value={d}>{d}{t('common.days')}</option>)}
              </select>
            </div>
            <div className={marketFilters.market === 'crypto' ? 'flex-1' : 'hidden'}>
              <label className="text-xs text-text-secondary block mb-1">{t('visualization.selectCoin')}</label>
              <div className="flex gap-2 flex-wrap">
                {availableUnderlyings.length > 0 ? (
                  <>
                    <button
                      onClick={() => setSelectedUnderlyings(availableUnderlyings)}
                      className={`px-2 py-1 text-xs rounded border transition-all ${
                        selectedUnderlyings.length === availableUnderlyings.length
                          ? 'bg-accent text-black border-accent font-semibold'
                          : 'bg-transparent text-text-muted border-border-primary hover:border-accent'
                      }`}
                    >
                      {t('common.selectAll')}
                    </button>
                    <button
                      onClick={() => setSelectedUnderlyings([])}
                      className={`px-2 py-1 text-xs rounded border transition-all ${
                        selectedUnderlyings.length === 0
                          ? 'bg-put text-white border-put font-semibold'
                          : 'bg-transparent text-text-muted border-border-primary hover:border-put'
                      }`}
                    >
                      {t('common.clear')}
                    </button>
                    {availableUnderlyings.map((u) => (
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
                  </>
                ) : (
                  <span className="text-xs text-text-muted">{t('visualization.noCoinsAvailable')}</span>
                )}
              </div>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-3">
            <MetricCard label={t('visualization.totalData')} value={allData.length.toLocaleString()} icon={<Eye size={16} />} className="!p-3" />
            <MetricCard label={t('visualization.anomalies')} value={anomalies.length} icon={<Activity size={16} />} className="!p-3" />
            <MetricCard label={t('visualization.exchanges')} value={exchanges.length} icon={<BarChart3 size={16} />} className="!p-3" />
            <MetricCard label={t('visualization.selectedCoins')} value={`${selectedUnderlyings.length}/${availableUnderlyings.length}`} icon={<TrendingUp size={16} />} className="!p-3" />
          </div>
        </div>

        {/* ── Loading State ────────────────────────────────────────────── */}
        {isLoading && (
          <div className="professional-card p-8 text-center">
            <div className="w-8 h-8 border-2 border-primary border-t-accent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-text-muted text-sm">{t('common.loading')}</p>
          </div>
        )}

        {/* ── Empty Data State ──────────────────────────────────────────── */}
        {!isLoading && selectedUnderlyings.length === 0 && (
          <div className="professional-card p-8 text-center">
            <Eye size={48} className="mx-auto mb-4 text-warning opacity-60" />
            <h3 className="text-lg font-semibold text-white mb-2">{t('visualization.selectCoinPrompt')}</h3>
            <p className="text-text-muted text-sm">
              {t('visualization.selectCoinHint')}
            </p>
          </div>
        )}

        {!isLoading && selectedUnderlyings.length > 0 && allData.length === 0 && (
          <div className="professional-card p-8 text-center">
            <BarChart3 size={48} className="mx-auto mb-4 text-warning opacity-60" />
            <h3 className="text-lg font-semibold text-white mb-2">{t('common.noData')}</h3>
            <p className="text-text-muted text-sm mb-4">
              {t('visualization.noDataFilterHint')}
            </p>
            <ul className="text-left text-text-muted text-sm space-y-1 max-w-md mx-auto">
              <li>• {t('visualization.tryMoreDays')}</li>
              <li>• {t('visualization.tryOtherCoins')}</li>
              <li>• {t('visualization.checkDatabase')}</li>
            </ul>
            <div className="text-xs text-text-secondary mt-4">
              <p>{t('visualization.rawDataCount')}: {rawData.length}</p>
              <p>{t('visualization.filteredDataCount')}: {allData.length}</p>
            </div>
          </div>
        )}

        {/* ── Data Visualization Tabs ───────────────────────────────────── */}
        {!isLoading && selectedUnderlyings.length > 0 && allData.length > 0 && (
          <Tabs tabs={TABS}>
          {(active) => {
            /* ───────────────────── ANOMALY TAB ───────────────────── */
            if (active === 'anomaly') {
              return (
                <div className="space-y-4">
                  {anomalies.length === 0 && (
                    <div className="professional-card p-6 text-center">
                      <Activity size={40} className="mx-auto mb-3 text-text-muted opacity-50" />
                      <p className="text-text-muted text-sm">{t('visualization.noAnomaliesDetected') || 'No anomalies detected in the selected period.'}</p>
                      <p className="text-xs text-text-muted mt-1 opacity-60">{t('common.dataRows')}: {allData.length.toLocaleString()}</p>
                    </div>
                  )}
                  {anomalies.length > 0 && (
                  <>
                  {/* Anomaly Bubble Scatter — continuous color by score */}
                  <div className="professional-card p-4">
                    <h3 className="text-sm font-semibold text-white mb-2">
                      {t('visualization.anomalyBubbleChart')}
                    </h3>
                    <PlotlyChart
                      data={anomalyBubbleData}
                      layout={{
                        height: 440,
                        xaxis: { title: { text: 'Strike Price ($)', font: { size: 11 } } },
                        yaxis: { title: { text: 'Volume Ratio (×)', font: { size: 11 } } },
                        hovermode: 'closest' as const,
                        showlegend: false,
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Anomaly Count by Hour */}
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-2">
                        {t('visualization.anomalyTimeDistribution')}
                      </h3>
                      <PlotlyChart
                        data={anomalyByHourData}
                        layout={{
                          height: 300,
                          xaxis: { title: { text: 'Hour (UTC)', font: { size: 10 } }, tickfont: { size: 9 } },
                          yaxis: { title: { text: 'Anomaly Count', font: { size: 10 } }, tickfont: { size: 9 } },
                          showlegend: false,
                        }}
                      />
                    </div>

                    {/* Volume Ratio Distribution */}
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-2">
                        {t('visualization.anomalyRatioDistribution')}
                      </h3>
                      <PlotlyChart
                        data={volRatioHistData.traces}
                        layout={{
                          height: 300,
                          xaxis: { title: { text: 'Volume Ratio (×)', font: { size: 10 } }, tickfont: { size: 9 } },
                          yaxis: { title: { text: 'Count', font: { size: 10 } }, tickfont: { size: 9 } },
                          showlegend: false,
                          annotations: volRatioHistData.annotations,
                          shapes: volRatioHistData.shapes,
                        }}
                      />
                    </div>
                  </div>

                  {/* Anomaly Table */}
                  <DataTable data={anomalies.slice(0, 200)} columns={anomalyColumns} pageSize={20} />
                  </>
                  )}
                </div>
              )
            }

            /* ───────────────────── VOLUME TAB ────────────────────── */
            if (active === 'volume') {
              return (
                <div className="space-y-4">
                  {/* Call vs Put Volume Distribution */}
                  <div className="professional-card p-4">
                    <h3 className="text-sm font-semibold text-white mb-2">{t('visualization.volumeDistCallPut')}</h3>
                    <PlotlyChart
                      data={volumeHistByType.traces}
                      layout={{
                        height: 380,
                        barmode: 'overlay' as const,
                        xaxis: { title: { text: t('charts.volume'), font: { size: 11 } } },
                        yaxis: { title: { text: t('charts.frequency'), font: { size: 11 } } },
                        annotations: volumeHistByType.annotations,
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Volume vs Strike (log y) */}
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-2">{t('visualization.volumeVsStrikeLog')}</h3>
                      <PlotlyChart
                        data={volStrikeData}
                        layout={{
                          height: 350,
                          xaxis: { title: { text: t('charts.strikePrice'), font: { size: 11 } } },
                          yaxis: { title: { text: t('visualization.volumeLog'), font: { size: 11 } }, type: 'log' as const },
                          hovermode: 'closest' as const,
                          showlegend: false,
                        }}
                      />
                    </div>

                    {/* Exchange Donut */}
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-2">{t('visualization.exchangeVolumeShare')}</h3>
                      <PlotlyChart
                        data={exchangeDonutData.traces}
                        layout={{
                          height: 350,
                          showlegend: true,
                          annotations: exchangeDonutData.annotations,
                        }}
                      />
                    </div>
                  </div>

                  {/* Volume Heatmap: Exchange × Underlying */}
                  {volumeHeatmapData.length > 0 && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-2">
                        {t('visualization.volumeHeatmap')}
                      </h3>
                      <PlotlyChart
                        data={volumeHeatmapData}
                        layout={{
                          height: Math.max(250, exchanges.length * 60 + 100),
                          xaxis: { title: { text: 'Underlying', font: { size: 11 } }, tickfont: { size: 10 } },
                          yaxis: { tickfont: { size: 10 }, automargin: true },
                        }}
                      />
                    </div>
                  )}
                </div>
              )
            }

            /* ───────────────────── PRICE TAB ─────────────────────── */
            if (active === 'price') {
              return (
                <div className="space-y-4">
                  {/* Violin — Price Density by Exchange × Type */}
                  {priceViolinData.length > 0 && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-2">
                        {t('visualization.priceDensityViolin')}
                      </h3>
                      <PlotlyChart
                        data={priceViolinData}
                        layout={{
                          height: 440,
                          yaxis: { title: { text: 'Option Price ($)', font: { size: 11 } } },
                        } as any}
                      />
                    </div>
                  )}

                  {/* Price vs OI — log-log */}
                  <div className="professional-card p-4">
                    <h3 className="text-sm font-semibold text-white mb-2">
                      {t('visualization.priceVsOIScatter')}
                    </h3>
                    <PlotlyChart
                      data={priceOIData}
                      layout={{
                        height: 440,
                        xaxis: { title: { text: 'Option Price ($)', font: { size: 11 } }, type: 'log' as const },
                        yaxis: { title: { text: 'Open Interest', font: { size: 11 } }, type: 'log' as const },
                        hovermode: 'closest' as const,
                        showlegend: false,
                      }}
                    />
                  </div>

                  {/* Strike vs Price — faceted with trend lines */}
                  {strikePriceFacetData.length > 0 && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-2">
                        {t('visualization.strikeVsPriceTrend')}
                      </h3>
                      <PlotlyChart
                        data={strikePriceFacetData}
                        layout={{
                          height: 400,
                          xaxis: { title: { text: 'Strike Price ($)', font: { size: 11 } } },
                          yaxis: { title: { text: 'Option Price ($)', font: { size: 11 } } },
                          hovermode: 'closest' as const,
                        }}
                      />
                    </div>
                  )}
                </div>
              )
            }

            /* ───────────────────── EXCHANGE TAB ──────────────────── */
            if (active === 'exchange') {
              return (
                <div className="space-y-4">
                  {/* Stats Table */}
                  {exchangeStats.length > 0 && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-3">{t('visualization.exchangeStats')}</h3>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b border-border-primary">
                              <th className="text-left py-2 px-3 text-accent text-xs">{t('visualization.exchange')}</th>
                              <th className="text-right py-2 px-3 text-accent text-xs">{t('visualization.totalVolume')}</th>
                              <th className="text-right py-2 px-3 text-accent text-xs">{t('visualization.avgPrice')}</th>
                              <th className="text-right py-2 px-3 text-accent text-xs">{t('visualization.activeOptions')}</th>
                              <th className="text-right py-2 px-3 text-accent text-xs">{t('visualization.strikeRange')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {exchangeStats.map((s) => (
                              <tr key={s.exchange} className="border-b border-border-secondary hover:bg-white/[0.02] transition-colors">
                                <td className="py-2 px-3 text-white font-medium">{s.exchange.toUpperCase()}</td>
                                <td className="py-2 px-3 text-right font-mono text-xs">{s.totalVol.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                                <td className="py-2 px-3 text-right font-mono text-xs">${s.avgPrice.toFixed(2)}</td>
                                <td className="py-2 px-3 text-right font-mono text-xs">{s.count.toLocaleString()}</td>
                                <td className="py-2 px-3 text-right text-text-muted text-xs">${s.minStrike.toLocaleString()}–${s.maxStrike.toLocaleString()}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Market Share Pie */}
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-2">{t('visualization.marketShare')}</h3>
                      <PlotlyChart
                        data={marketShareData.traces}
                        layout={{
                          height: 350,
                          annotations: marketShareData.annotations,
                          showlegend: true,
                        }}
                      />
                    </div>

                    {/* Exchange Price Violin */}
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-2">{t('visualization.exchangePriceDensity')}</h3>
                      <PlotlyChart
                        data={exchangePriceViolin}
                        layout={{
                          height: 350,
                          yaxis: { title: { text: 'Price ($)', font: { size: 11 } } },
                        }}
                      />
                    </div>
                  </div>

                  {/* Exchange Activity Heatmap */}
                  {exchangeHourHeatmap.length > 0 && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-2">
                        {t('visualization.exchangeActivityHeatmap')}
                      </h3>
                      <PlotlyChart
                        data={exchangeHourHeatmap}
                        layout={{
                          height: Math.max(250, exchanges.length * 60 + 100),
                          xaxis: { title: { text: 'Hour (UTC)', font: { size: 11 } }, tickfont: { size: 9 } },
                          yaxis: { tickfont: { size: 10 }, automargin: true },
                        }}
                      />
                    </div>
                  )}
                </div>
              )
            }

            /* ───────────────────── STRIKE TAB ────────────────────── */
            if (active === 'strike') {
              return (
                <div className="space-y-4">
                  {/* Metric Cards */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <MetricCard
                      label={t('visualization.strikeRange')}
                      value={allData.length > 0
                        ? `$${Math.min(...allData.map((r) => r.strike_price)).toLocaleString()}–$${Math.max(...allData.map((r) => r.strike_price)).toLocaleString()}`
                        : '-'}
                      className="!p-3"
                    />
                    <MetricCard label={t('visualization.coinCount')} value={availableUnderlyings.length} className="!p-3" />
                    <MetricCard
                      label={t('visualization.avgStrike')}
                      value={allData.length > 0
                        ? `$${arrMean(allData.map((r) => r.strike_price)).toLocaleString(undefined, { maximumFractionDigits: 0 })}`
                        : '-'}
                      className="!p-3"
                    />
                    <MetricCard label={t('visualization.contractCount')} value={allData.length.toLocaleString()} className="!p-3" />
                  </div>

                  {/* Strike Histogram + KDE */}
                  <div className="professional-card p-4">
                    <h3 className="text-sm font-semibold text-white mb-2">{t('visualization.strikeDistribution')}</h3>
                    <PlotlyChart
                      data={strikeHistKDE.traces}
                      layout={{
                        height: 420,
                        xaxis: { title: { text: 'Strike Price ($)', font: { size: 11 } } },
                        yaxis: { title: { text: 'Count', font: { size: 11 } } },
                        annotations: strikeHistKDE.annotations,
                        showlegend: true,
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Underlying Pie */}
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-2">{t('visualization.underlyingVolumeShare')}</h3>
                      <PlotlyChart
                        data={underlyingPieData.traces}
                        layout={{
                          height: 350,
                          annotations: underlyingPieData.annotations,
                          showlegend: true,
                        }}
                      />
                    </div>

                    {/* Symbol Stats Table */}
                    {symbolStats.length > 0 && (
                      <div className="professional-card p-4">
                        <h3 className="text-sm font-semibold text-white mb-3">{t('visualization.coinStats')}</h3>
                        <div className="overflow-x-auto max-h-[310px] overflow-y-auto">
                          <table className="w-full text-sm">
                            <thead className="sticky top-0 bg-[#0a1a0a]">
                              <tr className="border-b border-border-primary">
                                <th className="text-left py-2 px-3 text-accent text-xs">{t('visualization.underlying')}</th>
                                <th className="text-right py-2 px-3 text-accent text-xs">{t('visualization.totalVolume')}</th>
                                <th className="text-right py-2 px-3 text-accent text-xs">{t('visualization.contractCount')}</th>
                                <th className="text-right py-2 px-3 text-accent text-xs">{t('visualization.avgPrice')}</th>
                                <th className="text-right py-2 px-3 text-accent text-xs">{t('visualization.strikeRange')}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {symbolStats.map((s) => (
                                <tr key={s.symbol} className="border-b border-border-secondary hover:bg-white/[0.02] transition-colors">
                                  <td className="py-2 px-3 text-accent font-bold">{s.symbol}</td>
                                  <td className="py-2 px-3 text-right font-mono text-xs">{s.totalVol.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                                  <td className="py-2 px-3 text-right font-mono text-xs">{s.count.toLocaleString()}</td>
                                  <td className="py-2 px-3 text-right font-mono text-xs">${s.avgPrice.toFixed(2)}</td>
                                  <td className="py-2 px-3 text-right text-text-muted text-xs">${s.minStrike.toLocaleString()}–${s.maxStrike.toLocaleString()}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Strike Heatmap: Underlying × Strike Range */}
                  {strikeHeatmapData.length > 0 && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-2">
                        {t('visualization.strikeHeatmap')}
                      </h3>
                      <PlotlyChart
                        data={strikeHeatmapData}
                        layout={{
                          height: Math.max(250, selectedUnderlyings.length * 55 + 100),
                          xaxis: { title: { text: 'Strike Range', font: { size: 11 } }, tickfont: { size: 9 }, tickangle: -30 },
                          yaxis: { tickfont: { size: 10 }, automargin: true },
                        }}
                      />
                    </div>
                  )}
                </div>
              )
            }

            /* ───────────────────── KLINE TAB ─────────────────────── */
            {
              const candles: any[] = klineResult?.data || []
              const bullishCandles = candles.filter((c) => c.signal === 'bullish')
              const bearishCandles = candles.filter((c) => c.signal === 'bearish')
              const lastPrice = candles.length > 0 ? candles[candles.length - 1].close : 0
              const firstPrice = candles.length > 0 ? candles[0].open : 0
              const priceChange = firstPrice > 0 ? ((lastPrice - firstPrice) / firstPrice * 100) : 0

              // Volume moving average
              const volumes = candles.map((c) => c.volume as number)
              const maWindow = Math.min(20, Math.max(3, Math.floor(candles.length / 5)))
              const volMA = movingAvg(volumes, maWindow)

              return (
                <div className="space-y-4">
                  {/* Controls */}
                  <div className="flex gap-3 flex-wrap items-center">
                    {(marketFilters.market === 'crypto' ? ['BTC', 'ETH'] : []).map((s) => (
                      <button
                        key={s}
                        onClick={() => setKlineSymbol(s)}
                        className={`px-3 py-1.5 text-xs rounded-lg border transition-all ${
                          klineSymbol === s
                            ? 'bg-accent text-black border-accent font-bold shadow-[0_0_8px_rgba(255,193,7,0.3)]'
                            : 'border-border-primary text-text-muted hover:border-accent/50 hover:text-white'
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                    <select value={klineTimeframe} onChange={(e) => setKlineTimeframe(e.target.value)} className="input-field text-xs px-2 py-1">
                      {['15m', '1h', '4h', '1d'].map((tf) => <option key={tf} value={tf}>{tf}</option>)}
                    </select>
                    <select value={klineExchange} onChange={(e) => setKlineExchange(e.target.value)} disabled={marketFilters.market === 'us_equity'} className="input-field text-xs px-2 py-1 disabled:opacity-50">
                      {['okx', 'binance'].map((ex) => <option key={ex} value={ex}>{ex}</option>)}
                    </select>
                  </div>

                  {/* Metrics */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <MetricCard
                      label={t('visualization.currentPrice')}
                      value={lastPrice > 0 ? `$${lastPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : '-'}
                      className="!p-3"
                    />
                    <MetricCard
                      label={t('visualization.priceChange')}
                      value={`${priceChange >= 0 ? '+' : ''}${priceChange.toFixed(2)}%`}
                      deltaType={priceChange >= 0 ? 'positive' : 'negative'}
                      className="!p-3"
                    />
                    <MetricCard label={t('visualization.bullishSignals')} value={bullishCandles.length} deltaType="positive" className="!p-3" />
                    <MetricCard label={t('visualization.bearishSignals')} value={bearishCandles.length} deltaType="negative" className="!p-3" />
                  </div>

                  {candles.length > 0 ? (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-2">
                        {klineSymbol}/USDT {t('visualization.kline')} ({klineExchange.toUpperCase()} — {klineTimeframe})
                      </h3>
                      <PlotlyChart
                        data={[
                          /* ── Candlestick (top pane — 70%) ────────────────── */
                          {
                            type: 'candlestick' as const,
                            x: candles.map((c) => new Date(c.timestamp)),
                            open: candles.map((c) => c.open),
                            high: candles.map((c) => c.high),
                            low: candles.map((c) => c.low),
                            close: candles.map((c) => c.close),
                            increasing: { line: { color: CHART_COLORS.bullish }, fillcolor: 'rgba(38,166,154,0.85)' },
                            decreasing: { line: { color: CHART_COLORS.bearish }, fillcolor: 'rgba(239,83,80,0.85)' },
                            yaxis: 'y',
                            name: klineSymbol,
                            showlegend: false,
                          },
                          /* ── Volume bars (bottom pane — 30%) green/red ───── */
                          {
                            type: 'bar' as const,
                            x: candles.map((c) => new Date(c.timestamp)),
                            y: candles.map((c) => c.volume),
                            marker: {
                              color: candles.map((c) =>
                                c.close >= c.open
                                  ? 'rgba(38,166,154,0.45)'
                                  : 'rgba(239,83,80,0.45)'
                              ),
                            },
                            yaxis: 'y2',
                            showlegend: false,
                            hovertemplate: 'Vol: %{y:,.0f}<extra></extra>',
                          },
                          /* ── Volume MA line (bottom pane) ────────────────── */
                          {
                            type: 'scatter' as const,
                            mode: 'lines' as const,
                            x: candles.map((c) => new Date(c.timestamp)),
                            y: volMA,
                            line: { color: CHART_COLORS.accent, width: 1.5 },
                            yaxis: 'y2',
                            name: `Vol MA(${maWindow})`,
                            hovertemplate: `Vol MA(${maWindow}): %{y:,.0f}<extra></extra>`,
                            connectgaps: false,
                          },
                          /* ── Bullish signals ─────────────────────────────── */
                          {
                            type: 'scatter' as const,
                            mode: 'markers+text' as const,
                            name: t('visualization.bullish'),
                            x: bullishCandles.map((c) => new Date(c.timestamp)),
                            y: bullishCandles.map((c) => c.low * 0.996),
                            text: bullishCandles.map((c) =>
                              c.confidence != null ? `${(c.confidence * 100).toFixed(0)}%` : ''
                            ),
                            textposition: 'bottom center' as const,
                            textfont: { size: 8, color: CHART_COLORS.bullish },
                            marker: {
                              color: CHART_COLORS.bullish,
                              symbol: 'triangle-up',
                              size: 13,
                              line: { width: 1, color: 'rgba(255,255,255,0.6)' },
                            },
                            yaxis: 'y',
                            hovertemplate: '<b>Bullish Signal</b><br>Low: $%{y:,.2f}<extra></extra>',
                          },
                          /* ── Bearish signals ─────────────────────────────── */
                          {
                            type: 'scatter' as const,
                            mode: 'markers+text' as const,
                            name: t('visualization.bearish'),
                            x: bearishCandles.map((c) => new Date(c.timestamp)),
                            y: bearishCandles.map((c) => c.high * 1.004),
                            text: bearishCandles.map((c) =>
                              c.confidence != null ? `${(c.confidence * 100).toFixed(0)}%` : ''
                            ),
                            textposition: 'top center' as const,
                            textfont: { size: 8, color: CHART_COLORS.bearish },
                            marker: {
                              color: CHART_COLORS.bearish,
                              symbol: 'triangle-down',
                              size: 13,
                              line: { width: 1, color: 'rgba(255,255,255,0.6)' },
                            },
                            yaxis: 'y',
                            hovertemplate: '<b>Bearish Signal</b><br>High: $%{y:,.2f}<extra></extra>',
                          },
                        ]}
                        layout={{
                          height: 620,
                          xaxis: {
                            rangeslider: { visible: false },
                            domain: [0, 1],
                          },
                          yaxis: {
                            title: { text: 'Price (USDT)', font: { size: 11 } },
                            domain: [0.30, 1],
                            tickformat: ',.0f',
                          },
                          yaxis2: {
                            title: { text: 'Volume', font: { size: 10, color: CHART_COLORS.textMuted } },
                            domain: [0, 0.24],
                            tickfont: { size: 9 },
                          },
                          shapes: lastPrice > 0
                            ? [hLine(lastPrice, CHART_COLORS.currentPrice, 'dot', 1)]
                            : [],
                          annotations: lastPrice > 0
                            ? [chartAnnotation(
                                `Last: $${lastPrice.toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
                                1.01, lastPrice,
                                { xref: 'paper' as any, font: { size: 9, color: CHART_COLORS.currentPrice } },
                              )]
                            : [],
                        }}
                      />
                    </div>
                  ) : (
                    <div className="professional-card p-4 text-center py-12">
                      <div className="text-text-muted text-sm space-y-1">
                        <p>{t('visualization.klineLoading')}</p>
                        <p className="text-xs opacity-60">{t('visualization.klineLoadingHint')}</p>
                      </div>
                    </div>
                  )}
                </div>
              )
            }
            }}
          </Tabs>
        )}
      </div>
    </AppLayout>
  )
}
