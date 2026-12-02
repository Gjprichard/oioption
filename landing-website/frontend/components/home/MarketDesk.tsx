'use client'

import { useEffect, useMemo, useState } from 'react'
import { Activity, ArrowUpRight, ExternalLink, Newspaper, Radio, Search, ShieldAlert, Thermometer, Zap } from 'lucide-react'
import Link from '@/components/i18n/LocalizedLink'
import { useI18n } from '@/lib/i18n'
import { getEquityMarketSummary, getPublicBreakingNews, getPublicMacroDashboard, getPublicNews, getPublicSearchTrends, getPublicSignalRadar, getWhaleFlowRadar } from '@/lib/market-api'
import { useAggregatedOptionSnapshot } from '@/lib/hooks/useAggregatedOptionSnapshot'
import { usePublicKline } from '@/lib/hooks/usePublicKline'
import type { AggregatedOptionQuote, EquityMarketSummaryResponse, EquityOptionsMarketSummaryResponse, KlineResponse, OptionsSnapshotResponse, WhalePublicResponse } from '@/lib/types/market'
import type { PublicBreakingNews, PublicNewsArticle, PublicSearchTrend, PublicSignalRadar } from '@/lib/market-api'
import { buildMarketNarrativeHotspots, buildMarketNarrativeThemes, buildOptionActivityRadar, mergeActivityRadar } from '@/lib/market-narrative'
import { currentBreakingNews } from '@/lib/public-news'
import type { MarketNarrativeCopy, MarketNarrativeHotspot, MarketNarrativeTheme, NarrativeDirection } from '@/lib/market-narrative'

type MarketState = {
  score: number | null
  direction: 'callHeavy' | 'putHeavy' | 'twoSided' | 'riskOn' | 'riskOff' | 'mixed' | null
  regime: 'quiet' | 'balanced' | 'active' | 'stressed' | null
  stale: boolean
  asOf: string | null
  priceChangePct?: number | null
  priceChangeSource?: string | null
  summary: OptionsSnapshotResponse['summary'] | null
  macroScore: number | null
  macroUnavailable: boolean
  benchmarkSummary?: EquityMarketSummaryResponse['summary']
  benchmarks?: EquityMarketSummaryResponse['benchmarks']
  benchmarkCoverage?: EquityMarketSummaryResponse['coverage']
  optionBreadth?: EquityOptionsMarketSummaryResponse
}

type MacroState = {
  score: number | null
  stale: boolean
  unavailable: boolean
}

const MARKET_DATA_RETRY_DELAYS_MS = [2_000, 8_000, 16_000]

const EMPTY_MARKET: MarketState = {
  score: null,
  direction: null,
  regime: null,
  stale: false,
  asOf: null,
  summary: null,
  macroScore: null,
  macroUnavailable: true,
}

const EMPTY_MACRO: MacroState = { score: null, stale: false, unavailable: true }

async function retryMarketRequest<T>(request: () => Promise<T>): Promise<T> {
  let lastError: unknown = null
  for (let attempt = 0; attempt <= MARKET_DATA_RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      return await request()
    } catch (error) {
      lastError = error
      const delay = MARKET_DATA_RETRY_DELAYS_MS[attempt]
      if (delay == null) break
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Market data request failed')
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function sum(values: Array<number | null | undefined>) {
  return values.reduce<number>((total, value) => total + (value ?? 0), 0)
}

function median(values: number[]) {
  if (!values.length) return null
  const sorted = [...values].sort((left, right) => left - right)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

function buildReferenceSummary(rows: AggregatedOptionQuote[], asOf: string | null | undefined, fallbackUnderlyingPrice?: number | null) {
  const openInterest = sum(rows.map((row) => row.openInterest))
  const volume = sum(rows.map((row) => row.volume24h))
  const referenceUnderlyingPrice = median(rows.map((row) => row.underlyingPrice ?? 0).filter((value) => value > 0)) ?? fallbackUnderlyingPrice ?? null
  const atmRows = referenceUnderlyingPrice
    ? rows.filter((row) => Math.abs(row.strike - referenceUnderlyingPrice) / referenceUnderlyingPrice <= 0.025)
    : rows.slice(0, 16)
  const ivRows = atmRows.filter((row) => row.iv != null)

  return {
    asOf: asOf ?? rows[0]?.updatedAt ?? '',
    underlying: rows[0]?.underlying ?? '',
    aggregationMode: 'reference_snapshot',
    sourcesOnline: 1,
    referenceUnderlyingPrice,
    totalContracts: rows.length,
    atmIv: ivRows.length ? sum(ivRows.map((row) => row.iv)) / ivRows.length : null,
    totalOpenInterest: openInterest,
    totalVolume24h: volume,
    staleRows: rows.filter((row) => row.stale).length,
    weights: { okx: 0, deribit: 0, binance: 0 },
  } satisfies OptionsSnapshotResponse['summary']
}

function spreadPct(value: number | null | undefined) {
  if (value == null) return null
  return Math.abs(value) <= 3 ? value * 100 : value
}

function deriveMarketState(
  snapshot: OptionsSnapshotResponse | null,
  rowsOverride?: AggregatedOptionQuote[],
  asOfOverride?: string | null,
  staleOverride?: boolean,
  fallbackUnderlyingPrice?: number | null,
): MarketState {
  const rows = rowsOverride ?? snapshot?.rows ?? []
  if (!rows.length) return EMPTY_MARKET

  const liveRows = rows.filter((row) => !row.stale && row.sourceCount > 0)
  const usableRows = liveRows.length ? liveRows : rows
  const openInterest = sum(usableRows.map((row) => row.openInterest))
  const volume = sum(usableRows.map((row) => row.volume24h))
  const calls = sum(usableRows.filter((row) => row.type === 'C').map((row) => row.openInterest))
  const puts = sum(usableRows.filter((row) => row.type === 'P').map((row) => row.openInterest))
  const summary = snapshot?.summary ?? buildReferenceSummary(rows, asOfOverride, fallbackUnderlyingPrice)
  const referencePrice = summary.referenceUnderlyingPrice
  const atmRows = referencePrice && referencePrice > 0
    ? usableRows.filter((row) => Math.abs(row.strike - referencePrice) / referencePrice <= 0.025)
    : usableRows.slice(0, 16)
  if (openInterest <= 0) {
    return {
      score: null,
      direction: null,
      regime: null,
      stale: staleOverride ?? true,
      asOf: asOfOverride ?? snapshot?.asOf ?? null,
      summary,
      macroScore: null,
      macroUnavailable: true,
    }
  }
  const atmOi = sum(atmRows.map((row) => row.openInterest))
  const spreads = usableRows.map((row) => spreadPct(row.spreadPct)).filter((value): value is number => value != null)
  const averageSpread = spreads.length ? spreads.reduce((total, value) => total + value, 0) / spreads.length : null
  const staleShare = Math.max(rows.filter((row) => row.stale).length / rows.length, staleOverride ? 1 : 0)
  const sourceScore = snapshot ? clamp(summary.sourcesOnline / 3, 0, 1) : 1
  const atmConcentration = openInterest > 0 ? atmOi / openInterest : 0
  const turnover = openInterest > 0 ? volume / openInterest : 0
  const callPutSkew = openInterest > 0 ? (calls - puts) / openInterest : 0
  const spreadQuality = averageSpread == null ? 0.5 : clamp(1 - averageSpread / 12, 0, 1)
  const liveQuality = clamp((1 - staleShare) * 0.7 + sourceScore * 0.3, 0, 1)
  const score = Math.round(clamp(
    atmConcentration * 42 + clamp(turnover * 75, 0, 24) + Math.abs(callPutSkew) * 18 + spreadQuality * 8 + liveQuality * 8,
    0,
    100,
  ))

  return {
    score,
    direction: Math.abs(callPutSkew) < 0.12 ? 'twoSided' : callPutSkew > 0 ? 'callHeavy' : 'putHeavy',
    regime: score >= 78 ? 'stressed' : score >= 60 ? 'active' : score >= 35 ? 'balanced' : 'quiet',
    stale: staleOverride ?? liveQuality < 0.65,
    asOf: asOfOverride ?? snapshot?.asOf ?? null,
    summary,
    macroScore: null,
    macroUnavailable: true,
  }
}

function applyMacroRisk(market: MarketState, macro: MacroState): MarketState {
  if (market.score == null) {
    return { ...market, macroScore: macro.score, macroUnavailable: macro.unavailable }
  }
  const score = macro.score == null
    ? market.score
    : Math.round(market.score * 0.75 + macro.score * 0.25)
  return {
    ...market,
    score,
    regime: score >= 78 ? 'stressed' : score >= 60 ? 'active' : score >= 35 ? 'balanced' : 'quiet',
    stale: market.stale || macro.stale,
    macroScore: macro.score,
    macroUnavailable: macro.unavailable,
  }
}

function combineCryptoStates(btc: MarketState, eth: MarketState): MarketState {
  const states = [btc, eth].filter((market) => market.score != null)
  if (!states.length) return EMPTY_MARKET

  const score = Math.round(states.reduce((total, market) => total + (market.score ?? 0), 0) / states.length)
  const regime = score >= 78 ? 'stressed' : score >= 60 ? 'active' : score >= 35 ? 'balanced' : 'quiet'
  const direction = states.every((market) => market.direction === states[0].direction)
    ? states[0].direction
    : 'twoSided'
  const summaries = states.map((market) => market.summary).filter(Boolean)
  const firstSummary = summaries[0]
  const summary = firstSummary
    ? {
        ...firstSummary,
        totalContracts: summaries.reduce((total, item) => total + item!.totalContracts, 0),
        totalOpenInterest: summaries.reduce((total, item) => total + item!.totalOpenInterest, 0),
        totalVolume24h: summaries.reduce((total, item) => total + item!.totalVolume24h, 0),
        atmIv: summaries.filter((item) => item!.atmIv != null).length
          ? summaries.reduce((total, item) => total + (item!.atmIv ?? 0), 0) / summaries.filter((item) => item!.atmIv != null).length
          : null,
        staleRows: summaries.reduce((total, item) => total + item!.staleRows, 0),
        sourcesOnline: Math.max(...summaries.map((item) => item!.sourcesOnline)),
      }
    : null

  return {
    score,
    direction,
    regime,
    stale: states.some((market) => market.stale),
    asOf: states.map((market) => market.asOf).filter(Boolean).sort().at(-1) ?? null,
    summary,
    macroScore: null,
    macroUnavailable: true,
  }
}

function equityMarketToMarketState(data: EquityMarketSummaryResponse | null, priceSource: string): MarketState {
  if (!data) return EMPTY_MARKET
  if (!data.summary || data.coverage.available < 2) {
    return {
      ...EMPTY_MARKET,
      stale: data.delayed || data.status !== 'available',
      asOf: data.asOf,
      priceChangePct: data.summary?.averageDayChangePct ?? null,
      priceChangeSource: data.summary ? priceSource : null,
      benchmarkSummary: null,
      benchmarks: data.benchmarks,
      benchmarkCoverage: data.coverage,
      optionBreadth: data.optionBreadth,
    }
  }
  return {
    score: clamp(data.summary.stateScore, 1, 100),
    direction: data.summary.direction,
    regime: data.summary.regime,
    stale: data.delayed || data.status === 'partial',
    asOf: data.asOf,
    priceChangePct: data.summary.averageDayChangePct,
    priceChangeSource: priceSource,
    summary: null,
    macroScore: null,
    macroUnavailable: true,
    benchmarkSummary: data.summary,
    benchmarks: data.benchmarks,
    benchmarkCoverage: data.coverage,
    optionBreadth: data.optionBreadth,
  }
}

function formatNumber(localeTag: string, value: number | null | undefined, digits = 0) {
  if (value == null || !Number.isFinite(value)) return '--'
  return new Intl.NumberFormat(localeTag, { notation: 'compact', maximumFractionDigits: digits }).format(value)
}

function formatTime(localeTag: string, value: string | null | undefined) {
  if (!value) return '--'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '--'
  const formatted = new Intl.DateTimeFormat(localeTag, {
    timeZone: 'Asia/Singapore',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date)
  return `${formatted} SGT (UTC+8)`
}

function publicRadarSource(source: string, optionSnapshotSource: string) {
  const normalized = source.trim().toLowerCase().replace(/[\s-]+/g, '_')
  return normalized === 'aggregated_option_snapshot' || source === optionSnapshotSource ? null : source
}

function timestampValue(value: string | null | undefined) {
  if (!value) return 0
  const timestamp = new Date(value).getTime()
  return Number.isFinite(timestamp) ? timestamp : 0
}

function formatIv(localeTag: string, value: number | null | undefined) {
  if (value == null || !Number.isFinite(value)) return '--'
  return `${new Intl.NumberFormat(localeTag, { maximumFractionDigits: 2 }).format(value * 100)}%`
}

function formatPercent(localeTag: string, value: number | null | undefined, signed = true) {
  if (value == null || !Number.isFinite(value)) return '--'
  return `${new Intl.NumberFormat(localeTag, { maximumFractionDigits: 2, signDisplay: signed ? 'always' : 'auto' }).format(value)}%`
}

function klinePriceMove(data: KlineResponse | null, label: string, source: string) {
  const closes = (data?.data ?? []).map((candle) => candle.close).filter((value) => Number.isFinite(value) && value > 0)
  const latest = closes.at(-1)
  const dayBase = closes.at(-2)
  const weekBase = closes.at(-8)
  const change = (base: number | undefined) => latest != null && base != null && base > 0 ? (latest / base - 1) * 100 : null
  if (!latest) return null
  return { label, dayPct: change(dayBase), weekPct: change(weekBase), source, stale: data?.stale ?? true }
}

function shortText(value: string | null | undefined, fallback: string) {
  return value?.trim() || fallback
}

function isVerifiedTrumpSocialEvent(event: PublicBreakingNews | undefined) {
  return Boolean(
    event
    && event.socialAccountStatus === 'verified_official_account'
    && event.matchedFigures?.some((figure) => figure.key === 'donald_trump'),
  )
}

function narrativeHeatScore(focuses: MarketNarrativeTheme[]) {
  let weightedScore = 0
  let totalWeight = 0
  focuses.forEach((focus, index) => {
    const focusWeight = Math.max(0.5, 1 - index * 0.12)
    if (focus.heatScore != null && Number.isFinite(focus.heatScore)) {
      weightedScore += clamp(focus.heatScore, 1, 100) * focusWeight
      totalWeight += focusWeight
    }
    if (focus.whaleScore != null && Number.isFinite(focus.whaleScore)) {
      const whaleWeight = focusWeight * clamp(focus.whaleConfidence ?? 0, 0, 1) * 0.35
      weightedScore += clamp(focus.whaleScore, 1, 100) * whaleWeight
      totalWeight += whaleWeight
    }
  })
  return totalWeight > 0 ? Math.round(clamp(weightedScore / totalWeight, 1, 100)) : null
}

function radarIntensityScore(rows: PublicSignalRadar[]) {
  const scores = rows
    .map((row) => row.heatScore)
    .filter((score): score is number => score != null && Number.isFinite(score))
    .map((score) => clamp(score, 1, 100))
  if (!scores.length) return null
  const mean = scores.reduce((total, score) => total + score, 0) / scores.length
  return Math.round(clamp(mean * 0.7 + Math.max(...scores) * 0.3, 1, 100))
}

function EvidenceMetric({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="min-w-0">
      <span className="block truncate text-[10px] uppercase tracking-[0.08em] text-white/35" title={label}>{label}</span>
      <span className="mt-1 block truncate font-mono text-sm tabular-nums text-white/80" title={value}>{value}</span>
      {detail ? <span className="mt-0.5 block truncate text-[10px] text-white/35" title={detail}>{detail}</span> : null}
    </div>
  )
}

function EvidenceRatio({ label, leftLabel, left, rightLabel, right, localeTag }: { label: string; leftLabel: string; left: number | null; rightLabel: string; right: number | null; localeTag: string }) {
  const total = (left ?? 0) + (right ?? 0)
  const leftWidth = total > 0 && left != null ? clamp(left / total * 100, 0, 100) : 0
  const hasData = left != null && right != null && total > 0
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-3 text-[10px] uppercase tracking-[0.08em] text-white/35">
        <span className="truncate" title={label}>{label}</span>
        <span className="shrink-0 font-mono normal-case tabular-nums text-white/55">{hasData ? `${formatPercent(localeTag, left, false)} / ${formatPercent(localeTag, right, false)}` : '--'}</span>
      </div>
      <div className="mt-2 flex h-2 w-full overflow-hidden bg-white/[0.08]" role="img" aria-label={hasData ? `${leftLabel} ${formatPercent(localeTag, left, false)}, ${rightLabel} ${formatPercent(localeTag, right, false)}` : label}>
        {hasData ? <span className="h-full bg-emerald-400/80 transition-[width] duration-500" style={{ width: `${leftWidth}%` }} /> : null}
        {hasData ? <span className="h-full flex-1 bg-rose-400/70" /> : null}
      </div>
      <div className="mt-1 flex justify-between gap-2 text-[10px] text-white/35"><span className="truncate">{leftLabel}</span><span className="truncate text-right">{rightLabel}</span></div>
    </div>
  )
}

function NarrativeEvidencePanel({ focus, copy, localeTag }: { focus: MarketNarrativeTheme; copy: Record<string, string>; localeTag: string }) {
  const evidence = focus.evidence
  const isAttention = focus.id === 'attention-shift'
  const isVolatility = focus.id === 'volatility-repricing'
  const isWhale = focus.id === 'large-holder-pressure'
  const isOptions = !isAttention && !isWhale
  const exposure = evidence.directionalExposurePct
  const signalStrength = exposure == null
    ? copy.noData
    : exposure >= 15
      ? copy.strongBullish
      : exposure >= 5
        ? copy.mildBullish
        : exposure <= -15
          ? copy.strongBearish
          : exposure <= -5
            ? copy.mildBearish
            : copy.neutral
  const terms = focus.searchMatches.slice(0, 3)
  if (isWhale) {
    return (
      <div className="mt-3 space-y-2 overflow-hidden border-t border-emerald-300/10 pt-3 text-[11px]">
        <EvidenceRatio label={copy.whaleFlowSplit} leftLabel={copy.inflowProxy} left={evidence.whaleInflowShare} rightLabel={copy.outflowProxy} right={evidence.whaleOutflowShare} localeTag={localeTag} />
        <div className="grid grid-cols-2 gap-3">
          <EvidenceMetric label={copy.inflowProxy} value={formatNumber(localeTag, evidence.whaleInflowUsd)} />
          <EvidenceMetric label={copy.outflowProxy} value={formatNumber(localeTag, evidence.whaleOutflowUsd)} />
          <EvidenceMetric label={copy.netBalanceChange} value={formatNumber(localeTag, evidence.whaleNetBalanceChangeUsd)} />
          <EvidenceMetric label={copy.whaleConfidence} value={focus.whaleConfidence == null ? '--' : formatPercent(localeTag, focus.whaleConfidence * 100, false)} />
          <EvidenceMetric label={copy.whaleFlow} value={focus.whaleScore == null ? '--' : `${Math.round(focus.whaleScore)}`} />
        </div>
      </div>
    )
  }
  if (isAttention) {
    return (
      <div className="mt-3 space-y-2 overflow-hidden border-t border-emerald-300/10 pt-3 text-[11px]">
        <div className="grid grid-cols-2 gap-3">
          <EvidenceMetric label={copy.searchProvider} value={evidence.searchSource ?? copy.noData} detail={evidence.searchRegions.length ? `${copy.regions}: ${evidence.searchRegions.join(', ')}` : undefined} />
          <EvidenceMetric label={copy.headlineDensity} value={evidence.headlineCount ? `${evidence.headlineCount}` : '--'} detail={copy.currentWindow} />
          <EvidenceMetric label={copy.trackedThemes} value={evidence.searchCount ? `${evidence.searchCount}` : '--'} detail={copy.searchRankBasis} />
          <EvidenceMetric label={copy.liquidityProxy} value={evidence.liquidityProxyPct == null ? '--' : formatPercent(localeTag, evidence.liquidityProxyPct, false)} />
        </div>
        {terms.length ? <div className="flex flex-wrap gap-1.5 text-[10px] text-emerald-100/65">{terms.map((term) => <span key={`${term.rank}-${term.term}`} className="border border-emerald-300/15 px-2 py-1">#{term.rank} {term.term}{term.traffic ? ` · ${term.traffic}` : ''}</span>)}</div> : <p className="text-[10px] text-white/35">{copy.searchNotLinked}</p>}
      </div>
    )
  }
  if (isOptions) {
    return (
      <div className="mt-3 space-y-2 overflow-hidden border-t border-emerald-300/10 pt-3 text-[11px]">
        <EvidenceRatio label={isVolatility ? copy.optionActivityMix : copy.optionsPositioning} leftLabel={copy.callSide} left={isVolatility ? evidence.callVolumeShare : evidence.callOiShare} rightLabel={copy.putSide} right={isVolatility ? evidence.putVolumeShare : evidence.putOiShare} localeTag={localeTag} />
        <div className="grid grid-cols-2 gap-3">
          <EvidenceMetric label={copy.directionalExposure} value={formatPercent(localeTag, evidence.directionalExposurePct)} detail={copy.deltaWeightedOi} />
          <EvidenceMetric label={copy.signalStrength} value={signalStrength} />
          <EvidenceMetric label={copy.atmIv} value={formatIv(localeTag, evidence.atmIv)} />
          <EvidenceMetric label={copy.impliedMove} value={formatPercent(localeTag, evidence.impliedMove7dPct, false)} />
          <EvidenceMetric label={copy.optionsTurnover} value={formatPercent(localeTag, evidence.optionsTurnoverPct, false)} />
          <div className="col-span-2 grid grid-cols-2 gap-3">
            {evidence.priceMoves.length ? evidence.priceMoves.slice(0, 4).map((move) => (
              <EvidenceMetric key={move.label} label={`${move.label} · ${copy.priceMove}`} value={`${copy.oneDay} ${formatPercent(localeTag, move.dayPct)} · ${copy.oneWeek} ${formatPercent(localeTag, move.weekPct)}`} />
            )) : <EvidenceMetric label={copy.priceMove} value={formatPercent(localeTag, evidence.priceChangePct)} />}
          </div>
          <EvidenceMetric label={copy.referencePrice} value={formatNumber(localeTag, evidence.referencePrice, 2)} />
        </div>
      </div>
    )
  }
  return null
}

function directionTone(direction: NarrativeDirection) {
  if (direction === 'bullish') return 'text-emerald-300'
  if (direction === 'bearish') return 'text-rose-300'
  return 'text-amber-200'
}

function temperatureSegmentColor(index: number) {
  if (index < 4) return 'bg-emerald-400'
  if (index < 8) return 'bg-cyan-400'
  if (index < 12) return 'bg-yellow-300'
  if (index < 16) return 'bg-orange-400'
  return 'bg-rose-400'
}

function TemperatureRail({
  score,
  label,
  unavailableLabel,
  emphasis = false,
}: {
  score: number | null
  label: string
  unavailableLabel: string
  emphasis?: boolean
}) {
  const normalized = score == null ? null : Math.round(clamp(score, 1, 100))
  const activeSegments = normalized == null ? 0 : Math.max(1, Math.ceil(normalized / 5))
  return (
    <div className="min-w-0">
      <div className="flex min-h-10 items-end justify-between gap-4">
        <span className="text-xs text-white/50">{label}</span>
        <span className={`shrink-0 font-mono font-semibold tabular-nums text-white ${emphasis ? 'text-4xl leading-none' : 'text-xl leading-none'}`}>
          {normalized ?? '--'}<span className="ml-1 text-[10px] font-normal text-white/35">/100</span>
        </span>
      </div>
      <div
        className="relative mt-3 h-3"
        role="meter"
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={100}
        aria-valuenow={normalized ?? undefined}
        aria-valuetext={normalized == null ? unavailableLabel : `${normalized} / 100`}
      >
        <div className="grid h-full gap-1" style={{ gridTemplateColumns: 'repeat(20, minmax(0, 1fr))' }} aria-hidden="true">
          {Array.from({ length: 20 }, (_, index) => {
            const active = index < activeSegments
            const leading = active && index === activeSegments - 1
            return (
              <span
                key={index}
                className={`h-full min-w-0 transition-colors duration-500 ${active ? temperatureSegmentColor(index) : 'bg-white/[0.08]'} ${leading ? 'motion-safe:animate-pulse shadow-[0_0_10px_rgba(255,255,255,0.42)]' : ''}`}
              />
            )
          })}
        </div>
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[9px] text-white/25" aria-hidden="true">
        <span>1</span><span>50</span><span>100</span>
      </div>
    </div>
  )
}

function MarketTemperature({ market, title, copy, localeTag }: { market: MarketState; title: string; copy: Record<string, string>; localeTag: string }) {
  const status = market.score == null ? copy.noData : copy[market.regime ?? 'quiet']
  const direction = market.direction ? copy[market.direction] : copy.noData
  const quality = market.score == null
    ? copy.noData
    : market.stale
      ? copy.delayed
      : copy.live
  const optionBreadth = market.optionBreadth
  const benchmarkName = (symbol: 'QQQ' | 'SPY' | 'DIA') => copy[`${symbol.toLowerCase()}Proxy`]
  return (
    <article className="border border-[#2e7d32]/35 bg-[#0e1a12] p-5 md:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-200/55">{title}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <p className="text-lg font-semibold text-white">{status}</p>
            <span className="border border-emerald-300/20 px-2 py-1 text-[10px] uppercase tracking-[0.14em] text-emerald-100/55">{quality}</span>
          </div>
        </div>
        <Thermometer className="text-amber-300" size={20} aria-hidden="true" />
      </div>
      <div className="mt-6">
        <TemperatureRail score={market.score} label={copy.score} unavailableLabel={copy.noData} emphasis />
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-emerald-300/15 pt-4 text-xs">
        <div>
          <div className="text-white/40">{market.benchmarkCoverage ? copy.marketDirection : copy.flow}</div>
          <div className="mt-1 font-medium text-white">{direction}</div>
        </div>
        <div>
          <div className="text-white/40">{copy.observed}</div>
          <div className="mt-1 font-mono text-white/70">{formatTime(localeTag, market.asOf)}</div>
        </div>
      </div>
      {market.benchmarkCoverage ? (
        <>
          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-emerald-300/15 pt-4 text-xs sm:grid-cols-4">
            <div><span className="block text-white/40">{copy.indexMomentum}</span><span className="mt-1 block font-mono text-white/75">{formatPercent(localeTag, market.benchmarkSummary?.averageWeekChangePct)}</span></div>
            <div><span className="block text-white/40">{copy.dayMove}</span><span className="mt-1 block font-mono text-white/75">{formatPercent(localeTag, market.benchmarkSummary?.averageDayChangePct)}</span></div>
            <div><span className="block text-white/40">{copy.monthMove}</span><span className="mt-1 block font-mono text-white/75">{formatPercent(localeTag, market.benchmarkSummary?.averageMonthChangePct)}</span></div>
            <div><span className="block text-white/40">{copy.realizedVolatility}</span><span className="mt-1 block font-mono text-white/75">{formatPercent(localeTag, market.benchmarkSummary?.averageRealizedVolatility, false)}</span></div>
          </div>
          <div className="mt-4 grid gap-px bg-emerald-300/10 sm:grid-cols-3">
            {(market.benchmarks ?? []).map((benchmark) => (
              <div key={benchmark.symbol} className="min-w-0 bg-[#0e1a12] px-3 py-3">
                <div className="flex items-baseline justify-between gap-2"><span className="font-mono text-sm font-semibold text-white">{benchmark.symbol}</span><span className="font-mono text-[10px] text-white/45">{formatPercent(localeTag, benchmark.dayChangePct)}</span></div>
                <div className="mt-1 truncate text-[10px] text-emerald-100/45" title={benchmarkName(benchmark.symbol)}>{benchmarkName(benchmark.symbol)}</div>
              </div>
            ))}
          </div>
          <div className="mt-5 border-t border-emerald-300/15 pt-4">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[10px] uppercase text-white/40">
              <span>{copy.auxiliaryOptionBreadth}</span>
              <span className="font-mono">{copy.coverage} {optionBreadth?.coverage.available ?? 0}/{optionBreadth?.coverage.requested ?? 3}</span>
            </div>
            <TemperatureRail score={optionBreadth?.summary?.stateScore ?? null} label={copy.optionBreadthScore} unavailableLabel={copy.noData} />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/45">
              <span className="font-mono">{optionBreadth?.coverage.symbols.join(' / ') || copy.noData}</span>
              <span>{optionBreadth?.summary ? copy[optionBreadth.summary.direction] : copy.noData}</span>
            </div>
          </div>
        </>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-white/60 sm:grid-cols-4">
          <span>{copy.oi}: {formatNumber(localeTag, market.summary?.totalOpenInterest)}</span>
          <span>{copy.volume}: {formatNumber(localeTag, market.summary?.totalVolume24h)}</span>
          <span>{copy.iv}: {formatIv(localeTag, market.summary?.atmIv)}</span>
          <span>{copy.macroStatus}: {market.macroScore == null ? copy.noData : market.macroScore}</span>
        </div>
      )}
    </article>
  )
}

function NarrativeFocusList({ focuses, hotspots, copy, localeTag, searchAvailable }: { focuses: MarketNarrativeTheme[]; hotspots: MarketNarrativeHotspot[]; copy: Record<string, string>; localeTag: string; searchAvailable: boolean }) {
  const whale = focuses.find((focus) => focus.id === 'large-holder-pressure')
  const remaining = focuses.filter((focus) => focus.id !== whale?.id)
  const orderedFocuses = (whale ? [...remaining.slice(0, 3), whale, ...remaining.slice(3)] : focuses)
    .sort((a, b) => new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime())
    .slice(0, 6)
  const orderedHotspots = [...hotspots]
    .sort((a, b) => new Date(b.observedAt).getTime() - new Date(a.observedAt).getTime())
    .slice(0, 6)
  return (
    <div className="mt-6">
      <div className="mb-3 flex items-center justify-between gap-3 border-y border-amber-300/15 py-3">
        <div className="flex min-w-0 items-center gap-3"><span className="h-1.5 w-1.5 shrink-0 bg-amber-300" aria-hidden="true" /><h3 className="truncate text-sm font-semibold text-white">{copy.hotspots}</h3><span className="truncate text-xs text-white/45">{copy.hotspotsSubtitle}</span></div>
        <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-emerald-200/45">{copy.rotation24h}</span>
      </div>
      <div className="grid items-start gap-3 lg:grid-cols-6">
      <div className="h-[900px] overflow-y-auto pr-1 [scrollbar-color:rgba(110,231,183,.25)_transparent] lg:col-span-4">
      <div className="grid items-stretch gap-3 sm:grid-cols-2">
      {orderedFocuses.length ? orderedFocuses.map((focus) => {
        const marketLabel = focus.market === 'us_equity' ? copy.equityShort : focus.market === 'crypto' ? copy.cryptoShort : copy.crossAsset
        const content = (
          <article className="flex h-[430px] min-h-[430px] min-w-0 flex-col overflow-hidden border border-emerald-200/10 bg-[#0b1310] p-4 transition-colors hover:border-emerald-200/20 hover:bg-[#0e1813] sm:p-5">
            <div className="flex min-w-0 items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-[9px] uppercase leading-4 tracking-[0.1em] text-emerald-200/55 sm:text-[10px] sm:tracking-[0.14em]">
                  <span className="shrink-0">{marketLabel}</span><span aria-hidden="true">·</span><span className="min-w-0 max-w-full truncate">{focus.industry}</span>
                </div>
                <h3 className="mt-2 max-w-full truncate text-lg font-semibold leading-tight tracking-tight text-white sm:text-xl">{focus.underlying}</h3>
              </div>
              <span className={`shrink-0 text-xs font-semibold ${directionTone(focus.direction)}`}>{copy[focus.direction]}</span>
            </div>
            <p className="mt-3 line-clamp-2 h-10 max-w-full overflow-hidden break-words text-[13px] leading-5 text-white/78 sm:h-12 sm:text-sm sm:leading-6">{focus.title}</p>
            <NarrativeEvidencePanel focus={focus} copy={copy} localeTag={localeTag} />
            {(focus.openInterest != null || focus.volume != null || focus.whaleScore != null) && (
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[11px] text-white/48" title={focus.heatBasis ?? undefined}>
                {focus.openInterest != null && focus.openInterest > 0 ? <span>{copy.oi} {formatNumber(localeTag, focus.openInterest)}</span> : null}
                {focus.volume != null && focus.volume > 0 ? <span>{copy.volume} {formatNumber(localeTag, focus.volume)}</span> : null}
                {focus.whaleScore != null ? <span>{copy.whaleFlow} {Math.round(focus.whaleScore)}</span> : null}
              </div>
            )}
            <div className="mt-auto grid grid-cols-2 gap-3 border-t border-emerald-300/10 pt-4 text-xs">
              <div><span className="block text-white/35">{copy.heat}</span><span className="mt-1 block font-mono text-amber-200">{focus.heatScore == null ? '--' : focus.heatScore}</span></div>
              <div><span className="block text-white/35">{copy.observed}</span><span className="mt-1 block font-mono text-white/60">{formatTime(localeTag, focus.observedAt)}</span></div>
            </div>
            <div className="mt-3 flex min-h-7 min-w-0 flex-wrap items-center gap-1.5 overflow-hidden text-[10px] leading-4 sm:text-[11px]">
              {focus.sources.slice(0, 3).map((source) => <span key={source} className="max-w-full truncate border border-emerald-300/15 px-1.5 py-0.5 text-emerald-100/60">{source}</span>)}
              <span className="inline-flex min-w-0 max-w-full items-center gap-1 truncate text-white/40"><Search size={11} className="shrink-0" aria-hidden="true" />{searchAvailable && focus.searchMatches.length ? `${copy.searchHeat} · ${focus.searchMatches.map((item) => `#${item.rank} ${item.term}${item.traffic ? ` (${item.traffic})` : ''}`).join(', ')}` : searchAvailable ? copy.searchNotLinked : copy.searchUnavailable}</span>
            </div>
          </article>
        )
        return focus.href ? <a className="block h-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-amber-300" key={focus.id} href={focus.href} target="_blank" rel="noreferrer">{content}</a> : <div className="h-full" key={focus.id}>{content}</div>
      }) : <p className="border-y border-emerald-300/15 px-4 py-8 text-sm text-white/45">{copy.noNarrative}</p>}
      </div>
      </div>
      <div className="h-[900px] overflow-y-auto pr-1 [scrollbar-color:rgba(251,191,36,.25)_transparent] lg:col-span-2">
        <div className="grid h-full min-h-0 grid-cols-2 gap-3">
          {orderedHotspots.length ? orderedHotspots.map((hotspot) => {
            return hotspot
              ? <NarrativeHotspotCard key={hotspot.id} hotspot={hotspot} copy={copy} localeTag={localeTag} />
              : null
          }) : <article className="col-span-2 flex min-h-[180px] items-center border border-amber-200/10 bg-[#11150f] p-4 text-xs text-white/35">{copy.hotspotEmpty}</article>}
        </div>
      </div>
      </div>
    </div>
  )
}

function NarrativeHotspotCard({ hotspot, copy, localeTag }: { hotspot: MarketNarrativeHotspot; copy: Record<string, string>; localeTag: string }) {
  return (
    <article className="flex h-full min-h-0 min-w-0 flex-col border border-amber-200/10 bg-[#11150f] p-4 transition-colors hover:border-amber-200/20">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-[0.14em] text-amber-200/60">{copy.hotspotMarket}: {hotspot.market === 'crypto' ? copy.cryptoShort : hotspot.market === 'us_equity' ? copy.equityShort : copy.crossAsset}</div>
                <h4 className="mt-3 line-clamp-2 text-lg font-semibold leading-6 text-white">{hotspot.label}</h4>
              </div>
              <span className={`shrink-0 text-xs font-semibold ${directionTone(hotspot.direction)}`}>{copy[hotspot.direction]}</span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4 border-t border-emerald-300/10 pt-4">
              <EvidenceMetric label={copy.hotspotScore} value={`${hotspot.heatScore}`} />
              <EvidenceMetric label={copy.narrativeHeat} value={`${hotspot.impactScore}`} />
              <EvidenceMetric label={copy.hotspotSearch} value={hotspot.searchRank == null ? '--' : `#${hotspot.searchRank}`} detail={hotspot.traffic ?? undefined} />
              <EvidenceMetric label={copy.hotspotHeadlines} value={`${hotspot.headlineCount}`} />
              <EvidenceMetric label={copy.hotspotSignals} value={`${hotspot.signalCount}`} />
              <EvidenceMetric label={copy.hotspotOptions} value={formatNumber(localeTag, hotspot.optionVolume)} />
              <EvidenceMetric label={copy.underlying} value={hotspot.relatedUnderlyings.join(' / ') || '--'} />
            </div>
            <div className="mt-auto flex items-center justify-between gap-3 border-t border-emerald-300/10 pt-4 text-[10px] text-white/40">
              <span className="truncate">{copy.hotspotReason}: {hotspot.searchRank == null ? '--' : `#${hotspot.searchRank}`} · {hotspot.traffic ?? '--'} · {hotspot.headlineCount} {copy.hotspotHeadlines} · {hotspot.signalCount} {copy.hotspotSignals}</span>
              <span className="shrink-0 font-mono">{hotspot.source}</span>
            </div>
          </article>
  )
}

export default function MarketDesk() {
  const { t, localeTag } = useI18n()
  const copy = useMemo(() => ({
    ...Object.fromEntries([
      'eyebrow', 'title', 'subtitle', 'observed', 'marketState', 'crypto', 'usEquity', 'cryptoShort', 'equityShort', 'macroShort', 'score', 'flow', 'noData',
      'callHeavy', 'putHeavy', 'twoSided', 'quiet', 'balanced', 'active', 'stressed', 'oi', 'volume', 'iv', 'narrative', 'narrativeSubtitle',
      'time', 'market', 'industry', 'underlying', 'direction', 'heat', 'source', 'event', 'bullish', 'bearish', 'neutral', 'noNarrative',
      'news', 'breaking', 'empty', 'unavailable', 'breakingClear', 'breakingLive', 'breakingUnavailable', 'radar', 'radarSubtitle', 'radarEmpty',
      'viewResearch', 'viewMarkets', 'sos', 'sosClear', 'sosActive', 'sosUnavailable', 'snapshot', 'live', 'delayed', 'research', 'usEquityMarket',
      'macroResearch', 'marketResearch', 'searchHeat', 'searchNotLinked', 'searchUnavailable', 'narrativeSources', 'equityNarrativeTitle',
      'whaleFlow', 'narrativeHeat', 'radarIntensity', 'equityBreadth', 'cryptoNarrativeTitle', 'benchmarkProxies', 'coverage',
      'indexMomentum', 'riskOn', 'riskOff', 'mixed', 'dayMove', 'monthMove', 'realizedVolatility', 'auxiliaryOptionBreadth',
      'optionBreadthScore', 'qqqProxy', 'spyProxy', 'diaProxy', 'equityBreadthNarrativeTitle', 'marketDirection', 'compositeEvidence',
      'crossAsset', 'riskAppetiteTheme', 'riskAppetiteDetail', 'defensiveTheme', 'defensiveDetail', 'twoWayTheme', 'twoWayDetail',
      'rotationTheme', 'rotationDetail', 'volatilityTheme', 'volatilityDetail', 'catalystTheme', 'catalystDetail',
      'attentionTheme', 'attentionDetail', 'whaleTheme', 'whaleDetail', 'optionsStructureEvidence', 'benchmarkEvidence',
      'signalEvidence', 'macroEvidence', 'breakingEvidence', 'searchEvidence', 'whaleEvidence', 'optionsActivity',
      'optionSnapshotSource', 'callActivityTitle', 'putActivityTitle',
      'hotspots', 'hotspotsSubtitle', 'rotation24h', 'hotspotReason', 'hotspotMarket', 'hotspotScore', 'hotspotSearch', 'hotspotHeadlines', 'hotspotSignals', 'hotspotOptions', 'hotspotEmpty',
      'priceMove', 'referencePrice', 'oneDay', 'oneWeek', 'impliedMove', 'cryptoPriceSource', 'equityPriceSource', 'volumeRatioSource', 'optionsPositioning', 'optionActivityMix', 'callSide', 'putSide', 'directionalExposure', 'deltaWeightedOi', 'signalStrength', 'strongBullish', 'mildBullish', 'strongBearish', 'mildBearish', 'optionsTurnover', 'volumeToOi', 'currentSnapshot',
      'searchProvider', 'regions', 'headlineDensity', 'currentWindow', 'trackedThemes', 'searchRankBasis', 'liquidityProxy', 'proxyValue',
      'whaleFlowSplit', 'inflowProxy', 'outflowProxy', 'netBalanceChange', 'whaleConfidence',
    ].map((key) => [key, t(`home.marketDesk.${key}`)])),
  } as Record<string, string> & MarketNarrativeCopy), [t])
  const cryptoSnapshot = useAggregatedOptionSnapshot({ underlying: 'BTC', type: 'all', expiry: 'all', sortBy: 'oi', hideStale: false, limit: 1000 })
  const ethSnapshot = useAggregatedOptionSnapshot({ underlying: 'ETH', type: 'all', expiry: 'all', sortBy: 'oi', hideStale: false, limit: 1000 })
  const [priceHistoryReady, setPriceHistoryReady] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setPriceHistoryReady(true), 0)
    return () => window.clearTimeout(timer)
  }, [])
  const btcKline = usePublicKline('BTC', '1d', 120, 'okx', priceHistoryReady)
  const ethKline = usePublicKline('ETH', '1d', 120, 'okx', priceHistoryReady)
  const [news, setNews] = useState<PublicNewsArticle[]>([])
  const [breaking, setBreaking] = useState<PublicBreakingNews[]>([])
  const [signalRadar, setSignalRadar] = useState<PublicSignalRadar[]>([])
  const [searchTrends, setSearchTrends] = useState<PublicSearchTrend[]>([])
  const [searchSource, setSearchSource] = useState<{ source: string | null; label: string | null }>({ source: null, label: null })
  const [searchTrendsUnavailable, setSearchTrendsUnavailable] = useState(false)
  const [whaleFlow, setWhaleFlow] = useState<WhalePublicResponse | null>(null)
  const [newsUnavailable, setNewsUnavailable] = useState(false)
  const [breakingUnavailable, setBreakingUnavailable] = useState(false)
  const [signalRadarUnavailable, setSignalRadarUnavailable] = useState(false)
  const [macro, setMacro] = useState<MacroState>(EMPTY_MACRO)
  const [equityMarket, setEquityMarket] = useState<EquityMarketSummaryResponse | null>(null)

  useEffect(() => {
    let cancelled = false
    let inFlight = false
    const load = () => {
      if (cancelled) return
      setBreaking((previous) => currentBreakingNews(previous))
      if (inFlight) return
      inFlight = true
      void Promise.all([
      getPublicNews(12).then((result) => {
        if (cancelled) return
        if (result.status === 'available') {
          setNews(Array.isArray(result.data) ? result.data : [])
          setNewsUnavailable(false)
        } else if (result.status === 'empty') {
          setNews([])
          setNewsUnavailable(false)
        } else {
          setNewsUnavailable(true)
        }
      }).catch(() => {
        if (!cancelled) setNewsUnavailable(true)
      }),
      getPublicBreakingNews().then((result) => {
        if (cancelled) return
        if (result.status === 'available') {
          setBreaking(Array.isArray(result.data) ? result.data : [])
          setBreakingUnavailable(false)
        } else if (result.status === 'clear') {
          setBreaking([])
          setBreakingUnavailable(false)
        } else {
          setBreaking([])
          setBreakingUnavailable(true)
        }
      }).catch(() => {
        if (!cancelled) {
          setBreaking([])
          setBreakingUnavailable(true)
        }
      }),
      getPublicSignalRadar().then((result) => {
        if (cancelled) return
        if (result.status === 'available') {
          setSignalRadar(Array.isArray(result.data) ? result.data : [])
          setSignalRadarUnavailable(false)
        } else if (result.status === 'empty') {
          setSignalRadar([])
          setSignalRadarUnavailable(false)
        } else {
          setSignalRadarUnavailable(true)
        }
      }).catch(() => {
        if (!cancelled) setSignalRadarUnavailable(true)
      }),
      retryMarketRequest(() => getPublicSearchTrends()).then((result) => {
        if (cancelled) return
        if (result.status === 'available') {
          setSearchTrends(Array.isArray(result.data) ? result.data : [])
          setSearchSource({ source: result.source ?? null, label: result.sourceLabel ?? null })
          setSearchTrendsUnavailable(false)
        } else if (result.status === 'empty') {
          setSearchTrends([])
          setSearchTrendsUnavailable(false)
        } else {
          setSearchTrendsUnavailable(true)
        }
      }).catch(() => {
        if (!cancelled) setSearchTrendsUnavailable(true)
      }),
      retryMarketRequest(() => getWhaleFlowRadar()).then((result) => {
        if (!cancelled) setWhaleFlow(result)
      }).catch(() => {
        // Keep the last successful evidence while the next refresh retries.
      }),
      getPublicMacroDashboard().then((result) => {
        if (cancelled) return
        const score = result.totalEvents > 0 && Number.isFinite(result.aggregate.macroTemperature)
          ? clamp(result.aggregate.macroTemperature, 0, 100)
          : null
        setMacro({
          score,
          stale: result.status === 'stale',
          unavailable: score == null,
        })
      }).catch(() => {
        // Keep the last successful macro score while the next refresh retries.
      }),
      retryMarketRequest(() => getEquityMarketSummary()).then((result) => {
        if (!cancelled) setEquityMarket(result)
      }).catch(() => {
        // Keep the last response while a transport failure retries.
      }),
      ]).finally(() => {
        inFlight = false
      })
    }
    load()
    const refreshTimer = window.setInterval(load, 60_000)
    return () => {
      cancelled = true
      window.clearInterval(refreshTimer)
    }
  }, [])

  const crypto = useMemo(() => deriveMarketState(cryptoSnapshot.data), [cryptoSnapshot.data])
  const eth = useMemo(() => deriveMarketState(ethSnapshot.data), [ethSnapshot.data])
  const cryptoComposite = useMemo(() => applyMacroRisk(combineCryptoStates(crypto, eth), macro), [crypto, eth, macro])
  const equity = useMemo(() => {
    const market = equityMarketToMarketState(equityMarket, copy.equityPriceSource)
    return { ...market, macroScore: macro.score, macroUnavailable: macro.unavailable }
  }, [copy.equityPriceSource, equityMarket, macro])
  const sortedBreaking = useMemo(
    () => currentBreakingNews(breaking),
    [breaking],
  )
  const sortedNews = useMemo(
    () => [...news].sort((left, right) => timestampValue(right.published_at ?? right.fetched_at) - timestampValue(left.published_at ?? left.fetched_at)),
    [news],
  )
  const priceMoves = useMemo(() => {
    const cryptoMoves = [
      klinePriceMove(btcKline.data, 'BTC', copy.cryptoPriceSource),
      klinePriceMove(ethKline.data, 'ETH', copy.cryptoPriceSource),
    ].filter((move): move is NonNullable<typeof move> => move != null)
    const equityMoves = equityMarket?.summary ? [{
      label: copy.equityShort,
      dayPct: equityMarket.summary.averageDayChangePct,
      weekPct: equityMarket.summary.averageWeekChangePct,
      source: copy.equityPriceSource,
      stale: equityMarket.delayed || equityMarket.status === 'partial',
    }] : []
    return [...cryptoMoves, ...equityMoves]
  }, [btcKline.data, copy.cryptoPriceSource, copy.equityPriceSource, equityMarket?.benchmarks, ethKline.data])
  const activeBreaking = sortedBreaking[0]
  const activeBreakingIsVerifiedTrumpSocial = isVerifiedTrumpSocialEvent(activeBreaking)
  const narrativeFocuses = useMemo(() => buildMarketNarrativeThemes({
    crypto: cryptoComposite,
    equity,
    macroScore: macro.score,
    signals: signalRadar,
    breaking: sortedBreaking,
    news: sortedNews,
    trends: searchTrends,
    whaleFlow,
    optionSnapshots: [cryptoSnapshot.data, ethSnapshot.data],
    searchSource: searchSource.source,
    searchSourceLabel: searchSource.label,
    liquidityProxy: {
      value: equityMarket?.benchmarks.length
        ? equityMarket.benchmarks.reduce((total, benchmark) => total + benchmark.volumeRatio, 0) / equityMarket.benchmarks.length * 100
        : null,
      source: equityMarket?.benchmarks.length ? copy.volumeRatioSource : null,
    },
    priceMoves,
    copy,
  }), [copy, cryptoComposite, equity, equityMarket, ethSnapshot.data, cryptoSnapshot.data, macro.score, priceMoves, searchSource, searchTrends, signalRadar, sortedBreaking, sortedNews, whaleFlow])
  const narrativeHotspots = useMemo(() => buildMarketNarrativeHotspots({
    signals: signalRadar,
    breaking: sortedBreaking,
    news: sortedNews,
    trends: searchTrends,
    copy,
  }), [copy, searchTrends, signalRadar, sortedBreaking, sortedNews])
  const radarRows = useMemo(() => {
    const derived = buildOptionActivityRadar([cryptoSnapshot.data, ethSnapshot.data], copy)
    return mergeActivityRadar(signalRadar, derived)
  }, [copy, cryptoSnapshot.data, ethSnapshot.data, signalRadar])
  const narrativeHeat = useMemo(() => narrativeHeatScore(narrativeFocuses), [narrativeFocuses])
  const radarIntensity = useMemo(() => radarIntensityScore(radarRows), [radarRows])
  const equityBenchmarkLabel = equityMarket?.coverage
    ? `${copy.usEquityMarket} · QQQ / SPY / DIA · ${copy.coverage} ${equityMarket.coverage.available}/${equityMarket.coverage.requested}`
    : `${copy.usEquityMarket} · QQQ / SPY / DIA`

  return (
    <>
      <section className="border-b border-emerald-300/15 bg-[#07110b] pt-32 pb-12 md:pt-44 md:pb-16">
        <div className="container-main w-full min-w-0">
          <div className="w-full min-w-0 max-w-4xl">
            <div className="w-full min-w-0">
              <div className="flex items-center gap-4 text-3xl font-semibold tracking-[0.08em] text-emerald-300 drop-shadow-[0_0_18px_rgba(74,222,128,0.18)] md:text-5xl">
                <span className="h-px w-10 shrink-0 bg-amber-300/80 md:w-14" aria-hidden="true" />
                {copy.eyebrow}
              </div>
              <h1 className="mt-5 ml-[11.5rem] text-2xl font-medium leading-tight text-white/90 md:ml-[17rem] md:text-4xl">{copy.title}</h1>
            </div>
          </div>
        </div>
      </section>

      <section className="container-main w-full min-w-0 py-8 md:py-10">
        <div className="min-w-0 border-y border-emerald-300/25 bg-[#0d1911]">
          <div className="flex min-w-0 flex-col gap-3 border-b border-emerald-300/15 px-5 py-5 md:flex-row md:items-end md:justify-between md:px-7">
            <div>
              <div className="flex items-center gap-3">
                <Zap size={18} className="text-amber-300" aria-hidden="true" />
                <h2 className="text-xl font-semibold text-white md:text-2xl">{copy.narrative}</h2>
              </div>
              <p className="mt-2 text-sm text-white/48">{copy.narrativeSubtitle}</p>
            </div>
            <span className="hidden max-w-full min-w-0 break-words text-left font-mono text-[10px] uppercase leading-5 tracking-[0.18em] text-emerald-200/45 sm:block">{copy.narrativeSources}</span>
          </div>
          <div className="px-5 pb-6 md:px-7 md:pb-7">
            <div className="border-b border-emerald-300/10 py-5">
              <TemperatureRail score={narrativeHeat} label={copy.narrativeHeat} unavailableLabel={copy.noData} />
            </div>
            <NarrativeFocusList focuses={narrativeFocuses} hotspots={narrativeHotspots} copy={copy} localeTag={localeTag} searchAvailable={!searchTrendsUnavailable} />
          </div>
        </div>
      </section>

      <section className="container-main w-full min-w-0 pb-9 md:pb-12">
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.7fr)]">
          <div className="min-w-0 border border-emerald-300/20 bg-[#0d1911] p-5 md:p-7">
            <div className="flex items-center justify-between gap-4 border-b border-emerald-300/15 pb-5">
              <div className="flex items-center gap-3">
                <Newspaper size={18} className="text-amber-300" aria-hidden="true" />
                <h2 className="text-xl font-semibold text-white">{copy.news}</h2>
              </div>
            </div>
            <div className="divide-y divide-emerald-300/10">
              {sortedNews.slice(0, 5).length ? sortedNews.slice(0, 5).map((item, index) => (
                <a key={`${item.url ?? item.title}-${index}`} href={item.url ?? '#'} target={item.url ? '_blank' : undefined} rel={item.url ? 'noreferrer' : undefined} className="group flex gap-4 py-4 first:pt-5 last:pb-1">
                  <span className="w-20 shrink-0 pt-1 font-mono text-[10px] uppercase text-emerald-200/45">{item.source}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm leading-6 text-white/80 transition-colors group-hover:text-amber-200">{shortText(item.title, copy.empty)}</span>
                    <span className="mt-1 block font-mono text-[10px] text-white/35">{formatTime(localeTag, item.published_at ?? item.fetched_at)}</span>
                  </span>
                  <ArrowUpRight size={16} className="mt-1 shrink-0 text-white/30 transition-colors group-hover:text-amber-300" aria-hidden="true" />
                </a>
              )) : <p className="py-8 text-sm text-white/45">{newsUnavailable ? copy.unavailable : copy.empty}</p>}
            </div>
          </div>

          <div className="border border-red-300/25 bg-[#1a1111] p-5 md:p-7">
            <div className="flex items-center gap-3 border-b border-red-300/15 pb-5">
              <Radio size={18} className="text-red-300" aria-hidden="true" />
              <h2 className="text-xl font-semibold text-white">{copy.sos}</h2>
            </div>
            {activeBreaking ? (
              <div>
                <a
                  href={activeBreaking.sourceUrl ?? '#'}
                  target={activeBreaking.sourceUrl ? '_blank' : undefined}
                  rel="noreferrer"
                  className={`mt-5 block pl-4 ${activeBreakingIsVerifiedTrumpSocial ? 'border-l-4 border-amber-300 bg-amber-300/[0.08]' : 'border-l-2 border-red-400'}`}
                >
                <p className={`text-xs uppercase tracking-[0.16em] ${activeBreakingIsVerifiedTrumpSocial ? 'text-amber-300' : 'text-red-300'}`}>{copy.breaking}</p>
                <p className={`mt-3 text-sm leading-6 ${activeBreakingIsVerifiedTrumpSocial ? 'text-amber-100' : 'text-white'}`}>{activeBreaking.title}</p>
                <p className={`mt-4 text-xs ${activeBreakingIsVerifiedTrumpSocial ? 'text-amber-200/70' : 'text-white/55'}`}>{copy.source}: {activeBreaking.source} · {formatTime(localeTag, activeBreaking.observedAt)}</p>
                </a>
              </div>
            ) : <p className="mt-5 text-sm leading-7 text-white/55">{breakingUnavailable ? copy.breakingUnavailable : copy.sosClear}</p>}
          </div>
        </div>
      </section>

      <section className="border-y border-emerald-300/15 bg-[#0a140d] py-10 md:py-14">
        <div className="container-main w-full min-w-0">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex items-center gap-3">
                <Thermometer size={18} className="text-amber-300" aria-hidden="true" />
                <h2 className="text-2xl font-semibold text-white md:text-3xl">{copy.marketState}</h2>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-emerald-100/45"><ShieldAlert size={15} /> {copy.compositeEvidence}</div>
          </div>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <MarketTemperature market={cryptoComposite} title={`${copy.crypto} · BTC + ETH`} copy={copy} localeTag={localeTag} />
            <MarketTemperature market={equity} title={equityBenchmarkLabel} copy={copy} localeTag={localeTag} />
          </div>
        </div>
      </section>

      <section className="container-main w-full min-w-0 py-10 md:py-14">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-300">{copy.radar}</p>
            <h2 className="mt-2 text-2xl font-semibold text-white md:text-3xl">{copy.radar}</h2>
            <p className="mt-2 text-sm text-white/50">{copy.radarSubtitle}</p>
          </div>
          <div className="relative w-full md:max-w-sm">
            <Activity size={16} className="absolute left-0 top-1 text-emerald-200/45" aria-hidden="true" />
            <div className="pl-7">
              <TemperatureRail score={radarIntensity} label={copy.radarIntensity} unavailableLabel={signalRadarUnavailable ? copy.unavailable : copy.radarEmpty} />
            </div>
          </div>
        </div>
        <div className="mt-6 max-h-[520px] overflow-auto border-y border-emerald-300/15">
          {radarRows.length ? (
            <div className="min-w-[980px] divide-y divide-emerald-300/10">
              <div className="sticky top-0 z-10 grid grid-cols-[165px_88px_minmax(105px,1fr)_78px_82px_58px_110px_125px_minmax(170px,1.8fr)] gap-4 bg-[#0d1911] px-4 py-3 text-[10px] uppercase tracking-[0.14em] text-emerald-200/45">
                <span>{copy.time}</span><span>{copy.market}</span><span>{copy.industry}</span><span>{copy.underlying}</span><span>{copy.direction}</span><span>{copy.heat}</span><span>{copy.volume}</span><span>{copy.oi}</span><span>{copy.source} · {copy.event}</span>
              </div>
              {radarRows.map((row, index) => {
                const source = publicRadarSource(row.source, copy.optionSnapshotSource)
                return <div key={`${row.underlying}-${row.observedAt}-${index}`} className="grid grid-cols-[165px_88px_minmax(105px,1fr)_78px_82px_58px_110px_125px_minmax(170px,1.8fr)] items-center gap-4 px-4 py-4 text-xs hover:bg-emerald-300/[0.04]">
                  <span className="font-mono text-white/45">{formatTime(localeTag, row.observedAt)}</span>
                  <span className="uppercase text-emerald-200/65">{row.market === 'us_equity' ? copy.equityShort : copy.cryptoShort}</span>
                  <span className="truncate text-white/60" title={row.industry}>{row.industry}</span>
                  <span className="font-mono font-semibold text-white">{row.underlying}</span>
                  <span className={`font-semibold ${directionTone(row.direction === 'bullish' || row.direction === 'bearish' ? row.direction : 'neutral')}`}>{copy[row.direction] ?? copy.neutral}</span>
                  <span className="font-mono text-amber-200">{row.heatScore == null ? '--' : row.heatScore}</span>
                  <span className="font-mono text-white/70">{formatNumber(localeTag, row.volume)}</span>
                  <span className="font-mono text-white/70">{formatNumber(localeTag, row.openInterest)}</span>
                  <span className="min-w-0">
                    {source ? <span className="block truncate text-white/75">{source}</span> : null}
                    <span className={`block truncate text-[11px] ${source ? 'mt-1 text-white/35' : 'text-white/70'}`} title={row.title}>{row.title}</span>
                  </span>
                </div>
              })}
            </div>
          ) : <p className="px-4 py-8 text-sm text-white/45">{signalRadarUnavailable ? copy.unavailable : copy.radarEmpty}</p>}
        </div>
        <div className="mt-10 flex flex-wrap gap-3 border-t border-emerald-300/15 pt-6">
          <Link href="/insights" className="inline-flex items-center gap-2 border border-emerald-300/30 px-4 py-3 text-sm font-medium text-white transition-colors hover:border-amber-300 hover:text-amber-200">{copy.viewResearch}<ExternalLink size={15} /></Link>
          <Link href="/markets/options" className="inline-flex items-center gap-2 border border-emerald-300/25 px-4 py-3 text-sm font-medium text-white transition-colors hover:border-amber-300 hover:text-amber-200">{copy.viewMarkets}<ExternalLink size={15} /></Link>
          <Link href="/insights/macro" className="inline-flex items-center gap-2 px-4 py-3 text-sm text-white/55 transition-colors hover:text-amber-200">{copy.macroResearch}<ArrowUpRight size={15} /></Link>
          <Link href="/insights/us-equity" className="inline-flex items-center gap-2 px-4 py-3 text-sm text-white/55 transition-colors hover:text-amber-200">{copy.marketResearch}<ArrowUpRight size={15} /></Link>
        </div>
      </section>
    </>
  )
}
