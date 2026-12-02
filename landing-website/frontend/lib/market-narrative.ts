import type {
  PublicBreakingNews,
  PublicNewsArticle,
  PublicSearchTrend,
  PublicSignalRadar,
} from './market-api'
import type { OptionsSnapshotResponse, WhalePublicResponse } from './types/market'

export type NarrativeDirection = 'bullish' | 'bearish' | 'neutral'

export interface NarrativeMarketState {
  score: number | null
  direction: 'callHeavy' | 'putHeavy' | 'twoSided' | 'riskOn' | 'riskOff' | 'mixed' | null
  asOf: string | null
  summary: OptionsSnapshotResponse['summary'] | null
  priceChangePct?: number | null
  priceChangeSource?: string | null
}

export interface MarketNarrativeCopy {
  crossAsset: string
  cryptoShort: string
  equityShort: string
  riskAppetiteTheme: string
  riskAppetiteDetail: string
  defensiveTheme: string
  defensiveDetail: string
  twoWayTheme: string
  twoWayDetail: string
  rotationTheme: string
  rotationDetail: string
  volatilityTheme: string
  volatilityDetail: string
  catalystTheme: string
  catalystDetail: string
  attentionTheme: string
  attentionDetail: string
  whaleTheme: string
  whaleDetail: string
  optionsStructureEvidence: string
  benchmarkEvidence: string
  signalEvidence: string
  macroEvidence: string
  breakingEvidence: string
  searchEvidence: string
  whaleEvidence: string
  optionsActivity: string
  optionSnapshotSource: string
  callActivityTitle: string
  putActivityTitle: string
}

export interface MarketNarrativeTheme {
  id: string
  market: 'cross_asset' | 'crypto' | 'us_equity'
  industry: string
  underlying: string
  direction: NarrativeDirection
  heatScore: number | null
  volume: number | null
  openInterest: number | null
  heatBasis: string | null
  whaleScore: number | null
  whaleConfidence: number | null
  title: string
  observedAt: string
  sources: string[]
  searchMatches: PublicSearchTrend[]
  evidence: MarketNarrativeEvidence
  href?: string | null
}

export interface MarketNarrativeHotspot {
  id: string
  label: string
  market: MarketNarrativeTheme['market']
  direction: NarrativeDirection
  heatScore: number
  impactScore: number
  observedAt: string
  source: string
  searchRank: number | null
  traffic: string | null
  headlineCount: number
  signalCount: number
  optionVolume: number | null
  relatedUnderlyings: string[]
}

export interface MarketNarrativeEvidence {
  priceMoves: Array<{ label: string; dayPct: number | null; weekPct: number | null; source: string; stale?: boolean }>
  priceChangePct: number | null
  priceChangeSource: string | null
  referencePrice: number | null
  callOiShare: number | null
  putOiShare: number | null
  callVolumeShare: number | null
  putVolumeShare: number | null
  directionalExposurePct: number | null
  optionsTurnoverPct: number | null
  atmIv: number | null
  impliedMove7dPct: number | null
  searchSource: string | null
  searchRegions: string[]
  searchCount: number
  headlineCount: number
  liquidityProxyPct: number | null
  liquidityProxySource: string | null
  whaleInflowShare: number | null
  whaleOutflowShare: number | null
  whaleInflowUsd: number | null
  whaleOutflowUsd: number | null
  whaleNetBalanceChangeUsd: number | null
  whaleEvidenceLimit: string | null
}

interface BuildNarrativeInput {
  crypto: NarrativeMarketState
  equity: NarrativeMarketState
  macroScore: number | null
  signals: PublicSignalRadar[]
  breaking: PublicBreakingNews[]
  news: PublicNewsArticle[]
  trends: PublicSearchTrend[]
  whaleFlow: WhalePublicResponse | null
  optionSnapshots?: Array<OptionsSnapshotResponse | null>
  searchSource?: string | null
  searchSourceLabel?: string | null
  liquidityProxy?: { value: number | null; source: string | null }
  priceMoves?: Array<{ label: string; dayPct: number | null; weekPct: number | null; source: string; stale?: boolean }>
  copy: MarketNarrativeCopy
}

const MAX_NARRATIVE_THEMES = 5
const MAX_NARRATIVE_HOTSPOTS = 6
const HOTSPOT_WINDOW_MS = 24 * 60 * 60 * 1000
const FINANCIAL_TOPIC_PATTERN = /(?:\b(?:ai|artificial intelligence|bitcoin|btc|crypto(?:currency)?|ethereum|eth|equity|stock(?:s)?|market(?:s)?|finance|financial|bank(?:s|ing)?|bond(?:s)?|treasur(?:y|ies)|yield(?:s)?|rate(?:s)?|fed|fomc|inflation|cpi|jobs|payrolls|dollar|usd|euro|eur|yen|jpy|oil|gold|commodity|commodit(?:y|ies)|semiconductor(?:s)?|chip(?:s)?|earnings|profit(?:s)?|revenue|etf|option(?:s)?|future(?:s)?|volatility|liquidity|funding|capital|credit|debt|default|recession|gdp|ipo|dividend(?:s)?|valuation|risk)\b|金融|市场|利率|加息|降息|通胀|通货膨胀|央行|美联储|国债|收益率|汇率|股市|股票|期权|期货|比特币|以太坊|加密|黄金|原油|能源|半导体|芯片|财报|盈利|流动性|资金|债券|美元|日元|欧元|经济衰退|国内生产总值)/iu
const FINANCIAL_SCOPE_PATTERN = /(?:crypto|equity|stock|market|macro|rate|bond|commodity|finance|金融|市场|宏观|利率|债券|股票|加密)/iu

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function timestampValue(value: string | null | undefined) {
  if (!value) return 0
  const timestamp = new Date(value).getTime()
  return Number.isFinite(timestamp) ? timestamp : 0
}

function latestTimestamp(values: Array<string | null | undefined>) {
  return values
    .filter((value): value is string => Boolean(value) && timestampValue(value) > 0)
    .sort((left, right) => timestampValue(right) - timestampValue(left))[0] ?? ''
}

function directionValue(direction: NarrativeMarketState['direction'] | NarrativeDirection | string | null) {
  if (direction === 'callHeavy' || direction === 'riskOn' || direction === 'bullish') return 1
  if (direction === 'putHeavy' || direction === 'riskOff' || direction === 'bearish') return -1
  return 0
}

function average(values: number[]) {
  return values.length ? values.reduce((total, value) => total + value, 0) / values.length : null
}

function sum(values: Array<number | null | undefined>) {
  return values.reduce<number>((total, value) => total + (value ?? 0), 0)
}

function sumKnown(values: Array<number | null | undefined>) {
  const known = values.filter((value): value is number => value != null && Number.isFinite(value))
  return known.length ? known.reduce((total, value) => total + value, 0) : null
}

function topicTokens(value: string | null | undefined) {
  return (value ?? '')
    .toLocaleLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length >= 3)
}

function topicsOverlap(left: string | null | undefined, right: string | null | undefined) {
  const rightTokens = new Set(topicTokens(right))
  return topicTokens(left).some((token) => rightTokens.has(token))
}

function isFinancialHotspot(term: string, context: string, hasFinancialSignal: boolean) {
  return hasFinancialSignal || FINANCIAL_TOPIC_PATTERN.test(`${term} ${context}`)
}

function relatedUnderlyings(term: string, context: string, signals: PublicSignalRadar[]) {
  const linked = signals.map((signal) => signal.underlying.trim().toUpperCase()).filter(Boolean)
  const text = `${term} ${context}`
  if (/\b(?:bitcoin|btc)\b|比特币/iu.test(text)) linked.push('BTC')
  if (/\b(?:ethereum|eth)\b|以太坊/iu.test(text)) linked.push('ETH')
  if (/\b(?:rate|rates|fed|fomc|inflation|cpi|treasury|yield)\b|利率|加息|降息|通胀|美联储|国债|收益率/iu.test(text)) linked.push('SPY', 'QQQ', 'DIA')
  if (/\b(?:ai|artificial intelligence|semiconductor|chip)\b|人工智能|半导体|芯片/iu.test(text)) linked.push('QQQ')
  return [...new Set(linked)].slice(0, 4)
}

function hotspotId(value: string) {
  return value.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 64) || 'market-theme'
}

function optionEvidence(snapshots: Array<OptionsSnapshotResponse | null> = []) {
  const rows = snapshots.flatMap((snapshot) => snapshot?.rows ?? [])
    .filter((row) => !row.stale && row.sourceCount > 0)
  const calls = rows.filter((row) => row.type === 'C')
  const puts = rows.filter((row) => row.type === 'P')
  const callOi = sum(calls.map((row) => row.openInterest))
  const putOi = sum(puts.map((row) => row.openInterest))
  const callVolume = sum(calls.map((row) => row.volume24h))
  const putVolume = sum(puts.map((row) => row.volume24h))
  const totalOi = callOi + putOi
  const totalVolume = callVolume + putVolume
  const deltaExposure = sum(rows.map((row) => (row.delta ?? 0) * (row.openInterest ?? 0)))
  const ivValues = snapshots.map((snapshot) => snapshot?.summary.atmIv).filter((value): value is number => value != null && Number.isFinite(value))
  const referencePrices = snapshots.map((snapshot) => snapshot?.summary.referenceUnderlyingPrice).filter((value): value is number => value != null && Number.isFinite(value))
  return {
    referencePrice: referencePrices.length ? average(referencePrices) : null,
    callOiShare: totalOi > 0 ? callOi / totalOi * 100 : null,
    putOiShare: totalOi > 0 ? putOi / totalOi * 100 : null,
    callVolumeShare: totalVolume > 0 ? callVolume / totalVolume * 100 : null,
    putVolumeShare: totalVolume > 0 ? putVolume / totalVolume * 100 : null,
    directionalExposurePct: totalOi > 0 ? clamp(deltaExposure / totalOi * 100, -100, 100) : null,
    optionsTurnoverPct: totalOi > 0 ? totalVolume / totalOi * 100 : null,
    atmIv: ivValues.length ? average(ivValues) : null,
    impliedMove7dPct: ivValues.length ? (average(ivValues) ?? 0) * Math.sqrt(7 / 365) * 100 : null,
  }
}

function whalePressure(data: WhalePublicResponse | null) {
  if (!data || data.stale) return null
  const assets = [data.btc, data.eth].filter((asset) => asset.available && asset.topMovers.length)
  if (!assets.length) return null
  const scores = assets.flatMap((asset) => [
    asset.rankMomentumScore,
    asset.exchangeInflowPressure,
    asset.custodyMigrationScore,
  ]).filter(Number.isFinite)
  if (!scores.length) return null
  return {
    score: clamp(average(scores) ?? 0, 0, 100),
    confidence: clamp(average(assets.map((asset) => asset.confidence)) ?? 0, 0, 1),
    inflowUsd: sumKnown(assets.flatMap((asset) => asset.topMovers.map((mover) => mover.inflowUsd))),
    outflowUsd: sumKnown(assets.flatMap((asset) => asset.topMovers.map((mover) => mover.outflowUsd))),
    netBalanceChangeUsd: sumKnown(assets.flatMap((asset) => asset.topMovers.map((mover) => mover.balanceDeltaUsd))),
    evidenceLimit: data.methodology.exchangeInflowIsNotConfirmedSelling
      ? 'Exchange inflow is a pressure proxy, not confirmed selling.'
      : null,
  }
}

function theme(
  id: string,
  market: MarketNarrativeTheme['market'],
  industry: string,
  label: string,
  detail: string,
  direction: NarrativeDirection,
  score: number,
  observedAt: string,
  sources: string[],
  searchMatches: PublicSearchTrend[] = [],
  extra: Partial<MarketNarrativeTheme> = {},
): MarketNarrativeTheme {
  return {
    id,
    market,
    industry,
    underlying: label,
    direction,
    heatScore: Math.round(clamp(score, 1, 100)),
    volume: null,
    openInterest: null,
    heatBasis: 'cross_asset_evidence_fusion',
    whaleScore: null,
    whaleConfidence: null,
    title: detail,
    observedAt,
    sources: [...new Set(sources)].slice(0, 4),
    searchMatches,
    evidence: {
      priceMoves: [],
      priceChangePct: null,
      priceChangeSource: null,
      referencePrice: null,
      callOiShare: null,
      putOiShare: null,
      callVolumeShare: null,
      putVolumeShare: null,
      directionalExposurePct: null,
      optionsTurnoverPct: null,
      atmIv: null,
      impliedMove7dPct: null,
      searchSource: null,
      searchRegions: [],
      searchCount: 0,
      headlineCount: 0,
      liquidityProxyPct: null,
      liquidityProxySource: null,
      whaleInflowShare: null,
      whaleOutflowShare: null,
      whaleInflowUsd: null,
      whaleOutflowUsd: null,
      whaleNetBalanceChangeUsd: null,
      whaleEvidenceLimit: null,
    },
    ...extra,
  }
}

export function buildMarketNarrativeThemes(input: BuildNarrativeInput): MarketNarrativeTheme[] {
  const { crypto, equity, macroScore, signals, breaking, news, trends, whaleFlow, optionSnapshots, searchSource, searchSourceLabel, liquidityProxy, priceMoves, copy } = input
  const stateInputs = [crypto, equity].filter((state) => state.score != null)
  const signalInputs = signals.filter((row) => Number.isFinite(row.heatScore))
  const whale = whalePressure(whaleFlow)
  const options = optionEvidence(optionSnapshots)
  const searchRegions = [...new Set(trends.flatMap((trend) => trend.regions))].slice(0, 4)
  const inflow = whale?.inflowUsd ?? 0
  const outflow = whale?.outflowUsd ?? 0
  const totalWhaleFlow = inflow + outflow
  const commonEvidence: MarketNarrativeEvidence = {
    priceChangePct: equity.priceChangePct ?? null,
    priceChangeSource: equity.priceChangeSource ?? null,
    priceMoves: priceMoves ?? [],
    referencePrice: options.referencePrice,
    callOiShare: options.callOiShare,
    putOiShare: options.putOiShare,
    callVolumeShare: options.callVolumeShare,
    putVolumeShare: options.putVolumeShare,
    directionalExposurePct: options.directionalExposurePct,
    optionsTurnoverPct: options.optionsTurnoverPct,
    atmIv: options.atmIv,
    impliedMove7dPct: options.impliedMove7dPct,
    searchSource: searchSourceLabel ?? searchSource ?? null,
    searchRegions,
    searchCount: trends.length,
    headlineCount: news.length + breaking.length,
    liquidityProxyPct: liquidityProxy?.value ?? options.optionsTurnoverPct,
    liquidityProxySource: liquidityProxy?.source ?? null,
    whaleInflowShare: totalWhaleFlow > 0 ? inflow / totalWhaleFlow * 100 : null,
    whaleOutflowShare: totalWhaleFlow > 0 ? outflow / totalWhaleFlow * 100 : null,
    whaleInflowUsd: whale?.inflowUsd ?? null,
    whaleOutflowUsd: whale?.outflowUsd ?? null,
    whaleNetBalanceChangeUsd: whale?.netBalanceChangeUsd ?? null,
    whaleEvidenceLimit: whale?.evidenceLimit ?? null,
  }
  const evidenceCount = stateInputs.length + signalInputs.length + breaking.length + trends.length + (whale ? 1 : 0)
  if (!evidenceCount) return []

  let directionalTotal = 0
  let directionalWeight = 0
  for (const state of stateInputs) {
    const value = directionValue(state.direction)
    const weight = 0.75 + clamp(state.score ?? 0, 0, 100) / 200
    directionalTotal += value * weight
    directionalWeight += weight
  }
  for (const signal of signalInputs) {
    const weight = 0.35 + clamp(signal.heatScore, 0, 100) / 100
    directionalTotal += directionValue(signal.direction) * weight
    directionalWeight += weight
  }
  const directionalIndex = directionalWeight > 0 ? directionalTotal / directionalWeight * 100 : 0
  const signalHeat = average(signalInputs.map((signal) => clamp(signal.heatScore, 0, 100)))
  const maxBreaking = breaking.reduce((maximum, item) => Math.max(maximum, clamp(item.severity, 0, 100)), 0)
  const activityInputs = [crypto.score, equity.score, macroScore, signalHeat, maxBreaking || null]
    .filter((value): value is number => value != null && Number.isFinite(value))
  const activityScore = average(activityInputs) ?? Math.min(55, 22 + trends.length * 4)
  const observedAt = latestTimestamp([
    crypto.asOf,
    equity.asOf,
    ...signalInputs.map((item) => item.observedAt),
    ...breaking.map((item) => item.observedAt),
    ...news.map((item) => item.published_at ?? item.fetched_at),
  ])
  if (!observedAt) return []

  const baseSources = [
    crypto.score != null ? copy.optionsStructureEvidence : null,
    equity.score != null ? copy.benchmarkEvidence : null,
    signalInputs.length ? copy.signalEvidence : null,
    macroScore != null ? copy.macroEvidence : null,
  ].filter((value): value is string => Boolean(value))
  const primaryScore = clamp(Math.abs(directionalIndex) * 0.58 + activityScore * 0.42, 1, 100)
  const themes: MarketNarrativeTheme[] = []
  if (directionalIndex >= 18) {
    themes.push(theme('risk-appetite', 'cross_asset', copy.crossAsset, copy.riskAppetiteTheme, copy.riskAppetiteDetail, 'bullish', primaryScore, observedAt, baseSources, [], { evidence: commonEvidence }))
  } else if (directionalIndex <= -18) {
    themes.push(theme('defensive-demand', 'cross_asset', copy.crossAsset, copy.defensiveTheme, copy.defensiveDetail, 'bearish', primaryScore, observedAt, baseSources, [], { evidence: commonEvidence }))
  } else {
    themes.push(theme('two-way-repricing', 'cross_asset', copy.crossAsset, copy.twoWayTheme, copy.twoWayDetail, 'neutral', Math.max(primaryScore, activityScore), observedAt, baseSources, [], { evidence: commonEvidence }))
  }

  const cryptoDirection = directionValue(crypto.direction)
  const equityDirection = directionValue(equity.direction)
  if (crypto.score != null && equity.score != null && cryptoDirection !== equityDirection) {
    themes.push(theme(
      'cross-asset-rotation',
      'cross_asset',
      copy.crossAsset,
      copy.rotationTheme,
      copy.rotationDetail,
      'neutral',
      clamp(48 + Math.abs((crypto.score ?? 0) - (equity.score ?? 0)) * 0.4 + Math.abs(cryptoDirection - equityDirection) * 18, 1, 100),
      observedAt,
      [copy.optionsStructureEvidence, copy.benchmarkEvidence], [], { evidence: commonEvidence },
    ))
  }

  if (activityScore >= 48 || (signalHeat ?? 0) >= 58) {
    themes.push(theme(
      'volatility-repricing',
      'cross_asset',
      copy.crossAsset,
      copy.volatilityTheme,
      copy.volatilityDetail,
      'neutral',
      Math.max(activityScore, signalHeat ?? 0),
      observedAt,
      [copy.optionsStructureEvidence, ...(signalInputs.length ? [copy.signalEvidence] : []), ...(macroScore != null ? [copy.macroEvidence] : [])],
      [],
      {
        volume: sum(signalInputs.map((item) => item.volume)) || null,
        openInterest: sum(signalInputs.map((item) => item.openInterest)) || null,
        evidence: commonEvidence,
      },
    ))
  }

  if (maxBreaking >= 55) {
    const activeEvent = [...breaking].sort((left, right) => right.severity - left.severity)[0]
    themes.push(theme(
      'event-risk',
      'cross_asset',
      copy.crossAsset,
      copy.catalystTheme,
      copy.catalystDetail,
      'neutral',
      maxBreaking,
      activeEvent?.observedAt ?? observedAt,
      [copy.breakingEvidence, ...(macroScore != null ? [copy.macroEvidence] : [])],
      trends.slice(0, 3), { evidence: commonEvidence, href: activeEvent?.sourceUrl ?? null },
    ))
  }

  const financialTrends = trends.filter((trend) => isFinancialHotspot(
    trend.term,
    [...news.map((item) => item.title), ...breaking.map((item) => item.title)].join(' '),
    signals.some((signal) => topicsOverlap(trend.term, `${signal.industry} ${signal.underlying} ${signal.title}`)),
  ))

  if (financialTrends.length >= 2) {
    themes.push(theme(
      'attention-shift',
      'cross_asset',
      copy.crossAsset,
      copy.attentionTheme,
      copy.attentionDetail,
      'neutral',
      clamp(36 + trends.length * 5 + Math.min(maxBreaking, 25), 1, 100),
      observedAt,
      [copy.searchEvidence, ...(news.length ? [copy.breakingEvidence] : [])],
      financialTrends.slice(0, 3), { evidence: commonEvidence },
    ))
  }

  if (whale && whale.confidence >= 0.25) {
    themes.push(theme(
      'large-holder-pressure',
      'crypto',
      copy.cryptoShort,
      copy.whaleTheme,
      copy.whaleDetail,
      'neutral',
      whale.score * (0.65 + whale.confidence * 0.35),
      observedAt,
      [copy.whaleEvidence, copy.optionsStructureEvidence],
      [],
      { whaleScore: whale.score, whaleConfidence: whale.confidence, evidence: commonEvidence },
    ))
  }

  const [primary, ...secondary] = themes
  return [primary, ...secondary.sort((left, right) => (right.heatScore ?? 0) - (left.heatScore ?? 0))]
    .slice(0, MAX_NARRATIVE_THEMES)
}

interface BuildNarrativeHotspotInput {
  signals: PublicSignalRadar[]
  breaking: PublicBreakingNews[]
  news: PublicNewsArticle[]
  trends: PublicSearchTrend[]
  copy: Pick<MarketNarrativeCopy, 'searchEvidence' | 'breakingEvidence' | 'signalEvidence'>
}

export function buildMarketNarrativeHotspots(input: BuildNarrativeHotspotInput): MarketNarrativeHotspot[] {
  const { signals, breaking, news, trends, copy } = input

  const timestamps = [
    ...trends.map((item) => item.observedAt),
    ...news.map((item) => item.published_at ?? item.fetched_at),
    ...breaking.map((item) => item.observedAt),
    ...signals.map((item) => item.observedAt),
  ].map(timestampValue).filter((value) => value > 0)
  const windowEnd = timestamps.length ? Math.max(...timestamps) : 0
  const inWindow = (value: string | null | undefined) => {
    const timestamp = timestampValue(value)
    return !windowEnd || !timestamp || windowEnd - timestamp <= HOTSPOT_WINDOW_MS
  }
  const recentNews = news.filter((item) => inWindow(item.published_at ?? item.fetched_at))
  const recentBreaking = breaking.filter((item) => inWindow(item.observedAt))
  const recentSignals = signals.filter((item) => inWindow(item.observedAt) && Number.isFinite(item.heatScore))
  const candidates: MarketNarrativeHotspot[] = []

  for (const trend of trends.filter((item) => item.term.trim() && inWindow(item.observedAt))) {
    const matchingNews = recentNews.filter((item) => topicsOverlap(trend.term, item.title))
    const matchingBreaking = recentBreaking.filter((item) => topicsOverlap(trend.term, item.title))
    const matchingSignals = recentSignals.filter((item) => topicsOverlap(trend.term, `${item.industry} ${item.underlying} ${item.title}`))
    const context = [
      ...matchingNews.map((item) => item.title),
      ...matchingBreaking.map((item) => item.title),
      ...matchingSignals.map((item) => `${item.industry} ${item.underlying} ${item.title}`),
    ].join(' ')
    if (!isFinancialHotspot(trend.term, context, matchingSignals.length > 0)) continue
    const linkedUnderlyings = relatedUnderlyings(trend.term, context, matchingSignals)
    if (!linkedUnderlyings.length) continue
    const maxSignalHeat = matchingSignals.reduce((max, item) => Math.max(max, item.heatScore), 0)
    const market = matchingSignals.some((item) => item.market === 'crypto')
      ? 'crypto'
      : matchingSignals.some((item) => item.market === 'us_equity') ? 'us_equity' : 'cross_asset'
    const directional = matchingSignals.reduce((total, item) => total + directionValue(item.direction), 0)
    const direction: NarrativeDirection = directional > 0 ? 'bullish' : directional < 0 ? 'bearish' : 'neutral'
    const score = clamp(94 - Math.max(0, trend.rank - 1) * 6 + Math.min(18, (matchingNews.length + matchingBreaking.length) * 6) + maxSignalHeat * 0.12, 1, 100)
    candidates.push({
      id: `search-${hotspotId(trend.term)}`,
      label: trend.term,
      market,
      direction,
      heatScore: Math.round(score),
      impactScore: Math.round(clamp(38 + matchingNews.length * 8 + matchingBreaking.length * 16 + maxSignalHeat * 0.35, 1, 100)),
      observedAt: trend.observedAt ?? (windowEnd ? new Date(windowEnd).toISOString() : ''),
      source: copy.searchEvidence,
      searchRank: Number.isFinite(trend.rank) ? trend.rank : null,
      traffic: trend.traffic,
      headlineCount: matchingNews.length + matchingBreaking.length,
      signalCount: matchingSignals.length,
      optionVolume: matchingSignals.length
        ? sum(matchingSignals.map((item) => item.volume)) || null
        : null,
      relatedUnderlyings: linkedUnderlyings,
    })
  }

  for (const event of recentBreaking) {
    const duplicate = candidates.some((candidate) => topicsOverlap(candidate.label, event.title))
    if (duplicate) continue
    if (!isFinancialHotspot(event.title, event.marketScopes?.join(' ') ?? '', Boolean(event.marketScopes?.some((scope) => FINANCIAL_SCOPE_PATTERN.test(scope))))) continue
    const linkedUnderlyings = relatedUnderlyings(event.title, event.marketScopes?.join(' ') ?? '', [])
    if (!linkedUnderlyings.length) continue
    candidates.push({
      id: `event-${event.eventId || hotspotId(event.title)}`,
      label: event.title,
      market: event.marketScopes?.some((scope) => scope.toLocaleLowerCase().includes('crypto')) ? 'crypto' : 'cross_asset',
      direction: 'neutral',
      heatScore: Math.round(clamp(event.severity, 1, 100)),
      impactScore: Math.round(clamp(event.severity, 1, 100)),
      observedAt: event.observedAt,
      source: copy.breakingEvidence,
      searchRank: null,
      traffic: null,
      headlineCount: 1,
      signalCount: recentSignals.filter((item) => topicsOverlap(event.title, item.title)).length,
      optionVolume: null,
      relatedUnderlyings: linkedUnderlyings,
    })
  }

  for (const article of recentNews) {
    const title = article.title?.trim()
    if (!title || candidates.some((candidate) => topicsOverlap(candidate.label, title))) continue
    if (!isFinancialHotspot(title, article.source ?? '', false)) continue
    const linkedUnderlyings = relatedUnderlyings(title, article.source ?? '', [])
    if (!linkedUnderlyings.length) continue
    candidates.push({
      id: `news-${hotspotId(title)}`,
      label: title,
      market: 'cross_asset',
      direction: 'neutral',
      heatScore: 54,
      impactScore: 46,
      observedAt: article.published_at ?? article.fetched_at ?? (windowEnd ? new Date(windowEnd).toISOString() : ''),
      source: copy.signalEvidence,
      searchRank: null,
      traffic: null,
      headlineCount: 1,
      signalCount: 0,
      optionVolume: null,
      relatedUnderlyings: linkedUnderlyings,
    })
  }

  return candidates
    .filter((candidate) => candidate.observedAt)
    .sort((left, right) => right.heatScore - left.heatScore || timestampValue(right.observedAt) - timestampValue(left.observedAt))
    .filter((candidate, index, all) => all.findIndex((item) => topicsOverlap(item.label, candidate.label)) === index)
    .slice(0, MAX_NARRATIVE_HOTSPOTS)
}

function median(values: number[]) {
  if (!values.length) return 0
  const sorted = [...values].sort((left, right) => left - right)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

function percentileRank(values: number[], value: number) {
  if (!values.length) return 0
  return values.filter((item) => item <= value).length / values.length
}

function robustPositiveZ(values: number[], value: number) {
  const center = median(values)
  const deviation = median(values.map((item) => Math.abs(item - center)))
  return Math.max(0, (value - center) / Math.max(deviation * 1.4826, center * 0.05, 1))
}

export function buildOptionActivityRadar(
  snapshots: Array<OptionsSnapshotResponse | null>,
  copy: Pick<MarketNarrativeCopy, 'optionsActivity' | 'optionSnapshotSource' | 'callActivityTitle' | 'putActivityTitle'>,
): PublicSignalRadar[] {
  const rows = snapshots.flatMap((snapshot) => (snapshot?.rows ?? []).map((row) => ({ row, asOf: snapshot?.asOf ?? null })))
    .filter(({ row }) => !row.stale && row.sourceCount > 0 && (row.volume24h ?? 0) > 0)
  const groups = new Map<string, typeof rows>()
  for (const item of rows) {
    const key = `${item.row.underlying.toUpperCase()}:${item.row.type}`
    groups.set(key, [...(groups.get(key) ?? []), item])
  }

  const candidates: PublicSignalRadar[] = []
  for (const group of groups.values()) {
    if (group.length < 8) continue
    const volumes = group.map(({ row }) => Math.max(0, row.volume24h ?? 0))
    const openInterests = group.map(({ row }) => Math.max(0, row.openInterest ?? 0))
    for (const { row, asOf } of group) {
      const volume = Math.max(0, row.volume24h ?? 0)
      const openInterest = Math.max(0, row.openInterest ?? 0)
      const volumeRank = percentileRank(volumes, volume)
      const oiRank = percentileRank(openInterests, openInterest)
      const volumeDeviation = clamp(robustPositiveZ(volumes, volume) / 6, 0, 1)
      const score = Math.round(clamp((volumeDeviation * 0.50 + volumeRank * 0.32 + oiRank * 0.18) * 100, 1, 100))
      if (score < 62 || volumeRank < 0.75) continue
      const observedAt = row.updatedAt ?? asOf
      if (!observedAt) continue
      const strike = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(row.strike)
      candidates.push({
        observedAt,
        market: 'crypto',
        industry: copy.optionsActivity,
        underlying: row.underlying.toUpperCase(),
        direction: 'neutral',
        heatScore: score,
        heatBasis: 'robust_volume_deviation_and_cross_sectional_percentile',
        volume,
        openInterest,
        source: copy.optionSnapshotSource,
        title: `${row.type === 'C' ? copy.callActivityTitle : copy.putActivityTitle} · ${strike} · ${row.expiry}`,
      })
    }
  }

  const selected: PublicSignalRadar[] = []
  const perBucket = new Map<string, number>()
  for (const row of candidates.sort((left, right) => right.heatScore - left.heatScore || timestampValue(right.observedAt) - timestampValue(left.observedAt))) {
    const bucket = `${row.underlying}:${row.title.includes(copy.callActivityTitle) ? 'C' : 'P'}`
    const count = perBucket.get(bucket) ?? 0
    if (count >= 2) continue
    selected.push(row)
    perBucket.set(bucket, count + 1)
    if (selected.length >= 10) break
  }
  return selected
}

export function mergeActivityRadar(primary: PublicSignalRadar[], derived: PublicSignalRadar[]) {
  const seen = new Set<string>()
  return [...primary, ...derived]
    .sort((left, right) => timestampValue(right.observedAt) - timestampValue(left.observedAt) || right.heatScore - left.heatScore)
    .filter((row) => {
      const key = `${row.source}:${row.underlying}:${row.title}`
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, 10)
}
