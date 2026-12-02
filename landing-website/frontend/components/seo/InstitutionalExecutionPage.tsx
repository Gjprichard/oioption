import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import Link from '@/components/i18n/LocalizedLink'
import { getInstitutionalExecutionPage } from '@/lib/institutional-execution'
import { getRequestLocale } from '@/lib/request-locale'
import { localizePath } from '@/lib/locale-routing'
import { LOCALE_TAGS } from '@/lib/locales/config'
import {
  safeJsonLd,
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildItemListJsonLd,
  buildSoftwareApplicationJsonLd,
  buildWebPageJsonLd,
} from '@/lib/seo'

export default async function InstitutionalExecutionPage() {
  const locale = await getRequestLocale()
  const page = getInstitutionalExecutionPage(locale)
  const localizedPath = localizePath(page.path, locale)
  const homeLabel = locale === 'zh' ? '首页' : 'Home'
  const workflowLabel = locale === 'zh' ? '工作流' : 'Workflow'
  const capabilityLabel = locale === 'zh' ? '核心能力' : 'Core Capabilities'
  const relatedLabel = locale === 'zh' ? '相关能力' : 'Related Capabilities'
  const webPageJsonLd = buildWebPageJsonLd({
    path: localizedPath,
    name: page.title,
    description: page.intro,
    inLanguage: LOCALE_TAGS[locale],
    about: [
      {
        name: page.title,
      },
      {
        name: locale === 'zh' ? '期权风控门' : 'Options risk gate',
      },
      {
        name: locale === 'zh' ? '爆仓价格带' : 'Liquidation entry bands',
      },
    ],
  })
  const softwareApplicationJsonLd = buildSoftwareApplicationJsonLd({
    path: localizedPath,
    title: page.title,
    description: page.intro,
  })
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: homeLabel, path: localizePath('/', locale) },
    { name: page.title, path: localizedPath },
  ])
  const itemListJsonLd = buildItemListJsonLd({
    items: page.workflowSteps.map((step) => ({
      type: 'WebPage',
      name: step.title,
      path: localizePath(step.href, locale),
      description: step.description,
    })),
  })

  return (
    <main className="min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(webPageJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(softwareApplicationJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd(itemListJsonLd) }}
      />
      <Header />

      <div className="relative overflow-hidden pt-24 pb-16">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/3 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute top-60 -left-24 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
          <div className="absolute bottom-20 -right-20 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        </div>

        <div className="container-main relative z-10 space-y-14">
          <section className="relative overflow-hidden rounded-[2rem] border border-border-primary bg-[linear-gradient(135deg,rgba(5,14,11,0.97),rgba(10,24,18,0.9),rgba(7,13,18,0.96))] px-6 py-14 shadow-[0_30px_90px_rgba(0,0,0,0.28)] md:px-10 lg:px-14">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_0%,rgba(76,175,80,0.18),transparent_36%),radial-gradient(circle_at_86%_20%,rgba(34,211,238,0.12),transparent_34%)]" />
            <div className="relative">
              <div className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
                {page.badge}
              </div>
              <h1 className="mt-6 max-w-5xl text-4xl font-bold tracking-[-0.03em] text-gradient md:text-6xl">
                {page.title}
              </h1>
              <p className="mt-5 max-w-3xl text-lg leading-8 text-text-secondary">{page.intro}</p>

              <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                <Link href={page.primaryCtaHref} className="btn-primary px-8 py-3.5 text-center">
                  {page.primaryCtaLabel}
                </Link>
                <Link href={page.secondaryCtaHref} className="btn-secondary px-8 py-3.5 text-center">
                  {page.secondaryCtaLabel}
                </Link>
              </div>

              <div className="mt-10 grid gap-4 md:grid-cols-3">
                {page.summaryCards.map((card) => (
                  <div key={card.label} className="rounded-2xl border border-white/10 bg-black/24 p-5 backdrop-blur-sm">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-primary-light">{card.label}</div>
                    <p className="mt-3 text-sm leading-7 text-text-secondary">{card.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-[2rem] border border-border-primary bg-[linear-gradient(180deg,rgba(8,16,10,0.92),rgba(10,18,10,0.68))] p-6 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-xl md:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">{workflowLabel}</p>
            <div className="mt-3 grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
              <div>
                <h2 className="text-3xl font-bold text-text-primary">{page.workflowTitle}</h2>
                <p className="mt-4 text-text-secondary leading-8">{page.workflowIntro}</p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {page.workflowSteps.map((step, index) => (
                  <Link
                    key={step.href}
                    href={step.href}
                    className="group rounded-2xl border border-border-secondary bg-black/20 p-5 transition-colors hover:border-primary/50"
                  >
                    <div className="text-4xl font-bold tracking-[-0.05em] text-primary/20">
                      {String(index + 1).padStart(2, '0')}
                    </div>
                    <h3 className="mt-3 text-lg font-semibold text-text-primary">{step.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-text-secondary">{step.description}</p>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          <section className="grid gap-6 xl:grid-cols-[1fr_0.95fr]">
            <div className="space-y-6">
              {page.sections.map((section, index) => (
                <article key={section.title} className="card relative overflow-hidden">
                  <div className="absolute right-6 top-6 text-5xl font-bold tracking-[-0.05em] text-primary/10">
                    {String(index + 1).padStart(2, '0')}
                  </div>
                  <div className="relative">
                    <h2 className="max-w-3xl text-2xl font-bold text-text-primary">{section.title}</h2>
                    <div className="mt-5 space-y-4 text-text-secondary leading-8">
                      {section.paragraphs.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                      ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            <aside className="card h-fit">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">{capabilityLabel}</p>
              <h2 className="mt-3 text-3xl font-bold text-text-primary">
                {locale === 'zh' ? '策略博弈保留，执行纪律统一' : 'Strategy competition stays; execution discipline is unified'}
              </h2>
              <p className="mt-5 text-text-secondary leading-8">
                {locale === 'zh'
                  ? '机构级执行不是一言堂。它允许策略竞争，但在资本许可、入场质量和执行上下文上保持统一标准。'
                  : 'Institutional execution is not a single top-down trade call. It allows strategies to compete while holding capital permission, entry quality, and execution context to one standard.'}
              </p>
              <a href={absoluteUrl(localizedPath)} className="mt-6 inline-flex text-sm font-semibold text-text-muted">
                {absoluteUrl(localizedPath)}
              </a>
            </aside>
          </section>

          <section className="rounded-[2rem] border border-border-primary bg-gradient-to-r from-primary/20 via-bg-card to-primary/10 px-6 py-10 md:px-10">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">{relatedLabel}</p>
                <h2 className="mt-3 text-3xl font-bold text-text-primary">
                  {locale === 'zh' ? '继续查看执行能力' : 'Continue Through Execution Capabilities'}
                </h2>
              </div>
              <Link href="/pricing" className="text-sm font-semibold text-primary-light hover:text-primary">
                {locale === 'zh' ? '查看平台访问' : 'See platform access'}
              </Link>
            </div>
            <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {page.relatedPages.map((relatedPage) => (
                <Link
                  key={relatedPage.href}
                  href={relatedPage.href}
                  className="rounded-2xl border border-border-secondary bg-black/20 p-5 transition-colors hover:border-primary/50"
                >
                  <h3 className="text-lg font-semibold text-text-primary">{relatedPage.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-text-secondary">{relatedPage.description}</p>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>

      <Footer />
    </main>
  )
}
