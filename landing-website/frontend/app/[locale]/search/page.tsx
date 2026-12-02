import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'
import ResearchSearchPage from '@/components/research/ResearchSearchPage'
import { getRuntimeInsights } from '@/lib/insights-api'
import { localizePath } from '@/lib/locale-routing'
import { DEFAULT_LOCALE, LOCALE_TAGS, isSupportedLocale, type Locale } from '@/lib/locales/config'
import {
  getResearchSearchCopy,
  getSearchPageLocale,
  isSearchPageLocale,
  resolveSearchQuery,
  searchResearchResources,
} from '@/lib/research-search'
import { safeJsonLd, buildBreadcrumbJsonLd, DEFAULT_OG_IMAGE, PAGE_SEO, absoluteUrl, titleWithBrand } from '@/lib/seo'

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

export function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams?: Promise<{ q?: string | string[] }>
}) {
  return resolveSearchMetadata(params, searchParams)
}

async function resolveSearchMetadata(
  params: Promise<{ locale: string }>,
  searchParams?: Promise<{ q?: string | string[] }>
) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  if (!isSupportedLocale(resolvedParams.locale)) {
    return {}
  }

  const locale = getSearchPageLocale(resolvedParams.locale)
  const query = resolveSearchQuery(resolvedSearchParams?.q)
  return buildSearchMetadata(locale, query)
}

export const dynamic = 'force-dynamic'

export default async function LocalizedSearchPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>
  searchParams?: Promise<{ q?: string | string[] }>
}) {
  const resolvedParams = await params
  const resolvedSearchParams = await searchParams
  if (!isSupportedLocale(resolvedParams.locale)) {
    notFound()
  }

  const requestedLocale = resolvedParams.locale as Locale
  if (!isSearchPageLocale(requestedLocale)) {
    permanentRedirect(localizePath(PAGE_SEO.search.path, getSearchPageLocale(requestedLocale)))
  }

  const locale = getSearchPageLocale(requestedLocale)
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
