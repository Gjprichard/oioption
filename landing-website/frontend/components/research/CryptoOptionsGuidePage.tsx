import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import Link from '@/components/i18n/LocalizedLink'
import type { Locale } from '@/lib/locales/config'
import { getCryptoOptionsGuide } from '@/lib/crypto-options-guide'

export default function CryptoOptionsGuidePage({ locale }: { locale: Locale }) {
  const page = getCryptoOptionsGuide(locale)

  return (
    <main className="min-h-screen">
      <Header />

      <div className="relative overflow-hidden pt-24 pb-16">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute bottom-16 -right-12 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />
        </div>

        <div className="container-main relative z-10 max-w-6xl space-y-10">
          <header className="rounded-[2rem] border border-border-primary bg-gradient-to-br from-bg-card via-bg-primary/80 to-bg-card px-6 py-12 md:px-10">
            <div className="inline-flex rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
              {page.badge}
            </div>
            <h1 className="mt-5 max-w-5xl text-4xl font-bold tracking-[-0.03em] text-gradient md:text-6xl">{page.title}</h1>
            <p className="mt-5 max-w-4xl text-lg leading-8 text-text-secondary">{page.intro}</p>
            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <Link href={page.primaryCtaHref} className="btn-primary px-8 py-3.5 text-center">
                {page.primaryCtaLabel}
              </Link>
              <Link href={page.secondaryCtaHref} className="btn-secondary px-8 py-3.5 text-center">
                {page.secondaryCtaLabel}
              </Link>
            </div>
          </header>

          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {page.summary.map((item) => (
              <div key={item} className="rounded-[1.5rem] border border-border-secondary bg-bg-card/80 p-5">
                <p className="text-sm leading-7 text-text-secondary">{item}</p>
              </div>
            ))}
          </section>

          <section className="rounded-[2rem] border border-primary/20 bg-[radial-gradient(circle_at_top_left,rgba(80,210,120,0.16),transparent_34%),linear-gradient(135deg,rgba(9,18,12,0.96),rgba(7,13,10,0.78))] p-7 shadow-[0_24px_70px_rgba(0,0,0,0.28)] md:p-9">
            <div className="max-w-4xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-light">{page.productLogic.eyebrow}</p>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-text-primary md:text-4xl">{page.productLogic.title}</h2>
              <p className="mt-5 text-base leading-8 text-text-secondary md:text-lg">{page.productLogic.body}</p>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-3">
              {page.productLogic.cards.map((card) => (
                <div key={card.title} className="rounded-[1.5rem] border border-white/10 bg-white/[0.04] p-5">
                  <h3 className="text-lg font-semibold text-text-primary">{card.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-text-secondary">{card.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-5 lg:grid-cols-[0.95fr,1.05fr]">
            <div className="rounded-[1.75rem] border border-amber-400/20 bg-[linear-gradient(180deg,rgba(55,34,6,0.44),rgba(11,18,12,0.72))] p-7">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-200">{page.costThesis.eyebrow}</p>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-text-primary">{page.costThesis.title}</h2>
              <p className="mt-5 text-base leading-8 text-text-secondary">{page.costThesis.punchline}</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-[1.75rem] border border-border-primary bg-bg-card/80 p-6">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
                  {locale === 'zh' ? '显性成本' : 'Visible Cost'}
                </div>
                <p className="mt-4 text-base leading-8 text-text-secondary">{page.costThesis.visibleCost}</p>
              </div>
              <div className="rounded-[1.75rem] border border-red-400/20 bg-red-950/20 p-6">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-red-200">
                  {locale === 'zh' ? '隐性成本' : 'Hidden Cost'}
                </div>
                <p className="mt-4 text-base leading-8 text-text-secondary">{page.costThesis.hiddenCost}</p>
              </div>
            </div>
          </section>

          <section className="space-y-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-light">{page.buyingReasons.eyebrow}</p>
              <h2 className="mt-3 text-3xl font-bold tracking-[-0.03em] text-text-primary">{page.buyingReasons.title}</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {page.buyingReasons.items.map((item, index) => (
                <div key={item.title} className="rounded-[1.75rem] border border-border-primary bg-bg-card/80 p-6">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary-light">
                    {index + 1}
                  </div>
                  <h3 className="mt-5 text-xl font-semibold text-text-primary">{item.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-text-secondary">{item.desc}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-6">
            {page.sections.map((section) => (
              <article
                key={section.title}
                className="rounded-[1.75rem] border border-border-primary bg-[linear-gradient(180deg,rgba(10,18,10,0.88),rgba(11,20,11,0.62))] p-7 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-xl"
              >
                <h2 className="text-2xl font-bold text-text-primary">{section.title}</h2>
                <div className="mt-5 space-y-4 text-text-secondary leading-8">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
                {section.bullets?.length ? (
                  <ul className="mt-6 space-y-3 text-text-secondary">
                    {section.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-3">
                        <span className="mt-1 text-primary-light">-</span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}
          </section>

          <section className="grid gap-6 xl:grid-cols-[1fr,0.95fr]">
            <div className="rounded-[1.75rem] border border-border-primary bg-bg-card/80 p-7">
              <h2 className="text-2xl font-bold text-text-primary">FAQ</h2>
              <div className="mt-6 space-y-4">
                {page.faqs.map((faq) => (
                  <div key={faq.question} className="rounded-[1.25rem] border border-border-secondary bg-bg-secondary/40 p-5">
                    <h3 className="text-lg font-semibold text-text-primary">{faq.question}</h3>
                    <p className="mt-3 text-sm leading-7 text-text-secondary">{faq.answer}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-border-primary bg-bg-card/80 p-7">
              <h2 className="text-2xl font-bold text-text-primary">{locale === 'zh' ? '下一步该看什么' : 'What to open next'}</h2>
              <div className="mt-6 grid gap-4">
                {page.relatedPages.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="rounded-[1.25rem] border border-border-secondary bg-bg-secondary/40 p-5 transition-colors hover:border-primary/50"
                  >
                    <h3 className="text-lg font-semibold text-text-primary">{item.title}</h3>
                    <p className="mt-2 text-sm leading-7 text-text-secondary">{item.description}</p>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        </div>
      </div>

      <Footer />
    </main>
  )
}
