import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import Link from '@/components/i18n/LocalizedLink'
import { getDataSnapshotPage, type DataSnapshotPageKey } from '@/lib/data-snapshot-pages'
import { getInstitutionalExecutionPage } from '@/lib/institutional-execution'
import { getLatestPublicMarketSnapshot } from '@/lib/public-market-snapshot'
import { getRequestLocale } from '@/lib/request-locale'
import { localizePath } from '@/lib/locale-routing'
import { LOCALE_TAGS } from '@/lib/locales/config'
import {
  safeJsonLd,
  absoluteUrl,
  buildBreadcrumbJsonLd,
  buildSoftwareApplicationJsonLd,
  buildWebPageJsonLd,
} from '@/lib/seo'

function formatDate(locale: string, value: string) {
  return new Intl.DateTimeFormat(locale === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`))
}

function chartSrc(value: string) {
  return value.startsWith('http') ? value : value
}

export default async function PublicDataSnapshotPage({
  pageKey,
}: {
  pageKey: DataSnapshotPageKey
}) {
  const locale = await getRequestLocale()
  const page = getDataSnapshotPage(locale, pageKey)
  const executionPage = getInstitutionalExecutionPage(locale)
  const snapshot = await getLatestPublicMarketSnapshot()
  const localizedPath = localizePath(page.path, locale)
  const homeLabel = locale === 'zh' ? '首页' : 'Home'
  const snapshotLabel = locale === 'zh' ? '市场结构快照' : 'Market structure snapshot'
  const publicOnlyLabel = locale === 'zh' ? '数据节奏' : 'Data cadence'
  const relatedLabel = locale === 'zh' ? '相关能力' : 'Related capabilities'
  const noSnapshotLabel =
    locale === 'zh'
      ? '当前没有可展示的市场结构快照。系统不会用模拟数据替代真实市场。'
      : 'No market structure snapshot is currently available. The system does not replace real market context with sample data.'
  const snapshotDate = snapshot ? formatDate(locale, snapshot.reportDate) : null
  const reportHref = snapshot ? `/insights/${snapshot.article.slug}` : '/insights'
  const webPageJsonLd = buildWebPageJsonLd({
    path: localizedPath,
    name: page.title,
    description: page.intro,
    inLanguage: LOCALE_TAGS[locale],
    about: [
      {
        name: executionPage.title,
        path: localizePath('/institutional-crypto-execution', locale),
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
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: page.relatedPages.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'WebPage',
        name: item.title,
        description: item.description,
        url: absoluteUrl(localizePath(item.href, locale)),
      },
    })),
  }
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: homeLabel, path: localizePath('/', locale) },
    {
      name: executionPage.title,
      path: localizePath('/institutional-crypto-execution', locale),
    },
    { name: page.title, path: localizedPath },
  ])
  const reportLabel = snapshotDate
    ? locale === 'zh'
      ? `${snapshotDate} 市场结构`
      : `${snapshotDate} market structure`
    : null
  const datasetJsonLd = snapshot
    ? {
        '@context': 'https://schema.org',
        '@type': 'Dataset',
        name: `${page.title} - ${snapshot.reportDate}`,
        description: snapshot.article.description,
        url: absoluteUrl(localizedPath),
        dateModified: snapshot.article.updatedAt ?? snapshot.article.publishedAt,
        temporalCoverage: snapshot.reportDate,
        inLanguage: LOCALE_TAGS[locale],
        creator: {
          '@type': 'Organization',
          name: 'OIOption',
          url: absoluteUrl('/'),
        },
        isBasedOn: absoluteUrl(localizePath(reportHref, locale)),
        measurementTechnique: 'Aggregated public market snapshots with source and observation timestamps',
      }
    : null

  if (snapshot && reportLabel) {
    itemListJsonLd.itemListElement.unshift({
      '@type': 'ListItem',
      position: 1,
      item: {
        '@type': 'Article',
        name: snapshot.article.title,
        description: snapshot.article.description,
        url: absoluteUrl(localizePath(reportHref, locale)),
      },
    })
    itemListJsonLd.itemListElement.forEach((item, index) => {
      item.position = index + 1
    })
  }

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
      {datasetJsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(datasetJsonLd) }}
        />
      ) : null}
      <Header />

      <div className="relative overflow-hidden pt-24 pb-16">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="absolute top-52 -left-24 h-80 w-80 rounded-full bg-red-500/10 blur-3xl" />
          <div className="absolute bottom-16 -right-20 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl" />
        </div>

        <div className="container-main relative z-10 space-y-14">
          <section className="relative overflow-hidden rounded-[2rem] border border-border-primary bg-[linear-gradient(135deg,rgba(6,16,11,0.96),rgba(13,24,18,0.88),rgba(8,13,18,0.95))] px-6 py-14 shadow-[0_30px_90px_rgba(0,0,0,0.28)] md:px-10 lg:px-14">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(76,175,80,0.16),transparent_36%),radial-gradient(circle_at_85%_18%,rgba(239,68,68,0.12),transparent_34%)]" />
            <div className="relative">
              <div className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
                {page.badge}
              </div>
              <h1 className="mt-6 max-w-5xl text-4xl font-bold tracking-[-0.03em] text-gradient md:text-6xl">
                {page.title}
              </h1>
              <p className="mt-5 max-w-3xl text-lg leading-8 text-text-secondary">{page.intro}</p>

              <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                <Link href={reportHref} className="btn-primary px-8 py-3.5 text-center">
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

          <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="card">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">{publicOnlyLabel}</p>
              <h2 className="mt-3 text-3xl font-bold text-text-primary">{snapshotLabel}</h2>
              {snapshot ? (
                <div className="mt-5 space-y-4 text-text-secondary leading-8">
                  <p>
                    {locale === 'zh' ? '快照日期：' : 'Snapshot date: '}
                    <span className="font-semibold text-text-primary">{snapshotDate}</span>
                  </p>
                  <p>{snapshot.article.description}</p>
                  <ul className="space-y-3">
                    {snapshot.article.takeaways.slice(0, 3).map((takeaway) => (
                      <li key={takeaway} className="flex items-start gap-3">
                        <span className="mt-1 text-primary-light">-</span>
                        <span>{takeaway}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href={reportHref} className="inline-flex text-sm font-semibold text-primary-light hover:text-primary">
                    {snapshot.article.title}
                  </Link>
                </div>
              ) : (
                <p className="mt-5 text-text-secondary leading-8">{noSnapshotLabel}</p>
              )}
            </div>

            <div className="card">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
                {locale === 'zh' ? '机构执行逻辑' : 'Institutional execution logic'}
              </p>
              <h2 className="mt-3 text-3xl font-bold text-text-primary">
                {locale === 'zh' ? '先保护入场质量，再谈持仓管理' : 'Protect entry quality before position management'}
              </h2>
              <div className="mt-5 space-y-4 text-text-secondary leading-8">
                <p>
                  {locale === 'zh'
                    ? '机构交易的第一性原理是资本进入市场的价格。方向、许可和结构一致后，开仓位置决定这笔交易从一开始是主动还是被动。'
                    : 'The first principle for institutional execution is the price at which capital enters the market. After intent, permission, and structure align, entry location decides whether the position starts from strength or weakness.'}
                </p>
                <p>
                  {locale === 'zh'
                    ? '爆仓价格带服务于开仓，风控门服务于开仓许可。止盈止损和持仓管理属于独立控制层。'
                    : 'Liquidation bands serve opening-price control. The risk gate serves entry permission. Take-profit, stop-loss, and position management remain separate control layers.'}
                </p>
              </div>
            </div>
          </section>

          {snapshot?.article.charts?.length ? (
            <section className="rounded-[2rem] border border-border-primary bg-[linear-gradient(180deg,rgba(8,16,10,0.92),rgba(10,18,10,0.68))] p-6 shadow-[0_18px_50px_rgba(0,0,0,0.22)] backdrop-blur-xl md:p-8">
              <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
                    {locale === 'zh' ? '市场结构图' : 'Market Structure Charts'}
                  </p>
                  <h2 className="mt-3 text-3xl font-bold text-text-primary">
                    {locale === 'zh' ? '日报级市场结构视图' : 'Daily market structure view'}
                  </h2>
                </div>
                <Link href={reportHref} className="text-sm font-semibold text-primary-light hover:text-primary">
                  {locale === 'zh' ? '打开完整报告' : 'Open full report'}
                </Link>
              </div>

              <div className="mt-7 grid gap-6 xl:grid-cols-2">
                {snapshot.article.charts.map((chart) => (
                  <figure key={chart.imageUrl} className="overflow-hidden rounded-[1.5rem] border border-border-secondary bg-black/20">
                    <img
                      src={chartSrc(chart.imageUrl)}
                      alt={chart.alt}
                      className="w-full bg-[#06100b]"
                      loading="lazy"
                    />
                    <figcaption className="border-t border-border-secondary p-5">
                      <div className="text-lg font-semibold text-text-primary">{chart.title}</div>
                      <p className="mt-2 text-sm leading-7 text-text-secondary">{chart.description}</p>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          ) : null}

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
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
                {locale === 'zh' ? '执行顺序' : 'Execution Sequence'}
              </p>
              <h2 className="mt-3 text-3xl font-bold text-text-primary">
                {locale === 'zh' ? '先决定是否开仓，再决定在哪里开仓' : 'First decide whether to open, then where to open'}
              </h2>
              <p className="mt-5 text-text-secondary leading-8">
                {locale === 'zh'
                  ? '风控门处理资本许可，爆仓价格带处理入场位置。出场管理不和开仓层混在一起。'
                  : 'The risk gate decides whether opening risk is allowed. The liquidation band helps choose where to open. Exit management is a separate problem.'}
              </p>
            </aside>
          </section>

          <section className="rounded-[2rem] border border-border-primary bg-gradient-to-r from-primary/20 via-bg-card to-primary/10 px-6 py-10 md:px-10">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">{relatedLabel}</p>
                <h2 className="mt-3 text-3xl font-bold text-text-primary">
                  {locale === 'zh' ? '继续查看执行工作流' : 'Continue through the execution workflow'}
                </h2>
              </div>
              <a
                href={absoluteUrl(localizedPath)}
                className="text-sm font-semibold text-text-muted"
              >
                {absoluteUrl(localizedPath)}
              </a>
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
