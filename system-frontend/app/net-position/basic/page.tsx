'use client'

import { useState, useMemo } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import MarketDataQualityStrip from '@/components/layout/MarketDataQualityStrip'
import { PageMetaStrip } from '@/components/layout/PageMetaStrip'
import { PermissionNotice } from '@/components/ui/PermissionNotice'
import MetricCard from '@/components/ui/MetricCard'
import DataTable from '@/components/ui/DataTable'
import Tabs from '@/components/ui/Tabs'
import PlotlyChart from '@/components/charts/PlotlyChart'
import {
  CHART_COLORS, YAXIS2_DEFAULTS, hLine, vLine, chartAnnotation, NET_POSITION_COLORSCALE,
} from '@/components/charts/ChartTheme'
import { useNetPositionSnapshot } from '@/lib/hooks/useNetPosition'
import { useChipAnalysis } from '@/lib/hooks/useAdvancedData'
import { useEquityOptionAnalysis } from '@/lib/market-data-api'
import { normalizeExchangeDisplay } from '@/lib/utils/exchangeNormalization'
import { useAuth } from '@/lib/auth'
import { useMarketFilters } from '@/lib/market-filters'
import { type ColumnDef } from '@tanstack/react-table'
import type { ChipAnalysisSnapshot, NetPositionRecord } from '@/lib/types'
import { BarChart3, TrendingUp, Activity, Target, Crosshair } from 'lucide-react'
import { useTranslation } from '@/lib/i18n'

// Simple Gaussian smoothing for professional curve presentation
function smooth(arr: number[], window: number = 5): number[] {
  if (arr.length <= window) return arr
  const result: number[] = []
  const half = Math.floor(window / 2)
  for (let i = 0; i < arr.length; i++) {
    let sum = 0, count = 0
    for (let j = Math.max(0, i - half); j <= Math.min(arr.length - 1, i + half); j++) {
      sum += arr[j]; count++
    }
    result.push(sum / count)
  }
  return result
}

export default function BasicNetPositionPage() {
  const { t } = useTranslation()
  const { canAccess } = useAuth()
  const canViewChipAnalysis = canAccess('gamma_monitor')
  const marketFilters = useMarketFilters()
  const isUsEquity = marketFilters.market === 'us_equity'
  const underlying = marketFilters.underlying
  const expiry = marketFilters.expiry
  const [selectedSymbols, setSelectedSymbols] = useState<string[]>(['BTC', 'ETH'])
  const [selectedExchanges, setSelectedExchanges] = useState<string[]>(['Deribit', 'OKX', 'Binance'])
  // Reduced limit from 5000 to 2000 for better performance
  const snapshotQuery = useNetPositionSnapshot(2000, !isUsEquity, marketFilters.market)
  const equityQuery = useEquityOptionAnalysis(underlying, isUsEquity && canViewChipAnalysis)
  const isLoading = isUsEquity ? equityQuery.isLoading : snapshotQuery.isLoading
  const { data: chipResult } = useChipAnalysis(
    selectedSymbols.join(','),
    selectedExchanges.map(e => e.toLowerCase()).join(','),
    6,
    7,
    canViewChipAnalysis,
    marketFilters.market,
  )

  const allData = useMemo(() => {
    if (isUsEquity) {
      return (equityQuery.data?.analysis.records || []).flatMap((row) => {
        if (row.strike_price == null) return []
        const callOI = row.option_kind === 'call' ? row.open_interest || 0 : 0
        const putOI = row.option_kind === 'put' ? row.open_interest || 0 : 0
        return [{
          underlying: underlying.toUpperCase(),
          exchange: 'QDP',
          strike_price: row.strike_price,
          expiry_date: row.expiry_date,
          call_oi: callOI,
          put_oi: putOI,
          net_position: callOI - putOI,
          pcr_oi: callOI > 0 ? putOI / callOI : 0,
          pcr_volume: 0,
          volume: row.session_volume || 0,
          label: `${underlying} ${row.strike_price}`,
          meta_info: { metric: 'observed_open_interest' },
        }]
      })
    }

    return (snapshotQuery.data?.data || []).map((r) => ({
      ...r,
      // Use asset-equivalent OI fields when available (cross-exchange normalized by ctVal)
      call_oi: (r as any).call_oi_btc ?? r.call_oi,
      put_oi: (r as any).put_oi_btc ?? r.put_oi,
      net_position: (r as any).net_position_btc ?? r.net_position,
      exchange: normalizeExchangeDisplay(r.exchange),
      underlying: String(r.underlying || '').toUpperCase(),
    }))
  }, [equityQuery.data, isUsEquity, snapshotQuery.data, underlying])

  const expiryOptions = useMemo(
    () => Array.from(new Set(allData.map((row) => row.expiry_date).filter(Boolean) as string[])).sort(),
    [allData],
  )

  const filteredData = useMemo(
    () => allData.filter((r) => isUsEquity
      ? r.underlying === underlying.toUpperCase() && r.exchange === 'QDP'
      : selectedSymbols.includes(r.underlying) && selectedExchanges.includes(r.exchange)
    ).filter((r) => expiry === 'all' || r.expiry_date === expiry),
    [allData, expiry, isUsEquity, selectedSymbols, selectedExchanges, underlying]
  )

  const symbols = useMemo(() => {
    const set = new Set(allData.map((r) => r.underlying))
    return Array.from(set).sort()
  }, [allData])

  const exchanges = useMemo(() => {
    const set = new Set(allData.map((r) => r.exchange))
    return Array.from(set).sort()
  }, [allData])

  // OI display unit: single asset → asset name (BTC/ETH), mixed → 'Contracts'
  const oiUnit = useMemo(() => {
    const activeSymbols = selectedSymbols.filter((s) =>
      filteredData.some((r) => r.underlying === s)
    )
    if (activeSymbols.length === 1) return activeSymbols[0]
    return 'Contracts'
  }, [selectedSymbols, filteredData])

  // ── Table columns ─────────────────────────────────────────────────────
  const columns: ColumnDef<NetPositionRecord, any>[] = useMemo(() => [
    { accessorKey: 'underlying', header: t('netPosition.colUnderlying') },
    { accessorKey: 'exchange', header: t('netPosition.colExchange') },
    { accessorKey: 'strike_price', header: t('netPosition.colStrike'), cell: ({ getValue }) => Number(getValue()).toLocaleString() },
    { accessorKey: 'call_oi', header: `Call OI (${oiUnit})`, cell: ({ getValue }) => <span className="text-call">{Number(getValue()).toLocaleString()}</span> },
    { accessorKey: 'put_oi', header: `Put OI (${oiUnit})`, cell: ({ getValue }) => <span className="text-put">{Number(getValue()).toLocaleString()}</span> },
    { accessorKey: 'net_position', header: t('netPosition.colNetPosition'),
      cell: ({ getValue }) => {
        const v = Number(getValue())
        return <span className={v > 0 ? 'text-call font-bold' : v < 0 ? 'text-put font-bold' : ''}>{v.toLocaleString()}</span>
      },
    },
    { accessorKey: 'pcr_oi', header: 'PCR(OI)', cell: ({ getValue }) => Number(getValue()).toFixed(3) },
    { accessorKey: 'volume', header: t('netPosition.colVolume'), cell: ({ getValue }) => Number(getValue()).toLocaleString() },
    { accessorKey: 'label', header: t('netPosition.colLabel') },
  ], [t])

  const MAIN_TABS = useMemo(() => [
    { key: 'overview', label: t('netPosition.overviewTab') },
    { key: 'term', label: t('netPosition.termStructureTab') },
    { key: 'chip', label: t('netPosition.chipAnalysisTab') },
  ], [t])

  // ─── Aggregate by strike ─────────────────────────────────────────────────
  const strikeAgg = useMemo(() => {
    const map: Record<number, { callOI: number; putOI: number; vol: number; pcrOI: number; count: number }> = {}
    filteredData.forEach((r) => {
      if (!map[r.strike_price]) map[r.strike_price] = { callOI: 0, putOI: 0, vol: 0, pcrOI: 0, count: 0 }
      map[r.strike_price].callOI += r.call_oi
      map[r.strike_price].putOI += r.put_oi
      map[r.strike_price].vol += r.volume || 0
      map[r.strike_price].pcrOI += r.pcr_oi || 0
      map[r.strike_price].count += 1
    })
    return Object.entries(map)
      .map(([k, v]) => ({
        strike: Number(k),
        callOI: v.callOI,
        putOI: v.putOI,
        netOI: v.callOI - v.putOI,
        totalOI: v.callOI + v.putOI,
        vol: v.vol,
        pcr: v.callOI > 0 ? v.putOI / v.callOI : 0,
      }))
      .sort((a, b) => a.strike - b.strike)
  }, [filteredData])

  // ─── Key Metrics ──────────────────────────────────────────────────────────
  const totalCallOI = filteredData.reduce((s, r) => s + r.call_oi, 0)
  const totalPutOI = filteredData.reduce((s, r) => s + r.put_oi, 0)
  const overallPCR = totalCallOI > 0 ? totalPutOI / totalCallOI : 0

  // Max Pain = strike where total loss is minimized
  const maxPainStrike = useMemo(() => {
    if (strikeAgg.length < 3) return 0
    const strikes = strikeAgg.map((s) => s.strike)
    let minLoss = Infinity, best = strikes[0]
    for (const testStrike of strikes) {
      let loss = 0
      strikeAgg.forEach((s) => {
        if (testStrike > s.strike) loss += (testStrike - s.strike) * s.putOI
        if (testStrike < s.strike) loss += (s.strike - testStrike) * s.callOI
      })
      if (loss < minLoss) { minLoss = loss; best = testStrike }
    }
    return best
  }, [strikeAgg])

  // Top Long/Short positions
  const topPositions = useMemo(() => {
    const sorted = [...strikeAgg].sort((a, b) => b.netOI - a.netOI)
    return {
      topLong: sorted.slice(0, 3),
      topShort: sorted.slice(-3).reverse(),
    }
  }, [strikeAgg])

  // ─── Chart 1: Butterfly Bar (Call/Put OI by Strike) ───────────────────────
  const butterflyChart = useMemo(() => {
    if (strikeAgg.length === 0) return { data: [], layout: {} }
    const strikes = strikeAgg.map((s) => s.strike)
    return {
      data: [
        {
          type: 'bar' as const,
          name: 'Call OI',
          x: strikes,
          y: strikeAgg.map((s) => s.callOI),
          marker: { color: CHART_COLORS.call, opacity: 0.85 },
          hovertemplate: 'Strike: %{x}<br>Call OI: %{y:,.0f}<extra></extra>',
        },
        {
          type: 'bar' as const,
          name: 'Put OI',
          x: strikes,
          y: strikeAgg.map((s) => -s.putOI),
          marker: { color: CHART_COLORS.put, opacity: 0.85 },
          hovertemplate: 'Strike: %{x}<br>Put OI: %{customdata:,.0f}<extra></extra>',
          customdata: strikeAgg.map((s) => s.putOI),
        },
      ],
      layout: {
        height: 480,
        barmode: 'relative' as const,
        xaxis: { title: { text: t('charts.strikePrice'), font: { size: 11 } }, rangeslider: { visible: false } },
        yaxis: { title: { text: `${t('charts.openInterest')} (${oiUnit} Equivalent)`, font: { size: 11 } } },
        shapes: [
          ...(maxPainStrike > 0 ? [vLine(maxPainStrike, CHART_COLORS.maxPain, 'dash', 2)] : []),
        ],
        annotations: [
          ...(maxPainStrike > 0 ? [chartAnnotation(
            `Max Pain: $${maxPainStrike.toLocaleString()}`,
            maxPainStrike, 1,
            { yref: 'paper' as any, yanchor: 'bottom' as any, font: { color: CHART_COLORS.maxPain, size: 10 } }
          )] : []),
        ],
      },
    }
  }, [strikeAgg, maxPainStrike, t])

  // ─── Chart 2: Smoothed Net Position Curve ─────────────────────────────────
  const netPosCurve = useMemo(() => {
    if (strikeAgg.length < 3) return { data: [], layout: {} }
    const strikes = strikeAgg.map((s) => s.strike)
    const rawNet = strikeAgg.map((s) => s.netOI)
    const smoothed = smooth(rawNet, 7)
    const { topLong, topShort } = topPositions

    return {
      data: [
        // Smoothed net position line
        {
          type: 'scatter' as const,
          mode: 'lines' as const,
          name: `${t('charts.netPosition')} (smoothed)`,
          x: strikes,
          y: smoothed,
          line: { color: CHART_COLORS.accent, width: 2.5, shape: 'spline' as const },
          fill: 'tozeroy' as const,
          fillcolor: 'rgba(255,193,7,0.08)',
          hovertemplate: 'Strike: %{x}<br>Net OI: %{y:,.0f}<extra></extra>',
        },
        // Zero baseline
        {
          type: 'scatter' as const,
          mode: 'lines' as const,
          x: [Math.min(...strikes), Math.max(...strikes)],
          y: [0, 0],
          line: { color: 'rgba(255,255,255,0.15)', dash: 'dot' as const, width: 1 },
          showlegend: false,
          hoverinfo: 'skip' as const,
        },
        // Top 3 Long markers
        {
          type: 'scatter' as const,
          mode: 'markers+text' as const,
          name: 'Top Long',
          x: topLong.map((p) => p.strike),
          y: topLong.map((p) => p.netOI),
          marker: { color: CHART_COLORS.call, size: 12, symbol: 'triangle-up', line: { color: 'white', width: 1 } },
          text: topLong.map((_, i) => `L${i + 1}`),
          textposition: 'top center' as const,
          textfont: { size: 9, color: CHART_COLORS.call },
          hovertemplate: '%{x}: Net %{y:,.0f}<extra>Long</extra>',
        },
        // Top 3 Short markers
        {
          type: 'scatter' as const,
          mode: 'markers+text' as const,
          name: 'Top Short',
          x: topShort.map((p) => p.strike),
          y: topShort.map((p) => p.netOI),
          marker: { color: CHART_COLORS.put, size: 12, symbol: 'triangle-down', line: { color: 'white', width: 1 } },
          text: topShort.map((_, i) => `S${i + 1}`),
          textposition: 'bottom center' as const,
          textfont: { size: 9, color: CHART_COLORS.put },
          hovertemplate: '%{x}: Net %{y:,.0f}<extra>Short</extra>',
        },
      ],
      layout: {
        height: 420,
        xaxis: { title: { text: t('charts.strike'), font: { size: 11 } } },
        yaxis: { title: { text: `${t('charts.netPosition')} (Call OI − Put OI, ${oiUnit})`, font: { size: 11 } }, zeroline: true, zerolinecolor: 'rgba(255,255,255,0.2)' },
        shapes: [
          ...(maxPainStrike > 0 ? [vLine(maxPainStrike, CHART_COLORS.maxPain, 'dash', 1.5)] : []),
        ],
        annotations: [
          ...(maxPainStrike > 0 ? [chartAnnotation(
            `Max Pain $${maxPainStrike.toLocaleString()}`,
            maxPainStrike, 1,
            { yref: 'paper' as any, yanchor: 'top' as any, font: { color: CHART_COLORS.maxPain, size: 9 } }
          )] : []),
        ],
      },
    }
  }, [strikeAgg, maxPainStrike, topPositions, t])

  // ─── Chart 3: PCR Curve with Thresholds ───────────────────────────────────
  const pcrCurve = useMemo(() => {
    if (strikeAgg.length < 3) return { data: [], layout: {} }
    const strikes = strikeAgg.map((s) => s.strike)
    const pcrRaw = strikeAgg.map((s) => s.pcr)
    const pcrSmoothed = smooth(pcrRaw, 5)

    return {
      data: [
        {
          type: 'scatter' as const,
          mode: 'lines+markers' as const,
          name: 'PCR(OI)',
          x: strikes,
          y: pcrSmoothed,
          line: { color: CHART_COLORS.info, width: 2 },
          marker: { size: 3, color: CHART_COLORS.info },
          hovertemplate: 'Strike: %{x}<br>PCR: %{y:.3f}<extra></extra>',
        },
      ],
      layout: {
        height: 350,
        xaxis: { title: { text: t('charts.strike'), font: { size: 11 } } },
        yaxis: { title: { text: 'PCR (Put/Call Ratio)', font: { size: 11 } }, rangemode: 'tozero' as const },
        shapes: [
          hLine(1.0, CHART_COLORS.put, 'dash', 1.5),
          hLine(0.5, 'rgba(255,255,255,0.25)', 'dot', 1),
          hLine(1.5, 'rgba(255,255,255,0.25)', 'dot', 1),
        ],
        annotations: [
          chartAnnotation('Bearish Zone', 1, 1.5, { xref: 'paper' as any, font: { color: CHART_COLORS.put, size: 9 }, bgcolor: 'rgba(0,0,0,0)' }),
          chartAnnotation('Bullish Zone', 1, 0.3, { xref: 'paper' as any, font: { color: CHART_COLORS.call, size: 9 }, bgcolor: 'rgba(0,0,0,0)' }),
          chartAnnotation('PCR = 1.0', 0.02, 1.02, { xref: 'paper' as any, font: { color: CHART_COLORS.put, size: 8 }, bgcolor: 'rgba(0,0,0,0)' }),
        ],
      },
    }
  }, [strikeAgg, t])

  // ─── Chart 4: Exchange Comparison (grouped bar + PCR) ─────────────────────
  const exchangeChart = useMemo(() => {
    const exMap: Record<string, { callOI: number; putOI: number }> = {}
    filteredData.forEach((r) => {
      if (!exMap[r.exchange]) exMap[r.exchange] = { callOI: 0, putOI: 0 }
      exMap[r.exchange].callOI += r.call_oi
      exMap[r.exchange].putOI += r.put_oi
    })
    const exchanges = Object.keys(exMap).sort()
    if (exchanges.length === 0) return null
    return {
      data: [
        {
          type: 'bar' as const, name: 'Call OI', x: exchanges,
          y: exchanges.map((e) => exMap[e].callOI),
          marker: { color: CHART_COLORS.call, opacity: 0.85 },
          hovertemplate: '%{x}<br>Call OI: %{y:,.0f}<extra></extra>',
        },
        {
          type: 'bar' as const, name: 'Put OI', x: exchanges,
          y: exchanges.map((e) => exMap[e].putOI),
          marker: { color: CHART_COLORS.put, opacity: 0.85 },
          hovertemplate: '%{x}<br>Put OI: %{y:,.0f}<extra></extra>',
        },
        {
          type: 'scatter' as const, mode: 'lines+markers+text' as const, name: 'PCR',
          x: exchanges,
          y: exchanges.map((e) => exMap[e].callOI > 0 ? exMap[e].putOI / exMap[e].callOI : 0),
          text: exchanges.map((e) => (exMap[e].callOI > 0 ? exMap[e].putOI / exMap[e].callOI : 0).toFixed(2)),
          textposition: 'top center' as const,
          textfont: { size: 10, color: CHART_COLORS.accent },
          line: { color: CHART_COLORS.accent, width: 2 },
          marker: { size: 8, color: CHART_COLORS.accent },
          yaxis: 'y2',
        },
      ],
      layout: {
        height: 380,
        barmode: 'group' as const,
        yaxis: { title: { text: `${t('charts.openInterest')} (${oiUnit})`, font: { size: 11 } } },
        yaxis2: { ...YAXIS2_DEFAULTS, title: { text: 'PCR', font: { size: 11, color: CHART_COLORS.accent } }, range: [0, 3] },
        shapes: [hLine(1.0, 'rgba(255,193,7,0.3)', 'dash', 1)],
      },
    }
  }, [filteredData, t])

  // ─── Chart 5: Term Structure (by expiry) ──────────────────────────────────
  const termStructure = useMemo(() => {
    const expiryMap: Record<string, { callOI: number; putOI: number; netOI: number }> = {}
    filteredData.forEach((r) => {
      const exp = r.expiry_date ? r.expiry_date.split('T')[0] : ''
      if (!exp) return
      if (!expiryMap[exp]) expiryMap[exp] = { callOI: 0, putOI: 0, netOI: 0 }
      expiryMap[exp].callOI += r.call_oi
      expiryMap[exp].putOI += r.put_oi
      expiryMap[exp].netOI += r.net_position
    })
    const expiries = Object.keys(expiryMap).sort()
    if (expiries.length < 2) return null

    return {
      data: [
        {
          type: 'bar' as const, name: t('charts.netPosition'),
          x: expiries, y: expiries.map((e) => expiryMap[e].netOI),
          marker: {
            color: expiries.map((e) => expiryMap[e].netOI >= 0 ? CHART_COLORS.call : CHART_COLORS.put),
            opacity: 0.8,
          },
          hovertemplate: 'Expiry: %{x}<br>Net OI: %{y:,.0f}<extra></extra>',
        },
        {
          type: 'scatter' as const, mode: 'lines+markers+text' as const, name: 'PCR(OI)',
          x: expiries,
          y: expiries.map((e) => expiryMap[e].callOI > 0 ? expiryMap[e].putOI / expiryMap[e].callOI : 0),
          text: expiries.map((e) => (expiryMap[e].callOI > 0 ? expiryMap[e].putOI / expiryMap[e].callOI : 0).toFixed(2)),
          textposition: 'top center' as const,
          textfont: { size: 9, color: CHART_COLORS.accent },
          line: { color: CHART_COLORS.accent, width: 2 },
          marker: { size: 7, color: CHART_COLORS.accent, symbol: 'diamond' },
          yaxis: 'y2',
        },
      ],
      layout: {
        height: 420,
        xaxis: { title: { text: t('netPosition.expiryDate'), font: { size: 11 } }, tickangle: -30 },
        yaxis: { title: { text: `${t('charts.netPosition')} (${oiUnit})`, font: { size: 11 } } },
        yaxis2: { ...YAXIS2_DEFAULTS, title: { text: 'PCR(OI)', font: { size: 11, color: CHART_COLORS.accent } } },
        shapes: [hLine(1.0, 'rgba(255,193,7,0.25)', 'dash', 1)],
      },
    }
  }, [filteredData, t])

  // ─── Chart 6: OI Distribution Heatmap (Strike × Expiry) ──────────────────
  // Optimized: Uses Map for O(N) instead of nested filter loops O(N*E*S)
  const oiHeatmap = useMemo(() => {
    const expirySet = new Set<string>()
    const strikeSet = new Set<number>()
    // Build lookup map: "expiry|strike" → netOI (single pass, O(N))
    const netMap = new Map<string, number>()
    filteredData.forEach((r) => {
      const exp = r.expiry_date ? r.expiry_date.split('T')[0] : ''
      if (!exp) return
      expirySet.add(exp)
      strikeSet.add(r.strike_price)
      const key = `${exp}|${r.strike_price}`
      netMap.set(key, (netMap.get(key) || 0) + r.net_position)
    })
    const expiries = Array.from(expirySet).sort()
    const strikes = Array.from(strikeSet).sort((a, b) => a - b)
    if (expiries.length < 2 || strikes.length < 3) return null

    // Sample strikes if too many
    const maxStrikes = 25
    const sampledStrikes = strikes.length > maxStrikes
      ? strikes.filter((_, i) => i % Math.ceil(strikes.length / maxStrikes) === 0)
      : strikes

    // Build matrix using Map lookup (O(1) per cell)
    const matrix: number[][] = expiries.map((exp) =>
      sampledStrikes.map((strike) => netMap.get(`${exp}|${strike}`) || 0)
    )

    return {
      data: [{
        type: 'heatmap' as const,
        z: matrix,
        x: sampledStrikes.map((s) => s.toLocaleString()),
        y: expiries,
        colorscale: NET_POSITION_COLORSCALE,
        zmid: 0,
        colorbar: {
          title: { text: 'Net OI', font: { size: 10, color: '#E8F5E8' } },
          tickfont: { size: 9, color: '#9E9E9E' },
        },
        hovertemplate: 'Strike: %{x}<br>Expiry: %{y}<br>Net OI: %{z:,.0f}<extra></extra>',
      }],
      layout: {
        height: 400,
        xaxis: { title: { text: t('charts.strike'), font: { size: 11 } }, tickangle: -45 },
        yaxis: { title: { text: t('netPosition.expiryDate'), font: { size: 11 } } },
      },
    }
  }, [filteredData, t])

  return (
    <AppLayout>
      <TopBar title={t('netPosition.basicTitle')} subtitle={t('netPosition.basicSubtitle')} />
      <div className="p-6 space-y-6 animate-fade-in">
        <PageMetaStrip tag={t('nav.netPosition')} />
        <MarketScopeBar expiryOptions={expiryOptions} />
        <MarketDataQualityStrip quality={isUsEquity && equityQuery.data ? {
          source: equityQuery.data.analysis.source,
          snapshotWrittenAt: equityQuery.data.analysis.snapshot_written_at,
          sourceAgeSeconds: equityQuery.data.analysis.source_age_seconds,
          snapshotState: equityQuery.data.analysis.snapshot_state,
          delayed: equityQuery.data.analysis.delayed,
          quality: equityQuery.data.analysis.analysis_quality,
          recordCount: allData.length,
        } : null} />
        {(snapshotQuery.error || equityQuery.error) && (
          <div className="professional-card border border-put/40 p-4 text-sm text-put">
            净头寸数据接口请求失败：{(isUsEquity ? equityQuery.error : snapshotQuery.error)?.message}
          </div>
        )}

        <div className="professional-card p-4 space-y-4">
          <div>
            <label className={`text-xs text-text-secondary block mb-2 ${isUsEquity ? 'hidden' : ''}`}>{t('netPosition.selectUnderlying')}</label>
            <div className={`flex gap-2 flex-wrap ${isUsEquity ? 'hidden' : ''}`}>
              {symbols.map((s) => (
                <button
                  key={s}
                  onClick={() => setSelectedSymbols((prev) =>
                    prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
                  )}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-all ${
                    selectedSymbols.includes(s)
                      ? 'bg-accent text-black border-accent font-bold'
                      : 'bg-transparent text-text-muted border-border-primary hover:border-accent'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs text-text-secondary block mb-2">{t('netPosition.selectExchanges')}</label>
            <div className="flex gap-2 flex-wrap">
              {exchanges.map((ex) => (
                <button
                  key={ex}
                  onClick={() =>
                    setSelectedExchanges((prev) =>
                      prev.includes(ex) ? prev.filter((x) => x !== ex) : [...prev, ex]
                    )
                  }
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-all ${
                    selectedExchanges.includes(ex)
                      ? 'bg-primary/20 text-primary-light border-primary font-bold'
                      : 'bg-transparent text-text-muted border-border-primary hover:border-primary'
                  }`}
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <MetricCard label={t('netPosition.dataRows')} value={filteredData.length.toLocaleString()} icon={<BarChart3 size={18} />} />
          <MetricCard label={`Total Call OI (${oiUnit})`} value={totalCallOI >= 1000 ? `${(totalCallOI / 1000).toFixed(1)}K` : totalCallOI.toLocaleString()} deltaType="positive" icon={<TrendingUp size={18} />} />
          <MetricCard label={`Total Put OI (${oiUnit})`} value={totalPutOI >= 1000 ? `${(totalPutOI / 1000).toFixed(1)}K` : totalPutOI.toLocaleString()} deltaType="negative" icon={<TrendingUp size={18} />} />
          <MetricCard label="Overall PCR" value={overallPCR.toFixed(3)} deltaType={overallPCR > 1 ? 'negative' : 'positive'} icon={<Activity size={18} />} />
          <MetricCard label="Max Pain" value={maxPainStrike > 0 ? `$${maxPainStrike.toLocaleString()}` : 'N/A'} icon={<Target size={18} />} />
        </div>

        <Tabs tabs={MAIN_TABS}>
          {(active) => {
            // ═══ TERM STRUCTURE TAB ═══════════════════════════════════════════
            if (active === 'term') {
              return (
                <div className="space-y-4">
                  {termStructure && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-1">{t('netPosition.termStructureNetPos')}</h3>
                      <p className="text-xs text-text-muted mb-3">{t('netPosition.termStructureDesc')}</p>
                      <PlotlyChart data={termStructure.data} layout={termStructure.layout} />
                    </div>
                  )}
                  {oiHeatmap && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-1">{t('netPosition.netPosHeatmapStrikeExpiry')}</h3>
                      <p className="text-xs text-text-muted mb-3">{t('netPosition.heatmapColorHint')}</p>
                      <PlotlyChart data={oiHeatmap.data} layout={oiHeatmap.layout} />
                    </div>
                  )}
                </div>
              )
            }

            // ═══ CHIP ANALYSIS TAB ═══════════════════════════════════════════
            if (active === 'chip') {
              if (!canViewChipAnalysis) {
                return (
                  <PermissionNotice
                    title={t('config.proRequired')}
                    description={t('config.contactUpgrade')}
                  />
                )
              }
              const chipData = chipResult?.data || {}
              const chipSymbols = Object.keys(chipData)
              return (
                <div className="space-y-4">
                  {chipSymbols.length === 0 ? (
                    <div className="professional-card p-6 text-center">
                      <p className="text-text-muted">{t('netPosition.chipDataLoading')}</p>
                      <p className="text-xs text-text-muted mt-1">
                        {t('netPosition.filteredDataCount')}: {filteredData.length.toLocaleString()}
                      </p>
                    </div>
                  ) : chipSymbols.map((sym) => {
                    const sd = chipData[sym] as ChipAnalysisSnapshot
                    const pcr = sd.pcr_analysis
                    const conc = sd.concentration
                    const sr = sd.support_resistance
                    const volSkew = sd.vol_skew
                    const chipDist = sd.chip_distribution || []
                    const strikes = chipDist.map((d) => d.strike_price)
                    const callOIs = chipDist.map((d) => d.call_oi || 0)
                    const putOIs = chipDist.map((d) => d.put_oi || 0)
                    const netOIs = chipDist.map((d) => (d.call_oi || 0) - (d.put_oi || 0))
                    const callVols = chipDist.map((d) => d.call_volume || 0)
                    const putVols = chipDist.map((d) => d.put_volume || 0)

                    return (
                      <div key={sym} className="professional-card p-4 space-y-4">
                        <h3 className="text-lg font-bold text-accent">{t('netPosition.chipAnalysisFor', { symbol: sym })}</h3>

                        {/* ─── Metric Cards ─────────────────────────────────── */}
                        <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                          <MetricCard label="PCR(OI)" value={Number.isFinite(pcr?.pcr_oi) ? pcr.pcr_oi.toFixed(3) : 'N/A'} deltaType={pcr?.pcr_oi > 1 ? 'negative' : 'positive'} className="!p-3" />
                          <MetricCard label="Call OI" value={pcr?.call_oi ? pcr.call_oi.toLocaleString() : '0'} deltaType="positive" className="!p-3" />
                          <MetricCard label="Put OI" value={pcr?.put_oi ? pcr.put_oi.toLocaleString() : '0'} deltaType="negative" className="!p-3" />
                          <MetricCard label={t('netPosition.top5Concentration')} value={conc?.top5_concentration ? `${(conc.top5_concentration * 100).toFixed(1)}%` : 'N/A'} className="!p-3" />
                          <MetricCard label={t('netPosition.top10Concentration')} value={conc?.top10_concentration ? `${(conc.top10_concentration * 100).toFixed(1)}%` : 'N/A'} className="!p-3" />
                          <MetricCard label={t('netPosition.chipHHI')} value={conc?.hhi ? conc.hhi.toFixed(4) : 'N/A'} className="!p-3" />
                        </div>

                        {/* ─── Chart 1: Chip Distribution (Butterfly + Net line) ─ */}
                        {chipDist.length > 0 && (
                          <div className="professional-card p-4">
                            <h4 className="text-sm font-semibold text-white mb-1">{t('netPosition.chipDistribution')}</h4>
                            <p className="text-xs text-text-muted mb-2">{t('netPosition.chipDistributionDesc')}</p>
                            <PlotlyChart data={[
                              { type: 'bar' as const, name: 'Call OI', x: strikes, y: callOIs,
                                marker: { color: CHART_COLORS.call, opacity: 0.8 },
                                hovertemplate: `Strike: %{x}<br>Call OI: %{y:,.0f}<extra></extra>`,
                              },
                              { type: 'bar' as const, name: 'Put OI', x: strikes,
                                y: putOIs.map((v: number) => -v),
                                marker: { color: CHART_COLORS.put, opacity: 0.8 },
                                customdata: putOIs,
                                hovertemplate: `Strike: %{x}<br>Put OI: %{customdata:,.0f}<extra></extra>`,
                              },
                              { type: 'scatter' as const, mode: 'lines+markers' as const,
                                name: t('charts.netPosition'), x: strikes, y: netOIs,
                                line: { color: CHART_COLORS.netPosition, width: 2.5 },
                                marker: { size: 4, color: CHART_COLORS.netPosition },
                                yaxis: 'y2',
                                hovertemplate: `Strike: %{x}<br>${t('charts.netPosition')}: %{y:,.0f}<extra></extra>`,
                              },
                            ]} layout={{
                              height: 420, barmode: 'relative' as const,
                              xaxis: { title: { text: t('charts.strike'), font: { size: 11 } } },
                              yaxis: { title: { text: t('charts.openInterest'), font: { size: 11 } } },
                              yaxis2: { ...YAXIS2_DEFAULTS, title: { text: t('charts.netPosition'), font: { size: 11, color: CHART_COLORS.netPosition } } },
                            }} />
                          </div>
                        )}

                        {/* ─── Chart 2: Net Position Distribution (Split bars) ─ */}
                        {chipDist.length > 0 && (
                          <div className="professional-card p-4">
                            <h4 className="text-sm font-semibold text-white mb-1">{t('netPosition.netPosBullBearDist')}</h4>
                            <p className="text-xs text-text-muted mb-2">{t('netPosition.netPosBullBearDistDesc')}</p>
                            <PlotlyChart data={[
                              { type: 'bar' as const, name: t('netPosition.bullishBias'),
                                x: strikes.filter((_: any, i: number) => netOIs[i] >= 0),
                                y: netOIs.filter((v: number) => v >= 0),
                                marker: { color: CHART_COLORS.call, opacity: 0.75 },
                                hovertemplate: `${t('netPosition.bullishBias')}<br>Strike: %{x}<br>Net OI: %{y:,.0f}<extra></extra>`,
                              },
                              { type: 'bar' as const, name: t('netPosition.bearishBias'),
                                x: strikes.filter((_: any, i: number) => netOIs[i] < 0),
                                y: netOIs.filter((v: number) => v < 0),
                                marker: { color: CHART_COLORS.put, opacity: 0.75 },
                                hovertemplate: `${t('netPosition.bearishBias')}<br>Strike: %{x}<br>Net OI: %{y:,.0f}<extra></extra>`,
                              },
                            ]} layout={{
                              height: 350,
                              xaxis: { title: { text: t('charts.strike'), font: { size: 11 } } },
                              yaxis: { title: { text: t('charts.netPosition'), font: { size: 11 } }, zeroline: true, zerolinecolor: 'rgba(255,255,255,0.2)' },
                            }} />
                          </div>
                        )}

                        {/* ─── Chart 3: Volume Distribution ────────────────── */}
                        {chipDist.length > 0 && callVols.some((v: number) => v > 0) && (
                          <div className="professional-card p-4">
                            <h4 className="text-sm font-semibold text-white mb-1">{t('netPosition.chipVolumeDistribution')}</h4>
                            <p className="text-xs text-text-muted mb-2">{t('netPosition.chipVolumeDistributionDesc')}</p>
                            <PlotlyChart data={[
                              { type: 'bar' as const, name: t('netPosition.callVolume'), x: strikes, y: callVols,
                                marker: { color: CHART_COLORS.call, opacity: 0.65 },
                                hovertemplate: `Strike: %{x}<br>Call Vol: %{y:,.0f}<extra></extra>`,
                              },
                              { type: 'bar' as const, name: t('netPosition.putVolume'), x: strikes,
                                y: putVols.map((v: number) => -v),
                                marker: { color: CHART_COLORS.put, opacity: 0.65 },
                                customdata: putVols,
                                hovertemplate: `Strike: %{x}<br>Put Vol: %{customdata:,.0f}<extra></extra>`,
                              },
                            ]} layout={{
                              height: 350, barmode: 'relative' as const,
                              xaxis: { title: { text: t('charts.strike'), font: { size: 11 } } },
                              yaxis: { title: { text: t('charts.volume'), font: { size: 11 } } },
                            }} />
                          </div>
                        )}

                        {/* ─── Support / Resistance Levels ─────────────────── */}
                        {sr.support_levels && (
                          <div className="grid grid-cols-2 gap-4">
                            <div className="professional-card p-4">
                              <h4 className="text-sm text-call mb-2 flex items-center gap-1"><Crosshair size={14} /> {t('netPosition.supportPutOI')}</h4>
                              {(sr?.support_levels || []).slice(0, 5).map((lv, i: number) => (
                                <div key={i} className="flex justify-between text-xs py-1.5 border-b border-border-secondary">
                                  <span className="text-white font-mono">${lv.price?.toLocaleString()}</span>
                                  <span className="text-call font-mono">{`${(lv.strength * 100).toFixed(0)}%`}</span>
                                </div>
                              ))}
                            </div>
                            <div className="professional-card p-4">
                              <h4 className="text-sm text-put mb-2 flex items-center gap-1"><Crosshair size={14} /> {t('netPosition.resistanceCallOI')}</h4>
                              {(sr?.resistance_levels || []).slice(0, 5).map((lv, i: number) => (
                                <div key={i} className="flex justify-between text-xs py-1.5 border-b border-border-secondary">
                                  <span className="text-white font-mono">${lv.price?.toLocaleString()}</span>
                                  <span className="text-put font-mono">{`${(lv.strength * 100).toFixed(0)}%`}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* ─── Vol Skew Summary ────────────────────────────── */}
                        {volSkew && Object.keys(volSkew).length > 0 && (
                          <div className="professional-card p-4">
                            <h4 className="text-sm font-semibold text-white mb-2">{t('netPosition.volSkewAnalysis')}</h4>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                              {volSkew.skew_25d !== undefined && (
                                <MetricCard label={t('netPosition.skew25d')} value={`${(volSkew.skew_25d * 100).toFixed(2)}%`} className="!p-3" />
                              )}
                              {volSkew.atm_iv !== undefined && (
                                <MetricCard label={t('netPosition.atmIV')} value={`${(volSkew.atm_iv * 100).toFixed(1)}%`} className="!p-3" />
                              )}
                              {volSkew.call_wing_iv !== undefined && (
                                <MetricCard label={t('netPosition.callWingIV')} value={`${(volSkew.call_wing_iv * 100).toFixed(1)}%`} deltaType="positive" className="!p-3" />
                              )}
                              {volSkew.put_wing_iv !== undefined && (
                                <MetricCard label={t('netPosition.putWingIV')} value={`${(volSkew.put_wing_iv * 100).toFixed(1)}%`} deltaType="negative" className="!p-3" />
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )
            }

            // ═══ OVERVIEW TAB (Default) ══════════════════════════════════════
            return (
              <div className="space-y-4">
                {/* Butterfly Bar: Call/Put OI Distribution */}
                {butterflyChart.data.length > 0 && (
                  <div className="professional-card p-4">
                    <h3 className="text-sm font-semibold text-white mb-1">{t('netPosition.callPutOIDist')}</h3>
                    <p className="text-xs text-text-muted mb-2">{t('netPosition.butterflyDesc')}</p>
                    <PlotlyChart data={butterflyChart.data} layout={butterflyChart.layout} />
                  </div>
                )}

                {/* Net Position Curve + PCR Curve */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {netPosCurve.data.length > 0 && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-1">{t('netPosition.netPositionCurve')}</h3>
                      <p className="text-xs text-text-muted mb-2">{t('netPosition.smoothedCurveDesc')}</p>
                      <PlotlyChart data={netPosCurve.data} layout={netPosCurve.layout} />
                    </div>
                  )}
                  {pcrCurve.data.length > 0 && (
                    <div className="professional-card p-4">
                      <h3 className="text-sm font-semibold text-white mb-1">{t('netPosition.pcrOICurve')}</h3>
                      <p className="text-xs text-text-muted mb-2">{t('netPosition.pcrZoneDesc')}</p>
                      <PlotlyChart data={pcrCurve.data} layout={pcrCurve.layout} />
                    </div>
                  )}
                </div>

                {/* Exchange Comparison (Dual-Axis) */}
                {exchangeChart && (
                  <div className="professional-card p-4">
                    <h3 className="text-sm font-semibold text-white mb-1">{t('netPosition.exchangeComparisonOI')}</h3>
                    <p className="text-xs text-text-muted mb-2">{t('netPosition.exchangeComparisonDesc')}</p>
                    <PlotlyChart data={exchangeChart.data} layout={exchangeChart.layout} />
                  </div>
                )}

                {/* Data Table (limited for performance) */}
                <DataTable data={filteredData.slice(0, 200)} columns={columns} pageSize={20} />
              </div>
            )
          }}
        </Tabs>

        {isLoading && (
          <div className="text-center py-8">
            <div className="w-8 h-8 border-2 border-primary border-t-accent rounded-full animate-spin mx-auto" />
          </div>
        )}
      </div>
    </AppLayout>
  )
}
