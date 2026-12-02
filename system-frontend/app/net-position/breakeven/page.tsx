'use client'

import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import { PageMetaStrip, PageSectionHeader } from '@/components/layout/PageMetaStrip'
import MetricCard from '@/components/ui/MetricCard'
import PlotlyChart from '@/components/charts/PlotlyChart'
import {
  CHART_COLORS,
  NET_POSITION_COLORSCALE,
  vLine,
  chartAnnotation,
  hLine,
} from '@/components/charts/ChartTheme'
import { LoadingState, EmptyState } from '@/components/ui/LoadingEmpty'
import { PermissionNotice } from '@/components/ui/PermissionNotice'
import { useTranslation } from '@/lib/i18n'
import { useOptionData } from '@/lib/hooks/useOptionData'
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '@/lib/auth'
import { canonicalExchangeKey, canonicalUnderlying, exchangeDisplayName } from '@/lib/utils/market'
import { DollarSign, TrendingUp, Target, Crosshair, BarChart3 } from 'lucide-react'
import { useMarketFilters } from '@/lib/market-filters'
import EquityBreakevenDesk from '@/components/net-position/EquityBreakevenDesk'

// ─── Utility ──────────────────────────────────────────────────────────────────

const fmtK = (v: number) => {
  if (Math.abs(v) >= 1e9) return `${(v / 1e9).toFixed(2)}B`
  if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(2)}M`
  if (Math.abs(v) >= 1e3) return `${(v / 1e3).toFixed(1)}K`
  return v.toLocaleString(undefined, { maximumFractionDigits: 0 })
}

const fmtUSD = (v: number) => `$${v.toLocaleString(undefined, { maximumFractionDigits: 0 })}`

const distPct = (strike: number, spot: number) => {
  if (!spot) return '0.0%'
  const pct = ((strike - spot) / spot) * 100
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function BreakevenPage() {
  const { t } = useTranslation()
  const { market } = useMarketFilters()
  if (market === 'us_equity') {
    return (
      <AppLayout>
        <TopBar title={t('netPosition.equityBreakevenTitle')} subtitle={t('netPosition.equityBreakevenSubtitle')} />
        <EquityBreakevenDesk />
      </AppLayout>
    )
  }
  return <CryptoBreakevenPage />
}

function CryptoBreakevenPage() {
  const { t } = useTranslation()
  const { canAccess } = useAuth()
  const canViewAdvancedOptions = canAccess('net_position_advanced')
  const [days, setDays] = useState(3)
  const [selectedSymbols, setSelectedSymbols] = useState<string[]>([])
  const [selectedExchanges, setSelectedExchanges] = useState<string[]>([])
  const { market, expiry } = useMarketFilters()
  const { data: optionResult, isLoading } = useOptionData(days, canViewAdvancedOptions, market)
  const rawOptions = useMemo(
    () =>
      (optionResult?.data || []).map((row) => ({
        ...row,
        underlying: canonicalUnderlying(row.underlying),
        exchange: canonicalExchangeKey(row.exchange),
      })),
    [optionResult?.data],
  )
  const expiryOptions = useMemo(
    () => Array.from(new Set(rawOptions.map((row) => row.expiry_date).filter(Boolean) as string[])).sort(),
    [rawOptions],
  )

  if (!canViewAdvancedOptions) {
    return (
      <AppLayout>
        <TopBar title={t('netPosition.breakevenTitle')} subtitle={t('netPosition.breakevenSubtitle')} />
        <div className="p-6 pb-0"><MarketScopeBar expiryOptions={expiryOptions} /></div>
        <div className="p-6">
          <PermissionNotice
            title={t('config.proRequired')}
            description={t('config.contactUpgrade')}
          />
        </div>
      </AppLayout>
    )
  }

  // ── Available symbols and exchanges ──
  const availableSymbols = useMemo(() => {
    const set = new Set(rawOptions.map((r) => r.underlying))
    return Array.from(set).sort()
  }, [rawOptions])

  const availableExchanges = useMemo(() => {
    const set = new Set(rawOptions.map((r) => r.exchange))
    return Array.from(set).sort()
  }, [rawOptions])

  // Auto-select defaults when data loads
  useEffect(() => {
    if (availableSymbols.length > 0 && selectedSymbols.length === 0) {
      setSelectedSymbols(availableSymbols.slice(0, 2))
    }
  }, [availableSymbols]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (availableExchanges.length > 0 && selectedExchanges.length === 0) {
      setSelectedExchanges(availableExchanges)
    }
  }, [availableExchanges]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Filtered options based on symbol/exchange selection ──
  const options = useMemo(() => {
    let filtered = rawOptions
    if (selectedSymbols.length > 0) {
      filtered = filtered.filter((r) => selectedSymbols.includes(r.underlying))
    }
    if (selectedExchanges.length > 0) {
      filtered = filtered.filter((r) => selectedExchanges.includes(r.exchange))
    }
    return filtered.filter((r) => expiry === 'all' || r.expiry_date === expiry)
  }, [expiry, rawOptions, selectedSymbols, selectedExchanges])

  // ── Estimated spot price (OI-weighted average of underlying_price) ──
  const spotPrice = useMemo(() => {
    let weightedSum = 0
    let totalOI = 0
    options.forEach((r) => {
      if (r.underlying_price > 0 && r.open_interest > 0) {
        weightedSum += r.underlying_price * r.open_interest
        totalOI += r.open_interest
      }
    })
    return totalOI > 0 ? weightedSum / totalOI : 0
  }, [options])

  // ── Group by exchange + underlying for breakeven summary ──
  const summary = useMemo(() => {
    const map: Record<string, { callCost: number; putCost: number; callOI: number; putOI: number; count: number }> = {}
    options.forEach((r) => {
      const key = `${r.exchange}|${r.underlying}`
      if (!map[key]) map[key] = { callCost: 0, putCost: 0, callOI: 0, putOI: 0, count: 0 }
      const e = map[key]
      e.count++
      if (r.option_type === 'call') {
        e.callCost += r.price * r.open_interest
        e.callOI += r.open_interest
      } else {
        e.putCost += r.price * r.open_interest
        e.putOI += r.open_interest
      }
    })
    return Object.entries(map).map(([key, data]) => {
      const [exchange, underlying] = key.split('|')
      return {
        exchange,
        underlying,
        avgCallCost: data.callOI > 0 ? data.callCost / data.callOI : 0,
        avgPutCost: data.putOI > 0 ? data.putCost / data.putOI : 0,
        ...data,
      }
    })
  }, [options])

  // ── Strike-level aggregation ──
  const strikeData = useMemo(() => {
    const map: Record<number, { callOI: number; putOI: number; callValue: number; putValue: number; dteBucket: Record<number, number> }> = {}
    options.forEach((r) => {
      if (!map[r.strike_price]) map[r.strike_price] = { callOI: 0, putOI: 0, callValue: 0, putValue: 0, dteBucket: {} }
      const e = map[r.strike_price]
      const dte = Math.max(0, Math.floor(r.days_to_expiry || 0))
      if (r.option_type === 'call') {
        e.callOI += r.open_interest
        e.callValue += r.price * r.open_interest
      } else {
        e.putOI += r.open_interest
        e.putValue += r.price * r.open_interest
      }
      e.dteBucket[dte] = (e.dteBucket[dte] || 0) + ((r.option_type === 'call' ? 1 : -1) * r.open_interest)
    })
    return Object.entries(map)
      .map(([s, d]) => ({ strike: Number(s), net: d.callOI - d.putOI, ...d }))
      .sort((a, b) => a.strike - b.strike)
  }, [options])

  // ── Max Pain Calculation ──
  const maxPainData = useMemo(() => {
    if (strikeData.length === 0) return { strikes: [] as number[], losses: [] as number[], maxPainStrike: 0, maxPainLoss: 0 }

    const strikes = strikeData.map((d) => d.strike)
    const losses = strikes.map((testStrike) => {
      let totalLoss = 0
      strikeData.forEach((sd) => {
        // Call loss: call holders lose if price below strike
        const callLoss = Math.max(0, sd.strike - testStrike) * sd.callOI
        // Put loss: put holders lose if price above strike
        const putLoss = Math.max(0, testStrike - sd.strike) * sd.putOI
        totalLoss += callLoss + putLoss
      })
      return totalLoss
    })

    let minIdx = 0
    for (let i = 1; i < losses.length; i++) {
      if (losses[i] < losses[minIdx]) minIdx = i
    }

    return { strikes, losses, maxPainStrike: strikes[minIdx], maxPainLoss: losses[minIdx] }
  }, [strikeData])

  // ── Heatmap data (Strike × DTE) ──
  const heatmapData = useMemo(() => {
    if (options.length === 0) return null
    const dteSet = new Set<number>()
    const strikeMap: Record<number, Record<number, number>> = {}

    options.forEach((r) => {
      const dte = Math.max(0, Math.floor(r.days_to_expiry || 0))
      const s = r.strike_price
      dteSet.add(dte)
      if (!strikeMap[s]) strikeMap[s] = {}
      strikeMap[s][dte] = (strikeMap[s][dte] || 0) + ((r.option_type === 'call' ? 1 : -1) * r.open_interest)
    })

    const dteArr = Array.from(dteSet).sort((a, b) => a - b)
    const strikeArr = Object.keys(strikeMap).map(Number).sort((a, b) => a - b)
    // Limit to top 40 most active strikes
    const strikeOI: Record<number, number> = {}
    options.forEach((r) => { strikeOI[r.strike_price] = (strikeOI[r.strike_price] || 0) + r.open_interest })
    const topStrikes = strikeArr
      .sort((a, b) => (strikeOI[b] || 0) - (strikeOI[a] || 0))
      .slice(0, 40)
      .sort((a, b) => a - b)

    const z = topStrikes.map((s) => dteArr.map((d) => strikeMap[s]?.[d] || 0))

    return { x: dteArr.map((d) => `${d}d`), y: topStrikes.map((s) => fmtUSD(s)), z }
  }, [options])

  // ── Breakeven scatter data ──
  const breakevenScatter = useMemo(() => {
    if (strikeData.length === 0) return null
    const calls = strikeData.filter((d) => d.callOI > 0).map((d) => ({
      strike: d.strike,
      breakevenPrice: d.strike + (d.callOI > 0 ? d.callValue / d.callOI : 0),
      oi: d.callOI,
      value: d.callValue,
    }))
    const puts = strikeData.filter((d) => d.putOI > 0).map((d) => ({
      strike: d.strike,
      breakevenPrice: d.strike - (d.putOI > 0 ? d.putValue / d.putOI : 0),
      oi: d.putOI,
      value: d.putValue,
    }))
    return { calls, puts }
  }, [strikeData])

  // ── Chart data: Avg Cost comparison ──
  const costChartData = useMemo(() => {
    if (summary.length === 0) return []
    const labels = summary.map((s) => `${s.underlying} (${exchangeDisplayName(s.exchange)})`)
    return [
      {
        type: 'bar' as const,
        name: 'Avg Call Cost',
        x: labels,
        y: summary.map((s) => s.avgCallCost),
        marker: { color: CHART_COLORS.call, line: { color: 'rgba(0,204,68,0.6)', width: 1 } },
        hovertemplate: '<b>%{x}</b><br>Avg Call Cost: $%{y:.4f}<extra>Call</extra>',
      },
      {
        type: 'bar' as const,
        name: 'Avg Put Cost',
        x: labels,
        y: summary.map((s) => s.avgPutCost),
        marker: { color: CHART_COLORS.put, line: { color: 'rgba(255,7,58,0.6)', width: 1 } },
        hovertemplate: '<b>%{x}</b><br>Avg Put Cost: $%{y:.4f}<extra>Put</extra>',
      },
    ]
  }, [summary])

  // ── Chart: Net Position by Strike ──
  const netPositionChart = useMemo(() => {
    if (strikeData.length === 0) return null
    // Limit to 60 most active strikes
    const display = [...strikeData]
      .sort((a, b) => (b.callOI + b.putOI) - (a.callOI + a.putOI))
      .slice(0, 60)
      .sort((a, b) => a.strike - b.strike)

    const strikes = display.map((d) => d.strike)
    const netValues = display.map((d) => d.net)
    const colors = netValues.map((v) => (v >= 0 ? CHART_COLORS.support : CHART_COLORS.resistance))

    // Top 5 strikes by absolute net position
    const top5 = [...display].sort((a, b) => Math.abs(b.net) - Math.abs(a.net)).slice(0, 5)
    const annotations = top5.map((d) =>
      chartAnnotation(
        `${fmtUSD(d.strike)}\n${distPct(d.strike, spotPrice)}`,
        d.strike,
        d.net,
        {
          yref: 'y' as any,
          showarrow: true,
          arrowhead: 2,
          arrowcolor: d.net >= 0 ? CHART_COLORS.support : CHART_COLORS.resistance,
          font: { size: 9, color: d.net >= 0 ? CHART_COLORS.support : CHART_COLORS.resistance },
          ay: d.net >= 0 ? -30 : 30,
          ax: 0,
        }
      )
    )

    const shapes = spotPrice > 0 ? [vLine(spotPrice, CHART_COLORS.currentPrice, 'dash', 2)] : []
    if (spotPrice > 0) {
      annotations.push(
        chartAnnotation(`Spot ${fmtUSD(spotPrice)}`, spotPrice, 1, {
          yref: 'paper' as any,
          font: { size: 10, color: CHART_COLORS.currentPrice },
          bordercolor: 'rgba(255,215,0,0.5)',
        })
      )
    }

    return {
      data: [{
        type: 'bar' as const,
        x: strikes,
        y: netValues,
        marker: { color: colors, line: { color: colors.map((c) => c + '99'), width: 0.5 } },
        hovertemplate:
          '<b>Strike: $%{x:,.0f}</b><br>' +
          'Net Position: %{y:,.0f}<br>' +
          '<extra></extra>',
      }],
      shapes,
      annotations,
    }
  }, [strikeData, spotPrice])

  // ── Chart: Top 10 Net Position ──
  const top10Chart = useMemo(() => {
    if (strikeData.length === 0) return null
    const sorted = [...strikeData]
      .sort((a, b) => Math.abs(b.net) - Math.abs(a.net))
      .slice(0, 10)
      .reverse() // reversed for horizontal bar layout

    const annotations = sorted.map((d, i) => ({
      x: d.net,
      y: i,
      text: ` ${distPct(d.strike, spotPrice)} `,
      showarrow: false,
      font: { size: 9, color: CHART_COLORS.text },
      xanchor: (d.net >= 0 ? 'left' : 'right') as 'left' | 'right',
      bgcolor: 'rgba(18,40,18,0.8)',
      borderpad: 2,
    }))

    return {
      data: [{
        type: 'bar' as const,
        x: sorted.map((r) => r.net),
        y: sorted.map((r) => fmtUSD(r.strike)),
        orientation: 'h' as const,
        marker: {
          color: sorted.map((r) =>
            r.net >= 0 ? CHART_COLORS.support : CHART_COLORS.resistance
          ),
          line: {
            color: sorted.map((r) =>
              r.net >= 0 ? 'rgba(129,199,132,0.6)' : 'rgba(229,115,115,0.6)'
            ),
            width: 1,
          },
        },
        hovertemplate:
          '<b>Strike: %{y}</b><br>' +
          'Net Position: %{x:,.0f}<br>' +
          '<extra></extra>',
      }],
      annotations,
    }
  }, [strikeData, spotPrice])

  // ── Metrics ──
  const totalCallOI = useMemo(() => strikeData.reduce((s, d) => s + d.callOI, 0), [strikeData])
  const totalPutOI = useMemo(() => strikeData.reduce((s, d) => s + d.putOI, 0), [strikeData])
  const pcrRatio = totalCallOI > 0 ? totalPutOI / totalCallOI : 0

  return (
    <AppLayout>
      <TopBar title={t('netPosition.breakevenTitle')} subtitle={t('netPosition.breakevenSubtitle')} />
      <div className="p-6 space-y-6 animate-fade-in">
        {isLoading && <LoadingState message={t('netPosition.loadingBreakeven')} />}
        <PageMetaStrip tag={t('nav.netPositionBreakeven')} />
        <MarketScopeBar expiryOptions={expiryOptions} />
        <PageSectionHeader icon={<Crosshair size={14} className="text-accent" />} title={t('netPosition.breakevenTitle')} />

        {/* Controls */}
        <div className="professional-card p-4 space-y-3">
          <div className="flex gap-4 items-end flex-wrap">
            <div>
              <label className="text-xs text-text-secondary block mb-1">{t('common.dataRange')}</label>
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="input-field text-sm"
              >
                {[1, 3, 7, 14].map((d) => (
                  <option key={d} value={d}>{t('common.nDays', { n: d })}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Symbol filter */}
          <div>
            <label className="text-xs text-text-secondary block mb-2">{t('netPosition.selectSymbols')}</label>
            <div className="flex gap-2 flex-wrap">
              {availableSymbols.map((s) => (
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
              {availableSymbols.length > 0 && (
                <button
                  onClick={() => setSelectedSymbols(
                    selectedSymbols.length === availableSymbols.length ? [] : [...availableSymbols]
                  )}
                  className="px-3 py-1.5 text-xs rounded-lg border border-border-primary text-text-muted hover:border-accent transition-all"
                >
                  {selectedSymbols.length === availableSymbols.length ? t('common.clear') : t('common.selectAll')}
                </button>
              )}
            </div>
          </div>

          {/* Exchange filter */}
          <div>
            <label className="text-xs text-text-secondary block mb-2">{t('netPosition.selectExchanges')}</label>
            <div className="flex gap-2 flex-wrap">
              {availableExchanges.map((ex) => (
                <button
                  key={ex}
                  onClick={() => setSelectedExchanges((prev) =>
                    prev.includes(ex) ? prev.filter((x) => x !== ex) : [...prev, ex]
                  )}
                  className={`px-3 py-1.5 text-xs rounded-lg border transition-all ${
                    selectedExchanges.includes(ex)
                      ? 'bg-primary/20 text-primary-light border-primary font-bold'
                      : 'bg-transparent text-text-muted border-border-primary hover:border-primary'
                  }`}
                >
                  {exchangeDisplayName(ex)}
                </button>
              ))}
            </div>
          </div>

          {/* Data summary */}
          <div className="flex gap-4 text-xs text-text-muted">
            <span>{t('netPosition.rawDataCount')}: {rawOptions.length.toLocaleString()}</span>
            <span>→</span>
            <span>{t('netPosition.filteredDataCount')}: {options.length.toLocaleString()}</span>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <MetricCard label={t('netPosition.exchangeUnderlyingCombos')} value={summary.length} icon={<DollarSign size={18} />} />
          <MetricCard label={t('netPosition.optionContracts')} value={options.length.toLocaleString()} icon={<BarChart3 size={18} />} />
          <MetricCard label={t('netPosition.estimatedSpot')} value={spotPrice > 0 ? fmtUSD(spotPrice) : '—'} icon={<Target size={18} />} />
          <MetricCard label={t('netPosition.maxPain')} value={maxPainData.maxPainStrike > 0 ? fmtUSD(maxPainData.maxPainStrike) : '—'} icon={<Crosshair size={18} />} />
          <MetricCard
            label={t('netPosition.pcrOI')}
            value={pcrRatio.toFixed(3)}
            icon={<TrendingUp size={18} />}
            deltaType={pcrRatio > 1 ? 'negative' : 'positive'}
          />
        </div>

        {/* Row 1: Avg Cost Comparison */}
        {costChartData.length > 0 && (
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              {t('netPosition.directionalAvgCost')} <span className="text-text-muted font-normal ml-2">{t('netPosition.avgBreakevenCostDesc')}</span>
            </h3>
            <PlotlyChart
              data={costChartData}
              layout={{ height: 350, barmode: 'group', hovermode: 'x unified' as any }}
            />
          </div>
        )}

        {/* Row 2: Net Position by Strike */}
        {netPositionChart && (
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              {t('netPosition.supportResistanceDist')} <span className="text-text-muted font-normal ml-2">{t('netPosition.netPosByStrikeDesc')}</span>
            </h3>
            <PlotlyChart
              data={netPositionChart.data}
              layout={{
                height: 420,
                shapes: netPositionChart.shapes,
                annotations: netPositionChart.annotations,
                xaxis: { title: { text: t('charts.strikePrice') } },
                yaxis: { title: { text: t('charts.netPosition') } },
                hovermode: 'x' as any,
              }}
            />
          </div>
        )}

        {/* Row 3: Heatmap (Strike × DTE) */}
        {heatmapData && (
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              {t('netPosition.netPositionHeatmap')} <span className="text-text-muted font-normal ml-2">{t('netPosition.netPosHeatmapDesc')}</span>
            </h3>
            <PlotlyChart
              data={[{
                type: 'heatmap' as const,
                x: heatmapData.x,
                y: heatmapData.y,
                z: heatmapData.z,
                colorscale: NET_POSITION_COLORSCALE,
                zmid: 0,
                colorbar: {
                  title: { text: 'Net Position', font: { size: 10, color: CHART_COLORS.text } },
                  tickfont: { size: 9, color: CHART_COLORS.textMuted },
                  len: 0.8,
                },
                hovertemplate:
                  '<b>Strike: %{y}</b><br>' +
                  'DTE: %{x}<br>' +
                  'Net Position: %{z:,.0f}<br>' +
                  '<extra></extra>',
              }]}
              layout={{
                height: 500,
                xaxis: { title: { text: t('charts.daysToExpiry') }, side: 'bottom' as any },
                yaxis: { title: { text: t('charts.strike') }, autorange: true },
                hovermode: 'closest' as any,
              }}
            />
          </div>
        )}

        {/* Row 4: Top 10 Net Position Strength */}
        {top10Chart && (
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              {t('netPosition.top10NetPosition')} <span className="text-text-muted font-normal ml-2">{t('netPosition.top10Desc')}</span>
            </h3>
            <PlotlyChart
              data={top10Chart.data}
              layout={{
                height: 380,
                annotations: top10Chart.annotations,
                xaxis: { title: { text: t('charts.netPosition') } },
                yaxis: { autorange: true as any },
                hovermode: 'y' as any,
              }}
            />
          </div>
        )}

        {/* Row 5: Max Pain Loss Curve */}
        {maxPainData.strikes.length > 0 && (
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              {t('netPosition.maxPainLossCurve')} <span className="text-text-muted font-normal ml-2">{t('netPosition.maxPainLossCurveDesc')}</span>
            </h3>
            <PlotlyChart
              data={[
                {
                  type: 'scatter' as const,
                  mode: 'lines' as const,
                  x: maxPainData.strikes,
                  y: maxPainData.losses,
                  line: { color: CHART_COLORS.info, width: 2, shape: 'spline' as any },
                  fill: 'tozeroy' as any,
                  fillcolor: 'rgba(33,150,243,0.08)',
                  name: 'Total Loss',
                  hovertemplate:
                    '<b>Strike: $%{x:,.0f}</b><br>' +
                    'Total Loss: $%{y:,.0f}<br>' +
                    '<extra></extra>',
                },
                {
                  type: 'scatter' as const,
                  mode: 'markers' as const,
                  x: [maxPainData.maxPainStrike],
                  y: [maxPainData.maxPainLoss],
                  marker: {
                    symbol: 'star' as any,
                    size: 16,
                    color: CHART_COLORS.maxPain,
                    line: { color: '#fff', width: 1.5 },
                  },
                  name: `Max Pain: ${fmtUSD(maxPainData.maxPainStrike)}`,
                  hovertemplate:
                    `<b>★ Max Pain</b><br>` +
                    'Strike: $%{x:,.0f}<br>' +
                    'Min Loss: $%{y:,.0f}<br>' +
                    '<extra></extra>',
                },
              ]}
              layout={{
                height: 400,
                shapes: [
                  vLine(maxPainData.maxPainStrike, CHART_COLORS.maxPain, 'dash', 2),
                  ...(spotPrice > 0 ? [vLine(spotPrice, CHART_COLORS.currentPrice, 'dot', 1.5)] : []),
                ],
                annotations: [
                  chartAnnotation(
                    `Max Pain\n${fmtUSD(maxPainData.maxPainStrike)}`,
                    maxPainData.maxPainStrike,
                    0.95,
                    { yref: 'paper' as any, font: { color: CHART_COLORS.maxPain, size: 10 }, bordercolor: 'rgba(156,39,176,0.5)' }
                  ),
                  ...(spotPrice > 0
                    ? [chartAnnotation(
                        `Spot\n${fmtUSD(spotPrice)}`,
                        spotPrice,
                        0.85,
                        { yref: 'paper' as any, font: { color: CHART_COLORS.currentPrice, size: 10 }, bordercolor: 'rgba(255,215,0,0.5)' }
                      )]
                    : []),
                ],
                xaxis: { title: { text: t('charts.settlementPrice') } },
                yaxis: { title: { text: t('charts.totalLoss') } },
                hovermode: 'x' as any,
                showlegend: true,
              }}
            />
          </div>
        )}

        {/* Row 6: Breakeven Net Position Distribution — Key chart showing MM exposure at breakeven levels */}
        {breakevenScatter && spotPrice > 0 && (
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              {t('netPosition.breakevenNetPosDist')} <span className="text-text-muted font-normal ml-2">{t('netPosition.breakevenNetPosDistDesc')}</span>
            </h3>
            <PlotlyChart
              data={[
                // Calls: breakeven above spot → MM short risk
                {
                  type: 'bar' as const,
                  name: t('netPosition.callBreakevenNetPos'),
                  x: breakevenScatter.calls.map((d) => d.breakevenPrice),
                  y: breakevenScatter.calls.map((d) => d.oi),
                  marker: {
                    color: breakevenScatter.calls.map((d) =>
                      d.breakevenPrice > spotPrice ? CHART_COLORS.call : 'rgba(0,204,68,0.3)'
                    ),
                    line: { color: 'rgba(0,204,68,0.6)', width: 0.5 },
                  },
                  hovertemplate:
                    `<b>Call ${t('netPosition.breakevenLabel')}</b><br>` +
                    `${t('charts.breakevenPrice')}: $%{x:,.0f}<br>` +
                    `OI: %{y:,.0f}<br>` +
                    `Strike: $%{customdata[0]:,.0f}<extra></extra>`,
                  customdata: breakevenScatter.calls.map((d) => [d.strike]),
                },
                // Puts: breakeven below spot → MM short risk
                {
                  type: 'bar' as const,
                  name: t('netPosition.putBreakevenNetPos'),
                  x: breakevenScatter.puts.map((d) => d.breakevenPrice),
                  y: breakevenScatter.puts.map((d) => -d.oi),
                  marker: {
                    color: breakevenScatter.puts.map((d) =>
                      d.breakevenPrice < spotPrice ? CHART_COLORS.put : 'rgba(255,7,58,0.3)'
                    ),
                    line: { color: 'rgba(255,7,58,0.6)', width: 0.5 },
                  },
                  customdata: breakevenScatter.puts.map((d) => [d.strike, d.oi]),
                  hovertemplate:
                    `<b>Put ${t('netPosition.breakevenLabel')}</b><br>` +
                    `${t('charts.breakevenPrice')}: $%{x:,.0f}<br>` +
                    `OI: %{customdata[1]:,.0f}<br>` +
                    `Strike: $%{customdata[0]:,.0f}<extra></extra>`,
                },
              ]}
              layout={{
                height: 420,
                barmode: 'relative' as const,
                shapes: [
                  vLine(spotPrice, CHART_COLORS.currentPrice, 'dash', 2),
                ],
                annotations: [
                  chartAnnotation(`${t('netPosition.spotLabel')} ${fmtUSD(spotPrice)}`, spotPrice, 1, {
                    yref: 'paper' as any,
                    font: { color: CHART_COLORS.currentPrice, size: 10 },
                    bordercolor: 'rgba(255,215,0,0.5)',
                  }),
                ],
                xaxis: { title: { text: t('charts.breakevenPrice') } },
                yaxis: {
                  title: { text: t('netPosition.netPositionAtBreakeven') },
                  zeroline: true,
                  zerolinecolor: 'rgba(255,255,255,0.2)',
                },
                hovermode: 'x' as any,
              }}
            />
            <p className="text-xs text-text-muted mt-2">{t('netPosition.breakevenNetPosHint')}</p>
          </div>
        )}

        {/* Row 7: Breakeven Scatter */}
        {breakevenScatter && (
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              {t('netPosition.breakevenScatter')} <span className="text-text-muted font-normal ml-2">{t('netPosition.breakevenScatterDesc')}</span>
            </h3>
            <PlotlyChart
              data={[
                {
                  type: 'scatter' as const,
                  mode: 'markers' as const,
                  name: 'Call Breakeven',
                  x: breakevenScatter.calls.map((d) => d.breakevenPrice),
                  y: breakevenScatter.calls.map((d) => d.oi),
                  marker: {
                    size: breakevenScatter.calls.map((d) => Math.min(Math.max(Math.sqrt(d.value / 100) * 0.5, 4), 35)),
                    color: CHART_COLORS.call,
                    opacity: 0.7,
                    line: { color: 'rgba(0,204,68,0.8)', width: 1 },
                  },
                  customdata: breakevenScatter.calls.map((d) => [d.strike, d.value]),
                  hovertemplate:
                    '<b>Call Breakeven</b><br>' +
                    'Breakeven Price: $%{x:,.0f}<br>' +
                    'Open Interest: %{y:,.0f}<br>' +
                    'Strike: $%{customdata[0]:,.0f}<br>' +
                    'Position Value: $%{customdata[1]:,.0f}<br>' +
                    '<extra></extra>',
                },
                {
                  type: 'scatter' as const,
                  mode: 'markers' as const,
                  name: 'Put Breakeven',
                  x: breakevenScatter.puts.map((d) => d.breakevenPrice),
                  y: breakevenScatter.puts.map((d) => d.oi),
                  marker: {
                    size: breakevenScatter.puts.map((d) => Math.min(Math.max(Math.sqrt(d.value / 100) * 0.5, 4), 35)),
                    color: CHART_COLORS.put,
                    opacity: 0.7,
                    line: { color: 'rgba(255,7,58,0.8)', width: 1 },
                  },
                  customdata: breakevenScatter.puts.map((d) => [d.strike, d.value]),
                  hovertemplate:
                    '<b>Put Breakeven</b><br>' +
                    'Breakeven Price: $%{x:,.0f}<br>' +
                    'Open Interest: %{y:,.0f}<br>' +
                    'Strike: $%{customdata[0]:,.0f}<br>' +
                    'Position Value: $%{customdata[1]:,.0f}<br>' +
                    '<extra></extra>',
                },
              ]}
              layout={{
                height: 420,
                shapes: spotPrice > 0 ? [vLine(spotPrice, CHART_COLORS.currentPrice, 'dash', 2)] : [],
                annotations: spotPrice > 0
                  ? [chartAnnotation(`Spot ${fmtUSD(spotPrice)}`, spotPrice, 1, {
                      yref: 'paper' as any,
                      font: { color: CHART_COLORS.currentPrice, size: 10 },
                      bordercolor: 'rgba(255,215,0,0.5)',
                    })]
                  : [],
                xaxis: { title: { text: t('charts.breakevenPrice') } },
                yaxis: { title: { text: t('charts.openInterest') } },
                hovermode: 'closest' as any,
                showlegend: true,
              }}
            />
          </div>
        )}

        {/* Summary Table */}
        <div className="professional-card p-4">
          <h3 className="text-sm font-semibold text-white mb-3">
            {t('netPosition.summaryTable')} <span className="text-text-muted font-normal ml-2">{t('netPosition.summaryTableDesc')}</span>
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border-primary">
                  <th className="text-left py-2 px-3 text-accent text-xs">{t('monitoring.colExchange')}</th>
                  <th className="text-left py-2 px-3 text-accent text-xs">{t('monitoring.colUnderlying')}</th>
                  <th className="text-right py-2 px-3 text-accent text-xs">{t('netPosition.callAvgCost')}</th>
                  <th className="text-right py-2 px-3 text-accent text-xs">{t('netPosition.putAvgCost')}</th>
                  <th className="text-right py-2 px-3 text-accent text-xs">{t('netPosition.callOI')}</th>
                  <th className="text-right py-2 px-3 text-accent text-xs">{t('netPosition.putOI')}</th>
                  <th className="text-right py-2 px-3 text-accent text-xs">PCR</th>
                </tr>
              </thead>
              <tbody>
                {summary.map((s, i) => {
                  const pcr = s.callOI > 0 ? s.putOI / s.callOI : 0
                  return (
                    <tr key={i} className="border-b border-border-secondary hover:bg-bg-hover transition-colors">
                      <td className="py-2 px-3 text-text-primary">{s.exchange}</td>
                      <td className="py-2 px-3 text-text-primary font-medium">{s.underlying}</td>
                      <td className="py-2 px-3 text-right text-call">${s.avgCallCost.toFixed(4)}</td>
                      <td className="py-2 px-3 text-right text-put">${s.avgPutCost.toFixed(4)}</td>
                      <td className="py-2 px-3 text-right text-text-secondary">{fmtK(s.callOI)}</td>
                      <td className="py-2 px-3 text-right text-text-secondary">{fmtK(s.putOI)}</td>
                      <td className={`py-2 px-3 text-right font-mono ${pcr > 1 ? 'text-put' : 'text-call'}`}>
                        {pcr.toFixed(3)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
