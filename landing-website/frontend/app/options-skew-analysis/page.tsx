import { safeJsonLd, buildBreadcrumbJsonLd, buildSoftwareApplicationJsonLd, PAGE_SEO } from '@/lib/seo'
import { buildRequestPageMetadata } from '@/lib/seo-request'
import { OPEN_INTEREST_PAGES } from '@/lib/open-interest-pages'
import OpenInterestLanding from '@/components/seo/OpenInterestLanding'

const pageConfig = PAGE_SEO.optionsSkewAnalysis
const softwareApplicationJsonLd = buildSoftwareApplicationJsonLd(pageConfig)
const breadcrumbJsonLd = buildBreadcrumbJsonLd([
  { name: 'Home', path: '/' },
  { name: 'Options Skew Analysis', path: pageConfig.path },
])

export function generateMetadata() {
  return buildRequestPageMetadata(pageConfig)
}

export default function OptionsSkewAnalysisPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(softwareApplicationJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />
      <OpenInterestLanding page={OPEN_INTEREST_PAGES.optionsSkewAnalysis} />
    </>
  )
}
