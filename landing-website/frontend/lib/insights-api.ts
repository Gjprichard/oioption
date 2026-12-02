import type { Locale } from '@/lib/locales/config'
import type { InsightArticle } from '@/lib/insights'
import { INSIGHTS, getInsightBySlug, getInsights, hasLocalizedInsight } from '@/lib/insights'
import { attachResearchAuthor } from '@/lib/research-authors'

interface InsightListApiResponse {
  items: InsightArticle[]
  locale: Locale
  total: number
  asOf: string
}

export interface ArticleComment {
  id: number
  slug: string
  locale: Locale
  authorName: string
  body: string
  createdAt: string
}

interface ArticleCommentListApiResponse {
  items: ArticleComment[]
  total: number
  asOf: string
}

export interface ArticleCommentInput {
  authorName: string
  email?: string
  body: string
  website?: string
}

function getServerApiBaseUrls(): string[] {
  const values = [
    process.env.NEXT_PUBLIC_API_URL?.trim(),
    'http://landing-backend:8000/api/v1',
    'http://127.0.0.1:8000/api/v1',
    'http://localhost:8000/api/v1',
  ].filter(Boolean) as string[]

  return Array.from(new Set(values.map((value) => value.replace(/\/+$/, ''))))
}

async function fetchFromRuntime<T>(endpoint: string, init: RequestInit = {}): Promise<T | null> {
  const headers = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  }

  if (typeof window !== 'undefined') {
    try {
      const response = await fetch(`/api/v1${endpoint}`, {
        ...init,
        headers,
        cache: 'no-store',
      })
      if (response.status === 404) {
        return null
      }
      if (!response.ok) {
        return null
      }
      return response.json()
    } catch {
      return null
    }
  }

  for (const baseUrl of getServerApiBaseUrls()) {
    try {
      const response = await fetch(`${baseUrl}${endpoint}`, {
        ...init,
        headers,
        cache: 'no-store',
      })
      if (response.status === 404) {
        return null
      }
      if (!response.ok) {
        continue
      }
      return response.json()
    } catch {
      continue
    }
  }

  return null
}

function mergeInsights(primary: InsightArticle[], fallback: InsightArticle[]): InsightArticle[] {
  const merged = new Map<string, InsightArticle>()

  for (const article of fallback) {
    merged.set(article.slug, article)
  }

  for (const article of primary) {
    merged.set(article.slug, article)
  }

  return Array.from(merged.values())
    .sort((left, right) => right.publishedAt.localeCompare(left.publishedAt) || right.slug.localeCompare(left.slug))
    .map((article) => attachResearchAuthor(article, article.locale ?? 'en'))
}

function mergeInsightsForLocale(
  locale: Locale,
  primary: InsightArticle[],
  fallback: InsightArticle[]
): InsightArticle[] {
  if (locale === 'en') {
    return mergeInsights(primary, fallback)
  }

  const merged = new Map<string, InsightArticle>()

  for (const article of fallback) {
    merged.set(article.slug, article)
  }

  for (const article of primary) {
    const runtimeLocale = article.locale ?? 'en'
    if (runtimeLocale !== locale && hasLocalizedInsight(article.slug, locale)) {
      continue
    }
    merged.set(article.slug, article)
  }

  return Array.from(merged.values())
    .sort((left, right) => right.publishedAt.localeCompare(left.publishedAt) || right.slug.localeCompare(left.slug))
    .map((article) => attachResearchAuthor(article, locale))
}

export async function getRuntimeInsights(locale: Locale): Promise<InsightArticle[]> {
  const runtime = await fetchFromRuntime<InsightListApiResponse>(`/content/articles?locale=${encodeURIComponent(locale)}`)
  const fallback = getInsights(locale)

  if (!runtime?.items?.length) {
    return fallback
  }

  return mergeInsightsForLocale(locale, runtime.items, fallback)
}

export async function getRuntimeInsightBySlug(slug: string, locale: Locale): Promise<InsightArticle | null> {
  const runtime = await fetchFromRuntime<InsightArticle>(
    `/content/articles/${encodeURIComponent(slug)}?locale=${encodeURIComponent(locale)}`
  )
  const fallback = getInsightBySlug(slug, locale) ?? null

  if (!runtime) {
    return fallback
  }

  const runtimeLocale = runtime.locale ?? 'en'
  if (locale !== 'en' && runtimeLocale !== locale && hasLocalizedInsight(slug, locale)) {
    return fallback
  }

  return attachResearchAuthor(runtime, locale)
}

export async function getRuntimeArticleComments(slug: string, locale: Locale): Promise<ArticleComment[]> {
  const response = await fetchFromRuntime<ArticleCommentListApiResponse>(
    `/content/articles/${encodeURIComponent(slug)}/comments?locale=${encodeURIComponent(locale)}`
  )
  return response?.items ?? []
}

export async function createRuntimeArticleComment(
  slug: string,
  locale: Locale,
  input: ArticleCommentInput
): Promise<ArticleComment | null> {
  return fetchFromRuntime<ArticleComment>(
    `/content/articles/${encodeURIComponent(slug)}/comments?locale=${encodeURIComponent(locale)}`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    }
  )
}

export async function getRuntimeInsightsForDefaultLocale(): Promise<InsightArticle[]> {
  const runtime = await fetchFromRuntime<InsightListApiResponse>('/content/articles?locale=en')
  if (!runtime?.items?.length) {
    return INSIGHTS
  }
  return mergeInsights(runtime.items, INSIGHTS)
}

export async function getRuntimeInsightBySlugForDefaultLocale(slug: string): Promise<InsightArticle | null> {
  const runtime = await fetchFromRuntime<InsightArticle>(`/content/articles/${encodeURIComponent(slug)}?locale=en`)
  return runtime ?? getInsightBySlug(slug, 'en') ?? null
}
