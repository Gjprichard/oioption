import type { Metadata } from 'next'
import './globals.css'
import { I18nProvider } from '@/lib/i18n'
import { hasRequestLocalePrefix, getRequestLocale } from '@/lib/request-locale'
import {
  safeJsonLd,
  DEFAULT_OG_IMAGE,
  PAGE_SEO,
  buildOrganizationJsonLd,
  buildWebSiteJsonLd,
  TOPICAL_SEO_KEYWORDS,
  siteOrigin,
} from '@/lib/seo'

const metadataBase = new URL(siteOrigin)
const organizationJsonLd = buildOrganizationJsonLd()
const webSiteJsonLd = buildWebSiteJsonLd()
const googleSiteVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim()
const bingSiteVerification = process.env.BING_SITE_VERIFICATION?.trim()

const verification =
  googleSiteVerification || bingSiteVerification
    ? {
        ...(googleSiteVerification ? { google: googleSiteVerification } : {}),
        ...(bingSiteVerification ? { other: { 'msvalidate.01': bingSiteVerification } } : {}),
      }
    : undefined

export const metadata: Metadata = {
  metadataBase,
  title: PAGE_SEO.home.title,
  description: PAGE_SEO.home.description,
  keywords: TOPICAL_SEO_KEYWORDS,
  authors: [{ name: 'OIOption Team' }],
  applicationName: 'OIOption',
  category: 'finance',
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
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
  openGraph: {
    title: PAGE_SEO.home.title,
    description: PAGE_SEO.home.description,
    type: 'website',
    siteName: 'OIOption',
    url: siteOrigin,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 512,
        height: 512,
        alt: 'OIOption',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: PAGE_SEO.home.title,
    description: PAGE_SEO.home.description,
    images: [DEFAULT_OG_IMAGE],
  },
  verification,
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const locale = await getRequestLocale()
  const routeLocaleLocked = await hasRequestLocalePrefix()

  return (
    <html lang={locale} className="scroll-smooth" suppressHydrationWarning>
      <head>
        <link rel="alternate" type="text/plain" title="OIOption LLM index" href={`${siteOrigin}/llms.txt`} />
        <link rel="alternate" type="text/plain" title="OIOption extended LLM index" href={`${siteOrigin}/llms-full.txt`} />
        <link rel="alternate" type="application/json" title="OIOption research index" href={`${siteOrigin}/research-index.json`} />
        <link rel="alternate" type="application/rss+xml" title="OIOption research feed" href={`${siteOrigin}/feed.xml`} />
      </head>
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(webSiteJsonLd) }}
        />
        {/* 背景效果层 */}
        <div className="particles-bg" />
        <div className="grid-bg fixed inset-0 pointer-events-none z-0" />
        
        {/* 主内容 */}
        <I18nProvider initialLocale={locale} routeLocaleLocked={routeLocaleLocked}>
          <div className="relative z-10">
            {children}
          </div>
        </I18nProvider>
      </body>
    </html>
  )
}
