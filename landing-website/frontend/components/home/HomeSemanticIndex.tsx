import Link from '@/components/i18n/LocalizedLink'

const signals = [
  {
    title: 'Crypto market narrative',
    body: 'Cross-asset evidence connecting BTC and ETH options positioning, volatility, macro pressure, news events, search attention and large-holder flow.',
    href: '/crypto-market-intelligence',
  },
  {
    title: 'Crypto breaking news events',
    body: 'Time-stamped, source-labelled event context for crypto and macro risk. Public events are evidence for review, not automatic trade instructions.',
    href: '/insights/macro',
  },
  {
    title: 'Crypto market state',
    body: 'A quality-aware state view built from BTC and ETH open interest, activity, ATM IV, liquidity and macro evidence with delayed data disclosed.',
    href: '/crypto-open-interest',
  },
  {
    title: 'Crypto activity radar',
    body: 'A public activity surface for option volume, open interest, directional bias, heat and source context across BTC and ETH contracts.',
    href: '/markets/options',
  },
]

export default function HomeSemanticIndex() {
  return (
    <section className="container-main w-full min-w-0 border-t border-emerald-300/15 py-10 md:py-14" aria-labelledby="crypto-intelligence-signals">
      <div className="max-w-3xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-300">Crypto options research</p>
        <h2 id="crypto-intelligence-signals" className="mt-3 text-2xl font-semibold text-white md:text-3xl">Crypto market narrative, state and activity signals</h2>
        <p className="mt-4 text-sm leading-7 text-white/55">
          OIOption brings together public crypto options structure and evidence-labelled market context so searchers, analysts and professional desks can start from the same BTC and ETH research surface.
        </p>
      </div>
      <div className="mt-8 grid gap-px border border-emerald-300/15 bg-emerald-300/10 sm:grid-cols-2 lg:grid-cols-4">
        {signals.map((signal) => (
          <article key={signal.title} className="bg-[#0b160e] p-5">
            <h3 className="text-base font-semibold text-white">{signal.title}</h3>
            <p className="mt-3 text-sm leading-6 text-white/55">{signal.body}</p>
            <Link href={signal.href} className="mt-5 inline-flex text-xs font-semibold uppercase tracking-[0.12em] text-emerald-200/75 hover:text-amber-200">Explore signal</Link>
          </article>
        ))}
      </div>
    </section>
  )
}
