import ResearchAuthorsPage from '@/components/research/ResearchAuthorsPage'
import { getRequestLocale } from '@/lib/request-locale'
import { LOCALE_TAGS } from '@/lib/locales/config'
import { getAllResearchAuthors, getResearchAuthorsUi } from '@/lib/research-authors'
import { safeJsonLd, buildBreadcrumbJsonLd, buildCollectionPageJsonLd, buildItemListJsonLd, PAGE_SEO } from '@/lib/seo'
import { buildRequestPageMetadata } from '@/lib/seo-request'
import { getFeaturedTopicClusters } from '@/lib/topic-clusters'

export async function generateMetadata() {
  const locale = await getRequestLocale()
  const copy = getResearchAuthorsUi(locale)

  return buildRequestPageMetadata({
    ...PAGE_SEO.authors,
    title: copy.pageTitle,
    description: copy.pageDescription,
  })
}

export default async function AuthorsPage() {
  const locale = await getRequestLocale()
  const copy = getResearchAuthorsUi(locale)
  const authors = getAllResearchAuthors(locale)
  const topicClusters = getFeaturedTopicClusters(locale)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: locale === 'zh' ? '首页' : 'Home', path: '/' },
    { name: copy.pageTitle, path: PAGE_SEO.authors.path },
  ])
  const collectionJsonLd = buildCollectionPageJsonLd({
    path: PAGE_SEO.authors.path,
    name: copy.pageTitle,
    description: copy.pageDescription,
    inLanguage: LOCALE_TAGS[locale],
    about: topicClusters.map((cluster) => ({
      name: cluster.title,
      path: cluster.path,
    })),
  })
  const itemListJsonLd = buildItemListJsonLd({
    items: authors.map((author) => ({
      type: 'Person',
      name: author.name,
      path: `/authors/${author.slug}`,
      description: author.shortBio,
    })),
  })

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(itemListJsonLd) }}
      />
      <ResearchAuthorsPage locale={locale} />
    </>
  )
}
