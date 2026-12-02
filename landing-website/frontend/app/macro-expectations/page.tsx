import MacroExpectationPage from '@/components/research/MacroExpectationPage'
import { buildPublicResearchDatasetJsonLd, getPublicResearchPage } from '@/lib/public-research-pages'
import {
  PAGE_SEO,
  buildBreadcrumbJsonLd,
  buildSoftwareApplicationJsonLd,
  buildWebPageJsonLd,
  safeJsonLd,
} from '@/lib/seo'
import { buildRequestPageMetadata } from '@/lib/seo-request'

const publicResearchPage = getPublicResearchPage(PAGE_SEO.macroExpectations.path)

export async function generateMetadata() {
  const metadata = await buildRequestPageMetadata(PAGE_SEO.macroExpectations)

  return {
    ...metadata,
    keywords: publicResearchPage?.keywords,
  }
}

export default function Page() {
  const webPageJsonLd = buildWebPageJsonLd({
    path: PAGE_SEO.macroExpectations.path,
    name: PAGE_SEO.macroExpectations.title,
    description: publicResearchPage?.geoSummary ?? PAGE_SEO.macroExpectations.description,
    about: [
      { name: 'Macro expectations' },
      { name: 'Prediction-market probabilities' },
      { name: 'Official macro data pressure' },
      { name: 'Crypto asset repricing risk' },
    ],
  })
  const softwareApplicationJsonLd = buildSoftwareApplicationJsonLd(PAGE_SEO.macroExpectations)
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: 'Home', path: '/' },
    { name: PAGE_SEO.macroExpectations.title, path: PAGE_SEO.macroExpectations.path },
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
      <MacroExpectationPage />
    </>
  )
}
