import WhaleFlowRadarPage from '@/components/research/WhaleFlowRadarPage'
import { buildPublicResearchDatasetJsonLd, getPublicResearchPage } from '@/lib/public-research-pages'
import {
  PAGE_SEO,
  buildBreadcrumbJsonLd,
  buildSoftwareApplicationJsonLd,
  buildWebPageJsonLd,
  safeJsonLd,
} from '@/lib/seo'
import { buildRequestPageMetadata } from '@/lib/seo-request'

const publicResearchPage = getPublicResearchPage(PAGE_SEO.whaleFlowRadar.path)

export async function generateMetadata() {
  const metadata = await buildRequestPageMetadata(PAGE_SEO.whaleFlowRadar)

  return {
    ...metadata,
    keywords: publicResearchPage?.keywords,
  }
}

export default function Page() {
  const webPageJsonLd = buildWebPageJsonLd({
    path: PAGE_SEO.whaleFlowRadar.path,
    name: PAGE_SEO.whaleFlowRadar.title,
    description: publicResearchPage?.geoSummary ?? PAGE_SEO.whaleFlowRadar.description,
    about: [
      { name: 'Bitcoin whale addresses' },
      { name: 'Ethereum top accounts' },
      { name: 'Large-address balance deltas' },
      { name: 'Exchange inflow pressure proxy' },
    ],
  })
  const softwareApplicationJsonLd = buildSoftwareApplicationJsonLd(PAGE_SEO.whaleFlowRadar)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: 'Market Research', path: '/insights' },
    { name: PAGE_SEO.whaleFlowRadar.title, path: PAGE_SEO.whaleFlowRadar.path },
  ])
  const datasetJsonLd = publicResearchPage ? buildPublicResearchDatasetJsonLd(publicResearchPage) : null

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(webPageJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(softwareApplicationJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }} />
      {datasetJsonLd ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(datasetJsonLd) }} />
      ) : null}
      <WhaleFlowRadarPage />
    </>
  )
}
