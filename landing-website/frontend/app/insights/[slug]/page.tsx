import { notFound } from 'next/navigation'
import InsightArticleContent from '@/components/insights/InsightArticleContent'
import { getRuntimeInsightBySlug } from '@/lib/insights-api'
import { getInsightsUi } from '@/lib/insights'
import { LOCALE_TAGS, isSupportedLocale, type Locale } from '@/lib/locales/config'
import { localizePath } from '@/lib/locale-routing'
import { getRequestLocale } from '@/lib/request-locale'
import { getResearchAuthor, getResearchAuthorByArticleSlug, getResearchAuthorProfilePath } from '@/lib/research-authors'
import { absoluteUrl, safeJsonLd, buildArticleJsonLd, buildBreadcrumbJsonLd } from '@/lib/seo'
import { getLocalizedLanguageAlternatesForLocales } from '@/lib/seo-request'
import { getCanonicalLocaleForInsight, getSupportedLocalesForInsight } from '@/lib/public-locale-coverage'
import { getPrimaryTopicClusterForArticle, getTopicClustersForArticle, getTopicKeywordsForArticle } from '@/lib/topic-clusters'

export const dynamic = 'force-dynamic'

function getArticleSupportedLocales(article: { slug: string; locale?: Locale | string | null }) {
  const locales = new Set<Locale>(getSupportedLocalesForInsight(article.slug))
  if (isSupportedLocale(article.locale)) {
    locales.add(article.locale)
  }
  return Array.from(locales)
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params
  const locale = await getRequestLocale()
  const article = await getRuntimeInsightBySlug(resolvedParams.slug, locale)

  if (!article) {
    return {}
  }

  const path = `/insights/${article.slug}`
  const supportedLocales = getArticleSupportedLocales(article)
  const canonicalLocale = supportedLocales.includes(locale)
    ? locale
    : getCanonicalLocaleForInsight(article.slug, locale)
  const canonical = absoluteUrl(localizePath(path, canonicalLocale))
  const topicKeywords = getTopicKeywordsForArticle(article, locale)

  return {
    title: `${article.title} | OIOption`,
    description: article.description,
    keywords: topicKeywords,
    robots: {
      index: supportedLocales.includes(locale),
      follow: supportedLocales.includes(locale),
      googleBot: {
        index: supportedLocales.includes(locale),
        follow: supportedLocales.includes(locale),
        ...(supportedLocales.includes(locale) ? {} : { noimageindex: true }),
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    alternates: {
      canonical,
      languages: getLocalizedLanguageAlternatesForLocales(path, supportedLocales),
    },
    openGraph: {
      title: article.title,
      description: article.description,
      url: canonical,
      type: 'article',
      images: ['/logo.png'],
    },
    twitter: {
      title: article.title,
      description: article.description,
      images: ['/logo.png'],
    },
  }
}

export default async function InsightArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params
  const locale = await getRequestLocale()
  const article = await getRuntimeInsightBySlug(resolvedParams.slug, locale)

  if (!article) {
    notFound()
  }

  const path = `/insights/${article.slug}`
  const supportedLocales = getArticleSupportedLocales(article)
  const structuredLocale = supportedLocales.includes(locale)
    ? locale
    : getCanonicalLocaleForInsight(article.slug, locale)
  const author = article.authorSlug
    ? getResearchAuthor(article.authorSlug, structuredLocale)
    : getResearchAuthorByArticleSlug(article.slug, structuredLocale)
  const authorUrl = author ? getResearchAuthorProfilePath(author.slug, structuredLocale) : undefined
  const topicClusters = getTopicClustersForArticle(article, structuredLocale)
  const primaryTopic = getPrimaryTopicClusterForArticle(article, structuredLocale)
  const articleJsonLd = buildArticleJsonLd({
    ...article,
    authorUrl,
    inLanguage: LOCALE_TAGS[structuredLocale],
    articleSection: primaryTopic?.title ?? article.category,
    keywords: getTopicKeywordsForArticle(article, structuredLocale),
    about: topicClusters.map((cluster) => ({
      name: cluster.title,
      path: cluster.path,
    })),
    path: absoluteUrl(localizePath(path, structuredLocale)),
  })
  const copy = getInsightsUi(structuredLocale)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: structuredLocale === 'zh' ? '首页' : 'Home', path: localizePath('/', structuredLocale) },
    { name: copy.pageTitle, path: localizePath('/insights', structuredLocale) },
    { name: article.title, path: localizePath(path, structuredLocale) },
  ])

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />
      <InsightArticleContent slug={resolvedParams.slug} initialArticle={article} />
    </>
  )
}
