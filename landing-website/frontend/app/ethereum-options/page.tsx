import IntentResearchPage from '@/components/research/IntentResearchPage'
import { getIntentPage } from '@/lib/intent-pages'
import { getRequestLocale } from '@/lib/request-locale'
import { safeJsonLd, buildBreadcrumbJsonLd, buildFaqJsonLd, PAGE_SEO } from '@/lib/seo'
import { buildRequestPageMetadata } from '@/lib/seo-request'

export async function generateMetadata() {
  const locale = await getRequestLocale()
  const page = getIntentPage('ethereum-options', locale)

  return buildRequestPageMetadata({
    ...PAGE_SEO.ethereumOptions,
    title: page.title,
    description: page.intro,
  })
}

export default async function EthereumOptionsPage() {
  const locale = await getRequestLocale()
  const page = getIntentPage('ethereum-options', locale)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: locale === 'zh' ? '首页' : 'Home', path: '/' },
    { name: page.title, path: PAGE_SEO.ethereumOptions.path },
  ])
  const faqJsonLd = buildFaqJsonLd(page.faqs)

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(faqJsonLd) }}
      />
      <IntentResearchPage locale={locale} pageKey="ethereum-options" />
    </>
  )
}
