import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import Link from '@/components/i18n/LocalizedLink'
import type { Locale } from '@/lib/locales/config'
import { getIntentPage, type IntentPageKey } from '@/lib/intent-pages'

export default function IntentResearchPage({
  locale,
  pageKey,
}: {
  locale: Locale
  pageKey: IntentPageKey
}) {
  const page = getIntentPage(pageKey, locale)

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
              <h2 className="text-2xl font-bold text-text-primary">{locale === 'zh' ? '继续深入' : 'Open next'}</h2>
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
