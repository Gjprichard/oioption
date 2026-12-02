'use client'

import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from '@/lib/i18n'
import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import EquityMacroContext from '@/components/macro/EquityMacroContext'
import EquityDashboard from '@/components/equity/EquityDashboard'
import MetricCard from '@/components/ui/MetricCard'
import PlotlyChart from '@/components/charts/PlotlyChart'
import {
  CHART_COLORS,
  hLine,
  chartAnnotation,
} from '@/components/charts/ChartTheme'
import { useOptionStatistics, useTableCounts } from '@/lib/hooks/useOptionData'
import { useRecentSignals } from '@/lib/hooks/useSignals'
import { useEagleDecisionFusion } from '@/lib/hooks/useEagleDecision'
import { useSystemicRiskStatus } from '@/lib/market-data-api'
import { useMarketFilters } from '@/lib/market-filters'
import { getActiveMacroBlueprint, getMacroDashboard } from '@/lib/macro-api'
import { normalizeRiskLevel as normalizeDecisionRiskLevel, normalizeSignalDirection } from '@/lib/utils/decisionNormalization'
import { normalizeFreshnessKey, normalizeExchangeDistribution } from '@/lib/utils/exchangeNormalization'
import { formatNowSGT } from '@/lib/utils/dateTime'
import {
  Database,
  Activity,
  BarChart3,
  AlertTriangle,
  Wifi,
  Clock,
  TrendingUp,
  Shield,
  Compass,
  Brain,
} from 'lucide-react'

/* ────────────────────────────────────────────────────────────────────────────
 *  Helpers
 * ──────────────────────────────────────────────────────────────────────────── */

/** Compact number formatter (1.2K, 3.4M, etc.) */
function fmtCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toLocaleString()
}

/** Interpolate a PCR value (0 → green, 1 → yellow, 2+ → red) into a hex color */
function pcrColor(pcr: number): string {
  if (pcr <= 0.7) return CHART_COLORS.call
  if (pcr <= 1.0) return CHART_COLORS.accent
  if (pcr <= 1.3) return CHART_COLORS.warning
  return CHART_COLORS.put
}

function clampHeat(n: number): number {
  if (!Number.isFinite(n)) return 0
  return Math.max(0, Math.min(100, n))
}

function finiteNumber(value: any, fallback = 0): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function scoreRange(value: number, low: number, high: number): number {
  if (!Number.isFinite(value) || high <= low) return 0
  return clampHeat(((value - low) / (high - low)) * 100)
}

function readSignalValue(signals: any[], name: string): number {
  const signal = signals.find((item) => String(item?.name || '') === name)
  return finiteNumber(signal?.value, 0)
}

function systemicSignalHeat(signal: any, context?: any, optionStats?: any, allSignals: any[] = []): number {
  const name = String(signal?.name || '')
  const value = Number(signal?.value || 0)
  const threshold = Number(signal?.threshold || 0)
  if (name === 'gamma_squeeze') {
    if (signal?.triggered || value >= 1 || context?.gamma_squeeze === true) return 100
    const priceJump = Math.max(
      Math.abs(finiteNumber(context?.dominant_price_change_pct_15m, 0)),
      Math.abs(readSignalValue(allSignals, 'price_change_15m')),
    )
    const funding = Math.abs(finiteNumber(context?.funding_rate, readSignalValue(allSignals, 'funding_rate')))
    const oiShock = Math.abs(readSignalValue(allSignals, 'oi_change_24h'))
    const ivRank = finiteNumber(context?.iv_rank, finiteNumber(optionStats?.avg_iv, 0))
    const squeezeProxy = (
      scoreRange(priceJump, 0.012, 0.08) * 0.35
      + scoreRange(funding, 0.00025, 0.003) * 0.20
      + scoreRange(oiShock, 0.12, 0.80) * 0.25
      + clampHeat(ivRank * 100) * 0.20
    )
    return clampHeat(Math.max(15, squeezeProxy))
  }
  if (name === 'panic_index') {
    const priceJump = Math.max(
      Math.abs(finiteNumber(context?.dominant_price_change_pct_15m, 0)),
      Math.abs(readSignalValue(allSignals, 'price_change_15m')),
    )
    const fatTail = readSignalValue(allSignals, 'fat_tail')
    const anomaly = finiteNumber(optionStats?.anomaly_detection_rate, 0) / 100
    const vixVelocity = Math.max(
      Math.abs(finiteNumber(context?.vix_change_pct_15m, 0)),
      Math.abs(finiteNumber(context?.vix_change_pct_1h, 0)) * 0.65,
      Math.abs(finiteNumber(context?.vix_change_pct_24h, 0)) * 0.4,
    )
    const direct = scoreRange(value, 0.50, 0.95)
    const proxy = (
      scoreRange(priceJump, 0.015, 0.10) * 0.40
      + scoreRange(fatTail, 0.45, 0.95) * 0.25
      + scoreRange(anomaly, 0.03, 0.20) * 0.20
      + scoreRange(vixVelocity, 0.03, 0.25) * 0.15
    )
    return clampHeat(Math.max(direct, proxy))
  }
  if (!Number.isFinite(value) || !Number.isFinite(threshold) || threshold === 0) {
    return signal?.triggered ? 100 : 0
  }
  return clampHeat((Math.abs(value) / Math.abs(threshold)) * 100)
}

function formatScore(value: number): string {
  if (!Number.isFinite(value)) return '-'
  return `${Math.round(clampHeat(value))}/100`
}

function formatSignedScore(value: number): string {
  if (!Number.isFinite(value)) return '-'
  const rounded = Math.round(value)
  return rounded > 0 ? `+${rounded}` : String(rounded)
}

function normalizePercentScore(value: number): number {
  if (!Number.isFinite(value)) return NaN
  return value <= 1 ? value * 100 : value
}

function formatSignedPct(value: number): string {
  if (!Number.isFinite(value)) return '-'
  const pct = value * 100
  return `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%`
}

function marketStateTone(heat: number): string {
  if (heat >= 100) return 'border-error/40 bg-error/10 text-error'
  if (heat >= 70) return 'border-warning/40 bg-warning/10 text-warning'
  if (heat >= 40) return 'border-accent/35 bg-accent/10 text-accent'
  return 'border-success/30 bg-success/10 text-success'
}

function normalizeDirectionKey(value: any): 'long' | 'short' | 'neutral' | 'observe' | 'unknown' {
  const text = String(value || '').toLowerCase()
  if (['long', 'bullish', 'buy', 'up'].includes(text)) return 'long'
  if (['short', 'bearish', 'sell', 'down'].includes(text)) return 'short'
  if (['neutral', 'range'].includes(text)) return 'neutral'
  if (['observe', 'watch', 'none', 'no_trade'].includes(text)) return 'observe'
  return 'unknown'
}

function normalizeScenarioKey(value: any): string {
  const text = String(value || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
  return text || 'unknown'
}

/* ────────────────────────────────────────────────────────────────────────────
 *  Dashboard Page
 * ──────────────────────────────────────────────────────────────────────────── */

export default function DashboardPage() {
  const { market } = useMarketFilters()
  return market === 'us_equity' ? <EquityDashboard /> : <CryptoDashboardPage />
}

function CryptoDashboardPage() {
  const { t } = useTranslation()
  const { market, underlying } = useMarketFilters()
  const { data: optionStats } = useOptionStatistics(true, market, underlying)
  const { data: tableCounts } = useTableCounts(true, market)
  const { data: signals } = useRecentSignals(10, market)
  const { data: eagleResult } = useEagleDecisionFusion(10, market)
  const macroDashboard = useQuery({
    queryKey: ['dashboardMacroState'],
    queryFn: async () => {
      const result = await getMacroDashboard({ limit: 80 })
      if (result.error) throw new Error(result.error)
      return result.data ?? null
    },
    staleTime: 180_000,
    refetchInterval: 300_000,
    retry: false,
  })
  const macroBlueprint = useQuery({
    queryKey: ['dashboardMacroBlueprint'],
    queryFn: async () => {
      const result = await getActiveMacroBlueprint()
      if (result.error) throw new Error(result.error)
      return result.data ?? null
    },
    staleTime: 180_000,
    refetchInterval: 300_000,
    retry: false,
  })

  // Dashboard keeps market-state context only; trading controls stay under Quant Trading.
  const systemicRisk = useSystemicRiskStatus()

  const counts = tableCounts || { option_data: 0, signal_event: 0, net_position_result: 0 }
  const eagleRecords = eagleResult?.data || []
  const translateOrFallback = (key: string, fallback: string) => {
    const value = t(key as any)
    return value === key ? fallback : value
  }

  const systemicSignals = ((systemicRisk.data?.signals || []) as any[])
  const marketContext = systemicRisk.data?.market_context || {}

  const formatSystemicSignalValue = (name: string, value: number, heat?: number) => {
    if (!Number.isFinite(value)) return '-'
    if (name === 'funding_rate' || name === 'price_change_15m' || name === 'oi_change_24h') {
      return `${(value * 100).toFixed(2)}%`
    }
    if (name === 'gamma_squeeze') {
      return value >= 1 || marketContext?.gamma_squeeze === true
        ? t('dashboard.marketStateTriggered')
        : formatScore(heat ?? 0)
    }
    if (name === 'panic_index') return formatScore(heat ?? value * 100)
    return value.toFixed(3)
  }

  const heatLabel = (heat: number) => {
    if (heat >= 100) return t('dashboard.marketStateTriggered')
    if (heat >= 70) return t('dashboard.marketStateCrowded')
    if (heat >= 40) return t('dashboard.marketStateWatch')
    return t('dashboard.marketStateCalm')
  }

  /* ── Market overview derived state ────────────────────────────────────── */
  const marketOverview = useMemo(() => {
    if (eagleRecords.length === 0) return null
    const latest = eagleRecords[0]
    const avgScore = eagleResult?.summary?.avg_fusion_score
      ?? eagleRecords.reduce((s, r) => s + r.fusion_score, 0) / eagleRecords.length
    const avgPCR = eagleRecords.reduce((s, r) => s + r.pcr_oi, 0) / eagleRecords.length
    const avgConfidence = eagleRecords.reduce((s, r) => s + r.confidence_level, 0) / eagleRecords.length
    const totalCallOI = eagleRecords.reduce((s, r) => s + (r.call_oi || 0), 0)
    const totalPutOI = eagleRecords.reduce((s, r) => s + (r.put_oi || 0), 0)
    const totalVolume = eagleRecords.reduce((s, r) => s + (r.total_volume || 0), 0)
    const bullCount = eagleResult?.summary?.bullish_count
      ?? eagleRecords.filter((r) => normalizeSignalDirection(r.investment_signal) === 'bullish').length
    const bearCount = eagleResult?.summary?.bearish_count
      ?? eagleRecords.filter((r) => normalizeSignalDirection(r.investment_signal) === 'bearish').length
    const neutralCount = eagleResult?.summary?.neutral_count
      ?? eagleRecords.length - bullCount - bearCount
    return {
      fusionScore: avgScore,
      pcr: avgPCR,
      confidence: avgConfidence,
      latestSignal: latest.investment_signal,
      riskLevel: latest.risk_level || 'Medium',
      bullCount,
      bearCount,
      neutralCount,
      callOI: totalCallOI,
      putOI: totalPutOI,
      totalVolume,
      totalOI: totalCallOI + totalPutOI,
    }
  }, [eagleRecords, eagleResult?.summary])

  const macroData = macroDashboard.data
  const blueprintData = macroBlueprint.data?.blueprint
  const macroTemperature = finiteNumber(macroData?.aggregate?.macroTemperature, NaN)
  const macroPolicyRisk = finiteNumber(macroData?.aggregate?.policySurpriseRisk, NaN)
  const macroTopEvent = macroData?.events?.[0]
  const macroDirectionScore = finiteNumber(blueprintData?.directionScore, NaN)
  const macroConfidence = finiteNumber(blueprintData?.confidenceScore, NaN)
  const macroRiskTemperature = finiteNumber(blueprintData?.riskTemperature, NaN)
  const macroConfidencePct = normalizePercentScore(macroConfidence)
  const macroScenario = systemicRisk.data?.scenario || {}
  const macroScenarioConfidencePct = normalizePercentScore(finiteNumber(macroScenario?.confidence, NaN))
  const macroDirectionKey = normalizeDirectionKey(
    blueprintData?.primaryDirection
    || blueprintData?.baseDirection
    || macroData?.tradeAnalysis?.baseCase,
  )
  const scenarioDirectionKey = normalizeDirectionKey(macroScenario?.preferred_direction)
  const effectiveDirectionKey = macroDirectionKey !== 'unknown'
    ? macroDirectionKey
    : scenarioDirectionKey !== 'unknown'
      ? scenarioDirectionKey
      : normalizeDirectionKey(marketOverview?.latestSignal)
  const fallbackDirectionScore = ((marketOverview?.fusionScore ?? 0.5) - 0.5) * 200
  const effectiveDirectionScore = Number.isFinite(macroDirectionScore)
    ? macroDirectionScore
    : fallbackDirectionScore
  const directionLabel = t(`dashboard.marketDirection.${effectiveDirectionKey}` as any)
  const directionScoreText = Number.isFinite(effectiveDirectionScore)
    ? formatSignedScore(effectiveDirectionScore)
    : '-'
  const confidenceText = Number.isFinite(macroConfidencePct) ? `${macroConfidencePct.toFixed(0)}%` : '-'
  const macroHeat = Number.isFinite(macroRiskTemperature)
    ? macroRiskTemperature
    : Number.isFinite(macroTemperature)
      ? macroTemperature
      : 0

  const systemicSignalCards = systemicSignals.map((signal) => {
    const heat = systemicSignalHeat(signal, marketContext, optionStats, systemicSignals)
    const name = String(signal?.name || '')
    return {
      id: `systemic-${name}`,
      title: translateOrFallback(`monitoring.systemicSignals.${name}.label`, name || '-'),
      value: formatSystemicSignalValue(name, Number(signal?.value || 0), heat),
      detail: translateOrFallback(`monitoring.systemicSignals.${name}.description`, '-'),
      heat,
      badge: heatLabel(heat),
    }
  })
  const pcrValue = Number(marketOverview?.pcr ?? optionStats?.pcr ?? 1)
  const pcrHeat = clampHeat(Math.max(
    pcrValue >= 1.3 ? 80 : 0,
    pcrValue <= 0.7 ? 80 : 0,
    pcrValue >= 1.1 ? 55 : 0,
    pcrValue <= 0.85 ? 55 : 0,
    25,
  ))
  const avgIv = Number(optionStats?.avg_iv ?? 0)
  const ivHeat = avgIv <= 1 ? clampHeat(avgIv * 125) : clampHeat(avgIv * 1.25)
  const anomalyHeat = clampHeat(Number(optionStats?.anomaly_detection_rate ?? 0) * 8)
  const longShortRatio = marketOverview?.putOI
    ? marketOverview.callOI / Math.max(marketOverview.putOI, 1)
    : optionStats?.put_oi
      ? Number(optionStats.call_oi || 0) / Math.max(Number(optionStats.put_oi || 0), 1)
      : NaN
  const longShortHeat = Number.isFinite(longShortRatio)
    ? clampHeat(Math.abs(longShortRatio - 1) * 95)
    : 0
  const fundingValue = finiteNumber(marketContext?.funding_rate, readSignalValue(systemicSignals, 'funding_rate'))
  const priceJump = Math.max(
    Math.abs(finiteNumber(marketContext?.dominant_price_change_pct_15m, 0)),
    Math.abs(readSignalValue(systemicSignals, 'price_change_15m')),
  )
  const oiShock = Math.abs(readSignalValue(systemicSignals, 'oi_change_24h'))
  const liquidationProxyHeat = clampHeat(
    scoreRange(priceJump, 0.012, 0.09) * 0.42
    + scoreRange(oiShock, 0.12, 0.90) * 0.28
    + scoreRange(Math.abs(fundingValue), 0.00025, 0.003) * 0.20
    + anomalyHeat * 0.10,
  )
  const vixValue = readSignalValue(systemicSignals, 'vix')
  const fatTailValue = readSignalValue(systemicSignals, 'fat_tail')
  const tailRiskHeat = clampHeat(
    scoreRange(vixValue, 45, 140) * 0.34
    + scoreRange(fatTailValue, 0.45, 0.95) * 0.36
    + Math.max(
      systemicSignalHeat(systemicSignals.find((signal) => String(signal?.name) === 'panic_index'), marketContext, optionStats, systemicSignals),
      systemicSignalHeat(systemicSignals.find((signal) => String(signal?.name) === 'gamma_squeeze'), marketContext, optionStats, systemicSignals),
    ) * 0.30,
  )
  const rawDirectionalImbalanceHeat = clampHeat(
    Math.max(
      Number.isFinite(effectiveDirectionScore) ? Math.abs(effectiveDirectionScore) : 0,
      Math.abs((marketOverview?.fusionScore ?? 0.5) - 0.5) * 200,
    ),
  )
  const directionalImbalanceHeat = clampHeat(Math.max(
    rawDirectionalImbalanceHeat,
    Number.isFinite(macroConfidencePct) ? macroConfidencePct * 0.58 : 0,
    Number.isFinite(macroRiskTemperature) ? macroRiskTemperature * 0.50 : 0,
    macroScenario?.aligned_only ? 58 : 0,
  ))
  const directionBadge = macroScenario?.aligned_only
    ? t('dashboard.marketStateAlignedOnly')
    : Number.isFinite(macroConfidencePct) && macroConfidencePct >= 70
      ? t('dashboard.marketStateHighConfidence')
      : heatLabel(directionalImbalanceHeat)
  const executionGateHeat = systemicRisk.data?.can_open_new === false
    ? 90
    : macroScenario?.aligned_only
      ? 65
      : systemicRisk.data?.level === 'alert'
        ? 55
        : 25
  const scenarioName = normalizeScenarioKey(macroScenario?.name)
  const scenarioLabel = translateOrFallback(
    `dashboard.marketRiskScenario.${scenarioName}`,
    String(macroScenario?.name || '-'),
  )
  const preferredDirectionKey = normalizeDirectionKey(macroScenario?.preferred_direction)
  const blockedDirectionKey = normalizeDirectionKey(macroScenario?.blocked_direction)
  const preferredDirectionLabel = t(`dashboard.marketDirection.${preferredDirectionKey}` as any)
  const blockedDirectionLabel = t(`dashboard.marketDirection.${blockedDirectionKey}` as any)
  const dvol15m = finiteNumber(marketContext?.vix_change_pct_15m, NaN)
  const dvol1h = finiteNumber(marketContext?.vix_change_pct_1h, NaN)
  const dvol24h = finiteNumber(marketContext?.vix_change_pct_24h, NaN)
  const dvolSummary = [dvol15m, dvol1h, dvol24h].every(Number.isFinite)
    ? t('dashboard.marketStateExecutionDvolDetail', {
      dvol15m: formatSignedPct(dvol15m),
      dvol1h: formatSignedPct(dvol1h),
      dvol24h: formatSignedPct(dvol24h),
    })
    : t('dashboard.marketStateExecutionGateDesc')
  const executionGateDetail = systemicRisk.data?.can_open_new === false
    ? t('dashboard.marketStateExecutionBlockedDetail', { scenario: scenarioLabel, blocked: blockedDirectionLabel })
    : macroScenario?.aligned_only
      ? t('dashboard.marketStateExecutionAlignedDetail', {
        scenario: scenarioLabel,
        direction: preferredDirectionLabel,
        blocked: blockedDirectionLabel,
        confidence: Number.isFinite(macroScenarioConfidencePct) ? `${macroScenarioConfidencePct.toFixed(0)}%` : '-',
        dvol: dvolSummary,
      })
      : t('dashboard.marketStateExecutionOpenDetail', { scenario: scenarioLabel, dvol: dvolSummary })

  const marketStateCards = [
    ...systemicSignalCards,
    {
      id: 'long-short-structure',
      title: t('dashboard.marketStateLongShort'),
      value: Number.isFinite(longShortRatio) ? longShortRatio.toFixed(2) : '-',
      detail: t('dashboard.marketStateLongShortDesc'),
      heat: longShortHeat,
      badge: heatLabel(longShortHeat),
    },
    {
      id: 'liquidation-pressure-proxy',
      title: t('dashboard.marketStateLiquidation'),
      value: formatScore(liquidationProxyHeat),
      detail: t('dashboard.marketStateLiquidationDesc'),
      heat: liquidationProxyHeat,
      badge: heatLabel(liquidationProxyHeat),
    },
    {
      id: 'macro-expectation',
      title: t('dashboard.marketStateMacroExpectation'),
      value: Number.isFinite(macroTemperature) ? formatScore(macroTemperature) : '-',
      detail: macroTopEvent?.title || t('dashboard.marketStateMacroExpectationDesc'),
      heat: macroHeat,
      badge: heatLabel(macroHeat),
    },
    {
      id: 'policy-surprise',
      title: t('dashboard.marketStatePolicySurprise'),
      value: Number.isFinite(macroPolicyRisk) ? formatScore(macroPolicyRisk) : '-',
      detail: t('dashboard.marketStatePolicySurpriseDesc'),
      heat: Number.isFinite(macroPolicyRisk) ? macroPolicyRisk : 0,
      badge: heatLabel(Number.isFinite(macroPolicyRisk) ? macroPolicyRisk : 0),
    },
    {
      id: 'tail-risk',
      title: t('dashboard.marketStateTailRisk'),
      value: formatScore(tailRiskHeat),
      detail: t('dashboard.marketStateTailRiskDesc'),
      heat: tailRiskHeat,
      badge: heatLabel(tailRiskHeat),
    },
    {
      id: 'directional-imbalance',
      title: t('dashboard.marketStateDirection'),
      value: `${directionLabel} ${directionScoreText}`,
      detail: Number.isFinite(macroConfidencePct)
        ? t('dashboard.marketStateDirectionDescWithConfidence', {
          confidence: confidenceText,
          risk: Number.isFinite(macroRiskTemperature) ? formatScore(macroRiskTemperature) : '-',
        })
        : t('dashboard.marketStateDirectionDesc'),
      heat: directionalImbalanceHeat,
      badge: directionBadge,
    },
    {
      id: 'execution-gate',
      title: t('dashboard.marketStateExecutionGate'),
      value: systemicRisk.data?.can_open_new === false
        ? t('dashboard.marketStateBlocked')
        : macroScenario?.aligned_only
          ? t('dashboard.marketStateAlignedOnly')
          : t('dashboard.marketStateOpen'),
      detail: executionGateDetail,
      heat: executionGateHeat,
      badge: heatLabel(executionGateHeat),
    },
    {
      id: 'pcr-structure',
      title: t('dashboard.marketStatePcr'),
      value: (marketOverview?.pcr ?? optionStats?.pcr) != null
        ? pcrValue.toFixed(3)
        : '-',
      detail: t('dashboard.marketStatePcrDesc'),
      heat: pcrHeat,
      badge: heatLabel(pcrHeat),
    },
    {
      id: 'iv-premium',
      title: t('dashboard.marketStateIv'),
      value: optionStats?.avg_iv != null ? `${(Number(optionStats.avg_iv) * 100).toFixed(1)}%` : '-',
      detail: t('dashboard.marketStateIvDesc'),
      heat: ivHeat,
      badge: heatLabel(ivHeat),
    },
    {
      id: 'anomaly-density',
      title: t('dashboard.marketStateAnomaly'),
      value: optionStats?.anomaly_detection_rate != null
        ? `${Number(optionStats.anomaly_detection_rate).toFixed(1)}%`
        : '-',
      detail: t('dashboard.marketStateAnomalyDesc', { count: optionStats?.anomaly_records ?? 0 }),
      heat: anomalyHeat,
      badge: heatLabel(anomalyHeat),
    },
  ]

  /* ── 1. Market Compass gauge (professional) ───────────────────────────── */
  const gaugeChart = useMemo(() => {
    const score = (marketOverview?.fusionScore ?? 0.5) * 100
    return [
      {
        type: 'indicator' as const,
        mode: 'gauge+number+delta' as const,
        value: score,
        title: {
          text: `<b>${t('dashboard.marketCompass')}</b>`,
          font: { size: 13, color: CHART_COLORS.textMuted },
        },
        delta: {
          reference: 50,
          valueformat: '.1f',
          increasing: { color: CHART_COLORS.bullish },
          decreasing: { color: CHART_COLORS.bearish },
        },
        gauge: {
          axis: {
            range: [0, 100],
            tickwidth: 1,
            tickcolor: CHART_COLORS.textMuted,
            dtick: 10,
            tickfont: { size: 9, color: CHART_COLORS.textMuted },
          },
          bar: { color: CHART_COLORS.accent, thickness: 0.25 },
          bgcolor: 'rgba(0,0,0,0)',
          borderwidth: 0,
          steps: [
            { range: [0, 20], color: 'rgba(239,83,80,0.55)' },
            { range: [20, 35], color: 'rgba(239,83,80,0.3)' },
            { range: [35, 45], color: 'rgba(255,152,0,0.25)' },
            { range: [45, 55], color: 'rgba(158,158,158,0.2)' },
            { range: [55, 65], color: 'rgba(255,193,7,0.2)' },
            { range: [65, 80], color: 'rgba(38,166,154,0.3)' },
            { range: [80, 100], color: 'rgba(0,204,68,0.45)' },
          ],
          threshold: {
            line: { color: '#fff', width: 3 },
            thickness: 0.8,
            value: score,
          },
        },
        number: {
          font: { color: CHART_COLORS.accent, size: 32, family: "'SF Mono', 'Fira Code', monospace" },
          valueformat: '.1f',
          suffix: '',
        },
      },
    ]
  }, [marketOverview, t])

  /* ── 2. Signal distribution donut (enhanced) ──────────────────────────── */
  const signalDistPie = useMemo(() => {
    if (!marketOverview) return []
    return [
      {
        type: 'pie' as const,
        labels: [
          t('dashboard.signalBullish'),
          t('dashboard.signalBearish'),
          t('dashboard.signalNeutral'),
        ],
        values: [marketOverview.bullCount, marketOverview.bearCount, marketOverview.neutralCount],
        marker: {
          colors: [CHART_COLORS.bullish, CHART_COLORS.bearish, CHART_COLORS.textMuted],
          line: { color: 'rgba(15,15,15,0.9)', width: 2 },
        },
        hole: 0.55,
        textinfo: 'label+percent' as const,
        textposition: 'inside' as const,
        textfont: { size: 10, color: '#fff', family: "'Inter', sans-serif" },
        hovertemplate: `<b>%{label}</b><br>${t('common.count')}: %{value}<br>${t('dashboard.share')}: %{percent}<extra></extra>`,
        sort: false,
      },
    ]
  }, [marketOverview, t])

  /* ── 3. PCR Gauge ─────────────────────────────────────────────────────── */
  const pcrGauge = useMemo(() => {
    const pcr = marketOverview?.pcr ?? optionStats?.pcr ?? 1.0
    return [
      {
        type: 'indicator' as const,
        mode: 'gauge+number' as const,
        value: pcr,
        title: {
          text: `<b>${t('dashboard.putCallRatio')}</b>`,
          font: { size: 11, color: CHART_COLORS.textMuted },
        },
        gauge: {
          axis: {
            range: [0, 2.5],
            tickwidth: 1,
            dtick: 0.5,
            tickfont: { size: 8, color: CHART_COLORS.textMuted },
            tickcolor: CHART_COLORS.textMuted,
          },
          bar: { color: pcrColor(pcr), thickness: 0.3 },
          bgcolor: 'rgba(0,0,0,0)',
          borderwidth: 0,
          steps: [
            { range: [0, 0.7], color: 'rgba(0,204,68,0.35)' },
            { range: [0.7, 1.0], color: 'rgba(255,193,7,0.2)' },
            { range: [1.0, 1.3], color: 'rgba(255,152,0,0.25)' },
            { range: [1.3, 2.5], color: 'rgba(255,7,58,0.3)' },
          ],
          threshold: {
            line: { color: '#fff', width: 2 },
            thickness: 0.75,
            value: pcr,
          },
        },
        number: {
          font: {
            color: pcrColor(pcr),
            size: 26,
            family: "'SF Mono', 'Fira Code', monospace",
          },
          valueformat: '.3f',
        },
      },
    ]
  }, [marketOverview, optionStats, t])

  /* ── 4. OI Distribution bar chart (Call vs Put) ───────────────────────── */
  const oiDistChart = useMemo(() => {
    const callOI = optionStats?.call_oi ?? marketOverview?.callOI ?? 0
    const putOI = optionStats?.put_oi ?? marketOverview?.putOI ?? 0
    return [
      {
        type: 'bar' as const,
        x: ['Call OI', 'Put OI'],
        y: [callOI, putOI],
        marker: {
          color: [CHART_COLORS.call, CHART_COLORS.put],
          line: { color: 'rgba(255,255,255,0.1)', width: 1 },
        },
        text: [fmtCompact(callOI), fmtCompact(putOI)],
        textposition: 'outside' as const,
        textfont: { size: 11, color: CHART_COLORS.text, family: "'SF Mono', monospace" },
        hovertemplate: '<b>%{x}</b><br>%{y:,.0f}<extra></extra>',
        width: [0.5, 0.5],
      },
    ]
  }, [optionStats, marketOverview])

  /* ── 5. Exchange Distribution horizontal bar ──────────────────────────── */
  const exchangeBarChart = useMemo(() => {
    const rawDist = optionStats?.exchange_distribution
    // Normalize exchange keys (merge different casings: binance/Binance → Binance)
    const dist = normalizeExchangeDistribution(rawDist as Record<string, number>)
    if (Object.keys(dist).length === 0) return []
    const entries = Object.entries(dist).sort(
      (a, b) => (b[1] as number) - (a[1] as number),
    )
    const exchanges = entries.map(([k]) => k)
    const values = entries.map(([, v]) => v as number)
    const total = values.reduce((a, b) => a + b, 0)
    return [
      {
        type: 'bar' as const,
        y: exchanges,
        x: values,
        orientation: 'h' as const,
        marker: {
          color: values.map((_, i) => CHART_COLORS.series[i % CHART_COLORS.series.length]),
          line: { color: 'rgba(255,255,255,0.08)', width: 1 },
        },
        text: values.map(v => `${fmtCompact(v)}  (${((v / total) * 100).toFixed(1)}%)`),
        textposition: 'outside' as const,
        textfont: { size: 10, color: CHART_COLORS.text },
        hovertemplate: `<b>%{y}</b><br>${t('dashboard.records')}: %{x:,.0f}<br>${t('dashboard.share')}: %{text}<extra></extra>`,
      },
    ]
  }, [optionStats, t])

  /* ── 6. Signal Confidence Timeline (sparkline) ────────────────────────── */
  const confidenceTimeline = useMemo(() => {
    const sigs = signals?.data
    if (!sigs || sigs.length === 0) return []
    // Reverse so oldest is left, newest is right
    const reversed = [...sigs].reverse()
    const xVals = reversed.map((s, i) => i)
    const yVals = reversed.map(s => (s.confidence_score ?? 0) * 100)
    const labels = reversed.map(s => s.underlying || s.signal_type || '')
    return [
      // Area fill
      {
        type: 'scatter' as const,
        x: xVals,
        y: yVals,
        mode: 'lines' as const,
        fill: 'tozeroy' as const,
        fillcolor: 'rgba(33,150,243,0.12)',
        line: { color: CHART_COLORS.info, width: 2, shape: 'spline' as const },
        hovertemplate: yVals.map(
          (v, i) => `<b>${labels[i]}</b><br>${t('dashboard.confidence')}: ${v.toFixed(1)}%<extra></extra>`,
        ),
        showlegend: false,
      },
      // Dots on each point
      {
        type: 'scatter' as const,
        x: xVals,
        y: yVals,
        mode: 'markers' as const,
        marker: {
          size: 6,
          color: yVals.map(v => (v >= 70 ? CHART_COLORS.call : v >= 40 ? CHART_COLORS.accent : CHART_COLORS.put)),
          line: { color: 'rgba(0,0,0,0.4)', width: 1 },
        },
        hoverinfo: 'skip' as const,
        showlegend: false,
      },
    ]
  }, [signals, t])

  /* ──────────────────────────────────────────────────────────────────────── */

  return (
    <AppLayout>
      <TopBar title={t('dashboard.title')} subtitle={t('dashboard.subtitle')} />

      <div className="p-6 space-y-6 animate-fade-in">
        <MarketScopeBar />
        <div className={market === 'us_equity' ? 'hidden' : 'contents'}>
        {/* ── System Timestamp ───────────────────────────────────────────── */}
        <div className="flex items-center justify-between">
          <div className="text-xs text-text-muted font-mono tracking-wide flex items-center gap-1.5">
            <Clock size={12} />
            SGT {formatNowSGT()}
          </div>
          <div className="text-xs text-text-muted font-mono tracking-wide">
            EAGLE EYE v3.0 &middot; INSTITUTIONAL
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════
         *  SECTION 1 — Heidegger Market Overview
         * ═══════════════════════════════════════════════════════════════════ */}
        {marketOverview && (
          <div className="professional-card p-5 border border-[rgba(255,193,7,0.10)]">
            {/* Section header */}
            <div className="flex items-center gap-2 mb-5">
              <Compass size={16} className="text-accent" />
              <h2 className="text-sm font-semibold text-accent tracking-widest uppercase">
                {t('dashboard.marketOverview')}
              </h2>
              <div className="flex-1 h-px bg-gradient-to-r from-[rgba(255,193,7,0.25)] to-transparent ml-2" />
            </div>

            {/* Row 1: Compass gauge | Risk Panel | Signal Dist | PCR Gauge */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {/* Market Compass Gauge */}
              <div className="w-full min-h-[200px]">
                <PlotlyChart
                  data={gaugeChart}
                  layout={{
                    height: 210,
                    autosize: true,
                    margin: { t: 50, r: 20, b: 5, l: 20 },
                  }}
                />
              </div>

              {/* Market Risk Panel */}
              <div className="flex flex-col items-center justify-center p-4 rounded-lg bg-[rgba(15,15,15,0.5)] border border-[rgba(46,125,50,0.15)]">
                <p className="text-[10px] text-text-muted uppercase tracking-widest mb-2">{t('dashboard.marketRisk')}</p>
                {(() => {
                  const riskKey = normalizeDecisionRiskLevel(marketOverview.riskLevel)
                  const borderClass = riskKey === 'high' || riskKey === 'veryHigh'
                    ? 'border-put bg-[rgba(255,7,58,0.12)]'
                    : riskKey === 'medium'
                      ? 'border-warning bg-[rgba(255,152,0,0.1)]'
                      : riskKey === 'low'
                        ? 'border-call bg-[rgba(0,204,68,0.1)]'
                        : 'border-border-secondary bg-[rgba(120,120,120,0.08)]'
                  const textClass = riskKey === 'high' || riskKey === 'veryHigh'
                    ? 'text-put'
                    : riskKey === 'medium'
                      ? 'text-warning'
                      : riskKey === 'low'
                        ? 'text-call'
                        : 'text-text-muted'
                  const riskLabel = riskKey === 'high' || riskKey === 'veryHigh'
                    ? t('dashboard.riskHigh')
                    : riskKey === 'medium'
                      ? t('dashboard.riskMedium')
                      : riskKey === 'low'
                        ? t('dashboard.riskLow')
                        : t('dashboard.riskUnknown')
                  return (
                    <>
                      <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-2 border-2 ${borderClass}`}>
                        <Shield size={28} className={textClass} />
                      </div>
                      <span className={`text-lg font-bold font-mono tracking-wider ${textClass}`}>
                        {riskLabel}
                      </span>
                    </>
                  )
                })()}
                <p className="text-[10px] text-text-muted mt-1.5 text-center max-w-[180px] truncate">
                  {marketOverview.latestSignal}
                </p>
              </div>

              {/* Signal Distribution Donut */}
              <div className="w-full min-h-[200px]">
                <PlotlyChart
                  data={signalDistPie}
                  layout={{
                    height: 210,
                    autosize: true,
                    margin: { t: 10, r: 10, b: 10, l: 10 },
                    showlegend: false,
                    annotations: [
                      {
                        text: `<b>${eagleRecords.length}</b><br><span style="font-size:9px;color:${CHART_COLORS.textMuted}">${t('dashboard.signalsUnit')}</span>`,
                        showarrow: false,
                        font: { size: 16, color: CHART_COLORS.text },
                        x: 0.5,
                        y: 0.5,
                        xref: 'paper' as any,
                        yref: 'paper' as any,
                      },
                    ],
                  }}
                />
              </div>

              {/* PCR Gauge */}
              <div className="w-full min-h-[200px]">
                <PlotlyChart
                  data={pcrGauge}
                  layout={{
                    height: 210,
                    autosize: true,
                    margin: { t: 50, r: 20, b: 5, l: 20 },
                    annotations: [
                      chartAnnotation(
                        marketOverview.pcr > 1
                          ? t('dashboard.signalBearish')
                          : marketOverview.pcr < 0.7
                            ? t('dashboard.signalBullish')
                            : t('dashboard.signalNeutral'),
                        0.5,
                        0.15,
                        {
                          xref: 'paper' as any,
                          yref: 'paper' as any,
                          font: {
                            size: 9,
                            color: pcrColor(marketOverview.pcr),
                          },
                          bgcolor: 'rgba(0,0,0,0)',
                          borderwidth: 0,
                        },
                      ),
                    ],
                  }}
                />
              </div>
            </div>

            {/* Row 2: Bottom metrics strip */}
            <div className="grid grid-cols-3 md:grid-cols-6 gap-2 mt-5">
              {[
                {
                  label: 'PCR',
                  value: marketOverview.pcr.toFixed(3),
                  color: pcrColor(marketOverview.pcr),
                },
                {
                  label: 'CONFIDENCE',
                  value: `${(marketOverview.confidence * 100).toFixed(1)}%`,
                  color: CHART_COLORS.accent,
                },
                {
                  label: 'VOLUME',
                  value: fmtCompact(marketOverview.totalVolume),
                  color: CHART_COLORS.text,
                },
                {
                  label: 'TOTAL OI',
                  value: fmtCompact(marketOverview.totalOI),
                  color: CHART_COLORS.text,
                },
                {
                  label: 'CALL OI',
                  value: fmtCompact(marketOverview.callOI),
                  color: CHART_COLORS.call,
                },
                {
                  label: 'PUT OI',
                  value: fmtCompact(marketOverview.putOI),
                  color: CHART_COLORS.put,
                },
              ].map(m => (
                <div
                  key={m.label}
                  className="text-center p-2.5 rounded bg-[rgba(15,15,15,0.5)] border border-[rgba(46,125,50,0.1)]"
                >
                  <p className="text-[9px] text-text-muted uppercase tracking-widest">{m.label}</p>
                  <p className="text-base font-bold font-mono mt-0.5" style={{ color: m.color }}>
                    {m.value}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
         *  SECTION 2 — Key Metrics
         * ═══════════════════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label={t('dashboard.optionDataTotal')}
            value={fmtCompact(counts.option_data || 0)}
            icon={<Database size={20} />}
            delta={t('dashboard.recordsCount', { count: counts.option_data?.toLocaleString() || 0 })}
            deltaType="neutral"
          />
          <MetricCard
            label={t('dashboard.signalEvents')}
            value={fmtCompact(counts.signal_event || 0)}
            icon={<AlertTriangle size={20} />}
            delta={signals?.count ? t('dashboard.recentCount', { count: signals.count }) : undefined}
            deltaType="neutral"
          />
          <MetricCard
            label={t('dashboard.netPositionAnalysis')}
            value={fmtCompact(counts.net_position_result || 0)}
            icon={<BarChart3 size={20} />}
          />
          <MetricCard
            label={t('dashboard.anomalyDetection24h')}
            value={optionStats?.anomaly_records?.toLocaleString() || '0'}
            delta={
              optionStats?.anomaly_detection_rate
                ? `${t('dashboard.detectionRate')} ${optionStats.anomaly_detection_rate}%`
                : undefined
            }
            deltaType={(optionStats?.anomaly_detection_rate || 0) > 10 ? 'negative' : 'neutral'}
            icon={<Activity size={20} />}
          />
        </div>

        {/* Volume & Risk */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            label={t('dashboard.totalVolume24h')}
            value={
              optionStats?.total_volume_24h
                ? fmtCompact(Number(optionStats.total_volume_24h))
                : '0'
            }
            delta={
              optionStats?.total_volume_24h
                ? `${Number(optionStats.total_volume_24h).toLocaleString(undefined, { maximumFractionDigits: 0 })} contracts`
                : undefined
            }
            deltaType="neutral"
            icon={<TrendingUp size={20} />}
          />
          <MetricCard
            label={t('dashboard.riskLevel')}
            value={(() => {
              const raw = optionStats?.risk_level
              if (!raw) return 'N/A'
              const key = normalizeDecisionRiskLevel(raw)
              return key === 'high' || key === 'veryHigh'
                ? t('dashboard.riskHigh')
                : key === 'medium'
                  ? t('dashboard.riskMedium')
                  : key === 'low'
                    ? t('dashboard.riskLow')
                    : t('dashboard.riskUnknown')
            })()}
            deltaType={(() => {
              const raw = optionStats?.risk_level
              if (!raw) return 'neutral' as const
              const key = normalizeDecisionRiskLevel(raw)
              return key === 'high' || key === 'veryHigh'
                ? 'negative' as const
                : key === 'medium'
                  ? 'neutral' as const
                  : key === 'low'
                    ? 'positive' as const
                    : 'neutral' as const
            })()}
            icon={<Shield size={20} />}
          />
          <MetricCard
            label={t('dashboard.dataFreshness')}
            value={(() => {
              const raw = optionStats?.data_freshness
              if (!raw) return 'N/A'
              const key = normalizeFreshnessKey(raw)
              return key ? t(`dashboard.${key}` as any) : raw
            })()}
            icon={<Wifi size={20} />}
          />
          <MetricCard
            label={t('dashboard.avgIV')}
            value={optionStats?.avg_iv ? `${(Number(optionStats.avg_iv) * 100).toFixed(1)}%` : 'N/A'}
            delta={
              optionStats?.exchange_distribution
                ? `${Object.keys(optionStats.exchange_distribution).length} exchanges`
                : undefined
            }
            deltaType="neutral"
            icon={<Activity size={20} />}
          />
        </div>

        {/* ═══════════════════════════════════════════════════════════════════
         *  SECTION 3 — OI Distribution | Exchange Distribution | Confidence
         * ═══════════════════════════════════════════════════════════════════ */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* OI Distribution Bar */}
          <div className="professional-card p-4 border border-[rgba(46,125,50,0.1)]">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 size={14} className="text-accent" />
              <h3 className="text-xs font-semibold text-text-muted uppercase tracking-widest">
                {t('dashboard.oiDistribution')}
              </h3>
            </div>
            <PlotlyChart
              data={oiDistChart}
              layout={{
                height: 200,
                margin: { t: 10, r: 15, b: 30, l: 50 },
                yaxis: { tickformat: ',.0f', gridcolor: CHART_COLORS.grid },
                xaxis: { tickfont: { size: 11 } },
                bargap: 0.4,
                shapes: [
                  hLine(
                    ((optionStats?.call_oi ?? marketOverview?.callOI ?? 0) +
                      (optionStats?.put_oi ?? marketOverview?.putOI ?? 0)) /
                      2,
                    CHART_COLORS.accent,
                    'dot',
                    1,
                  ),
                ],
              }}
            />
          </div>

          {/* Exchange Distribution Horizontal Bar */}
          <div className="professional-card p-4 border border-[rgba(46,125,50,0.1)]">
            <div className="flex items-center gap-2 mb-2">
              <Activity size={14} className="text-accent" />
              <h3 className="text-xs font-semibold text-text-muted uppercase tracking-widest">
                {t('dashboard.exchangeDistribution')}
              </h3>
            </div>
            {exchangeBarChart.length > 0 ? (
              <PlotlyChart
                data={exchangeBarChart}
                layout={{
                  height: 200,
                  margin: { t: 5, r: 80, b: 20, l: 70 },
                  xaxis: { tickformat: ',.0f', gridcolor: CHART_COLORS.grid },
                  yaxis: { automargin: true, tickfont: { size: 10 } },
                  bargap: 0.25,
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-[200px] text-text-muted text-xs">
                {t('dashboard.noExchangeData')}
              </div>
            )}
          </div>

          {/* Signal Confidence Timeline */}
          <div className="professional-card p-4 border border-[rgba(46,125,50,0.1)]">
            <div className="flex items-center gap-2 mb-2">
              <Brain size={14} className="text-accent" />
              <h3 className="text-xs font-semibold text-text-muted uppercase tracking-widest">
                {t('dashboard.signalConfidenceTimeline')}
              </h3>
            </div>
            {confidenceTimeline.length > 0 ? (
              <PlotlyChart
                data={confidenceTimeline}
                layout={{
                  height: 200,
                  margin: { t: 10, r: 10, b: 25, l: 35 },
                  xaxis: {
                    showticklabels: false,
                    showgrid: false,
                    zeroline: false,
                  },
                  yaxis: {
                    range: [0, 105],
                    ticksuffix: '%',
                    dtick: 25,
                    gridcolor: CHART_COLORS.grid,
                  },
                  shapes: [
                    hLine(70, CHART_COLORS.call, 'dot', 1),
                    hLine(40, CHART_COLORS.put, 'dot', 1),
                  ],
                  annotations: [
                    chartAnnotation('High', 0.98, 72, {
                      xref: 'paper' as any,
                      font: { size: 8, color: CHART_COLORS.call },
                      bgcolor: 'rgba(0,0,0,0)',
                      borderwidth: 0,
                    }),
                    chartAnnotation('Low', 0.98, 38, {
                      xref: 'paper' as any,
                      font: { size: 8, color: CHART_COLORS.put },
                      bgcolor: 'rgba(0,0,0,0)',
                      borderwidth: 0,
                    }),
                  ],
                  hovermode: 'closest' as const,
                }}
              />
            ) : (
              <div className="flex items-center justify-center h-[200px] text-text-muted text-xs">
                {t('dashboard.noSignalData')}
              </div>
            )}
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════
         *  SECTION 4 — Market State Cards
         * ═══════════════════════════════════════════════════════════════════ */}
        <div className="professional-card p-5 border border-[rgba(255,193,7,0.10)]">
          <div className="flex items-center gap-2 mb-4">
            <Shield size={15} className="text-accent" />
            <h2 className="text-xs font-semibold text-text-muted uppercase tracking-widest">
              {t('dashboard.marketStateBoard')}
            </h2>
            <div className="flex-1 h-px bg-gradient-to-r from-[rgba(255,193,7,0.22)] to-transparent ml-2" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
            {marketStateCards.map((card) => (
              <div
                key={card.id}
                className={`rounded-xl border p-4 transition-colors hover:bg-bg-hover ${marketStateTone(card.heat)}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-text-primary">{card.title}</div>
                    <div className="mt-1 text-2xl font-bold font-mono text-current">{card.value}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-bg-primary/70 px-2 py-0.5 text-[10px] font-semibold text-current">
                    {card.badge}
                  </span>
                </div>
                <p className="mt-3 line-clamp-2 text-[11px] leading-relaxed text-text-muted">
                  {card.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* ═══════════════════════════════════════════════════════════════════
         *  SECTION 5 — Recent Signals Table
         * ═══════════════════════════════════════════════════════════════════ */}
        {signals && signals.data && signals.data.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-3">
              <h2 className="text-xs font-semibold text-text-muted uppercase tracking-widest">
                {t('dashboard.recentSignals')}
              </h2>
              <div className="flex-1 h-px bg-[rgba(46,125,50,0.15)]" />
              <span className="text-[10px] font-mono text-text-muted">
                {t('dashboard.entriesCount', { count: signals.data.length })}
              </span>
            </div>

            {/* Table header */}
            <div className="hidden md:grid grid-cols-12 gap-2 px-4 py-2 text-[10px] text-text-muted uppercase tracking-widest font-mono border-b border-[rgba(46,125,50,0.15)]">
              <div className="col-span-1">{t('common.status')}</div>
              <div className="col-span-3">{t('dashboard.underlyingType')}</div>
              <div className="col-span-3">{t('dashboard.triggerTime')}</div>
              <div className="col-span-2 text-right">{t('dashboard.confidence')}</div>
              <div className="col-span-3 text-right">{t('dashboard.volume')}</div>
            </div>

            <div className="space-y-1 mt-1">
              {signals.data.slice(0, 8).map((sig, i) => (
                <div
                  key={sig.signal_id || i}
                  className="professional-card grid grid-cols-12 gap-2 items-center p-3 hover:bg-[rgba(255,193,7,0.03)] transition-colors"
                >
                  {/* Status dot */}
                  <div className="col-span-1 flex justify-center">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        sig.status === 'active'
                          ? 'bg-green-400 shadow-[0_0_6px_rgba(0,204,68,0.5)]'
                          : sig.status === 'closed'
                          ? 'bg-gray-500'
                          : 'bg-yellow-500'
                      }`}
                    />
                  </div>

                  {/* Underlying & Type */}
                  <div className="col-span-3">
                    <p className="text-sm font-medium text-white truncate">{sig.underlying}</p>
                    <p className="text-[10px] text-text-muted font-mono">
                      {sig.signal_type}
                      {sig.source ? ` · ${sig.source}` : ''}
                    </p>
                  </div>

                  {/* Time */}
                  <div className="col-span-3">
                    <p className="text-xs text-text-muted font-mono">{sig.trigger_time || '—'}</p>
                  </div>

                  {/* Confidence */}
                  <div className="col-span-2 text-right">
                    <span
                      className="text-sm font-bold font-mono"
                      style={{
                        color:
                          (sig.confidence_score || 0) >= 0.7
                            ? CHART_COLORS.call
                            : (sig.confidence_score || 0) >= 0.4
                            ? CHART_COLORS.accent
                            : CHART_COLORS.put,
                      }}
                    >
                      {((sig.confidence_score || 0) * 100).toFixed(0)}%
                    </span>
                  </div>

                  {/* Volume */}
                  <div className="col-span-3 text-right">
                    <p className="text-xs font-mono text-text-muted">
                      {sig.total_volume ? fmtCompact(sig.total_volume) : '—'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        </div>
        {market === 'us_equity' && <EquityMacroContext />}
      </div>
    </AppLayout>
  )
}
