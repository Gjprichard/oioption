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
  hLine,
  vLine,
  chartAnnotation,
} from '@/components/charts/ChartTheme'
import { LoadingState, EmptyState } from '@/components/ui/LoadingEmpty'
import { PermissionNotice } from '@/components/ui/PermissionNotice'
import { useTranslation } from '@/lib/i18n'
import { useOptionData } from '@/lib/hooks/useOptionData'
import { useMemo, useState } from 'react'
import { useAuth } from '@/lib/auth'
import { useMarketFilters } from '@/lib/market-filters'
import { useEquityOptionAnalysis } from '@/lib/market-data-api'
import { Zap, AlertTriangle, Activity, PieChart, TrendingUp } from 'lucide-react'

// ─── Utility ──────────────────────────────────────────────────────────────────

const fmtK = (v: number) => {
  if (Math.abs(v) >= 1e9) return `${(v / 1e9).toFixed(2)}B`
  if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(2)}M`
  if (Math.abs(v) >= 1e3) return `${(v / 1e3).toFixed(1)}K`
  return v.toLocaleString(undefined, { maximumFractionDigits: 0 })
}

const fmtUSD = (v: number) => `$${v.toLocaleString(undefined, { maximumFractionDigits: 0 })}`

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function GammaMonitorPage() {
  const { t } = useTranslation()
  const { canAccess } = useAuth()
  const marketFilters = useMarketFilters()
  const canViewAdvancedOptions = canAccess('net_position_advanced')
  const isUsEquity = marketFilters.market === 'us_equity'
  const underlying = marketFilters.underlying || (isUsEquity ? '' : 'BTC')
  const expiry = marketFilters.expiry
  const setUnderlying = marketFilters.setUnderlying
  const { data: optionResult, isLoading: cryptoLoading } = useOptionData(3, canViewAdvancedOptions && !isUsEquity, marketFilters.market)
  const { data: equityAnalysis, isLoading: equityLoading } = useEquityOptionAnalysis(underlying, canViewAdvancedOptions && isUsEquity)
  const isLoading = cryptoLoading || equityLoading
  const options = useMemo(() => isUsEquity
    ? (equityAnalysis?.analysis.records || []).map((row) => ({
        underlying: row.underlying,
        strike_price: row.strike_price || 0,
        open_interest: row.open_interest || 0,
        underlying_price: row.underlying_price || 0,
        option_type: row.option_kind,
        gamma: row.gamma,
        contract_multiplier: row.contract_multiplier,
        expiry_date: row.expiry_date,
      }))
    : (optionResult?.data || []), [isUsEquity, equityAnalysis, optionResult])
  const expiryOptions = useMemo(
    () => Array.from(new Set(options.map((row) => row.expiry_date).filter(Boolean).map((value) => String(value).slice(0, 10)))).sort(),
    [options],
  )

  if (!canViewAdvancedOptions) {
    return (
      <AppLayout>
        <TopBar title={t('netPosition.gammaTitle')} subtitle={t('netPosition.gammaSubtitle')} />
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

  const filtered = useMemo(
    () => options.filter((r) =>
      (r.underlying || '').toUpperCase() === underlying.toUpperCase()
      && r.open_interest > 0
      && (expiry === 'all' || String(r.expiry_date || '').slice(0, 10) === expiry)
      && (!isUsEquity || typeof r.gamma === 'number' && Number.isFinite(r.gamma)),
    ),
    [expiry, options, underlying, isUsEquity]
  )

  // ── Estimated spot price ──
  const spotPrice = useMemo(() => {
    let ws = 0, tw = 0
    filtered.forEach((r) => {
      if (r.underlying_price > 0 && r.open_interest > 0) {
        ws += r.underlying_price * r.open_interest
        tw += r.open_interest
      }
    })
    return tw > 0 ? ws / tw : 0
  }, [filtered])

  // ── Group by strike for gamma exposure ──
  const gammaByStrike = useMemo(() => {
    const map: Record<number, { callOI: number; putOI: number; netGamma: number }> = {}
    filtered.forEach((r) => {
      if (!map[r.strike_price]) map[r.strike_price] = { callOI: 0, putOI: 0, netGamma: 0 }
      const e = map[r.strike_price]
      if (r.option_type === 'call') {
        e.callOI += r.open_interest
        e.netGamma += isUsEquity
          ? r.open_interest * (r.gamma || 0) * (r.contract_multiplier || 0) * r.underlying_price ** 2 * 0.01
          : r.open_interest
      } else {
        e.putOI += r.open_interest
        e.netGamma -= isUsEquity
          ? r.open_interest * (r.gamma || 0) * (r.contract_multiplier || 0) * r.underlying_price ** 2 * 0.01
          : r.open_interest
      }
    })
    return Object.entries(map)
      .map(([strike, data]) => ({ strike: Number(strike), ...data }))
      .sort((a, b) => a.strike - b.strike)
  }, [filtered, isUsEquity])

  // ── Max positive / negative gamma ──
  const maxPosGamma = useMemo(() => {
    if (gammaByStrike.length === 0) return null
    return gammaByStrike.reduce((best, r) => r.netGamma > best.netGamma ? r : best, gammaByStrike[0])
  }, [gammaByStrike])

  const maxNegGamma = useMemo(() => {
    if (gammaByStrike.length === 0) return null
    return gammaByStrike.reduce((best, r) => r.netGamma < best.netGamma ? r : best, gammaByStrike[0])
  }, [gammaByStrike])

  const totalAbsGamma = useMemo(
    () => gammaByStrike.reduce((s, r) => s + Math.abs(r.netGamma), 0),
    [gammaByStrike]
  )

  const avgGamma = gammaByStrike.length > 0 ? totalAbsGamma / gammaByStrike.length : 0

  // ── Gamma concentration by moneyness (ITM / ATM / OTM) ──
  const gammaConcentration = useMemo(() => {
    if (gammaByStrike.length === 0 || spotPrice === 0) return null
    const atmRange = spotPrice * 0.05 // 5% band for ATM
    let itm = 0, atm = 0, otm = 0
    gammaByStrike.forEach((r) => {
      const absGamma = Math.abs(r.netGamma)
      const diff = r.strike - spotPrice
      if (Math.abs(diff) <= atmRange) {
        atm += absGamma
      } else if (diff < -atmRange) {
        itm += absGamma // Below spot → ITM for calls
      } else {
        otm += absGamma // Above spot → OTM for calls
      }
    })
    const total = itm + atm + otm
    if (total === 0) return null
    return {
      labels: [t('netPosition.itmInTheMoney'), t('netPosition.atmAtTheMoney'), t('netPosition.otmOutOfMoney')],
      values: [itm, atm, otm],
      pcts: [(itm / total * 100).toFixed(1), (atm / total * 100).toFixed(1), (otm / total * 100).toFixed(1)],
    }
  }, [gammaByStrike, spotPrice, t])

  // ── Available symbols ──
  const symbols = useMemo(() => {
    const set = new Set(options.map((r) => r.underlying))
    return Array.from(set).sort()
  }, [options])

  // ── Strike × Expiry Heatmap Data ──
  const heatmapData = useMemo(() => {
    if (filtered.length === 0) return null

    // Group by (strike, expiry) → net OI
    const map: Record<string, Record<number, { callOI: number; putOI: number }>> = {}
    const expirySet = new Set<string>()
    const strikeSet = new Set<number>()

    filtered.forEach((r) => {
      const expiry = r.expiry_date
      if (!expiry) return
      const expiryStr = typeof expiry === 'string' ? expiry.slice(0, 10) : String(expiry)
      expirySet.add(expiryStr)
      strikeSet.add(r.strike_price)

      if (!map[expiryStr]) map[expiryStr] = {}
      if (!map[expiryStr][r.strike_price]) map[expiryStr][r.strike_price] = { callOI: 0, putOI: 0 }

      if (r.option_type === 'call') {
        map[expiryStr][r.strike_price].callOI += r.open_interest
      } else {
        map[expiryStr][r.strike_price].putOI += r.open_interest
      }
    })

    const expiries = Array.from(expirySet).sort()
    // For heatmap, limit strikes to those near spot price (±30%)
    let strikes = Array.from(strikeSet).sort((a, b) => a - b)
    if (spotPrice > 0) {
      const lower = spotPrice * 0.7
      const upper = spotPrice * 1.3
      strikes = strikes.filter(s => s >= lower && s <= upper)
    }
    // Cap at 30 strikes for readability
    if (strikes.length > 30) {
      const step = Math.ceil(strikes.length / 30)
      strikes = strikes.filter((_, i) => i % step === 0)
    }

    if (expiries.length === 0 || strikes.length === 0) return null

    // Build z-matrix (net OI = call - put)
    const z: number[][] = []
    const hoverText: string[][] = []
    strikes.forEach(strike => {
      const row: number[] = []
      const textRow: string[] = []
      expiries.forEach(exp => {
        const cell = map[exp]?.[strike] || { callOI: 0, putOI: 0 }
        const net = cell.callOI - cell.putOI
        row.push(net)
        textRow.push(
          `Strike: $${strike.toLocaleString()}<br>` +
          `Expiry: ${exp}<br>` +
          `Call OI: ${fmtK(cell.callOI)}<br>` +
          `Put OI: ${fmtK(cell.putOI)}<br>` +
          `Net: ${net > 0 ? '+' : ''}${fmtK(net)}`
        )
      })
      z.push(row)
      hoverText.push(textRow)
    })

    return { expiries, strikes, z, hoverText }
  }, [filtered, spotPrice])

  // ── Chart 1: Net Gamma Bar ──
  const gammaBarChart = useMemo(() => {
    if (gammaByStrike.length === 0) return null

    const strikes = gammaByStrike.map((r) => r.strike)
    const netValues = gammaByStrike.map((r) => r.netGamma)
    const colors = netValues.map((v) => (v >= 0 ? CHART_COLORS.call : CHART_COLORS.put))

    const shapes = [hLine(0, CHART_COLORS.textMuted, 'solid', 1)]
    if (spotPrice > 0) shapes.push(vLine(spotPrice, CHART_COLORS.currentPrice, 'dash', 1.5))

    const annotations: any[] = []
    if (maxPosGamma && maxPosGamma.netGamma > 0) {
      annotations.push(
        chartAnnotation(
          `Peak +γ\n${fmtUSD(maxPosGamma.strike)}\n${fmtK(maxPosGamma.netGamma)}`,
          maxPosGamma.strike,
          maxPosGamma.netGamma,
          {
            yref: 'y' as any,
            showarrow: true,
            arrowhead: 2,
            arrowcolor: CHART_COLORS.call,
            ay: -40,
            ax: 0,
            font: { size: 9, color: CHART_COLORS.call },
          }
        )
      )
    }
    if (maxNegGamma && maxNegGamma.netGamma < 0) {
      annotations.push(
        chartAnnotation(
          `Peak −γ\n${fmtUSD(maxNegGamma.strike)}\n${fmtK(maxNegGamma.netGamma)}`,
          maxNegGamma.strike,
          maxNegGamma.netGamma,
          {
            yref: 'y' as any,
            showarrow: true,
            arrowhead: 2,
            arrowcolor: CHART_COLORS.put,
            ay: 40,
            ax: 0,
            font: { size: 9, color: CHART_COLORS.put },
          }
        )
      )
    }
    if (spotPrice > 0) {
      annotations.push(
        chartAnnotation(`Spot ${fmtUSD(spotPrice)}`, spotPrice, 1, {
          yref: 'paper' as any,
          font: { color: CHART_COLORS.currentPrice, size: 10 },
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
          'OI-signed Gamma Proxy ($/1%): %{y:,.0f}<br>' +
          '<extra></extra>',
      }],
      shapes,
      annotations,
    }
  }, [gammaByStrike, maxPosGamma, maxNegGamma, spotPrice])

  // ── Chart 2: Risk Bubble ──
  const bubbleChart = useMemo(() => {
    if (gammaByStrike.length === 0) return null
    return [{
      type: 'scatter' as const,
      mode: 'markers' as const,
      x: gammaByStrike.map((r) => r.strike),
      y: gammaByStrike.map((r) => r.callOI + r.putOI),
      marker: {
        size: gammaByStrike.map((r) => Math.min(Math.abs(r.netGamma) / 50 + 5, 45)),
        color: gammaByStrike.map((r) => r.netGamma),
        colorscale: NET_POSITION_COLORSCALE,
        cmid: 0,
        showscale: true,
        colorbar: {
          title: { text: 'Gamma proxy ($/1%)', font: { size: 10, color: CHART_COLORS.text } },
          tickfont: { size: 9, color: CHART_COLORS.textMuted },
          len: 0.75,
        },
        line: { color: 'rgba(255,255,255,0.15)', width: 0.5 },
      },
      customdata: gammaByStrike.map((r) => [r.netGamma, r.callOI, r.putOI]),
      hovertemplate:
        '<b>Strike: $%{x:,.0f}</b><br>' +
        'Total OI: %{y:,.0f}<br>' +
        'OI-signed Gamma Proxy ($/1%): %{customdata[0]:,.0f}<br>' +
        'Call OI: %{customdata[1]:,.0f}<br>' +
        'Put OI: %{customdata[2]:,.0f}<br>' +
        '<extra></extra>',
    }]
  }, [gammaByStrike])

  // ── Chart 3: Gamma Profile Curve (smooth line with fill) ──
  const gammaProfileChart = useMemo(() => {
    if (gammaByStrike.length === 0) return null
    const strikes = gammaByStrike.map((r) => r.strike)
    const gamma = gammaByStrike.map((r) => r.netGamma)
    return [{
      type: 'scatter' as const,
      mode: 'lines' as const,
      x: strikes,
      y: gamma,
      line: { color: CHART_COLORS.accent, width: 2.5, shape: 'spline' as any },
      fill: 'tozeroy' as any,
      fillcolor: 'rgba(255,193,7,0.08)',
      name: 'Net Gamma Exposure',
      hovertemplate:
        '<b>Strike: $%{x:,.0f}</b><br>' +
        'OI-signed Gamma Proxy ($/1%): %{y:,.0f}<br>' +
        '<extra></extra>',
    }]
  }, [gammaByStrike])

  // ── Chart 4: Call/Put OI Stacked Bar ──
  const stackedOIChart = useMemo(() => {
    if (gammaByStrike.length === 0) return null
    const strikes = gammaByStrike.map((r) => r.strike)
    return [
      {
        type: 'bar' as const,
        name: 'Call OI',
        x: strikes,
        y: gammaByStrike.map((r) => r.callOI),
        marker: { color: CHART_COLORS.call, opacity: 0.85 },
        hovertemplate:
          '<b>Strike: $%{x:,.0f}</b><br>' +
          'Call OI: %{y:,.0f}<br>' +
          '<extra>Call</extra>',
      },
      {
        type: 'bar' as const,
        name: 'Put OI',
        x: strikes,
        y: gammaByStrike.map((r) => r.putOI),
        marker: { color: CHART_COLORS.put, opacity: 0.85 },
        hovertemplate:
          '<b>Strike: $%{x:,.0f}</b><br>' +
          'Put OI: %{y:,.0f}<br>' +
          '<extra>Put</extra>',
      },
    ]
  }, [gammaByStrike])

  // ── Squeeze Candidates ──
  const squeezeCandidates = useMemo(() => {
    if (gammaByStrike.length === 0 || avgGamma === 0) return []
    return gammaByStrike
      .filter((r) => Math.abs(r.netGamma) > avgGamma * 2)
      .sort((a, b) => Math.abs(b.netGamma) - Math.abs(a.netGamma))
      .slice(0, 10)
  }, [gammaByStrike, avgGamma])

  // ── Net gamma total ──
  const totalNetGamma = useMemo(
    () => gammaByStrike.reduce((s, r) => s + r.netGamma, 0),
    [gammaByStrike]
  )

  return (
    <AppLayout>
      <TopBar title={t('netPosition.gammaTitle')} subtitle={t('netPosition.gammaSubtitle')} />
      <div className="p-6 space-y-6 animate-fade-in">
        <MarketScopeBar expiryOptions={expiryOptions} />
        {isUsEquity && (
          <div className="border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
            US equity values are OI-weighted gamma proxies from observed QDP Greeks. They are not dealer-signed dollar GEX; unavailable Greeks are excluded.
          </div>
        )}
        {isLoading && <LoadingState message={t('common.loading')} />}
        <PageMetaStrip tag={t('nav.netPositionGamma')} />
        <PageSectionHeader icon={<Zap size={14} className="text-accent" />} title={t('netPosition.gammaTitle')} />

        {/* Symbol Selector */}
        <div className="professional-card p-4 flex gap-2 flex-wrap">
          {symbols.map((s) => (
            <button
              key={s}
              onClick={() => setUnderlying(s)}
              className={`px-3 py-1 text-xs rounded-lg border transition-all ${
                underlying === s
                  ? 'bg-accent text-black border-accent font-bold shadow-lg shadow-accent/20'
                  : 'border-border-primary text-text-muted hover:border-accent/50 hover:text-text-primary'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <MetricCard label={t('netPosition.strikeCount')} value={gammaByStrike.length} icon={<Zap size={18} />} />
          <MetricCard label={t('netPosition.contractCount')} value={filtered.length.toLocaleString()} icon={<Activity size={18} />} />
          <MetricCard
            label={t('netPosition.totalNetGamma')}
            value={fmtK(totalNetGamma)}
            icon={<TrendingUp size={18} />}
            deltaType={totalNetGamma > 0 ? 'positive' : 'negative'}
          />
          {maxPosGamma && (
            <MetricCard
              label={t('netPosition.maxPosGammaStrike')}
              value={fmtUSD(maxPosGamma.strike)}
              icon={<Zap size={18} />}
            />
          )}
          <MetricCard
            label={t('netPosition.squeezeCandidates')}
            value={squeezeCandidates.length}
            icon={<AlertTriangle size={18} />}
            deltaType={squeezeCandidates.length > 3 ? 'negative' : 'positive'}
          />
        </div>

        {/* Chart 1: Net Gamma Bar with zero line and annotations */}
        {gammaBarChart && (
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              {underlying} {t('netPosition.netGammaExposure')}
            </h3>
            <PlotlyChart
              data={gammaBarChart.data}
              layout={{
                height: 420,
                shapes: gammaBarChart.shapes,
                annotations: gammaBarChart.annotations,
                xaxis: { title: { text: t('charts.strikePrice') } },
                yaxis: { title: { text: t('charts.netGamma') } },
                hovermode: 'x' as any,
              }}
            />
          </div>
        )}

        {/* Strike × Expiry Heatmap (对标 Streamlit gamma_monitor.py) */}
        {heatmapData && (
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">
              {underlying} {t('netPosition.strikeExpiryNetOIHeatmap')}
            </h3>
            <PlotlyChart
              data={[{
                type: 'heatmap' as const,
                x: heatmapData.expiries,
                y: heatmapData.strikes.map(s => `$${s.toLocaleString()}`),
                z: heatmapData.z,
                text: heatmapData.hoverText,
                hovertemplate: '%{text}<extra></extra>',
                colorscale: NET_POSITION_COLORSCALE,
                zmid: 0,
                colorbar: {
                  title: { text: t('netPosition.netOI'), font: { color: CHART_COLORS.text, size: 10 } },
                  tickfont: { color: CHART_COLORS.textMuted, size: 9 },
                  thickness: 12,
                  len: 0.8,
                },
              }]}
              layout={{
                height: 500,
                xaxis: {
                  title: { text: t('netPosition.expiryDate') },
                  tickangle: -30,
                  side: 'bottom' as const,
                },
                yaxis: {
                  title: { text: t('charts.strikePrice') },
                  autorange: true,
                },
                annotations: spotPrice > 0 ? [{
                  text: `◆ Spot $${spotPrice.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
                  x: 0,
                  y: `$${heatmapData.strikes.reduce((prev, curr) =>
                    Math.abs(curr - spotPrice) < Math.abs(prev - spotPrice) ? curr : prev
                  ).toLocaleString()}`,
                  xref: 'paper' as any,
                  showarrow: false,
                  font: { size: 10, color: CHART_COLORS.currentPrice },
                  bgcolor: 'rgba(0,0,0,0.6)',
                  borderpad: 3,
                }] : [],
              }}
            />
          </div>
        )}

        {/* Chart 2 + 3: Gamma Profile + Call/Put OI side by side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Gamma Profile Curve */}
          {gammaProfileChart && (
            <div className="professional-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">
                {t('netPosition.gammaCurve')}
              </h3>
              <PlotlyChart
                data={gammaProfileChart}
                layout={{
                  height: 370,
                  shapes: [
                    hLine(0, CHART_COLORS.textMuted, 'solid', 0.5),
                    ...(spotPrice > 0 ? [vLine(spotPrice, CHART_COLORS.currentPrice, 'dot', 1.5)] : []),
                  ],
                  annotations: spotPrice > 0
                    ? [chartAnnotation(`Spot`, spotPrice, 0.95, {
                        yref: 'paper' as any,
                        font: { color: CHART_COLORS.currentPrice, size: 9 },
                        bordercolor: 'rgba(255,215,0,0.4)',
                      })]
                    : [],
                  xaxis: { title: { text: t('charts.strike') } },
                  yaxis: { title: { text: t('charts.netGamma') } },
                  hovermode: 'x' as any,
                  showlegend: false,
                }}
              />
            </div>
          )}

          {/* Call/Put OI Stacked Bar */}
          {stackedOIChart && (
            <div className="professional-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">
                {t('netPosition.callPutOIComposition')}
              </h3>
              <PlotlyChart
                data={stackedOIChart}
                layout={{
                  height: 370,
                  barmode: 'stack' as const,
                  shapes: spotPrice > 0 ? [vLine(spotPrice, CHART_COLORS.currentPrice, 'dash', 1.5)] : [],
                  xaxis: { title: { text: t('charts.strike') } },
                  yaxis: { title: { text: t('charts.openInterest') } },
                  hovermode: 'x unified' as any,
                }}
              />
            </div>
          )}
        </div>

        {/* Chart 4 + 5: Bubble + Pie side by side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Risk Bubble */}
          {bubbleChart && (
            <div className="professional-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">
                {t('netPosition.riskOverlayBubble')}
              </h3>
              <PlotlyChart
                data={bubbleChart}
                layout={{
                  height: 400,
                  xaxis: { title: { text: t('charts.strike') } },
                  yaxis: { title: { text: t('monitoring.totalOI') } },
                  hovermode: 'closest' as any,
                }}
              />
            </div>
          )}

          {/* Gamma Concentration Pie */}
          {gammaConcentration && (
            <div className="professional-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">
                {t('netPosition.gammaConcentration')}
              </h3>
              <PlotlyChart
                data={[{
                  type: 'pie' as const,
                  labels: gammaConcentration.labels,
                  values: gammaConcentration.values,
                  marker: {
                    colors: [CHART_COLORS.info, CHART_COLORS.accent, CHART_COLORS.warning],
                    line: { color: 'rgba(18,40,18,0.9)', width: 2 },
                  },
                  textinfo: 'label+percent' as any,
                  textfont: { size: 11, color: CHART_COLORS.text },
                  hovertemplate:
                    '<b>%{label}</b><br>' +
                    'Gamma: %{value:,.0f}<br>' +
                    'Share: %{percent}<br>' +
                    '<extra></extra>',
                  hole: 0.4,
                  pull: [0, 0.05, 0],
                }]}
                layout={{
                  height: 400,
                  showlegend: true,
                  legend: {
                    font: { color: CHART_COLORS.text, size: 11 },
                    bgcolor: 'rgba(0,0,0,0)',
                  },
                  annotations: [{
                    text: `<b>${underlying}</b><br>Gamma`,
                    showarrow: false,
                    font: { size: 13, color: CHART_COLORS.text },
                    x: 0.5,
                    y: 0.5,
                  }],
                }}
              />
            </div>
          )}
        </div>

        {/* Gamma Squeeze Candidates Table */}
        {squeezeCandidates.length > 0 && (
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-3">
              {t('netPosition.gammaSqueezeCandidates')} ({squeezeCandidates.length})
              <span className="text-text-muted font-normal ml-2">{t('netPosition.gammaSqueezeCandidateHint')}</span>
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border-primary">
                    <th className="text-left py-2 px-3 text-accent text-xs">{t('charts.strike')}</th>
                    <th className="text-right py-2 px-3 text-accent text-xs">{t('charts.netGamma')}</th>
                    <th className="text-right py-2 px-3 text-accent text-xs">{t('netPosition.callOI')}</th>
                    <th className="text-right py-2 px-3 text-accent text-xs">{t('netPosition.putOI')}</th>
                    <th className="text-right py-2 px-3 text-accent text-xs">{t('monitoring.totalOI')}</th>
                    <th className="text-right py-2 px-3 text-accent text-xs">{t('netPosition.distFromSpot')}</th>
                    <th className="text-right py-2 px-3 text-accent text-xs">{t('netPosition.riskScore')}</th>
                  </tr>
                </thead>
                <tbody>
                  {squeezeCandidates.map((c) => {
                    const distFromSpot = spotPrice > 0
                      ? ((c.strike - spotPrice) / spotPrice * 100).toFixed(1)
                      : '—'
                    return (
                      <tr key={c.strike} className="border-b border-border-secondary hover:bg-bg-hover transition-colors">
                        <td className="py-2 px-3 text-white font-medium">{fmtUSD(c.strike)}</td>
                        <td className={`py-2 px-3 text-right font-bold ${c.netGamma > 0 ? 'text-call' : 'text-put'}`}>
                          {fmtK(c.netGamma)}
                        </td>
                        <td className="py-2 px-3 text-right text-call">{fmtK(c.callOI)}</td>
                        <td className="py-2 px-3 text-right text-put">{fmtK(c.putOI)}</td>
                        <td className="py-2 px-3 text-right text-text-secondary">{fmtK(c.callOI + c.putOI)}</td>
                        <td className={`py-2 px-3 text-right font-mono ${Number(distFromSpot) > 0 ? 'text-call' : 'text-put'}`}>
                          {distFromSpot !== '—' ? `${Number(distFromSpot) >= 0 ? '+' : ''}${distFromSpot}%` : '—'}
                        </td>
                        <td className="py-2 px-3 text-right text-warning font-mono font-bold">
                          {(Math.abs(c.netGamma) / avgGamma).toFixed(1)}×
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
