import InsightsPageContent from '@/components/insights/InsightsPageContent'
import { getRuntimeInsights } from '@/lib/insights-api'
import {
  getInsightArticlePillar,
  getInsightPillarPage,
  type InsightPillar,
} from '@/lib/insights'
import type { Locale } from '@/lib/locales/config'
import { LOCALE_TAGS } from '@/lib/locales/config'
import { localizePath } from '@/lib/locale-routing'
import { safeJsonLd, buildCollectionPageJsonLd, buildItemListJsonLd } from '@/lib/seo'
import { getFeaturedTopicClusters } from '@/lib/topic-clusters'

export async function renderInsightsRoutePage(locale: Locale, pillar: InsightPillar) {
  const initialArticles = await getRuntimeInsights(locale)
  const visibleArticles = initialArticles.filter((article) => getInsightArticlePillar(article) === pillar)
  const topicClusters = getFeaturedTopicClusters(locale)
  const page = getInsightPillarPage(locale, pillar)
  const localizedPath = localizePath(page.path, locale)
  const collectionJsonLd = buildCollectionPageJsonLd({
    path: localizedPath,
    name: page.title,
    description: page.description,
    inLanguage: LOCALE_TAGS[locale],
    about: topicClusters.map((cluster) => ({
      name: cluster.title,
      path: cluster.path,
    })),
  })
  const itemListJsonLd = buildItemListJsonLd({
    items: visibleArticles.map((article) => ({
      type: 'Article',
      name: article.title,
      path: localizePath(`/insights/${article.slug}`, locale),
      description: article.description,
      datePublished: article.publishedAt,
      authorName: article.author,
    })),
  })

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(itemListJsonLd) }}
      />
      <InsightsPageContent initialArticles={initialArticles} initialPillar={pillar} />
    </>
  )
}
