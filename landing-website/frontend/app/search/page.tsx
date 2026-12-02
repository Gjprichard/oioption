import type { Metadata } from 'next'
import ResearchSearchPage from '@/components/research/ResearchSearchPage'
import { getRuntimeInsights } from '@/lib/insights-api'
import { localizePath } from '@/lib/locale-routing'
import { DEFAULT_LOCALE, LOCALE_TAGS, type Locale } from '@/lib/locales/config'
import { getRequestLocale } from '@/lib/request-locale'
import {
  getResearchSearchCopy,
  getSearchPageLocale,
  resolveSearchQuery,
  searchResearchResources,
} from '@/lib/research-search'
import { safeJsonLd, buildBreadcrumbJsonLd, DEFAULT_OG_IMAGE, PAGE_SEO, absoluteUrl, titleWithBrand } from '@/lib/seo'

const SEARCH_ALTERNATE_LOCALES: readonly Locale[] = ['en', 'zh']

function buildSearchAlternates() {
  return {
    [LOCALE_TAGS.en]: absoluteUrl(localizePath(PAGE_SEO.search.path, 'en')),
    [LOCALE_TAGS.zh]: absoluteUrl(localizePath(PAGE_SEO.search.path, 'zh')),
    'x-default': absoluteUrl(localizePath(PAGE_SEO.search.path, DEFAULT_LOCALE)),
  }
}

function buildSearchMetadata(locale: Locale, query: string): Metadata {
  const copy = getResearchSearchCopy(locale)
  const canonical = absoluteUrl(localizePath(PAGE_SEO.search.path, locale))
  const hasQuery = query.length > 0
  const title = hasQuery ? titleWithBrand(`${query} | ${copy.pageTitle}`) : titleWithBrand(copy.pageTitle)

  return {
    title,
    description: copy.pageDescription,
    robots: {
      index: false,
      follow: true,
      nocache: true,
      googleBot: {
        index: false,
        follow: true,
        noimageindex: true,
      },
    },
    alternates: {
      canonical,
      languages: buildSearchAlternates(),
    },
    openGraph: {
      title,
      description: copy.pageDescription,
      url: canonical,
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      title,
      description: copy.pageDescription,
      images: [DEFAULT_OG_IMAGE],
    },
  }
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string | string[] }>
}) {
  const resolvedSearchParams = await searchParams
  const locale = getSearchPageLocale(await getRequestLocale())
  const query = resolveSearchQuery(resolvedSearchParams?.q)
  return buildSearchMetadata(locale, query)
}

export const dynamic = 'force-dynamic'

export default async function SearchPage({
  searchParams,
}: {
  searchParams?: Promise<{ q?: string | string[] }>
}) {
  const resolvedSearchParams = await searchParams
  const locale = getSearchPageLocale(await getRequestLocale())
  const query = resolveSearchQuery(resolvedSearchParams?.q)
  const articles = await getRuntimeInsights(locale)
  const results = searchResearchResources({ locale, query, articles })
  const searchPath = localizePath(PAGE_SEO.search.path, locale)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: locale === 'zh' ? '首页' : 'Home', path: localizePath('/', locale) },
    { name: getResearchSearchCopy(locale).pageTitle, path: searchPath },
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />
      <ResearchSearchPage locale={locale} searchPath={searchPath} results={results} />
    </>
  )
}
