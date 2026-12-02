import { DEFAULT_OG_IMAGE, SITE_NAME, absoluteUrl, robotsContent, titleWithBrand } from '@/lib/seo'
import { getRequestCanonicalUrl, getRequestLanguageAlternates } from '@/lib/seo-request'

interface PageHeadProps {
  title: string
  description: string
  path: string
  noindex?: boolean
}

export default async function PageHead({ title, description, path, noindex = false }: PageHeadProps) {
  const pageTitle = titleWithBrand(title)
  const canonical = await getRequestCanonicalUrl(path)
  const alternates = getRequestLanguageAlternates(path)
  const robots = robotsContent(noindex)
  const imageUrl = absoluteUrl(DEFAULT_OG_IMAGE)

  return (
    <>
      <title>{pageTitle}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={robots} />
      <meta name="googlebot" content={robots} />
      <link rel="canonical" href={canonical} />
      {Object.entries(alternates).map(([hrefLang, href]) => (
        <link key={hrefLang} rel="alternate" hrefLang={hrefLang} href={href} />
      ))}
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:image" content={imageUrl} />
      <meta name="twitter:card" content="summary" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageUrl} />
    </>
  )
}
