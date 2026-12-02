'use client'

import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import { PageMetaStrip } from '@/components/layout/PageMetaStrip'
import { useTranslation } from '@/lib/i18n'
import MetricCard from '@/components/ui/MetricCard'
import Tabs from '@/components/ui/Tabs'
import PlotlyChart from '@/components/charts/PlotlyChart'
import { CHART_COLORS, SCENE_3D, vLine, chartAnnotation } from '@/components/charts/ChartTheme'
import { LoadingState } from '@/components/ui/LoadingEmpty'
import { PermissionNotice } from '@/components/ui/PermissionNotice'
import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/lib/api'
import { useVolSurfaceModels } from '@/lib/hooks/useVisualizationData'
import { useState, useMemo, useEffect } from 'react'
import { useAuth } from '@/lib/auth'
import { useMarketFilters } from '@/lib/market-filters'
import { useEquityOptionAnalysis } from '@/lib/market-data-api'
import { canonicalExchangeKey, canonicalUnderlying, exchangeDisplayName } from '@/lib/utils/market'
import { Box, BarChart3, Activity, TrendingUp, Layers, PieChart } from 'lucide-react'

// ─── Grid interpolation helpers ──────────────────────────────────────────────

/** Safely convert a value to a finite number, returning 0 on failure */
function safeNum(v: any): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

/**
 * Create a uniform grid and fill values using inverse-distance weighting.
 * Uses spatial bucketing for O(N + gridCells × localPts) instead of O(gridCells × N).
 */
function buildSurfaceGrid(
  xs: number[],
  ys: number[],
  zs: number[],
  gridXCount = 40,
  gridYCount = 30,
): { gridX: number[]; gridY: number[]; gridZ: number[][] } | null {
  if (xs.length < 3) return null // lowered from 6 to allow sparser data

  const xMin = Math.min(...xs)
  const xMax = Math.max(...xs)
  const yMin = Math.min(...ys)
  const yMax = Math.max(...ys)
  if (xMax === xMin || yMax === yMin) return null

  // Adaptive grid: reduce resolution for sparse data
  const effectiveGridX = xs.length < 20 ? Math.min(gridXCount, 20) : gridXCount
  const effectiveGridY = xs.length < 20 ? Math.min(gridYCount, 15) : gridYCount

  const stepX = (xMax - xMin) / (effectiveGridX - 1)
  const stepY = (yMax - yMin) / (effectiveGridY - 1)

  const gridX = Array.from({ length: effectiveGridX }, (_, i) => xMin + i * stepX)
  const gridY = Array.from({ length: effectiveGridY }, (_, j) => yMin + j * stepY)

  // ── Spatial bucketing: assign each data point to a grid cell for O(1) lookup ──
  const totalBuckets = effectiveGridX * effectiveGridY
  const buckets: (number[] | null)[] = new Array(totalBuckets).fill(null)
  for (let k = 0; k < xs.length; k++) {
    const bi = Math.max(0, Math.min(effectiveGridX - 1, Math.floor((xs[k] - xMin) / stepX)))
    const bj = Math.max(0, Math.min(effectiveGridY - 1, Math.floor((ys[k] - yMin) / stepY)))
    const idx = bj * effectiveGridX + bi
    if (!buckets[idx]) buckets[idx] = []
    buckets[idx]!.push(k)
  }

  const radius = 3 // bucket search radius
  const rx = stepX * 2.5
  const ry = stepY * 2.5

  const gridZ: number[][] = Array.from({ length: effectiveGridY }, () =>
    new Array(effectiveGridX).fill(NaN)
  )

  // First pass: inverse-distance weighting using bucketed neighbor lookup
  for (let j = 0; j < effectiveGridY; j++) {
    for (let i = 0; i < effectiveGridX; i++) {
      const gx = gridX[i]
      const gy = gridY[j]
      let weightSum = 0
      let valueSum = 0

      const j0 = Math.max(0, j - radius)
      const j1 = Math.min(effectiveGridY - 1, j + radius)
      const i0 = Math.max(0, i - radius)
      const i1 = Math.min(effectiveGridX - 1, i + radius)

      for (let bj = j0; bj <= j1; bj++) {
        for (let bi = i0; bi <= i1; bi++) {
          const pts = buckets[bj * effectiveGridX + bi]
          if (!pts) continue
          for (const k of pts) {
            const dx = (xs[k] - gx) / rx
            const dy = (ys[k] - gy) / ry
            const d2 = dx * dx + dy * dy
            if (d2 < 1) {
              const w = 1 / (d2 + 0.01)
              weightSum += w
              valueSum += w * zs[k]
            }
          }
        }
      }

      if (weightSum > 0) {
        gridZ[j][i] = valueSum / weightSum
      }
    }
  }

  // Second pass: fill remaining NaN cells with nearest data point
  for (let j = 0; j < effectiveGridY; j++) {
    for (let i = 0; i < effectiveGridX; i++) {
      if (!isNaN(gridZ[j][i])) continue
      const gx = gridX[i]
      const gy = gridY[j]
      let bestDist = Infinity
      let bestVal = 0
      for (let k = 0; k < xs.length; k++) {
        const dx = (xs[k] - gx) / (xMax - xMin)
        const dy = (ys[k] - gy) / (yMax - yMin)
        const d = dx * dx + dy * dy
        if (d < bestDist) {
          bestDist = d
          bestVal = zs[k]
        }
      }
      gridZ[j][i] = bestVal
    }
  }

  return { gridX, gridY, gridZ }
}

// ─── Page component ──────────────────────────────────────────────────────────

export default function Surface3DPage() {
  const { t } = useTranslation()
  const { canAccess } = useAuth()
  const marketFilters = useMarketFilters()
  const canViewAdvancedOptions = canAccess('net_position_advanced')
  const isUsEquity = marketFilters.market === 'us_equity'
  const underlying = marketFilters.underlying || (isUsEquity ? '' : 'BTC')
  const expiry = marketFilters.expiry
  const setUnderlying = marketFilters.setUnderlying
  const [exchange, setExchange] = useState('deribit')

  const SURFACE_TABS = useMemo(() => [
    { key: 'iv', label: t('netPosition.ivSurfaceTab') },
    { key: 'oi', label: t('netPosition.oiSurfaceTab') },
    { key: 'stats', label: t('netPosition.dataStatsTab') },
    { key: 'distribution', label: t('netPosition.distributionTab') },
  ], [t])

  // Fetch vol surface model data
  const { data: volData, isLoading: isLoadingVol } = useVolSurfaceModels(
    underlying,
    exchangeDisplayName(exchange),
    7,
    canViewAdvancedOptions && !isUsEquity,
  )
  const { data: equityAnalysis, isLoading: isLoadingEquity } = useEquityOptionAnalysis(
    underlying,
    canViewAdvancedOptions && isUsEquity,
  )

  // Fetch raw option data
  const { data: optionResult, isLoading: isLoadingOptions } = useQuery({
    queryKey: ['optionData3d', underlying],
    enabled: canViewAdvancedOptions && !isUsEquity,
    queryFn: async () => {
      const { data, error } = await apiRequest<any>(`/data/options/recent?days=3`)
      if (error) throw new Error(error)
      return data
    },
    staleTime: 120 * 1000,
    refetchOnWindowFocus: false,
    retry: 2,
  })

  if (!canViewAdvancedOptions) {
    return (
      <AppLayout>
        <TopBar title={t('netPosition.surface3DTitle')} subtitle={t('netPosition.surface3DSubtitle')} />
        <div className="p-6">
          <PermissionNotice
            title={t('config.proRequired')}
            description={t('config.contactUpgrade')}
          />
        </div>
      </AppLayout>
    )
  }

  const normalizedOptions = useMemo<Array<Record<string, any> & { underlying: string; exchange_key: string }>>(() => {
    if (isUsEquity) {
      return (equityAnalysis?.analysis.records || [])
        .filter((row) => row.strike_price !== null)
        .map((row) => ({
          underlying: row.underlying,
          exchange_key: 'qdp',
          option_type: row.option_kind,
          implied_volatility: row.implied_volatility || 0,
          days_to_expiry: row.days_to_expiry,
          strike_price: row.strike_price || 0,
          open_interest: row.open_interest || 0,
          volume: row.session_volume || 0,
          price: 0,
          expiry_date: row.expiry_date,
        }))
    }
    if (!optionResult?.data) return []
    return optionResult.data.map((r: any) => ({
      ...r,
      underlying: canonicalUnderlying(r.underlying),
      exchange_key: canonicalExchangeKey(r.exchange),
      // Ensure numeric fields are actual numbers (backend may return strings)
      implied_volatility: safeNum(r.implied_volatility),
      days_to_expiry: safeNum(r.days_to_expiry),
      strike_price: safeNum(r.strike_price),
      open_interest: safeNum(r.open_interest),
      volume: safeNum(r.volume),
      price: safeNum(r.price),
    }))
  }, [isUsEquity, equityAnalysis, optionResult])

  const availableUnderlyings = useMemo<string[]>(
    () => Array.from(new Set(normalizedOptions.map((r: any) => String(r.underlying)))).sort(),
    [normalizedOptions],
  )

  const availableExchanges = useMemo<string[]>(
    () => Array.from(new Set(normalizedOptions.map((r: any) => String(r.exchange_key)))).sort(),
    [normalizedOptions],
  )
  const expiryOptions = useMemo(
    () => Array.from(new Set(normalizedOptions.map((r: any) => r.expiry_date).filter(Boolean).map((value: string) => value.slice(0, 10)))).sort(),
    [normalizedOptions],
  )

  useEffect(() => {
    if (availableUnderlyings.length > 0 && !availableUnderlyings.includes(underlying)) {
      setUnderlying(availableUnderlyings[0])
    }
  }, [availableUnderlyings, underlying])

  useEffect(() => {
    if (availableExchanges.length > 0 && !availableExchanges.includes(exchange)) {
      setExchange(availableExchanges[0])
    }
  }, [availableExchanges, exchange])

  // Filter to selected underlying & exchange
  const filtered = useMemo(() => {
    if (normalizedOptions.length === 0) return []
    return normalizedOptions.filter(
      (r: any) => r.underlying === underlying && r.exchange_key === exchange
        && (expiry === 'all' || String(r.expiry_date || '').slice(0, 10) === expiry)
    )
  }, [expiry, normalizedOptions, underlying, exchange])

  // ─── IV Surface data (Surface + Scatter3D) ─────────────────────────────────

  const ivSurfaceData = useMemo(() => {
    const ivFiltered = filtered.filter((r: any) => r.implied_volatility > 0 && r.days_to_expiry > 0)
    if (ivFiltered.length === 0) return []

    const xs = ivFiltered.map((r: any) => r.strike_price)
    const ys = ivFiltered.map((r: any) => r.days_to_expiry)
    const zs = ivFiltered.map((r: any) => r.implied_volatility * 100)

    const traces: any[] = []

    // Try to build a surface grid
    const grid = buildSurfaceGrid(xs, ys, zs, 45, 30)
    if (grid) {
      traces.push({
        type: 'surface',
        x: grid.gridX,
        y: grid.gridY,
        z: grid.gridZ,
        colorscale: 'Viridis',
        opacity: 0.78,
        showscale: true,
        colorbar: {
          title: { text: 'IV (%)', font: { size: 10, color: CHART_COLORS.textMuted } },
          tickfont: { size: 9, color: CHART_COLORS.textMuted },
          len: 0.6,
          thickness: 12,
          x: 1.02,
        },
        contours: {
          z: { show: true, usecolormap: true, highlightcolor: '#ffd700', project: { z: true } },
        },
        hovertemplate: 'Strike: %{x:,.0f}<br>DTE: %{y:.1f}<br>IV: %{z:.1f}%<extra></extra>',
        name: 'IV Surface',
      })
    }

    // Overlay actual data points as scatter3d
    traces.push({
      type: 'scatter3d',
      mode: 'markers',
      x: xs,
      y: ys,
      z: zs,
      marker: {
        size: grid ? 2.5 : 4,
        color: grid ? CHART_COLORS.put : zs,
        colorscale: grid ? undefined : 'Viridis',
        showscale: !grid,
        opacity: grid ? 0.9 : 0.8,
        symbol: 'circle',
        line: grid ? { width: 0.5, color: 'rgba(255,255,255,0.3)' } : undefined,
        ...(grid ? {} : { colorbar: { title: 'IV (%)' } }),
      },
      text: ivFiltered.map((r: any) =>
        `Strike: ${r.strike_price.toLocaleString()}<br>DTE: ${r.days_to_expiry?.toFixed(1)}<br>IV: ${(r.implied_volatility * 100).toFixed(1)}%<br>Type: ${r.option_type}`
      ),
      hoverinfo: 'text',
      name: 'Actual Data',
    })

    return traces
  }, [filtered])

  // ─── OI Surface data (Surface + Scatter3D) ────────────────────────────────

  const oiSurfaceData = useMemo(() => {
    const oiFiltered = filtered.filter((r: any) => r.open_interest > 0 && r.days_to_expiry > 0)
    if (oiFiltered.length === 0) return []

    const calls = oiFiltered.filter((r: any) => r.option_type === 'call')
    const puts = oiFiltered.filter((r: any) => r.option_type === 'put')

    const traces: any[] = []

    // Try surface for total OI
    const allXs = oiFiltered.map((r: any) => r.strike_price)
    const allYs = oiFiltered.map((r: any) => r.days_to_expiry)
    const allZs = oiFiltered.map((r: any) => r.open_interest)

    const grid = buildSurfaceGrid(allXs, allYs, allZs, 40, 25)
    if (grid) {
      traces.push({
        type: 'surface',
        x: grid.gridX,
        y: grid.gridY,
        z: grid.gridZ,
        colorscale: [
          [0, 'rgba(0,204,68,0.3)'],
          [0.25, 'rgba(0,204,68,0.6)'],
          [0.5, 'rgba(255,193,7,0.7)'],
          [0.75, 'rgba(255,152,0,0.8)'],
          [1, 'rgba(255,7,58,0.9)'],
        ],
        opacity: 0.65,
        showscale: true,
        colorbar: {
          title: { text: 'OI', font: { size: 10, color: CHART_COLORS.textMuted } },
          tickfont: { size: 9, color: CHART_COLORS.textMuted },
          len: 0.6,
          thickness: 12,
        },
        hovertemplate: 'Strike: %{x:,.0f}<br>DTE: %{y:.1f}<br>OI: %{z:,.0f}<extra></extra>',
        name: 'OI Surface',
      })
    }

    // Call scatter overlay
    if (calls.length > 0) {
      traces.push({
        type: 'scatter3d',
        mode: 'markers',
        name: 'Call OI',
        x: calls.map((r: any) => r.strike_price),
        y: calls.map((r: any) => r.days_to_expiry),
        z: calls.map((r: any) => r.open_interest),
        marker: {
          size: grid ? 2.5 : 3.5,
          color: CHART_COLORS.call,
          opacity: 0.85,
          symbol: 'circle',
          line: { width: 0.5, color: 'rgba(255,255,255,0.2)' },
        },
        text: calls.map((r: any) =>
          `Call | Strike: ${r.strike_price.toLocaleString()}<br>DTE: ${r.days_to_expiry?.toFixed(1)}<br>OI: ${r.open_interest.toLocaleString()}`
        ),
        hoverinfo: 'text',
      })
    }

    // Put scatter overlay
    if (puts.length > 0) {
      traces.push({
        type: 'scatter3d',
        mode: 'markers',
        name: 'Put OI',
        x: puts.map((r: any) => r.strike_price),
        y: puts.map((r: any) => r.days_to_expiry),
        z: puts.map((r: any) => r.open_interest),
        marker: {
          size: grid ? 2.5 : 3.5,
          color: CHART_COLORS.put,
          opacity: 0.85,
          symbol: 'diamond',
          line: { width: 0.5, color: 'rgba(255,255,255,0.2)' },
        },
        text: puts.map((r: any) =>
          `Put | Strike: ${r.strike_price.toLocaleString()}<br>DTE: ${r.days_to_expiry?.toFixed(1)}<br>OI: ${r.open_interest.toLocaleString()}`
        ),
        hoverinfo: 'text',
      })
    }

    return traces
  }, [filtered])

  // ─── IV Smile (2D grouped by DTE buckets) ─────────────────────────────────

  const ivSmileData = useMemo(() => {
    const ivFiltered = filtered.filter((r: any) => r.implied_volatility > 0 && r.days_to_expiry > 0)
    if (ivFiltered.length === 0) return []

    // DTE bucket definitions
    const buckets = [
      { label: '0–7d', min: 0, max: 7 },
      { label: '7–14d', min: 7, max: 14 },
      { label: '14–30d', min: 14, max: 30 },
      { label: '30–60d', min: 30, max: 60 },
      { label: '60d+', min: 60, max: 9999 },
    ]

    const colors = [CHART_COLORS.series[0], CHART_COLORS.series[1], CHART_COLORS.series[2], CHART_COLORS.series[3], CHART_COLORS.series[4]]

    return buckets.map((bucket, idx) => {
      const items = ivFiltered
        .filter((r: any) => r.days_to_expiry >= bucket.min && r.days_to_expiry < bucket.max)
        .sort((a: any, b: any) => a.strike_price - b.strike_price) // sort once, keep x/y in sync
      if (items.length === 0) return null
      return {
        type: 'scatter' as const,
        mode: 'markers+lines' as const,
        name: bucket.label,
        x: items.map((r: any) => r.strike_price),
        y: items.map((r: any) => r.implied_volatility * 100),
        marker: { size: 5, color: colors[idx], opacity: 0.8 },
        line: { color: colors[idx], width: 1.5, shape: 'spline' as const },
        hovertemplate: `${bucket.label}<br>Strike: %{x:,.0f}<br>IV: %{y:.1f}%<extra></extra>`,
      }
    }).filter(Boolean)
  }, [filtered])

  // ─── Distribution data ────────────────────────────────────────────────────

  const distributionData = useMemo(() => {
    if (filtered.length === 0) return { pie: [], scatter: [] }

    const calls = filtered.filter((r: any) => r.option_type === 'call')
    const puts = filtered.filter((r: any) => r.option_type === 'put')

    const callOI = calls.reduce((s: number, r: any) => s + (r.open_interest || 0), 0)
    const putOI = puts.reduce((s: number, r: any) => s + (r.open_interest || 0), 0)
    const callVol = calls.reduce((s: number, r: any) => s + (r.volume || 0), 0)
    const putVol = puts.reduce((s: number, r: any) => s + (r.volume || 0), 0)

    const pie = [
      {
        type: 'pie' as const,
        labels: ['Call OI', 'Put OI'],
        values: [callOI, putOI],
        marker: { colors: [CHART_COLORS.call, CHART_COLORS.put] },
        hole: 0.45,
        textinfo: 'label+percent',
        textfont: { size: 11, color: '#fff' },
        hovertemplate: '%{label}: %{value:,.0f}<br>%{percent}<extra></extra>',
        domain: { row: 0, column: 0 },
      },
      {
        type: 'pie' as const,
        labels: ['Call Vol', 'Put Vol'],
        values: [callVol, putVol],
        marker: { colors: ['#26a69a', '#ef5350'] },
        hole: 0.45,
        textinfo: 'label+percent',
        textfont: { size: 11, color: '#fff' },
        hovertemplate: '%{label}: %{value:,.0f}<br>%{percent}<extra></extra>',
        domain: { row: 0, column: 1 },
      },
    ]

    // OI vs Strike scatter
    const scatter: any[] = []
    if (calls.length > 0) {
      const callsWithOI = calls.filter((r: any) => r.open_interest > 0)
      scatter.push({
        type: 'scatter' as const,
        mode: 'markers' as const,
        name: 'Call OI',
        x: callsWithOI.map((r: any) => r.strike_price),
        y: callsWithOI.map((r: any) => r.open_interest),
        marker: {
          size: callsWithOI.map((r: any) => Math.min(Math.max(Math.sqrt(r.open_interest) / 8, 4), 20)),
          color: CHART_COLORS.call,
          opacity: 0.7,
          line: { width: 0.5, color: 'rgba(255,255,255,0.3)' },
        },
        hovertemplate: 'Call<br>Strike: %{x:,.0f}<br>OI: %{y:,.0f}<extra></extra>',
      })
    }
    if (puts.length > 0) {
      const putsWithOI = puts.filter((r: any) => r.open_interest > 0)
      scatter.push({
        type: 'scatter' as const,
        mode: 'markers' as const,
        name: 'Put OI',
        x: putsWithOI.map((r: any) => r.strike_price),
        y: putsWithOI.map((r: any) => r.open_interest),
        marker: {
          size: putsWithOI.map((r: any) => Math.min(Math.max(Math.sqrt(r.open_interest) / 8, 4), 20)),
          color: CHART_COLORS.put,
          opacity: 0.7,
          symbol: 'diamond',
          line: { width: 0.5, color: 'rgba(255,255,255,0.3)' },
        },
        hovertemplate: 'Put<br>Strike: %{x:,.0f}<br>OI: %{y:,.0f}<extra></extra>',
      })
    }

    return { pie, scatter }
  }, [filtered])

  // ─── Data statistics ──────────────────────────────────────────────────────

  const dataStats = useMemo(() => {
    if (filtered.length === 0) return null
    const ivValues = filtered
      .filter((r: any) => r.implied_volatility > 0)
      .map((r: any) => r.implied_volatility * 100)
    const oiValues = filtered.map((r: any) => r.open_interest || 0)
    const strikes = filtered.map((r: any) => r.strike_price)
    const calls = filtered.filter((r: any) => r.option_type === 'call')
    const puts = filtered.filter((r: any) => r.option_type === 'put')
    const totalCallOI = calls.reduce((s: number, r: any) => s + (r.open_interest || 0), 0)
    const totalPutOI = puts.reduce((s: number, r: any) => s + (r.open_interest || 0), 0)
    const pcrOI = totalCallOI > 0 ? totalPutOI / totalCallOI : 0

    // Pre-compute IV mean for O(N) std calculation (was O(N²) before)
    const ivMean = ivValues.length > 0 ? ivValues.reduce((a: number, b: number) => a + b, 0) / ivValues.length : 0
    const ivStd = ivValues.length > 1
      ? Math.sqrt(ivValues.reduce((s: number, v: number) => s + (v - ivMean) ** 2, 0) / (ivValues.length - 1))
      : 0

    // Count DTE-valid records for diagnostics
    const dteValid = filtered.filter((r: any) => r.days_to_expiry > 0).length

    return {
      totalRecords: filtered.length,
      callCount: calls.length,
      putCount: puts.length,
      ivRecords: ivValues.length,
      dteValidRecords: dteValid,
      avgIV: ivMean,
      maxIV: ivValues.length > 0 ? Math.max(...ivValues) : 0,
      minIV: ivValues.length > 0 ? Math.min(...ivValues) : 0,
      ivStd,
      totalOI: oiValues.reduce((a: number, b: number) => a + b, 0),
      totalCallOI,
      totalPutOI,
      pcrOI,
      strikeRange: strikes.length > 0
        ? `${Math.min(...strikes).toLocaleString()} – ${Math.max(...strikes).toLocaleString()}`
        : '–',
      oiRecords: oiValues.filter((v: number) => v > 0).length,
      uniqueStrikes: new Set(strikes).size,
      uniqueExpiries: new Set(filtered.map((r: any) => r.expiry_date || r.days_to_expiry)).size,
    }
  }, [filtered])

  // ─── 3D Scene config ──────────────────────────────────────────────────────

  const ivScene = {
    ...SCENE_3D,
    xaxis: { ...SCENE_3D.xaxis, title: { text: t('charts.strike'), font: { size: 10, color: CHART_COLORS.textMuted } } },
    yaxis: { ...SCENE_3D.yaxis, title: { text: t('charts.dte'), font: { size: 10, color: CHART_COLORS.textMuted } } },
    zaxis: { ...SCENE_3D.zaxis, title: { text: 'IV (%)', font: { size: 10, color: CHART_COLORS.textMuted } } },
    camera: { eye: { x: 1.6, y: -1.6, z: 0.9 } },
    aspectratio: { x: 1.2, y: 1, z: 0.7 },
  }

  const oiScene = {
    ...SCENE_3D,
    xaxis: { ...SCENE_3D.xaxis, title: { text: t('charts.strike'), font: { size: 10, color: CHART_COLORS.textMuted } } },
    yaxis: { ...SCENE_3D.yaxis, title: { text: t('charts.dte'), font: { size: 10, color: CHART_COLORS.textMuted } } },
    zaxis: { ...SCENE_3D.zaxis, title: { text: 'Open Interest', font: { size: 10, color: CHART_COLORS.textMuted } } },
    camera: { eye: { x: 1.5, y: -1.5, z: 1.0 } },
    aspectratio: { x: 1.2, y: 1, z: 0.8 },
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <AppLayout>
      <TopBar title={t('netPosition.surface3DTitle')} subtitle={t('netPosition.surface3DSubtitle')} />
      <div className="p-6 space-y-6 animate-fade-in">
        {isUsEquity && (
          <div className="border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
            US equity surface uses complete QDP strike-expiry records. Missing IV, OI, or expired contracts are excluded instead of imputed.
          </div>
        )}
        {(isLoadingVol || isLoadingOptions || isLoadingEquity) && <LoadingState message={t('netPosition.loading3DSurface')} />}
        <PageMetaStrip tag={t('nav.netPosition3D')} />
        <MarketScopeBar expiryOptions={expiryOptions} />
        {/* Controls */}
        <div className="professional-card p-4 flex gap-4 items-end flex-wrap">
          {!isUsEquity && <div>
            <label className="text-xs text-text-secondary block mb-1">{t('netPosition.underlyingAsset')}</label>
            <select
              value={underlying}
              onChange={(e) => setUnderlying(e.target.value)}
              className="input-field text-sm"
            >
              {(availableUnderlyings.length > 0
                ? availableUnderlyings
                : marketFilters.market === 'crypto' ? ['BTC', 'ETH', 'SOL'] : []
              ).map((s: string) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>}
          <div>
            <label className="text-xs text-text-secondary block mb-1">{t('visualization.exchange')}</label>
            <select
              value={exchange}
              onChange={(e) => setExchange(e.target.value)}
              className="input-field text-sm"
            >
              {(availableExchanges.length > 0 ? availableExchanges : ['deribit', 'okx', 'binance']).map((s: string) => (
                <option key={s} value={s}>{exchangeDisplayName(s)}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Metric cards */}
        {dataStats && (
          <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
            <MetricCard
              label={t('netPosition.totalRecords')}
              value={dataStats.totalRecords.toLocaleString()}
              icon={<Box size={16} />}
              className="!p-3"
            />
            <MetricCard
              label={t('netPosition.callContracts')}
              value={dataStats.callCount.toLocaleString()}
              icon={<BarChart3 size={16} />}
              delta={`OI: ${dataStats.totalCallOI.toLocaleString()}`}
              deltaType="positive"
              className="!p-3"
            />
            <MetricCard
              label={t('netPosition.putContracts')}
              value={dataStats.putCount.toLocaleString()}
              icon={<Activity size={16} />}
              delta={`OI: ${dataStats.totalPutOI.toLocaleString()}`}
              deltaType="negative"
              className="!p-3"
            />
            <MetricCard
              label={t('netPosition.avgIV')}
              value={`${dataStats.avgIV.toFixed(1)}%`}
              icon={<TrendingUp size={16} />}
              delta={`\u03C3 ${dataStats.ivStd.toFixed(1)}%`}
              deltaType="neutral"
              className="!p-3"
            />
            <MetricCard
              label="PCR (OI)"
              value={dataStats.pcrOI.toFixed(3)}
              icon={<Layers size={16} />}
              delta={dataStats.pcrOI > 1 ? t('netPosition.putHeavy') : dataStats.pcrOI < 0.7 ? t('netPosition.callHeavy') : t('netPosition.neutral')}
              deltaType={dataStats.pcrOI > 1 ? 'negative' : dataStats.pcrOI < 0.7 ? 'positive' : 'neutral'}
              className="!p-3"
            />
            <MetricCard
              label={t('netPosition.strikeCount')}
              value={`${dataStats.uniqueStrikes} \u00D7 ${dataStats.uniqueExpiries}`}
              icon={<PieChart size={16} />}
              delta={t('netPosition.strikesTimesExpiries')}
              deltaType="neutral"
              className="!p-3"
            />
          </div>
        )}

        {/* Data diagnostic: when data loaded but nothing filtered */}
        {!isLoadingOptions && normalizedOptions.length > 0 && filtered.length === 0 && (
          <div className="professional-card p-6 text-center">
            <Activity size={40} className="mx-auto mb-3 text-warning opacity-50" />
            <p className="text-white font-medium mb-1">{t('netPosition.noFilteredData')}</p>
            <p className="text-text-muted text-xs">
              {normalizedOptions.length} {t('netPosition.totalRecordsLoaded')} · {underlying} / {exchangeDisplayName(exchange)} {t('netPosition.combinationEmpty')}
            </p>
            <p className="text-text-secondary text-xs mt-2">{t('netPosition.trySwitchExchange')}</p>
          </div>
        )}

        {/* No data at all */}
        {!isLoadingOptions && normalizedOptions.length === 0 && !isLoadingVol && (
          <div className="professional-card p-6 text-center">
            <Activity size={40} className="mx-auto mb-3 text-warning opacity-50" />
            <p className="text-white font-medium mb-1">{t('common.noData')}</p>
            <p className="text-text-muted text-xs">{t('netPosition.noRawOptionData')}</p>
          </div>
        )}

        {/* Tabs */}
        <Tabs tabs={SURFACE_TABS}>
          {(active) => {
            // ─── IV Surface Tab ──────────────────────────────────────
            if (active === 'iv') {
              return (
                <div className="professional-card p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        {underlying} {t('netPosition.ivSurfaceLabel')}
                      </h3>
                      <p className="text-xs text-text-muted mt-0.5">
                        {ivSurfaceData.length > 1
                          ? t('netPosition.griddedSurfaceOverlay')
                          : t('netPosition.scatterIVPoints')}
                        {' · '}{exchangeDisplayName(exchange)}
                      </p>
                    </div>
                    {dataStats && (
                      <span className="text-xs text-text-muted bg-surface-secondary px-2 py-1 rounded">
                        {dataStats.ivRecords} {t('netPosition.ivDataPoints')}
                      </span>
                    )}
                  </div>
                  {ivSurfaceData.length > 0 ? (
                    <PlotlyChart
                      data={ivSurfaceData}
                      layout={{
                        height: 620,
                        scene: ivScene,
                        margin: { t: 10, r: 10, b: 10, l: 10 },
                        showlegend: ivSurfaceData.length > 1,
                        legend: {
                          x: 0.01, y: 0.99,
                          bgcolor: 'rgba(18,40,18,0.7)',
                          font: { size: 10, color: CHART_COLORS.text },
                        },
                      }}
                    />
                  ) : (
                    <div className="text-center py-20 text-text-muted">
                      <TrendingUp size={40} className="mx-auto mb-3 opacity-30" />
                      <p>{t('netPosition.noIVData')}</p>
                      <p className="text-xs mt-1">{t('netPosition.noIVDataHint')}</p>
                      {dataStats && (
                        <div className="text-xs mt-3 space-y-0.5 text-text-secondary">
                          <p>{t('netPosition.totalRecords')}: {dataStats.totalRecords} | IV &gt; 0: {dataStats.ivRecords} | DTE &gt; 0: {dataStats.dteValidRecords}</p>
                          <p className="opacity-60">{t('netPosition.ivSurfaceNeedsBoth')}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            }

            // ─── OI Surface Tab ──────────────────────────────────────
            if (active === 'oi') {
              return (
                <div className="professional-card p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        {underlying} {t('netPosition.oiSurfaceLabel')}
                      </h3>
                      <p className="text-xs text-text-muted mt-0.5">
                        {oiSurfaceData.length > 2
                          ? t('netPosition.griddedOISurface')
                          : t('netPosition.callPutScatter')}
                        {' · '}{exchangeDisplayName(exchange)}
                      </p>
                    </div>
                    {dataStats && (
                      <span className="text-xs text-text-muted bg-surface-secondary px-2 py-1 rounded">
                        {dataStats.oiRecords} {t('netPosition.oiDataPoints')}
                      </span>
                    )}
                  </div>
                  {oiSurfaceData.length > 0 ? (
                    <PlotlyChart
                      data={oiSurfaceData}
                      layout={{
                        height: 620,
                        scene: oiScene,
                        margin: { t: 10, r: 10, b: 10, l: 10 },
                        showlegend: true,
                        legend: {
                          x: 0.01, y: 0.99,
                          bgcolor: 'rgba(18,40,18,0.7)',
                          font: { size: 10, color: CHART_COLORS.text },
                        },
                      }}
                    />
                  ) : (
                    <div className="text-center py-20 text-text-muted">
                      <BarChart3 size={40} className="mx-auto mb-3 opacity-30" />
                      <p>{t('netPosition.noOIData')}</p>
                      {dataStats && (
                        <div className="text-xs mt-3 space-y-0.5 text-text-secondary">
                          <p>{t('netPosition.totalRecords')}: {dataStats.totalRecords} | OI &gt; 0: {dataStats.oiRecords} | DTE &gt; 0: {dataStats.dteValidRecords}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            }

            // ─── Stats Tab ───────────────────────────────────────────
            if (active === 'stats') {
              return (
                <div className="space-y-4">
                  {dataStats ? (
                    <>
                      {/* Stat cards grid */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <MetricCard label={t('netPosition.ivDataPoints')} value={dataStats.ivRecords.toLocaleString()} icon={<TrendingUp size={16} />} />
                        <MetricCard label={t('netPosition.avgIV')} value={`${dataStats.avgIV.toFixed(1)}%`} delta={`σ ${dataStats.ivStd.toFixed(1)}%`} />
                        <MetricCard
                          label={t('netPosition.maxIV')}
                          value={`${dataStats.maxIV.toFixed(1)}%`}
                          deltaType="negative"
                          delta={t('netPosition.highVolatility')}
                        />
                        <MetricCard
                          label={t('netPosition.minIV')}
                          value={`${dataStats.minIV.toFixed(1)}%`}
                          deltaType="positive"
                          delta={t('netPosition.lowVolatility')}
                        />
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        <MetricCard label={t('netPosition.totalOI')} value={dataStats.totalOI.toLocaleString()} />
                        <MetricCard label={t('netPosition.strikeRange')} value={dataStats.strikeRange} />
                        <MetricCard label={t('netPosition.oiDataPoints')} value={dataStats.oiRecords.toLocaleString()} />
                        <MetricCard label={t('netPosition.uniqueStrikes')} value={dataStats.uniqueStrikes} />
                      </div>

                      {/* IV Smile Chart */}
                      {ivSmileData.length > 0 && (
                        <div className="professional-card p-4">
                          <div className="mb-3">
                            <h3 className="text-sm font-semibold text-white">{t('netPosition.ivSmileByDTE')}</h3>
                            <p className="text-xs text-text-muted mt-0.5">
                              {t('netPosition.ivSmileDesc')}
                            </p>
                          </div>
                          <PlotlyChart
                            data={ivSmileData as any}
                            layout={{
                              height: 420,
                              xaxis: { title: { text: t('charts.strike') } },
                              yaxis: { title: { text: 'IV (%)' } },
                              showlegend: true,
                              legend: {
                                bgcolor: 'rgba(18,40,18,0.7)',
                                font: { size: 10, color: CHART_COLORS.text },
                              },
                              hovermode: 'closest' as const,
                            }}
                          />
                        </div>
                      )}

                      {/* Vol surface model params */}
                      {volData?.data && volData.data.length > 0 && (
                        <div className="professional-card p-4">
                          <h3 className="text-sm font-semibold text-white mb-2">{t('netPosition.surfaceModelParams')}</h3>
                          <p className="text-xs text-text-muted mb-3">
                            {volData.data.length} {t('netPosition.modelParamsCount')}
                            {volData.summary && ` · RMSE ${Number(volData.summary.avg_rmse || 0).toFixed(4)} · Avg N ${Number(volData.summary.avg_sample_size || 0).toFixed(1)}`}
                          </p>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                            <MetricCard label="Model" value={volData.data[0]?.method || 'N/A'} className="!p-3" />
                            <MetricCard label="Avg RMSE" value={Number(volData.summary?.avg_rmse || 0).toFixed(4)} className="!p-3" />
                            <MetricCard label="Avg Sample" value={Number(volData.summary?.avg_sample_size || 0).toFixed(1)} className="!p-3" />
                            <MetricCard label="Models" value={volData.count || 0} className="!p-3" />
                          </div>
                          <div className="overflow-x-auto max-h-64">
                            <pre className="text-xs text-text-secondary font-mono">
                              {JSON.stringify(volData.data.slice(0, 5), null, 2)}
                            </pre>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-center py-20 text-text-muted">
                      <Activity size={40} className="mx-auto mb-3 opacity-30" />
                      <p>{t('common.noData')}</p>
                    </div>
                  )}
                </div>
              )
            }

            // ─── Distribution Tab ─────────────────────────────────────
            return (
              <div className="space-y-4">
                {distributionData.pie.length > 0 ? (
                  <>
                    {/* Pie charts row */}
                    <div className="professional-card p-4">
                      <div className="mb-3">
                        <h3 className="text-sm font-semibold text-white">{t('netPosition.callPutDistribution')}</h3>
                        <p className="text-xs text-text-muted mt-0.5">
                          {t('netPosition.callPutDistributionDesc')}
                        </p>
                      </div>
                      <PlotlyChart
                        data={distributionData.pie}
                        layout={{
                          height: 340,
                          grid: { rows: 1, columns: 2 },
                          showlegend: false,
                          margin: { t: 20, b: 20, l: 30, r: 30 },
                          annotations: [
                            {
                              text: t('netPosition.oiDistribution'),
                              x: 0.2, y: -0.05,
                              xref: 'paper' as any, yref: 'paper' as any,
                              showarrow: false,
                              font: { size: 11, color: CHART_COLORS.text },
                            },
                            {
                              text: t('netPosition.volumeDistribution'),
                              x: 0.8, y: -0.05,
                              xref: 'paper' as any, yref: 'paper' as any,
                              showarrow: false,
                              font: { size: 11, color: CHART_COLORS.text },
                            },
                          ],
                        }}
                      />
                    </div>

                    {/* OI scatter by strike */}
                    {distributionData.scatter.length > 0 && (
                      <div className="professional-card p-4">
                        <div className="mb-3">
                          <h3 className="text-sm font-semibold text-white">{t('netPosition.oiVsStrikeDist')}</h3>
                          <p className="text-xs text-text-muted mt-0.5">
                            {t('netPosition.oiVsStrikeDistDesc')}
                          </p>
                        </div>
                        <PlotlyChart
                          data={distributionData.scatter}
                          layout={{
                            height: 420,
                            xaxis: { title: { text: t('charts.strike') } },
                            yaxis: { title: { text: 'Open Interest' }, type: 'log' },
                            showlegend: true,
                            legend: {
                              bgcolor: 'rgba(18,40,18,0.7)',
                              font: { size: 10, color: CHART_COLORS.text },
                            },
                            hovermode: 'closest' as const,
                          }}
                        />
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-center py-20 text-text-muted">
                    <PieChart size={40} className="mx-auto mb-3 opacity-30" />
                    <p>{t('netPosition.noDistributionData')}</p>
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
