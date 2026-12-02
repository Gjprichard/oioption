import CryptoOptionsGuidePage from '@/components/research/CryptoOptionsGuidePage'
import { getCryptoOptionsGuide } from '@/lib/crypto-options-guide'
import { getRequestLocale } from '@/lib/request-locale'
import { safeJsonLd, buildBreadcrumbJsonLd, buildFaqJsonLd, PAGE_SEO } from '@/lib/seo'
import { buildRequestPageMetadata } from '@/lib/seo-request'

export async function generateMetadata() {
  const locale = await getRequestLocale()
  const page = getCryptoOptionsGuide(locale)

  return buildRequestPageMetadata({
    ...PAGE_SEO.cryptoOptions,
    title: page.title,
    description: page.intro,
  })
}

export default async function CryptoOptionsPage() {
  const locale = await getRequestLocale()
  const page = getCryptoOptionsGuide(locale)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: locale === 'zh' ? '首页' : 'Home', path: '/' },
    { name: page.title, path: PAGE_SEO.cryptoOptions.path },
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
      <CryptoOptionsGuidePage locale={locale} />
    </>
  )
}
