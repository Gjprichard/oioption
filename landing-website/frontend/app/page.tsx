import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import MarketDesk from '@/components/home/MarketDesk'
import { PAGE_SEO } from '@/lib/seo'
import { buildRequestPageMetadata } from '@/lib/seo-request'
import { safeJsonLd, absoluteUrl } from '@/lib/seo'

const homepageFaq = [
  {
    question: 'What does OIOption track for crypto options?',
    answer:
      'OIOption tracks BTC and ETH options open interest, strike and expiry structure, implied volatility, skew, market state, activity and evidence-labelled crypto market context.',
  },
  {
    question: 'What is the OIOption crypto market narrative?',
    answer:
      'The crypto market narrative is a public evidence summary that combines options structure, market signals, macro pressure, news events, search attention and delayed whale-flow research while keeping observations separate from interpretation.',
  },
  {
    question: 'Is OIOption a trading venue?',
    answer:
      'Public OIOption pages are read-only research and delayed market snapshots. Authenticated and enterprise workflows may include risk controls, RFQ and execution support subject to plan, jurisdiction and review.',
  },
]

const homepageJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${absoluteUrl('/')}#webpage`,
      name: PAGE_SEO.home.title,
      description: PAGE_SEO.home.description,
      url: absoluteUrl('/'),
      about: [
        'crypto open interest',
        'BTC options',
        'ETH options',
      ],
    },
    {
      '@type': 'SoftwareApplication',
      name: 'OIOption',
      applicationCategory: 'FinanceApplication',
      applicationSubCategory: 'Crypto market data and options analytics',
      operatingSystem: 'Web',
      url: absoluteUrl('/'),
      description: PAGE_SEO.home.description,
      featureList: [
        'BTC and ETH options open interest analytics',
        'Implied volatility and skew research',
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: homepageFaq.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    },
  ],
}

export function generateMetadata() {
  return buildRequestPageMetadata(PAGE_SEO.home)
}

export default function Home() {
  return (
    <main className="min-h-screen bg-bg-primary">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(homepageJsonLd) }} />
      <Header />
      <MarketDesk />
      <Footer />
    </main>
  )
}
