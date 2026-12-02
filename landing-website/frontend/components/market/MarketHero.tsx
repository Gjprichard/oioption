'use client'

import ConnectionStatusBadge from '@/components/market/ConnectionStatusBadge'
import { useI18n } from '@/lib/i18n'
import type { OptionsSummaryResponse, StreamState } from '@/lib/types/market'

function formatNumber(localeTag: string, value: number | null | undefined, digits = 0) {
  if (value == null) return '--'
  return new Intl.NumberFormat(localeTag, {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(value)
}

export default function MarketHero({
  streamState,
  lastUpdated,
  summary,
  expiryCount,
}: {
  streamState: StreamState
  lastUpdated?: string | null
  summary: OptionsSummaryResponse | null
  expiryCount: number
}) {
  const { t, localeTag } = useI18n()
  const eyebrow = t('markets.options.eyebrow')
  const title = t('markets.options.title')
  const subtitle = t('markets.options.subtitle')
  const stats = [
    {
      key: 'referencePrice',
      label: t('markets.options.heroStats.referencePrice'),
      value: summary?.referenceUnderlyingPrice != null ? `$${formatNumber(localeTag, summary.referenceUnderlyingPrice, 0)}` : '--',
      accent: 'text-accent',
    },
    {
      key: 'expiries',
      label: t('markets.options.heroStats.expiries'),
      value: formatNumber(localeTag, expiryCount, 0),
      accent: 'text-white',
    },
    {
      key: 'contracts',
      label: t('markets.options.summary.contracts'),
      value: formatNumber(localeTag, summary?.totalContracts, 0),
      accent: 'text-white',
    },
    {
      key: 'openInterest',
      label: t('markets.options.summary.openInterest'),
      value: formatNumber(localeTag, summary?.totalOpenInterest, 0),
      accent: 'text-call',
    },
  ]

  return (
    <section className="relative overflow-hidden rounded-[36px] border border-white/10 bg-black px-6 py-7 shadow-[0_30px_120px_rgba(0,0,0,0.55)] md:px-8 md:py-8">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-y-0 left-0 w-2/3 bg-[radial-gradient(circle_at_top_left,rgba(76,175,80,0.18),transparent_58%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.03)_0,rgba(255,255,255,0.03)_1px,transparent_1px,transparent_28px)] opacity-30" />
        <div className="absolute right-[-10%] top-[-20%] h-64 w-64 rounded-full bg-accent/10 blur-3xl" />
      </div>

      <div className="relative grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px] xl:items-end">
        <div className="max-w-4xl">
          {eyebrow ? <p className="mb-3 text-sm font-semibold uppercase tracking-[0.24em] text-white/45">{eyebrow}</p> : null}
          <h1 className="max-w-3xl text-4xl font-bold tracking-[-0.03em] text-white md:text-5xl xl:text-[3.6rem]">{title}</h1>
          {subtitle ? <p className="mt-4 max-w-2xl text-sm leading-7 text-white/60 md:text-base">{subtitle}</p> : null}
        </div>

        <div className="rounded-[30px] border border-white/10 bg-white/[0.03] p-5 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ConnectionStatusBadge state={streamState} />
            <div className="rounded-2xl border border-white/10 bg-black/30 px-4 py-2 text-xs text-white/55">
              {t('markets.options.lastUpdated')}: {lastUpdated || '--'}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            {stats.map((item) => (
              <div key={item.key} className="rounded-2xl border border-white/10 bg-black/40 px-4 py-4">
                <div className="text-[11px] uppercase tracking-[0.18em] text-white/40">{item.label}</div>
                <div className={`mt-2 text-2xl font-bold ${item.accent}`}>{item.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
