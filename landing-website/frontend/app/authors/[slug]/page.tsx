import { notFound } from 'next/navigation'
import ResearchAuthorProfilePage from '@/components/research/ResearchAuthorProfilePage'
import { getRequestLocale } from '@/lib/request-locale'
import { getResearchAuthor } from '@/lib/research-authors'
import { safeJsonLd, buildBreadcrumbJsonLd, buildProfilePageJsonLd } from '@/lib/seo'
import { getRequestCanonicalUrl, getRequestLanguageAlternates } from '@/lib/seo-request'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params
  const locale = await getRequestLocale()
  const author = getResearchAuthor(resolvedParams.slug, locale)

  if (!author) {
    return {}
  }

  const canonical = await getRequestCanonicalUrl(`/authors/${author.slug}`)

  return {
    title: `${author.name} | OIOption`,
    description: author.shortBio,
    alternates: {
      canonical,
      languages: getRequestLanguageAlternates(`/authors/${author.slug}`),
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    openGraph: {
      title: author.name,
      description: author.shortBio,
      url: canonical,
      type: 'profile',
      images: ['/logo.png'],
    },
    twitter: {
      title: author.name,
      description: author.shortBio,
      images: ['/logo.png'],
    },
  }
}

export default async function AuthorProfileRoute({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params
  const locale = await getRequestLocale()
  const author = getResearchAuthor(resolvedParams.slug, locale)

  if (!author) {
    notFound()
  }

  const canonicalPath = `/authors/${author.slug}`
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: locale === 'zh' ? '首页' : 'Home', path: '/' },
    { name: locale === 'zh' ? '研究作者' : 'Research Authors', path: '/authors' },
    { name: author.name, path: canonicalPath },
  ])
  const profileJsonLd = buildProfilePageJsonLd({
    path: await getRequestCanonicalUrl(canonicalPath),
    name: author.name,
    description: author.longBio,
    role: author.role,
    focusAreas: author.focusAreas,
  })

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(profileJsonLd) }}
      />
      <ResearchAuthorProfilePage locale={locale} author={author} />
    </>
  )
}
