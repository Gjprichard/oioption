import 'server-only'

import type { InsightArticle } from '@/lib/insights'
import { getRuntimeInsightsForDefaultLocale } from '@/lib/insights-api'

const MARKET_STRUCTURE_SLUG_PREFIX = 'crypto-options-market-structure-'

export interface PublicMarketSnapshot {
  article: InsightArticle
  reportDate: string
  maxPublicDate: string
}

function utcDateString(offsetDays = 0) {
  const date = new Date()
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCDate(date.getUTCDate() + offsetDays)
  return date.toISOString().slice(0, 10)
}

function getReportDate(article: InsightArticle) {
  if (article.slug.startsWith(MARKET_STRUCTURE_SLUG_PREFIX)) {
    const candidate = article.slug.slice(MARKET_STRUCTURE_SLUG_PREFIX.length)
    if (/^\d{4}-\d{2}-\d{2}$/.test(candidate)) {
      return candidate
    }
  }

  return article.publishedAt.slice(0, 10)
}

export async function getLatestPublicMarketSnapshot(): Promise<PublicMarketSnapshot | null> {
  const maxPublicDate = utcDateString(-1)
  const articles = await getRuntimeInsightsForDefaultLocale()
  const reports = articles
    .filter((article) => article.slug.startsWith(MARKET_STRUCTURE_SLUG_PREFIX))
    .map((article) => ({
      article,
      reportDate: getReportDate(article),
    }))
    .filter((item) => item.reportDate <= maxPublicDate)
    .sort((left, right) => right.reportDate.localeCompare(left.reportDate))

  const latest = reports[0]
  if (!latest) {
    return null
  }

  return {
    ...latest,
    maxPublicDate,
  }
}
