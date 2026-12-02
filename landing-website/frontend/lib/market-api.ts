import type {
  KlineResponse,
  OptionsMetaResponse,
  OptionsSnapshotResponse,
  OptionsSummaryResponse,
  WhalePublicResponse,
  EquityOptionChainResponse,
  EquityMarketSummaryResponse,
  EquityOptionsMarketSummaryResponse,
  EquityOptionUniverseResponse,
} from './types/market'
import {
  redirectToBackupOrigin,
  shouldFailoverNetworkError,
  shouldFailoverStatus,
} from './domain'

function getMarketApiBaseUrl(): string {
  const envApiUrl =
    typeof process !== 'undefined' && process.env && process.env.NEXT_PUBLIC_API_URL
      ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/v1$/, '')
      : ''

  if (typeof window !== 'undefined') {
    // In the browser always use the current origin so public deployments
    // go through nginx instead of leaking build-time localhost values.
    return '/api/v1/market'
  }

  if (envApiUrl) {
    return `${envApiUrl}/api/v1/market`
  }

  return 'http://localhost:8000/api/v1/market'
}

function getPublicApiBaseUrl(): string {
  const envApiUrl =
    typeof process !== 'undefined' && process.env && process.env.NEXT_PUBLIC_API_URL
      ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/v1$/, '')
      : ''

  if (typeof window !== 'undefined') {
    return '/api/v1'
  }

  if (envApiUrl) {
    return `${envApiUrl}/api/v1`
  }

  return 'http://localhost:8000/api/v1'
}

async function fetchJson<T>(endpoint: string): Promise<T> {
  try {
    const response = await fetch(`${getMarketApiBaseUrl()}${endpoint}`, {
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
    })

    if (shouldFailoverStatus(response.status)) {
      redirectToBackupOrigin()
      throw new Error('Market API temporarily unavailable')
    }

    if (!response.ok) {
      throw new Error(`Market API request failed: ${response.status}`)
    }

    return response.json()
  } catch (error) {
    if (shouldFailoverNetworkError(error)) {
      redirectToBackupOrigin()
    }
    throw error
  }
}

async function fetchPublicJson<T>(endpoint: string): Promise<T> {
  try {
    const response = await fetch(`${getPublicApiBaseUrl()}${endpoint}`, {
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
    })

    if (shouldFailoverStatus(response.status)) {
      redirectToBackupOrigin()
      throw new Error('Public API temporarily unavailable')
    }

    if (!response.ok) {
      throw new Error(`Public API request failed: ${response.status}`)
    }

    return response.json()
  } catch (error) {
    if (shouldFailoverNetworkError(error)) {
      redirectToBackupOrigin()
    }
    throw error
  }
}

export function getOptionMarketMeta() {
  return fetchJson<OptionsMetaResponse>('/options/meta')
}

export function getOptionMarketSummary(underlying: string) {
  return fetchJson<OptionsSummaryResponse>(`/options/summary?underlying=${encodeURIComponent(underlying)}`)
}

export function getOptionMarketSnapshot(params: {
  underlying: string
  type: string
  expiry: string
  sortBy: string
  hideStale: boolean
  limit: number
}) {
  const query = new URLSearchParams({
    underlying: params.underlying,
    type: params.type,
    expiry: params.expiry,
    sortBy: params.sortBy,
    hideStale: String(params.hideStale),
    limit: String(params.limit),
  })
  return fetchJson<OptionsSnapshotResponse>(`/options/snapshot?${query.toString()}`)
}

export function getOptionMarketStreamUrl(params: {
  underlying: string
  type: string
  expiry: string
  sortBy: string
  hideStale: boolean
  limit: number
}) {
  const query = new URLSearchParams({
    underlying: params.underlying,
    type: params.type,
    expiry: params.expiry,
    sortBy: params.sortBy,
    hideStale: String(params.hideStale),
    limit: String(params.limit),
  })
  return `${getMarketApiBaseUrl()}/options/stream?${query.toString()}`
}

export function getPublicKline(params: {
  symbol: string
  timeframe: string
  limit: number
  exchange?: string
}) {
  const query = new URLSearchParams({
    symbol: params.symbol,
    timeframe: params.timeframe,
    limit: String(params.limit),
    exchange: params.exchange ?? 'okx',
  })
  return fetchJson<KlineResponse>(`/kline/ohlcv?${query.toString()}`)
}

export function getWhaleFlowRadar() {
  return fetchPublicJson<WhalePublicResponse>('/onchain-whale/public')
}

export function getEquityOptionUniverse() {
  return fetchJson<EquityOptionUniverseResponse>('/equity/options-universe')
}

export function getEquityOptionChain(symbol: string) {
  return fetchJson<EquityOptionChainResponse>(
    `/equity/options-chain?symbol=${encodeURIComponent(symbol)}&limit=20000`,
  )
}

export function getEquityMarketSummary() {
  return fetchJson<EquityMarketSummaryResponse>('/equity/market-summary')
}

export function getEquityOptionsTurnoverBreadth() {
  return fetchJson<EquityOptionsMarketSummaryResponse>('/equity/options-turnover-breadth')
}

export interface PublicSearchTrend {
  term: string
  traffic: string | null
  regions: string[]
  rank: number
  observedAt: string | null
  url: string | null
}

export interface PublicSearchTrendResponse {
  status: 'available' | 'unavailable' | string
  source: string
  sourceLabel: string
  dataPolicy: string
  geos: string[]
  data: PublicSearchTrend[]
  count: number
  warning?: string | null
  asOf?: string | null
}

export function getPublicSearchTrends(geo = 'US,GB') {
  return fetchJson<PublicSearchTrendResponse>(`/search-trends?geo=${encodeURIComponent(geo)}`)
}

export interface PublicNewsArticle {
  source: string
  title?: string | null
  url?: string | null
  language?: string | null
  author?: string | null
  published_at?: string | null
  fetched_at?: string | null
}

export interface PublicBreakingNews {
  eventId: string
  source: string
  sourceTier: string
  sourceUrl?: string | null
  title: string
  category: string
  scenarioKey: string
  observedAt: string
  publishedAt?: string | null
  freshnessScore: number
  severity: number
  confirmationState: string
  sourceKind?: string
  socialAccountStatus?: string
  matchedFigures?: Array<{
    key: string
    name: string
    influenceScore: number
    tier: number
  }>
  marketScopes?: string[]
  suddennessScore?: number
  corroborationCount?: number
  explanation?: {
    version: string
    eventBackground: string
    institutionalContext: string
    marketImpactAnalysis: string
    factInferenceSplit: {
      facts: string[]
      inferences: string[]
    }
  }
  macroImpact?: {
    direction: string
    temperatureContribution: number
    policySurpriseContribution: number
    cryptoLiquidityBiasShift: number
    affectedCategories: string[]
  }
}

export interface PublicNewsResponse {
  status: 'available' | 'empty' | 'clear' | 'unavailable' | string
  dataPolicy: string
  asOf?: string | null
  data: PublicNewsArticle[]
  count: number
  source?: string
  warning?: string
}

export interface PublicBreakingNewsResponse {
  status: 'available' | 'clear' | 'unavailable' | string
  dataPolicy: string
  data: PublicBreakingNews[]
  count: number
  source?: string
  warning?: string
}

export interface PublicSignalRadar {
  observedAt: string
  market: 'crypto' | 'us_equity' | string
  industry: string
  underlying: string
  direction: 'bullish' | 'bearish' | 'neutral' | string
  heatScore: number
  heatBasis: string
  volume: number
  openInterest: number
  source: string
  title: string
}

export interface PublicSignalRadarResponse {
  status: 'available' | 'empty' | 'unavailable' | string
  data: PublicSignalRadar[]
  count: number
  source?: string
}

const PUBLIC_CACHE_TTL_MS = 30_000
const PUBLIC_RETRY_DELAYS_MS = [2_000, 8_000, 16_000]
const publicJsonCache = new Map<string, { value: unknown; cachedAt: number }>()

async function fetchTradingPublicJson<T>(endpoint: string, cacheResponse = true): Promise<T> {
  const cacheKey = `trading-public:${endpoint}`
  const now = Date.now()
  const cached = cacheResponse ? publicJsonCache.get(cacheKey) : undefined
  if (cached && now - cached.cachedAt < PUBLIC_CACHE_TTL_MS) {
    return cached.value as T
  }

  let lastError: unknown = null
  let lastResponse: T | null = null
  for (let attempt = 0; attempt <= PUBLIC_RETRY_DELAYS_MS.length; attempt += 1) {
    try {
      const response = await fetch(`/trading-api/public${endpoint}`, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      })

      if (!response.ok) {
        throw new Error(`Public trading API request failed: ${response.status}`)
      }

      const value = await response.json() as T
      const status = (value as { status?: unknown } | null)?.status
      // An unavailable payload is a transient dependency state. Do not pin it
      // in the browser cache; retry before surfacing it to the component.
      if (cacheResponse && status !== 'unavailable') {
        publicJsonCache.set(cacheKey, { value, cachedAt: Date.now() })
      }
      if (status !== 'unavailable') return value
      lastResponse = value
      lastError = new Error(`Public trading API returned ${String(status)} data`)
    } catch (error) {
      lastError = error
    }

    const delay = PUBLIC_RETRY_DELAYS_MS[attempt]
    if (delay == null) break
    await new Promise((resolve) => setTimeout(resolve, delay))
  }

  if (lastResponse) return lastResponse
  throw lastError instanceof Error ? lastError : new Error('Public trading API request failed')
}

export function getPublicNews(limit = 12) {
  return fetchTradingPublicJson<PublicNewsResponse>(`/news/recent?days=3&limit=${limit}`)
}

export function getPublicBreakingNews() {
  return fetchTradingPublicJson<PublicBreakingNewsResponse>('/news/breaking', false)
}

export function getPublicBreakingNewsHistory(days = 30, limit = 12) {
  return fetchTradingPublicJson<PublicBreakingNewsResponse>(`/news/breaking/history?days=${days}&limit=${limit}`)
}

export function getPublicMacroBreakingNews(params?: {
  limit?: number
  severityMin?: number
  categories?: string[]
  timeRange?: '24h' | '7d' | '30d' | 'all'
}) {
  const query = new URLSearchParams({
    limit: String(params?.limit ?? 10),
    severity_min: String(params?.severityMin ?? 55),
    time_range: params?.timeRange ?? '7d',
  })
  if (params?.categories?.length) query.set('categories', params.categories.join(','))
  return fetchTradingPublicJson<PublicBreakingNewsResponse>(`/news/macro-breaking?${query.toString()}`)
}

export function getPublicSignalRadar() {
  return fetchTradingPublicJson<PublicSignalRadarResponse>('/signals/radar')
}

export interface PublicMacroDashboard {
  status: string
  asOf: string
  source: string
  sourceNote: string
  totalEvents: number
  aggregate: {
    macroTemperature: number
    policySurpriseRisk: number
    inflationPressure: number
    growthStress: number
    energyGeopoliticalRisk: number
    cryptoLiquidityBias: number
  }
  reactionFunction: {
    status: string
    policyStance: string
    surpriseRiskScore: number
    confidence: number
  }
  tradeAnalysis: {
    status: string
    overallScore: number
    regime: string
    baseCase: string
    noTradeReasons: string[]
  }
  warnings: string[]
}

export function getPublicMacroDashboard() {
  return fetchTradingPublicJson<PublicMacroDashboard>('/macro/dashboard?limit=12')
}
