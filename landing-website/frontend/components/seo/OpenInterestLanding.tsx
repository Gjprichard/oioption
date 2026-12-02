'use client'

import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import Link from '@/components/i18n/LocalizedLink'
import { useI18n } from '@/lib/i18n'
import type { Locale } from '@/lib/locales/config'
import {
  getOpenInterestLandingPage,
  getOpenInterestLandingUiCopy,
  type OpenInterestLandingPageData,
  type OpenInterestLandingPageKey,
} from '@/lib/open-interest-pages'

interface OpenInterestLandingProps {
  page: OpenInterestLandingPageKey | OpenInterestLandingPageData
}

const DATA_DISCLOSURE: Record<Locale, { label: string; source: string; cadence: string; limitation: string }> = {
  en: {
    label: 'Data source and cadence',
    source: 'Public aggregated option-chain snapshots with source and row age exposed on the live market page.',
    cadence: 'Refresh cadence depends on upstream availability; each snapshot carries an observed timestamp.',
    limitation: 'Delayed or partial rows are research context only and are not execution quotes.',
  },
  zh: {
    label: '数据来源与更新节奏',
    source: '公开聚合期权链快照；实时市场页会展示数据来源和行级数据年龄。',
    cadence: '更新节奏取决于上游数据可用性；每个快照都会带有观测时间。',
    limitation: '延迟或不完整数据仅供研究参考，不构成执行报价。',
  },
  ko: {
    label: '데이터 출처와 업데이트 주기',
    source: '공개 집계 옵션 체인 스냅샷이며 실시간 시장 페이지에서 출처와 행별 데이터 경과 시간을 확인할 수 있습니다.',
    cadence: '업데이트 주기는 상위 데이터 가용성에 따라 달라지며 각 스냅샷에 관측 시각이 표시됩니다.',
    limitation: '지연되거나 부분적인 행은 리서치 참고용이며 실행 호가가 아닙니다.',
  },
  ja: {
    label: 'データソースと更新頻度',
    source: '公開された集約オプションチェーンのスナップショットです。ライブ市場ページでソースと行の経過時間を確認できます。',
    cadence: '更新頻度は上流データの可用性に依存し、各スナップショットに観測時刻を表示します。',
    limitation: '遅延または一部欠落した行は調査用であり、執行価格ではありません。',
  },
  es: {
    label: 'Fuente y frecuencia de datos',
    source: 'Snapshots públicos agregados de cadenas de opciones; la página de mercado muestra la fuente y la antigüedad de cada fila.',
    cadence: 'La actualización depende de la disponibilidad aguas arriba y cada snapshot incluye la hora observada.',
    limitation: 'Las filas retrasadas o parciales son solo contexto de investigación, no cotizaciones de ejecución.',
  },
  fr: {
    label: 'Source et fréquence des données',
    source: 'Snapshots publics agrégés des chaînes d’options; la page marché affiche la source et l’âge de chaque ligne.',
    cadence: 'La fréquence dépend de la disponibilité amont et chaque snapshot porte une heure d’observation.',
    limitation: 'Les lignes retardées ou partielles servent uniquement à la recherche, pas à l’exécution.',
  },
  ru: {
    label: 'Источник и частота данных',
    source: 'Публичные агрегированные snapshots опционных цепочек; на live-странице указаны источник и возраст каждой строки.',
    cadence: 'Частота обновления зависит от доступности upstream-данных; каждый snapshot содержит время наблюдения.',
    limitation: 'Задержанные или неполные строки предназначены только для исследования, а не для исполнения.',
  },
  pt: {
    label: 'Fonte e frequência dos dados',
    source: 'Snapshots públicos agregados de cadeias de opções; a página de mercado mostra a fonte e a idade de cada linha.',
    cadence: 'A atualização depende da disponibilidade upstream e cada snapshot inclui o horário observado.',
    limitation: 'Linhas atrasadas ou parciais servem apenas como contexto de pesquisa, não como cotação de execução.',
  },
}

export default function OpenInterestLanding({ page }: OpenInterestLandingProps) {
  const { locale } = useI18n()
  const pageData = getOpenInterestLandingPage(locale, page)
  const ui = getOpenInterestLandingUiCopy(locale)
  const disclosure = DATA_DISCLOSURE[locale]

  return (
    <main className="min-h-screen">
      <Header />

      <div className="relative overflow-hidden pt-24 pb-16">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute top-40 -left-20 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="absolute bottom-20 -right-16 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl" />
        </div>

        <div className="container-main relative z-10 space-y-16">
          <section className="relative overflow-hidden rounded-[2rem] border border-border-primary bg-gradient-to-br from-bg-card via-bg-primary/80 to-bg-card">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(76,175,80,0.15),transparent_55%)]" />
            <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(76,175,80,0.05),transparent_50%,rgba(33,150,243,0.08))]" />

            <div className="relative px-6 py-14 md:px-10 md:py-16 lg:px-14">
              <div className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
                {pageData.badge}
              </div>
              <h1 className="mt-6 max-w-5xl text-4xl font-bold tracking-[-0.03em] text-gradient md:text-6xl">
                {pageData.title}
              </h1>
              <p className="mt-5 max-w-3xl text-lg leading-8 text-text-secondary">{pageData.intro}</p>

              <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                <Link href="/markets/options" className="btn-primary px-8 py-3.5 text-center">
                  {ui.heroPrimary}
                </Link>
                <Link href="/features" className="btn-secondary px-8 py-3.5 text-center">
                  {ui.heroSecondary}
                </Link>
              </div>

              <div className="mt-10 grid gap-4 md:grid-cols-3">
                {pageData.summaryCards.map((card) => (
                  <div key={card.label} className="rounded-2xl border border-white/10 bg-black/20 p-5 backdrop-blur-sm">
                    <div className="text-[11px] uppercase tracking-[0.18em] text-primary-light">{card.label}</div>
                    <p className="mt-3 text-sm leading-7 text-text-secondary">{card.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
            <div className="card">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">{ui.definitionLabel}</p>
              <h2 className="mt-3 text-3xl font-bold text-text-primary">{pageData.definitionTitle}</h2>
              <div className="mt-5 space-y-4 text-text-secondary leading-8">
                {pageData.definitionParagraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </div>

            <div className="card">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">{ui.useCasesLabel}</p>
              <h2 className="mt-3 text-3xl font-bold text-text-primary">{pageData.useCasesTitle}</h2>
              <ul className="mt-5 space-y-3 text-text-secondary">
                {pageData.useCases.map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="mt-1 text-primary-light">-</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section>
            <div className="mb-8 text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">{ui.platformViewLabel}</p>
              <h2 className="mt-3 text-3xl font-bold text-gradient">{pageData.signalsTitle}</h2>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {pageData.signals.map((signal) => (
                <div key={signal.title} className="card h-full">
                  <h3 className="text-xl font-semibold text-text-primary">{signal.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-text-secondary">{signal.description}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="relative overflow-hidden rounded-[2rem] border border-border-primary bg-gradient-to-br from-bg-card to-black/40 px-6 py-8 md:px-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">{ui.screenshotLabel}</p>
                <h2 className="mt-3 text-3xl font-bold text-text-primary">{pageData.screenshotTitle}</h2>
                <p className="mt-4 text-text-secondary leading-7">{pageData.screenshotDescription}</p>
              </div>
              <Link href="/markets/options" className="text-sm font-semibold text-primary-light hover:text-primary">
                {ui.livePageLink}
              </Link>
            </div>
            <div className="mt-8 overflow-hidden rounded-3xl border border-white/10 bg-black/40 shadow-[0_20px_60px_rgba(0,0,0,0.3)]">
              <img
                src="/screenshots/dashboard.png"
                alt={`${pageData.title} screenshot`}
                loading="lazy"
                className="w-full object-cover"
              />
            </div>
          </section>

          <section className="border-y border-border-primary py-8" aria-labelledby="data-disclosure">
            <p id="data-disclosure" className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">
              {disclosure.label}
            </p>
            <div className="mt-4 grid gap-4 text-sm leading-7 text-text-secondary md:grid-cols-3">
              <p>{disclosure.source}</p>
              <p>{disclosure.cadence}</p>
              <p>{disclosure.limitation}</p>
            </div>
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
            <div className="card">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">{ui.faqLabel}</p>
              <h2 className="mt-3 text-3xl font-bold text-text-primary">{ui.commonQuestionsTitle}</h2>
              <div className="mt-8 space-y-4">
                {pageData.faqs.map((faq) => (
                  <div key={faq.question} className="rounded-2xl border border-border-secondary bg-bg-card/70 p-5">
                    <h3 className="text-lg font-semibold text-text-primary">{faq.question}</h3>
                    <p className="mt-3 text-sm leading-7 text-text-secondary">{faq.answer}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">{ui.relatedPagesLabel}</p>
              <h2 className="mt-3 text-3xl font-bold text-text-primary">{ui.relatedPagesTitle}</h2>
              <div className="mt-8 grid gap-4">
                {pageData.relatedPages.map((relatedPage) => (
                  <Link
                    key={relatedPage.href}
                    href={relatedPage.href}
                    className="rounded-2xl border border-border-secondary bg-bg-card/70 p-5 transition-colors hover:border-primary/50"
                  >
                    <h3 className="text-lg font-semibold text-text-primary">{relatedPage.title}</h3>
                    <p className="mt-3 text-sm leading-7 text-text-secondary">{relatedPage.description}</p>
                  </Link>
                ))}
              </div>
            </div>
          </section>

          <section className="relative overflow-hidden rounded-[2rem] border border-border-primary bg-gradient-to-r from-primary/20 via-bg-card to-primary/10 px-6 py-10 text-center md:px-10">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(76,175,80,0.18),transparent_55%)]" />
            <div className="relative">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary-light">{ui.nextStepLabel}</p>
              <h2 className="mt-3 text-3xl font-bold text-text-primary">{pageData.nextStepTitle}</h2>
              <p className="mx-auto mt-4 max-w-2xl text-text-secondary leading-7">{pageData.nextStepDescription}</p>
              <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row">
                <Link href={pageData.primaryCtaHref} className="btn-primary px-8 py-3.5 text-center">
                  {pageData.primaryCtaLabel}
                </Link>
                <Link href={pageData.secondaryCtaHref} className="btn-secondary px-8 py-3.5 text-center">
                  {pageData.secondaryCtaLabel}
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>

      <Footer />
    </main>
  )
}
