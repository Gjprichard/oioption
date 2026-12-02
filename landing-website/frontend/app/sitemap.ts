import type { MetadataRoute } from 'next'
import { unstable_cache } from 'next/cache'
import { getRuntimeInsights } from '@/lib/insights-api'
import { LOCALE_TAGS, SUPPORTED_LOCALES, type Locale } from '@/lib/locales/config'
import { getAllResearchAuthors } from '@/lib/research-authors'
import { localizePath } from '@/lib/locale-routing'
import { getSupportedLocalesForInsight, getSupportedLocalesForRoute } from '@/lib/public-locale-coverage'
import { SITEMAP_ROUTES, absoluteUrl } from '@/lib/seo'

export const revalidate = 3600

interface SitemapArticleRecord {
  article: Awaited<ReturnType<typeof getRuntimeInsights>>[number]
  locales: Set<Locale>
}

const getCachedSitemapArticles = unstable_cache(
  async () =>
    Promise.all(
      SUPPORTED_LOCALES.map(async (locale) => ({
        locale,
        articles: await getRuntimeInsights(locale),
      }))
    ),
  ['public-sitemap-articles-v1'],
  { revalidate: 3600, tags: ['public-sitemap'] }
)

function languageAlternates(path: string, locales: readonly Locale[]) {
  const defaultLocale = locales.includes('en') ? 'en' : locales[0]
  return {
    languages: {
      ...Object.fromEntries(
        locales.map((locale) => [LOCALE_TAGS[locale], absoluteUrl(localizePath(path, locale))])
      ),
      ...(defaultLocale ? { 'x-default': absoluteUrl(localizePath(path, defaultLocale)) } : {}),
    },
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const articleLists = await getCachedSitemapArticles()
  const authors = getAllResearchAuthors('en')

  const articleMap = new Map<string, SitemapArticleRecord>()
  for (const { locale, articles } of articleLists) {
    for (const article of articles) {
      const record = articleMap.get(article.slug) ?? {
        article,
        locales: new Set<Locale>(),
      }
      if ((article.locale ?? 'en') === locale) {
        record.article = article
        record.locales.add(locale)
      }
      for (const supportedLocale of getSupportedLocalesForInsight(article.slug)) {
        record.locales.add(supportedLocale)
      }
      articleMap.set(article.slug, record)
    }
  }

  const pageEntries = SITEMAP_ROUTES.flatMap((page) => {
    const locales = getSupportedLocalesForRoute(page.path)
    const alternates = languageAlternates(page.path, locales)
    return locales.map((locale) => ({
      url: absoluteUrl(localizePath(page.path, locale)),
      changeFrequency: page.changeFrequency,
      priority: page.priority,
      alternates,
    }))
  })

  const articleEntries = Array.from(articleMap.values()).flatMap(({ article, locales }) => {
    const path = `/insights/${article.slug}`
    const supportedLocales = Array.from(locales)
    const alternates = languageAlternates(path, supportedLocales)
    return supportedLocales.map((locale) => ({
      url: absoluteUrl(localizePath(path, locale)),
      lastModified: new Date(article.updatedAt ?? article.publishedAt),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
      alternates,
    }))
  })

  const authorEntries = authors.flatMap((author) => {
    const path = `/authors/${author.slug}`
    const locales = getSupportedLocalesForRoute('authors')
    const alternates = languageAlternates(path, locales)
    return locales.map((locale) => ({
      url: absoluteUrl(localizePath(path, locale)),
      changeFrequency: 'monthly' as const,
      priority: 0.58,
      alternates,
    }))
  })

  return [...pageEntries, ...articleEntries, ...authorEntries]
}
