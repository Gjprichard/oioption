'use client'

import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import { PageMetaStrip, PageSectionHeader } from '@/components/layout/PageMetaStrip'
import EquityMacroContext from '@/components/macro/EquityMacroContext'
import { useTranslation } from '@/lib/i18n'
import MetricCard from '@/components/ui/MetricCard'
import PlotlyChart from '@/components/charts/PlotlyChart'
import { CHART_COLORS, hLine, chartAnnotation, colorWithAlpha } from '@/components/charts/ChartTheme'
import { useEagleDecisionFusion } from '@/lib/hooks/useEagleDecision'
import { useOptionStatistics } from '@/lib/hooks/useOptionData'
import { LoadingState, EmptyState } from '@/components/ui/LoadingEmpty'
import { isBearishSignal, isBullishSignal, normalizeRiskLevel, riskLevelSortValue } from '@/lib/utils/decisionNormalization'
import { useMemo } from 'react'
import { Shield, Brain, TrendingUp, BarChart3 } from 'lucide-react'
import { useMarketFilters } from '@/lib/market-filters'
import EquityEagleDecision from '@/components/equity/EquityEagleDecision'

// ─── Factor definitions ──────────────────────────────────────────────────────
const FACTOR_KEYS = [
  { key: 'net_pos_factor', labelKey: 'eagleDecision.factorNetPos' },
  { key: 'pcr_oi', labelKey: 'eagleDecision.factorPCR' },
  { key: 'reflexivity_factor', labelKey: 'eagleDecision.factorReflexivity' },
  { key: 'magnetic_strength', labelKey: 'eagleDecision.factorMagnetic' },
  { key: 'anomaly_factor', labelKey: 'eagleDecision.factorAnomaly' },
] as const

// ─── Signal classification ───────────────────────────────────────────────────

export default function DecisionSupportPage() {
  const { market } = useMarketFilters()
  return market === 'us_equity' ? <EquityEagleDecision mode="support" /> : <CryptoDecisionSupportPage />
}

function CryptoDecisionSupportPage() {
  const { t } = useTranslation()
  const { market, underlying } = useMarketFilters()
  const isUsEquity = market === 'us_equity'
  const { data: result, isLoading } = useEagleDecisionFusion(20, market)
  const { data: stats } = useOptionStatistics(true, market, underlying)
  const records = result?.data || []
  const fusionSummary = result?.summary

  const FACTORS = useMemo(() => FACTOR_KEYS.map((f) => ({ ...f, label: t(f.labelKey) })), [t])

  // Latest record per symbol
  const latestBySymbol = useMemo(() => {
    const map: Record<string, typeof records[0]> = {}
    records.forEach((r) => {
      if (!map[r.symbol] || (r.analysis_time || '') > (map[r.symbol].analysis_time || '')) {
        map[r.symbol] = r
      }
    })
    return Object.values(map)
  }, [records])

  // Market assessment enrichment - ensure values are always finite numbers
  const marketAssessment = useMemo(() => {
    return latestBySymbol.map((r) => {
      const pcr = Number(r.pcr_oi) || 0
      const sentiment = pcr > 1.2 ? 30 : pcr > 1.0 ? 40 : pcr > 0.8 ? 55 : pcr > 0.6 ? 65 : 80
      const volatilityLevel = r.confidence_level > 0.7 ? 'Low' : r.confidence_level > 0.4 ? 'Medium' : 'High'
      const callOI = Number(r.call_oi) || 0
      const putOI = Number(r.put_oi) || 0
      const liquidity = Math.min((callOI + putOI) / 10000, 1)
      return { ...r, sentiment, volatilityLevel, liquidity, pcr_oi: pcr, call_oi: callOI, put_oi: putOI }
    })
  }, [latestBySymbol])

  // ── Chart 1: Market Radar (multi-symbol, 0.6 opacity, 70% warning circle) ─
  const radarChart = useMemo(() => {
    if (marketAssessment.length === 0) return []
    return marketAssessment.map((m, i) => {
      // Ensure all radar values are finite and in [0,1] range
      const safeVal = (v: number) => Math.max(0, Math.min(1, Number(v) || 0))
      const sentimentNorm = safeVal(m.sentiment / 100)
      const fusionNorm = safeVal(m.fusion_score)
      const liquidityNorm = safeVal(m.liquidity)
      const confNorm = safeVal(m.confidence_level)
      const netPosNorm = safeVal(m.net_pos_factor || 0)
      return {
        type: 'scatterpolar' as const,
        r: [sentimentNorm, fusionNorm, liquidityNorm, confNorm, netPosNorm, sentimentNorm],
        theta: [t('eagleDecision.sentiment'), t('eagleDecision.trendStrength'), t('eagleDecision.liquidity'), t('eagleDecision.confidence'), t('eagleDecision.factorNetPos'), t('eagleDecision.sentiment')],
        fill: 'toself' as const,
        name: m.symbol,
        opacity: 0.6,
        line: { color: CHART_COLORS.series[i % CHART_COLORS.series.length], width: 2 },
        fillcolor: colorWithAlpha(CHART_COLORS.series[i % CHART_COLORS.series.length], 0.15),
        hovertemplate: `<b>${m.symbol}</b><br>%{theta}: %{r:.3f}<extra></extra>`,
      }
    })
  }, [marketAssessment])

  // ── Chart 2: Decision Confidence Gauges (5-zone professional) ───────────
  const gauges = useMemo(() => {
    return marketAssessment.slice(0, 6).map((m) => ({
      type: 'indicator' as const,
      mode: 'gauge+number' as const,
      value: m.confidence_level,
      title: { text: m.symbol, font: { size: 13, color: CHART_COLORS.text } },
      gauge: {
        axis: { range: [0, 1], tickwidth: 1, tickcolor: CHART_COLORS.textMuted, dtick: 0.2 },
        bar: { color: CHART_COLORS.accent, thickness: 0.25 },
        bgcolor: 'rgba(0,0,0,0)',
        borderwidth: 0,
        steps: [
          { range: [0, 0.3], color: 'rgba(128,128,128,0.3)' },      // gray - very low
          { range: [0.3, 0.5], color: 'rgba(239,83,80,0.3)' },      // red - low
          { range: [0.5, 0.7], color: 'rgba(255,235,59,0.25)' },    // yellow - medium
          { range: [0.7, 0.85], color: 'rgba(255,152,0,0.3)' },     // amber - high
          { range: [0.85, 1.0], color: 'rgba(0,204,68,0.3)' },      // green - very high
        ],
        threshold: { line: { color: CHART_COLORS.put, width: 2 }, thickness: 0.75, value: 0.7 },
      },
      number: { font: { color: CHART_COLORS.accent, size: 20 }, valueformat: '.2f' },
    }))
  }, [marketAssessment])

  // ── Chart 3: Decision Matrix Heatmap (symbol x factor) ──────────────────
  const decisionMatrix = useMemo(() => {
    if (latestBySymbol.length === 0) return []
    const symbols = latestBySymbol.map((r) => r.symbol || 'UNKNOWN')
    const factorLabels = FACTORS.map((f) => f.label)
    const z = latestBySymbol.map((r) =>
      FACTORS.map((f) => {
        const raw = Number((r as any)[f.key])
        const safe = Number.isFinite(raw) ? raw : 0
        return parseFloat(safe.toFixed(3))
      }),
    )
    const textMatrix = z.map((row) => row.map((v) => v.toFixed(3)))
    return [{
      type: 'heatmap' as const,
      z,
      x: factorLabels,
      y: symbols,
      colorscale: [
        [0, '#1a237e'],
        [0.25, '#1565c0'],
        [0.5, '#ffeb3b'],
        [0.75, '#ff9800'],
        [1, '#ff073a'],
      ],
      zmin: -1,
      zmax: 1,
      text: textMatrix,
      texttemplate: '%{text}',
      textfont: { size: 11 },
      hovertemplate: `<b>%{y}</b> · %{x}<br>${t('common.value')}: %{z:.3f}<extra></extra>`,
      colorbar: {
        title: { text: t('eagleDecision.factorValue'), font: { color: CHART_COLORS.text, size: 11 } },
        tickfont: { color: CHART_COLORS.textMuted, size: 10 },
      },
      showscale: true,
    }]
  }, [latestBySymbol, FACTORS, t])

  // ── Chart 4: Risk Assessment Bar Chart ──────────────────────────────────
  const riskChart = useMemo(() => {
    const riskCounts: Record<string, number> = {}
    records.forEach((r) => {
      const level = normalizeRiskLevel(r.risk_level)
      riskCounts[level] = (riskCounts[level] || 0) + 1
    })
    const entries = Object.entries(riskCounts).sort(([a], [b]) => riskLevelSortValue(a as any) - riskLevelSortValue(b as any))
    if (entries.length === 0) return []
    const riskColorMap: Record<string, string> = {
      low: CHART_COLORS.call,
      medium: CHART_COLORS.accent,
      high: CHART_COLORS.put,
      veryHigh: '#b71c1c',
      unknown: CHART_COLORS.textMuted,
    }
    const riskLabelMap: Record<string, string> = {
      low: t('eagleDecision.riskLow'),
      medium: t('eagleDecision.riskMedium'),
      high: t('eagleDecision.riskHigh'),
      veryHigh: t('eagleDecision.riskVeryHigh'),
      unknown: t('eagleDecision.riskUnknown'),
    }
    return [{
      type: 'bar' as const,
      x: entries.map(([k]) => riskLabelMap[k] || t('eagleDecision.riskUnknown')),
      y: entries.map(([, v]) => v),
      marker: {
        color: entries.map(([k]) => riskColorMap[k] || CHART_COLORS.textMuted),
        line: { color: 'rgba(255,255,255,0.15)', width: 1 },
      },
      text: entries.map(([, v]) => v.toString()),
      textposition: 'outside' as const,
      textfont: { color: CHART_COLORS.text, size: 12 },
      hovertemplate: `<b>%{x}</b><br>${t('common.count')}: %{y}<extra></extra>`,
    }]
  }, [records, t])

  // ── Chart 5 data: Strategy recommendation summary ───────────────────────
  const strategyGroups = useMemo(() => {
    const groups: Record<string, typeof marketAssessment> = { 'bullish': [], 'bearish': [], 'neutral': [] }
    marketAssessment.forEach((m) => {
      if (isBullishSignal(m.investment_signal)) groups['bullish'].push(m)
      else if (isBearishSignal(m.investment_signal)) groups['bearish'].push(m)
      else groups['neutral'].push(m)
    })
    return groups
  }, [marketAssessment])

  return (
    <AppLayout>
      <TopBar title={t('eagleDecision.supportTitle')} subtitle={t('eagleDecision.supportSubtitle')} />
      <div className="p-6 space-y-6 animate-fade-in">
        <MarketScopeBar />
        <PageMetaStrip tag={t('nav.eagleSupport')} />
        <PageSectionHeader title={t('eagleDecision.supportTitle')} />
        {isUsEquity && <EquityMacroContext />}
        {isLoading && <LoadingState message={t('common.loading')} />}
        {!isLoading && records.length === 0 && <EmptyState title={t('common.noData')} message={t('common.noData')} />}
        {/* ── Metric Cards ──────────────────────────────────────────── */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <MetricCard label={t('eagleDecision.symbolCount')} value={latestBySymbol.length} icon={<Brain size={18} />} />
          <MetricCard
            label={t('eagleDecision.fusionScore')}
            value={fusionSummary?.avg_fusion_score == null ? '-' : Number(fusionSummary.avg_fusion_score).toFixed(3)}
            icon={<TrendingUp size={18} />}
          />
          <MetricCard
            label={t('eagleDecision.riskLevel')}
            value={(() => {
              const risk = normalizeRiskLevel(stats?.risk_level)
              return risk === 'veryHigh'
                ? t('eagleDecision.riskVeryHigh')
                : risk === 'high'
                  ? t('eagleDecision.riskHigh')
                  : risk === 'medium'
                    ? t('eagleDecision.riskMedium')
                    : risk === 'low'
                      ? t('eagleDecision.riskLow')
                      : 'N/A'
            })()}
            icon={<Shield size={18} />}
            deltaType={(() => {
              const risk = normalizeRiskLevel(stats?.risk_level)
              return risk === 'veryHigh' || risk === 'high'
                ? 'negative'
                : risk === 'medium'
                  ? 'neutral'
                  : risk === 'low'
                    ? 'positive'
                    : 'neutral'
            })()}
          />
          <MetricCard label={t('eagleDecision.bullishSignals')} value={strategyGroups['bullish'].length} icon={<TrendingUp size={18} />}
            deltaType="positive" delta={`${latestBySymbol.length > 0 ? ((strategyGroups['bullish'].length / latestBySymbol.length) * 100).toFixed(0) : 0}%`} />
          <MetricCard label={t('eagleDecision.bearishSignals')} value={strategyGroups['bearish'].length} icon={<BarChart3 size={18} />}
            deltaType="negative" />
        </div>

        {/* ── Row 1: Radar + Confidence Gauges ──────────────────────── */}
        {records.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="professional-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">{t('eagleDecision.marketRadar')}</h3>
              {radarChart.length > 0 ? (
                <PlotlyChart
                  data={radarChart}
                  layout={{
                    height: 400,
                    polar: {
                      radialaxis: {
                        visible: true,
                        range: [0, 1],
                        gridcolor: CHART_COLORS.grid,
                        tickfont: { size: 9, color: CHART_COLORS.textMuted },
                      },
                      angularaxis: {
                        tickfont: { size: 10, color: CHART_COLORS.text },
                        gridcolor: CHART_COLORS.grid,
                      },
                      bgcolor: 'rgba(0,0,0,0)',
                    },
                    shapes: [
                      // 70% warning circle
                      {
                        type: 'circle',
                        xref: 'paper' as any, yref: 'paper' as any,
                        x0: 0.5 - 0.35 * 0.7, y0: 0.5 - 0.35 * 0.7,
                        x1: 0.5 + 0.35 * 0.7, y1: 0.5 + 0.35 * 0.7,
                        line: { color: CHART_COLORS.accent, width: 1, dash: 'dot' as any },
                        fillcolor: 'rgba(0,0,0,0)',
                      },
                    ],
                  }}
                />
              ) : (
                <div className="flex items-center justify-center h-[400px] text-text-muted text-sm">
                  {t('common.noData')} - {t('eagleDecision.marketRadar')}
                </div>
              )}
            </div>
            <div className="professional-card p-4">
              <h3 className="text-sm font-semibold text-white mb-2">{t('eagleDecision.decisionConfidence')}</h3>
              {gauges.length > 0 ? (
                <div className="grid grid-cols-2 gap-2">
                  {gauges.map((g, i) => (
                    <PlotlyChart key={i} data={[g]} layout={{ height: 175, margin: { t: 35, r: 25, b: 10, l: 25 } }} />
                  ))}
                </div>
              ) : (
                <div className="flex items-center justify-center h-[400px] text-text-muted text-sm">
                  {t('common.noData')} - {t('eagleDecision.decisionConfidence')}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Row 2: Decision Matrix + Risk Assessment ──────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">{t('eagleDecision.decisionMatrix')}</h3>
            {decisionMatrix.length > 0 ? (
              <PlotlyChart
                data={decisionMatrix}
                layout={{
                  height: Math.max(280, latestBySymbol.length * 50 + 80),
                  xaxis: { side: 'top' as const, tickfont: { size: 11 } },
                  yaxis: { tickfont: { size: 11 }, autorange: 'reversed' as const },
                  margin: { t: 50, r: 80, b: 30, l: 90 },
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-[280px] text-text-muted text-sm">
                {t('common.noData')}
              </div>
            )}
          </div>
          <div className="professional-card p-4">
            <h3 className="text-sm font-semibold text-white mb-2">{t('eagleDecision.riskAssessment')}</h3>
            {riskChart.length > 0 ? (
              <PlotlyChart
                data={riskChart}
                layout={{
                  height: Math.max(280, latestBySymbol.length * 50 + 80),
                  yaxis: { title: { text: t('common.recordCount'), font: { size: 11 } } },
                  xaxis: { title: { text: t('eagleDecision.riskLevel'), font: { size: 11 } } },
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-[280px] text-text-muted text-sm">
                {t('common.noData')}
              </div>
            )}
          </div>
        </div>

        {/* ── Row 3: Strategy Recommendation Summary ────────────────── */}
        {records.length > 0 && <div className="professional-card p-4">
          <h3 className="text-sm font-semibold text-white mb-4">{t('eagleDecision.strategySummary')}</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Bullish */}
            <div className="p-4 rounded-lg border border-call/30 bg-call/5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-3 h-3 rounded-full bg-call animate-pulse" />
                <h4 className="text-call font-bold text-sm">{t('eagleDecision.bullishSignals')} ({strategyGroups['bullish'].length})</h4>
              </div>
              {strategyGroups['bullish'].length > 0 ? strategyGroups['bullish'].map((m) => (
                <div key={m.symbol} className="mb-2 pb-2 border-b border-call/10 last:border-0">
                  <div className="flex items-center justify-between">
                    <span className="text-white font-bold text-sm">{m.symbol}</span>
                    <span className="text-call text-xs font-mono">{(m.confidence_level * 100).toFixed(0)}%</span>
                  </div>
                  <p className="text-xs text-text-muted mt-1">
                    {m.strategy_recommendation || `${t('eagleDecision.buyCall')} · ${t('eagleDecision.confidence')} ${(m.confidence_level * 100).toFixed(0)}% · PCR ${m.pcr_oi.toFixed(2)}`}
                  </p>
                </div>
              )) : <p className="text-xs text-text-muted">{t('eagleDecision.noBullishSignals')}</p>}
            </div>
            {/* Bearish */}
            <div className="p-4 rounded-lg border border-put/30 bg-put/5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-3 h-3 rounded-full bg-put animate-pulse" />
                <h4 className="text-put font-bold text-sm">{t('eagleDecision.bearishSignals')} ({strategyGroups['bearish'].length})</h4>
              </div>
              {strategyGroups['bearish'].length > 0 ? strategyGroups['bearish'].map((m) => (
                <div key={m.symbol} className="mb-2 pb-2 border-b border-put/10 last:border-0">
                  <div className="flex items-center justify-between">
                    <span className="text-white font-bold text-sm">{m.symbol}</span>
                    <span className="text-put text-xs font-mono">{(m.confidence_level * 100).toFixed(0)}%</span>
                  </div>
                  <p className="text-xs text-text-muted mt-1">
                    {m.strategy_recommendation || `${t('eagleDecision.buyPut')} · ${t('eagleDecision.confidence')} ${(m.confidence_level * 100).toFixed(0)}% · PCR ${m.pcr_oi.toFixed(2)}`}
                  </p>
                </div>
              )) : <p className="text-xs text-text-muted">{t('eagleDecision.noBearishSignals')}</p>}
            </div>
            {/* Neutral */}
            <div className="p-4 rounded-lg border border-accent/30 bg-accent/5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-3 h-3 rounded-full bg-accent" />
                <h4 className="text-accent font-bold text-sm">{t('eagleDecision.neutralWait')} ({strategyGroups['neutral'].length})</h4>
              </div>
              {strategyGroups['neutral'].length > 0 ? strategyGroups['neutral'].map((m) => (
                <div key={m.symbol} className="mb-2 pb-2 border-b border-accent/10 last:border-0">
                  <div className="flex items-center justify-between">
                    <span className="text-white font-bold text-sm">{m.symbol}</span>
                    <span className="text-accent text-xs font-mono">{(m.confidence_level * 100).toFixed(0)}%</span>
                  </div>
                  <p className="text-xs text-text-muted mt-1">
                    {m.strategy_recommendation || `${t('eagleDecision.watchWait')} · PCR ${m.pcr_oi.toFixed(2)}`}
                  </p>
                </div>
              )) : <p className="text-xs text-text-muted">{t('eagleDecision.noNeutralSignals')}</p>}
            </div>
          </div>
        </div>}

        {/* ── Investment Decision Cards ──────────────────────────────── */}
        {records.length > 0 && <h2 className="text-lg font-semibold text-white">{t('eagleDecision.investmentDecisionOverview')}</h2>}
        {marketAssessment.length > 0 && <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {marketAssessment.map((r, i) => (
            <div key={i} className="metric-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-white">{r.symbol}</h3>
                <span className={`text-sm font-bold px-3 py-1 rounded-lg ${
                  isBullishSignal(r.investment_signal) ? 'bg-call/20 text-call'
                  : isBearishSignal(r.investment_signal) ? 'bg-put/20 text-put'
                  : 'bg-[rgba(255,193,7,0.1)] text-accent'
                }`}>
                  {r.investment_signal}
                </span>
              </div>

              {/* Market Analysis Grid */}
              <div className="grid grid-cols-3 gap-3 text-sm mb-4">
                <div>
                  <p className="text-text-secondary text-xs">{t('eagleDecision.sentimentIndex')}</p>
                  <p className={`font-bold text-lg ${r.sentiment > 60 ? 'text-call' : r.sentiment < 40 ? 'text-put' : 'text-accent'}`}>{r.sentiment}/100</p>
                </div>
                <div>
                  <p className="text-text-secondary text-xs">{t('eagleDecision.confidence')}</p>
                  <p className="text-white font-bold text-lg">{(r.confidence_level * 100).toFixed(0)}%</p>
                </div>
                <div>
                  <p className="text-text-secondary text-xs">{t('eagleDecision.fusionScore')}</p>
                  <p className="text-accent font-bold text-lg">{r.fusion_score.toFixed(3)}</p>
                </div>
                <div>
                  <p className="text-text-secondary text-xs">PCR(OI)</p>
                  <p className="text-white font-mono">{r.pcr_oi.toFixed(3)} <span className="text-xs text-text-muted">{r.pcr_oi > 1.0 ? t('eagleDecision.putHeavy') : r.pcr_oi < 0.8 ? t('eagleDecision.callHeavy') : t('eagleDecision.neutral')}</span></p>
                </div>
                <div>
                  <p className="text-text-secondary text-xs">Call OI</p>
                  <p className="text-call font-mono">{r.call_oi.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-text-secondary text-xs">Put OI</p>
                  <p className="text-put font-mono">{r.put_oi.toLocaleString()}</p>
                </div>
              </div>

              {/* Strategy Recommendation */}
              <div className="p-3 bg-[rgba(46,125,50,0.1)] rounded-lg border border-border-primary">
                <p className="text-xs text-text-secondary mb-2 font-medium">{t('eagleDecision.strategyAdvice')}</p>
                {r.strategy_recommendation ? (
                  <p className="text-sm text-text-primary">{r.strategy_recommendation}</p>
                ) : (
                  <p className="text-xs text-text-muted">{t('eagleDecision.neutralStrategy')}</p>
                )}
              </div>
            </div>
          ))}
        </div>}
      </div>
    </AppLayout>
  )
}
