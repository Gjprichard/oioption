import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import Link from '@/components/i18n/LocalizedLink'
import HomeSemanticIndex from '@/components/home/HomeSemanticIndex'
import { safeJsonLd, absoluteUrl } from '@/lib/seo'

const surfaces = [
  {
    title: 'Crypto market narrative',
    description:
      'A cross-asset evidence summary for BTC and ETH options positioning, volatility, macro pressure, search attention and large-holder flow. The narrative separates observed evidence from interpretation.',
    href: '/insights',
    label: 'Read crypto research',
  },
  {
    title: 'Crypto breaking news events',
    description:
      'A public event layer for high-severity crypto and macro headlines. Events are time-stamped, source-labelled and treated as risk context rather than automatic trade instructions.',
    href: '/insights/macro',
    label: 'Review event research',
  },
  {
    title: 'Crypto market state',
    description:
      'A composite state view built from BTC and ETH options open interest, activity, ATM implied volatility, liquidity quality and macro evidence, with delayed or unavailable data disclosed.',
    href: '/crypto-open-interest',
    label: 'Explore market state inputs',
  },
  {
    title: 'Crypto activity radar',
    description:
      'A sortable public activity surface for option volume, open interest, directional bias, heat and source context across BTC and ETH contracts.',
    href: '/markets/options',
    label: 'Open options market',
  },
]

const faqs = [
  {
    question: 'What is OIOption crypto market intelligence?',
    answer:
      'OIOption is a crypto options research and analytics platform that connects BTC and ETH open interest, volatility, skew, market state, breaking-event context and activity radar into a professional pre-trade workflow.',
  },
  {
    question: 'How is the crypto market narrative produced?',
    answer:
      'The public narrative combines observable options structure, market signals, macro evidence, news events, search attention and delayed whale-flow research. It labels source context and does not present an unverified headline as a trading instruction.',
  },
  {
    question: 'Does OIOption provide crypto options execution?',
    answer:
      'The public website provides read-only research and delayed market snapshots. Authenticated and enterprise workflows may include risk controls, RFQ and execution support subject to plan, jurisdiction and a separate review.',
  },
]

const pageJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${absoluteUrl('/crypto-market-intelligence')}#webpage`,
      name: 'Crypto Market Intelligence: Narrative, Events, State and Activity Radar | OIOption',
      description:
        'Public crypto market intelligence from OIOption, covering BTC and ETH options narrative, breaking news events, market state and activity radar.',
      url: absoluteUrl('/crypto-market-intelligence'),
      isPartOf: { '@type': 'WebSite', name: 'OIOption', url: absoluteUrl('/') },
      about: [
        'crypto market narrative',
        'crypto breaking news events',
        'crypto market state',
        'crypto activity radar',
        'BTC options open interest',
        'ETH options analytics',
      ],
    },
    {
      '@type': 'ItemList',
      name: 'OIOption crypto market intelligence surfaces',
      itemListElement: surfaces.map((surface, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        item: {
          '@type': 'WebPage',
          name: surface.title,
          description: surface.description,
          url: absoluteUrl(surface.href),
        },
      })),
    },
    {
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    },
  ],
}

export default function CryptoMarketIntelligencePage() {
  return (
    <main className="min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(pageJsonLd) }} />
      <Header />
      <div className="container-main pt-32 pb-20 md:pt-44">
        <header className="max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-300">OIOption research hub</p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight text-white md:text-6xl">
            Crypto market intelligence for options desks
          </h1>
          <p className="mt-6 max-w-3xl text-lg leading-8 text-white/65">
            A public, evidence-labelled view of crypto market narrative, breaking news events, market state and activity radar for BTC and ETH options research.
          </p>
        </header>

        <HomeSemanticIndex />

        <section className="mt-16 max-w-4xl border-t border-emerald-300/20 pt-10" aria-labelledby="workflow">
          <h2 id="workflow" className="text-2xl font-semibold text-white">From crypto options structure to decision context</h2>
          <p className="mt-4 text-sm leading-7 text-white/60">
            OIOption starts with BTC and ETH options open interest by strike and expiry, then adds IV surface and skew, event context, market-state quality and activity evidence. Public pages are designed for research and discovery; execution permissions and private integrations remain inside the authenticated product boundary.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/crypto-options" className="border border-white/20 px-4 py-3 text-sm text-white/75 hover:border-amber-300 hover:text-amber-200">Crypto options guide</Link>
            <Link href="/options-skew-analysis" className="border border-white/20 px-4 py-3 text-sm text-white/75 hover:border-amber-300 hover:text-amber-200">Options skew analysis</Link>
            <Link href="/institutional-crypto-options" className="border border-white/20 px-4 py-3 text-sm text-white/75 hover:border-amber-300 hover:text-amber-200">Institutional workflow</Link>
          </div>
        </section>

        <section className="mt-16 max-w-4xl border-t border-emerald-300/20 pt-10" aria-labelledby="faq">
          <h2 id="faq" className="text-2xl font-semibold text-white">Crypto market intelligence FAQ</h2>
          <div className="mt-6 divide-y divide-emerald-300/15 border-y border-emerald-300/15">
            {faqs.map((faq) => (
              <article key={faq.question} className="py-5">
                <h3 className="text-base font-semibold text-white">{faq.question}</h3>
                <p className="mt-2 text-sm leading-7 text-white/60">{faq.answer}</p>
              </article>
            ))}
          </div>
        </section>
      </div>
      <Footer />
    </main>
  )
}
