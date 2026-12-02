import { hasLocalizedInsight } from '@/lib/insights'
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type Locale } from '@/lib/locales/config'
import { DATA_SNAPSHOT_LOCALIZED_LOCALES } from '@/lib/data-snapshot-pages'
import { INSTITUTIONAL_EXECUTION_LOCALIZED_LOCALES } from '@/lib/institutional-execution'
import { INTENT_LOCALIZED_LOCALES } from '@/lib/intent-pages'
import { OPEN_INTEREST_CORE_LOCALIZED_LOCALES, OPEN_INTEREST_LOCALIZED_LOCALES } from '@/lib/open-interest-pages'

const ALL_LOCALES = SUPPORTED_LOCALES
const CONTENT_LOCALIZED_LOCALES: readonly Locale[] = [
  ...new Set([
    ...OPEN_INTEREST_LOCALIZED_LOCALES,
    ...DATA_SNAPSHOT_LOCALIZED_LOCALES,
    ...INTENT_LOCALIZED_LOCALES,
    ...INSTITUTIONAL_EXECUTION_LOCALIZED_LOCALES,
  ]),
] as Locale[]
const CORE_OPEN_INTEREST_LOCALES: readonly Locale[] = OPEN_INTEREST_CORE_LOCALIZED_LOCALES

const ROUTE_LOCALE_COVERAGE: Record<string, readonly Locale[]> = {
  '': ALL_LOCALES,
  contact: ALL_LOCALES,
  checkout: ALL_LOCALES,
  pricing: ALL_LOCALES,
  guide: ALL_LOCALES,
  refund: ALL_LOCALES,
  insights: ALL_LOCALES,
  'insights/us-equity': ALL_LOCALES,
  'insights/macro': ALL_LOCALES,
  'macro-expectations': ALL_LOCALES,
  'macro-breaking-news': ALL_LOCALES,
  'market-research/whale-flow-radar': ALL_LOCALES,
  'insights/trading-cognition': ALL_LOCALES,
  'markets/options': ALL_LOCALES,
  'crypto-kline-analysis': ALL_LOCALES,
  'us-equity-options': ALL_LOCALES,
  'institutional/options-block-trading': ALL_LOCALES,
  'institutional-crypto-execution': CONTENT_LOCALIZED_LOCALES,
  authors: ['en', 'zh'],
  search: CONTENT_LOCALIZED_LOCALES,
  about: ALL_LOCALES,
  changelog: ALL_LOCALES,
  compliance: CONTENT_LOCALIZED_LOCALES,
  docs: CONTENT_LOCALIZED_LOCALES,
  features: CONTENT_LOCALIZED_LOCALES,
  'business-cooperation': ALL_LOCALES,
  privacy: CONTENT_LOCALIZED_LOCALES,
  terms: CONTENT_LOCALIZED_LOCALES,
  'crypto-open-interest': CORE_OPEN_INTEREST_LOCALES,
  'crypto-market-intelligence': ['en'],
  'btc-open-interest': CORE_OPEN_INTEREST_LOCALES,
  'eth-open-interest': CORE_OPEN_INTEREST_LOCALES,
  'btc-options-open-interest': CONTENT_LOCALIZED_LOCALES,
  'eth-options-open-interest': CONTENT_LOCALIZED_LOCALES,
  'crypto-options-analytics': CONTENT_LOCALIZED_LOCALES,
  'crypto-options': ALL_LOCALES,
  'bitcoin-options': CONTENT_LOCALIZED_LOCALES,
  'ethereum-options': CONTENT_LOCALIZED_LOCALES,
  'institutional-crypto-options': CONTENT_LOCALIZED_LOCALES,
  'btc-options-dashboard': CONTENT_LOCALIZED_LOCALES,
  'eth-options-dashboard': CONTENT_LOCALIZED_LOCALES,
  'btc-iv-surface': CONTENT_LOCALIZED_LOCALES,
  'eth-iv-surface': CONTENT_LOCALIZED_LOCALES,
  'options-skew-analysis': CONTENT_LOCALIZED_LOCALES,
  'crypto-liquidation-heatmap': CONTENT_LOCALIZED_LOCALES,
  'btc-liquidation-zones': CONTENT_LOCALIZED_LOCALES,
  'eth-liquidation-zones': CONTENT_LOCALIZED_LOCALES,
  'crypto-options-risk-gate': CONTENT_LOCALIZED_LOCALES,
}

export function normalizePublicRouteKey(routeOrPath: string) {
  if (!routeOrPath || routeOrPath === '/') {
    return ''
  }

  return routeOrPath.replace(/^\/+/, '').replace(/\/+$/, '')
}

export function getCoverageRouteKey(routeOrPath: string) {
  const routeKey = normalizePublicRouteKey(routeOrPath)

  if (routeKey.startsWith('insights/') && routeKey !== 'insights/macro' && routeKey !== 'insights/us-equity' && routeKey !== 'insights/trading-cognition') {
    return 'insights'
  }

  if (routeKey.startsWith('authors/')) {
    return 'authors'
  }

  return routeKey
}

export function getSupportedLocalesForRoute(routeOrPath: string): readonly Locale[] {
  const routeKey = getCoverageRouteKey(routeOrPath)
  return ROUTE_LOCALE_COVERAGE[routeKey] ?? ALL_LOCALES
}

export function isRouteLocaleIndexable(routeOrPath: string, locale: Locale) {
  return getSupportedLocalesForRoute(routeOrPath).includes(locale)
}

export function getCanonicalLocaleForRoute(routeOrPath: string, locale: Locale): Locale {
  return isRouteLocaleIndexable(routeOrPath, locale) ? locale : DEFAULT_LOCALE
}

export function getSupportedLocalesForInsight(slug: string): readonly Locale[] {
  const localized = SUPPORTED_LOCALES.filter((locale) => locale === DEFAULT_LOCALE || hasLocalizedInsight(slug, locale))
  return localized.length ? localized : [DEFAULT_LOCALE]
}

export function isInsightLocaleIndexable(slug: string, locale: Locale) {
  return getSupportedLocalesForInsight(slug).includes(locale)
}

export function getCanonicalLocaleForInsight(slug: string, locale: Locale): Locale {
  return isInsightLocaleIndexable(slug, locale) ? locale : DEFAULT_LOCALE
}
