'use client'

import { useMemo } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import { PageMetaStrip, PageSectionHeader } from '@/components/layout/PageMetaStrip'
import EquityMacroContext from '@/components/macro/EquityMacroContext'
import EquitySignalWorkspace from '@/components/equity/EquitySignalWorkspace'
import MetricCard from '@/components/ui/MetricCard'
import PlotlyChart from '@/components/charts/PlotlyChart'
import { LoadingState } from '@/components/ui/LoadingEmpty'
import {
  CHART_COLORS,
  YAXIS2_DEFAULTS,
  hLine,
} from '@/components/charts/ChartTheme'
import { useRecentSignals, useSignalHistory } from '@/lib/hooks/useSignals'
import { useOptionStatistics } from '@/lib/hooks/useOptionData'
import { useEagleDecisionFusion } from '@/lib/hooks/useEagleDecision'
import { useStrategySignals } from '@/lib/market-data-api'
import { useTranslation } from '@/lib/i18n'
import { useMarketFilters } from '@/lib/market-filters'
import { canonicalExchangeKey, exchangeDisplayName } from '@/lib/utils/market'
import {
  Search,
  Zap,
  Star,
  BarChart3,
  Activity,
  Target,
  TrendingUp,
  Clock,
} from 'lucide-react'

function fmtCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toLocaleString()
}

export default function SignalWorkflowPage() {
  const { market } = useMarketFilters()
  return market === 'us_equity' ? <EquitySignalWorkspace /> : <CryptoSignalWorkflowPage />
}

function CryptoSignalWorkflowPage() {
  const { t } = useTranslation()
  const { market, underlying } = useMarketFilters()
  const isUsEquity = market === 'us_equity'
  const signalT = (key: string, params?: Record<string, string | number>) => t(`signals.${key}`, params)
  const pageT = (key: string, params?: Record<string, string | number>) => t(`signals.workflowPage.${key}`, params)

  const { data: signalResult, isLoading: loadingSignals } = useRecentSignals(100, market)
  const { data: signalHistoryResult } = useSignalHistory(7, 'day', market)
  const { data: optionStats } = useOptionStatistics(true, market, underlying)
  const { data: eagleResult } = useEagleDecisionFusion(50, market)
  const strategySignals = useStrategySignals(100, true, market)

  const allSignals = signalResult?.data || []
  const eagleRecords = eagleResult?.data || []
  const strSigs = strategySignals.data?.signals || strategySignals.data || []
  const strSigArray = Array.isArray(strSigs) ? strSigs : []

  const signals = useMemo(
    () =>
      allSignals.filter((signal: any) => {
        const source = String(signal.source || signal.meta_info?.source || '').toLowerCase()
        const signalType = String(signal.signal_type || '').toLowerCase()
        return (
          source.includes('reflexivity') ||
          source.includes('signal_generation') ||
          signalType.includes('reflex')
        )
      }),
    [allSignals],
  )

  const scoredContracts = useMemo(() => {
    return signals
      .flatMap((signal: any) => (Array.isArray(signal.abnormal_contracts) ? signal.abnormal_contracts : []))
      .map((row: any) => {
        const anomalyScore = Number(row.anomaly_score || 0)
        const volumeRatio = Number(row.volume_ratio || 0)
        const compositeScore = anomalyScore * 0.7 + Math.min(volumeRatio / 5, 1) * 0.3
        return {
          symbol: String(row.symbol || '-'),
          exchange: canonicalExchangeKey(row.exchange),
          optionType: String(row.option_type || '-'),
          strikePrice: Number(row.strike_price || 0),
          volumeRatio,
          anomalyScore,
          compositeScore,
        }
      })
      .sort((a, b) => b.compositeScore - a.compositeScore)
      .slice(0, 12)
  }, [signals])

  const hourlyDistChart = useMemo(() => {
    if (signals.length === 0) return []
    const hourMap: Record<number, { bullish: number; bearish: number }> = {}
    for (let h = 0; h < 24; h++) hourMap[h] = { bullish: 0, bearish: 0 }

    signals.forEach((s: any) => {
      const ts = s.trigger_time || s.timestamp
      if (!ts) return
      const hour = new Date(ts).getHours()
      const type = s.signal_type?.toLowerCase() || ''
      if (type.includes('bullish') || type.includes('long') || type.includes('call')) {
        hourMap[hour].bullish++
      } else if (type.includes('bearish') || type.includes('short') || type.includes('put')) {
        hourMap[hour].bearish++
      }
    })

    const hours = Object.keys(hourMap).map(Number)
    return [
      {
        type: 'bar' as const,
        x: hours.map(h => `${h}:00`),
        y: hours.map(h => hourMap[h].bullish),
        name: pageT('biasBullish'),
        marker: { color: CHART_COLORS.call },
      },
      {
        type: 'bar' as const,
        x: hours.map(h => `${h}:00`),
        y: hours.map(h => hourMap[h].bearish),
        name: pageT('biasBearish'),
        marker: { color: CHART_COLORS.put },
      },
    ]
  }, [pageT, signals])

  const signalTrendChart = useMemo(() => {
    const rows = signalHistoryResult?.data || []
    if (rows.length === 0) return []
    return [
      {
        type: 'scatter' as const,
        mode: 'lines+markers' as const,
        name: signalT('totalSignals'),
        x: rows.map((r) => r.bucket.slice(0, 10)),
        y: rows.map((r) => r.total_count),
        line: { color: CHART_COLORS.info, width: 2.5 },
        marker: { size: 6 },
      },
      {
        type: 'scatter' as const,
        mode: 'lines+markers' as const,
        name: signalT('avgConfidence'),
        x: rows.map((r) => r.bucket.slice(0, 10)),
        y: rows.map((r) => Number((r.avg_confidence * 100).toFixed(2))),
        yaxis: 'y2' as const,
        line: { color: CHART_COLORS.accent, width: 2 },
        marker: { size: 5 },
      },
    ]
  }, [signalHistoryResult, signalT])

  const confidenceHist = useMemo(() => {
    const sigs = [...signals, ...strSigArray]
    const confidences = sigs
      .map((s: any) => s.confidence_score || s.confidence || 0)
      .filter((c: number) => c > 0)

    if (confidences.length === 0) return []
    return [
      {
        type: 'histogram' as const,
        x: confidences,
        nbinsx: 20,
        marker: {
          color: CHART_COLORS.info,
          line: { color: 'rgba(255,255,255,0.1)', width: 1 },
        },
        hovertemplate: `${signalT('confidence')}: %{x:.2f}<br>${signalT('signalCount')}: %{y}<extra></extra>`,
        name: signalT('confidenceDist'),
      },
    ]
  }, [signalT, signals, strSigArray])

  const signalTypePie = useMemo(() => {
    const allSigs = [...signals, ...strSigArray]
    if (allSigs.length === 0) return []

    const typeMap: Record<string, number> = {}
    allSigs.forEach((s: any) => {
      const baseType = s.signal_type || s.strategy_name || 'unknown'
      const typeLabel = s.signal_type && s.source
        ? `${baseType} · ${s.source}`
        : baseType
      typeMap[typeLabel] = (typeMap[typeLabel] || 0) + 1
    })

    const entries = Object.entries(typeMap).sort((a, b) => b[1] - a[1]).slice(0, 8)
    return [
      {
        type: 'pie' as const,
        labels: entries.map(([k]) => k),
        values: entries.map(([, v]) => v),
        marker: {
          colors: entries.map((_, i) => CHART_COLORS.series[i % CHART_COLORS.series.length]),
          line: { color: 'rgba(15,15,15,0.9)', width: 1 },
        },
        hole: 0.45,
        textinfo: 'label+percent' as const,
        textposition: 'inside' as const,
        textfont: { size: 9, color: '#fff' },
        hovertemplate: `<b>%{label}</b><br>${signalT('signalCount')}: %{value}<br>%{percent}<extra></extra>`,
      },
    ]
  }, [signalT, signals, strSigArray])

  const symbolRanking = useMemo(() => {
    const allSigs = [...signals, ...strSigArray]
    const symbolMap: Record<string, { count: number; avgConfidence: number; bullish: number; bearish: number }> = {}

    allSigs.forEach((s: any) => {
      const symbol = s.underlying || s.symbol || 'unknown'
      if (!symbolMap[symbol]) symbolMap[symbol] = { count: 0, avgConfidence: 0, bullish: 0, bearish: 0 }
      symbolMap[symbol].count++
      symbolMap[symbol].avgConfidence += (s.confidence_score || s.confidence || 0)
      const dir = (s.direction || s.signal_type || '').toLowerCase()
      if (dir.includes('bull') || dir.includes('long') || dir.includes('call') || dir.includes('buy')) {
        symbolMap[symbol].bullish++
      } else if (dir.includes('bear') || dir.includes('short') || dir.includes('put') || dir.includes('sell')) {
        symbolMap[symbol].bearish++
      }
    })

    return Object.entries(symbolMap)
      .map(([symbol, data]) => ({
        symbol,
        ...data,
        avgConfidence: data.count > 0 ? data.avgConfidence / data.count : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
  }, [signals, strSigArray])

  return (
    <AppLayout>
      <TopBar title={signalT('reflexivityTitle')} subtitle={signalT('reflexivitySubtitle')} />
      <div className="p-6 space-y-6 animate-fade-in">
        <MarketScopeBar />
        {loadingSignals && <LoadingState message={pageT('loadingData')} />}
        <PageMetaStrip tag={pageT('tag')} />
        {isUsEquity && <EquityMacroContext />}

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <MetricCard
            label={pageT('overviewSignalsToday')}
            value={signals.length.toString()}
            icon={<Zap size={18} />}
            delta={pageT('strategyDelta', { count: strSigArray.length })}
            deltaType="neutral"
          />
          <MetricCard
            label={pageT('overviewEagleFusion')}
            value={eagleRecords.length.toString()}
            icon={<Target size={18} />}
          />
          <MetricCard
            label={pageT('overviewAnomalyRate')}
            value={`${optionStats?.anomaly_detection_rate || 0}%`}
            icon={<Search size={18} />}
            deltaType={Number(optionStats?.anomaly_detection_rate || 0) > 10 ? 'negative' : 'neutral'}
          />
          <MetricCard
            label={pageT('overviewAvgConfidence')}
            value={signals.length > 0
              ? `${(signals.reduce((sum: number, sig: any) => sum + (sig.confidence_score || 0), 0) / signals.length * 100).toFixed(1)}%`
              : t('common.na')}
            icon={<TrendingUp size={18} />}
          />
          <MetricCard
            label={pageT('overviewActiveUnderlyings')}
            value={symbolRanking.length.toString()}
            icon={<Activity size={18} />}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="professional-card p-4 border border-[rgba(46,125,50,0.1)]">
            <div className="flex items-center gap-2 mb-2">
              <Clock size={14} className="text-accent" />
              <h3 className="text-xs font-semibold text-text-muted uppercase tracking-widest">
                {signalT('hourlyDistribution')}
              </h3>
            </div>
            {hourlyDistChart.length > 0 ? (
              <PlotlyChart
                data={hourlyDistChart}
                layout={{
                  height: 250,
                  margin: { t: 10, r: 15, b: 35, l: 40 },
                  barmode: 'stack' as const,
                  xaxis: { title: { text: pageT('hourAxis') }, tickangle: -30, tickfont: { size: 9 } },
                  yaxis: { title: { text: pageT('signalCountAxis') }, gridcolor: CHART_COLORS.grid },
                  legend: {
                    bgcolor: 'rgba(0,0,0,0)',
                    font: { size: 9 },
                    orientation: 'h' as const,
                    y: 1.15,
                    x: 0.5,
                    xanchor: 'center' as const,
                  },
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-[250px] text-text-muted text-xs">
                {pageT('noHourlyData')}
              </div>
            )}
          </div>

          <div className="professional-card p-4 border border-[rgba(46,125,50,0.1)]">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 size={14} className="text-accent" />
              <h3 className="text-xs font-semibold text-text-muted uppercase tracking-widest">
                {signalT('confidenceDist')}
              </h3>
            </div>
            {confidenceHist.length > 0 ? (
              <PlotlyChart
                data={confidenceHist}
                layout={{
                  height: 250,
                  margin: { t: 10, r: 15, b: 35, l: 40 },
                  xaxis: { title: { text: signalT('confidence') }, range: [0, 1] },
                  yaxis: { title: { text: signalT('signalCount') }, gridcolor: CHART_COLORS.grid },
                  shapes: [hLine(0, CHART_COLORS.textMuted, 'solid', 0.5)],
                  annotations: [
                    {
                      text: pageT('confidenceHighHint'),
                      x: 0.85,
                      y: 0.95,
                      xref: 'paper' as const,
                      yref: 'paper' as const,
                      showarrow: false,
                      font: { size: 9, color: CHART_COLORS.call },
                    },
                  ],
                  showlegend: false,
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-[250px] text-text-muted text-xs">
                {pageT('noConfidenceData')}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="professional-card p-4 border border-[rgba(46,125,50,0.1)]">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp size={14} className="text-accent" />
              <h3 className="text-xs font-semibold text-text-muted uppercase tracking-widest">
                {signalT('signalTrend')}
              </h3>
            </div>
            {signalTrendChart.length > 0 ? (
              <PlotlyChart
                data={signalTrendChart}
                layout={{
                  height: 260,
                  margin: { t: 10, r: 40, b: 35, l: 40 },
                  xaxis: { title: { text: pageT('dateAxis') }, tickfont: { size: 10 } },
                  yaxis: { title: { text: pageT('signalsAxis') }, gridcolor: CHART_COLORS.grid },
                  yaxis2: {
                    ...YAXIS2_DEFAULTS,
                    title: { text: pageT('confidencePctAxis') },
                    overlaying: 'y' as const,
                    side: 'right' as const,
                  },
                  legend: {
                    orientation: 'h' as const,
                    y: 1.12,
                    x: 0.5,
                    xanchor: 'center' as const,
                  },
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-[260px] text-text-muted text-xs">
                {pageT('noTrendData')}
              </div>
            )}
          </div>

          <div className="professional-card p-4 border border-[rgba(46,125,50,0.1)]">
            <div className="flex items-center gap-2 mb-3">
              <Star size={14} className="text-accent" />
              <h3 className="text-xs font-semibold text-text-muted uppercase tracking-widest">
                {pageT('contractScoringTitle')}
              </h3>
            </div>
            {scoredContracts.length > 0 ? (
              <div className="space-y-1">
                <div className="grid grid-cols-12 gap-2 px-3 py-1.5 text-[10px] text-text-muted uppercase tracking-widest font-mono border-b border-[rgba(46,125,50,0.15)]">
                  <div className="col-span-4">{pageT('contractHeader')}</div>
                  <div className="col-span-2">{pageT('exchangeHeader')}</div>
                  <div className="col-span-2 text-right">{pageT('volRatioHeader')}</div>
                  <div className="col-span-2 text-right">{pageT('anomalyHeader')}</div>
                  <div className="col-span-2 text-right">{pageT('scoreHeader')}</div>
                </div>
                {scoredContracts.map((row, i) => (
                  <div
                    key={`${row.symbol}-${i}`}
                    className="grid grid-cols-12 gap-2 px-3 py-2 items-center hover:bg-[rgba(255,193,7,0.03)] rounded transition-colors"
                  >
                    <div className="col-span-4 text-xs font-mono text-text-primary truncate">{row.symbol}</div>
                    <div className="col-span-2 text-xs text-text-muted">{exchangeDisplayName(row.exchange)}</div>
                    <div className="col-span-2 text-right text-xs font-mono text-info">{row.volumeRatio.toFixed(2)}</div>
                    <div className="col-span-2 text-right text-xs font-mono text-warning">{row.anomalyScore.toFixed(2)}</div>
                    <div className="col-span-2 text-right text-sm font-mono text-accent">{row.compositeScore.toFixed(2)}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-[260px] text-text-muted text-xs">
                {pageT('noScoredContracts')}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="professional-card p-4 border border-[rgba(46,125,50,0.1)]">
            <div className="flex items-center gap-2 mb-2">
              <Target size={14} className="text-accent" />
              <h3 className="text-xs font-semibold text-text-muted uppercase tracking-widest">
                {pageT('signalTypesTitle')}
              </h3>
            </div>
            {signalTypePie.length > 0 ? (
              <PlotlyChart
                data={signalTypePie}
                layout={{
                  height: 280,
                  margin: { t: 10, r: 10, b: 10, l: 10 },
                  showlegend: false,
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-[280px] text-text-muted text-xs">
                {pageT('noSignalTypes')}
              </div>
            )}
          </div>

          <div className="professional-card p-4 border border-[rgba(46,125,50,0.1)]">
            <div className="flex items-center gap-2 mb-3">
              <Star size={14} className="text-accent" />
              <h3 className="text-xs font-semibold text-text-muted uppercase tracking-widest">
                {pageT('symbolRankingTitle')}
              </h3>
            </div>
            {symbolRanking.length > 0 ? (
              <div className="space-y-1">
                <div className="grid grid-cols-12 gap-2 px-3 py-1.5 text-[10px] text-text-muted uppercase tracking-widest font-mono border-b border-[rgba(46,125,50,0.15)]">
                  <div className="col-span-1">#</div>
                  <div className="col-span-3">{pageT('symbolHeader')}</div>
                  <div className="col-span-2 text-right">{signalT('signalCount')}</div>
                  <div className="col-span-2 text-right">{signalT('confidence')}</div>
                  <div className="col-span-2 text-right">{pageT('longShortHeader')}</div>
                  <div className="col-span-2">{pageT('biasHeader')}</div>
                </div>
                {symbolRanking.map((row, i) => {
                  const bias = row.bullish > row.bearish ? 'bullish' : row.bearish > row.bullish ? 'bearish' : 'neutral'
                  return (
                    <div
                      key={row.symbol}
                      className="grid grid-cols-12 gap-2 px-3 py-2 items-center hover:bg-[rgba(255,193,7,0.03)] rounded transition-colors"
                    >
                      <div className="col-span-1 text-xs text-text-muted font-mono">{i + 1}</div>
                      <div className="col-span-3 text-sm font-medium text-text-primary">{row.symbol}</div>
                      <div className="col-span-2 text-right text-sm font-mono text-accent">{row.count}</div>
                      <div className="col-span-2 text-right text-sm font-mono" style={{
                        color: row.avgConfidence >= 0.7 ? CHART_COLORS.call
                          : row.avgConfidence >= 0.4 ? CHART_COLORS.accent
                          : CHART_COLORS.put,
                      }}>
                        {(row.avgConfidence * 100).toFixed(0)}%
                      </div>
                      <div className="col-span-2 text-right text-xs font-mono">
                        <span className="text-success">{row.bullish}</span>
                        <span className="text-text-muted"> / </span>
                        <span className="text-error">{row.bearish}</span>
                      </div>
                      <div className="col-span-2">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                          bias === 'bullish' ? 'bg-success/20 text-success' :
                          bias === 'bearish' ? 'bg-error/20 text-error' :
                          'bg-gray-500/20 text-gray-400'
                        }`}>
                          {bias === 'bullish' ? pageT('biasBullish') : bias === 'bearish' ? pageT('biasBearish') : pageT('biasNeutral')}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="flex items-center justify-center h-[280px] text-text-muted text-xs">
                {pageT('noSymbolRanking')}
              </div>
            )}
          </div>
        </div>

        {signals.length > 0 && (
          <div>
            <PageSectionHeader title={pageT('recentSignalsTitle')} />
            <div className="hidden md:grid grid-cols-12 gap-2 px-4 py-2 text-[10px] text-text-muted uppercase tracking-widest font-mono border-b border-[rgba(46,125,50,0.15)]">
              <div className="col-span-2">{t('common.time')}</div>
              <div className="col-span-2">{signalT('colUnderlying')}</div>
              <div className="col-span-2">{signalT('signalType')}</div>
              <div className="col-span-2 text-right">{signalT('confidence')}</div>
              <div className="col-span-2 text-right">{signalT('totalVolume')}</div>
              <div className="col-span-2">{t('common.status')}</div>
            </div>
            <div className="space-y-1 mt-1">
              {signals.slice(0, 10).map((sig: any, i: number) => (
                <div
                  key={sig.signal_id || i}
                  className="professional-card grid grid-cols-12 gap-2 items-center p-3 hover:bg-[rgba(255,193,7,0.03)] transition-colors"
                >
                  <div className="col-span-2 text-xs text-text-muted font-mono">
                    {(sig.trigger_time || sig.timestamp || '').slice(5, 16)}
                  </div>
                  <div className="col-span-2 text-sm font-medium text-text-primary">{sig.underlying}</div>
                  <div className="col-span-2">
                    <div className="flex flex-col gap-1">
                      <span className={`text-xs px-1.5 py-0.5 rounded ${
                        (sig.signal_type || '').toLowerCase().includes('bullish')
                          ? 'bg-success/20 text-success'
                          : (sig.signal_type || '').toLowerCase().includes('bearish')
                          ? 'bg-error/20 text-error'
                          : 'bg-info/20 text-info'
                      }`}>
                        {sig.signal_type || '-'}
                      </span>
                      {sig.source && (
                        <span className="text-[10px] text-text-muted font-mono">
                          {sig.source}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="col-span-2 text-right">
                    <span className="text-sm font-bold font-mono" style={{
                      color: (sig.confidence_score || 0) >= 0.7 ? CHART_COLORS.call
                        : (sig.confidence_score || 0) >= 0.4 ? CHART_COLORS.accent
                        : CHART_COLORS.put,
                    }}>
                      {((sig.confidence_score || 0) * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="col-span-2 text-right text-xs font-mono text-text-muted">
                    {sig.total_volume ? fmtCompact(sig.total_volume) : '-'}
                  </div>
                  <div className="col-span-2">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${
                      sig.status === 'active' ? 'bg-success/20 text-success' :
                      sig.status === 'closed' ? 'bg-gray-500/20 text-gray-400' :
                      'bg-warning/20 text-warning'
                    }`}>
                      {sig.status || 'pending'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}
