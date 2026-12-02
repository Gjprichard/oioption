'use client'

import { BadgePercent, CheckCircle2, Globe2, Handshake, Link2, Mail, ShieldCheck } from 'lucide-react'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import { getBusinessCooperationPage } from '@/lib/business-cooperation'
import { useI18n } from '@/lib/i18n'

export default function BusinessCooperationPage() {
  const { locale } = useI18n()
  const page = getBusinessCooperationPage(locale)

  return (
    <main className="min-h-screen">
      <Header />

      <section className="pt-28 pb-12 md:pt-32 md:pb-16">
        <div className="container-main">
          <div className="max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary-light">
              <Handshake size={15} />
              <span>{page.contactLabel}</span>
            </div>
            <h1 className="mt-5 text-4xl font-bold text-gradient md:text-5xl">{page.title}</h1>
            <p className="mt-5 max-w-3xl text-lg leading-8 text-text-secondary md:text-xl">{page.subtitle}</p>
            <p className="mt-5 max-w-3xl text-base leading-8 text-text-secondary">{page.intro}</p>
            <a
              href={`mailto:${page.contactEmail}`}
              className="mt-7 inline-flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary-light transition-colors hover:border-primary hover:text-white"
            >
              <Mail size={17} />
              {page.contactEmail}
            </a>
          </div>
        </div>
      </section>

      <section className="pb-16">
        <div className="container-main">
          <div className="grid gap-6 lg:grid-cols-2">
            {page.programs.map((program, index) => {
              const Icon = index === 0 ? Link2 : BadgePercent
              return (
                <article
                  key={program.title}
                  className="rounded-lg border border-border-primary bg-bg-card/80 p-6 shadow-[0_20px_70px_rgba(0,0,0,0.18)] md:p-7"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary-light">
                      <Icon size={22} />
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-[0.16em] text-primary-light">
                        {program.label}
                      </div>
                      <h2 className="mt-2 text-2xl font-bold text-text-primary">{program.title}</h2>
                    </div>
                  </div>

                  <p className="mt-5 text-base leading-8 text-text-secondary">{program.description}</p>

                  <ul className="mt-6 space-y-3">
                    {program.bullets.map((item) => (
                      <li key={item} className="flex gap-3 text-sm leading-7 text-text-secondary">
                        <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-primary-light" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-7 border-t border-border-secondary pt-6">
                    <div className="flex items-center gap-2 text-sm font-semibold text-text-primary">
                      <ShieldCheck size={17} className="text-primary-light" />
                      <span>{program.complianceTitle}</span>
                    </div>
                    <ul className="mt-4 space-y-2">
                      {program.compliance.map((item) => (
                        <li key={item} className="text-sm leading-7 text-text-muted">
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <section className="pb-20">
        <div className="container-main">
          <div className="grid gap-6 rounded-lg border border-border-primary bg-bg-secondary/60 p-6 md:grid-cols-[minmax(0,1fr),320px] md:p-7">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.16em] text-primary-light">
                <Globe2 size={17} />
                <span>{page.contactTitle}</span>
              </div>
              <p className="mt-4 max-w-3xl text-base leading-8 text-text-secondary">{page.contactBody}</p>
              <p className="mt-5 text-sm leading-7 text-text-muted">{page.finalNote}</p>
              <p className="mt-4 text-sm leading-7 text-text-muted">{page.legalNote}</p>
            </div>

            <div className="md:border-l md:border-border-secondary md:pl-6">
              <div className="text-sm font-semibold text-text-primary">{page.contactChecklistTitle}</div>
              <ul className="mt-4 space-y-2">
                {page.contactChecklist.map((item) => (
                  <li key={item} className="text-sm leading-6 text-text-secondary">
                    {item}
                  </li>
                ))}
              </ul>
              <a
                href={`mailto:${page.contactEmail}`}
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary-light transition-colors hover:text-white"
              >
                <Mail size={16} />
                {page.contactEmail}
              </a>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  )
}
