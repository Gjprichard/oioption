'use client'

import { useI18n } from '@/lib/i18n'
import type { OptionsSummaryResponse } from '@/lib/types/market'

function formatNumber(localeTag: string, value: number | null | undefined, digits = 2) {
  if (value == null) return '--'
  return new Intl.NumberFormat(localeTag, {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(value)
}

export default function MarketSummary({ summary }: { summary: OptionsSummaryResponse | null }) {
  const { t, localeTag } = useI18n()

  const items = [
    {
      key: 'atmIv',
      label: t('markets.options.summary.atmIv'),
      value: summary?.atmIv != null ? `${formatNumber(localeTag, summary.atmIv, 4)}` : '--',
      description: t('markets.options.summaryDescriptions.atmIv'),
      accent: 'from-white/12 via-white/4 to-call/12',
    },
    {
      key: 'contracts',
      label: t('markets.options.summary.contracts'),
      value: formatNumber(localeTag, summary?.totalContracts, 0),
      description: t('markets.options.summaryDescriptions.contracts'),
      accent: 'from-white/12 via-white/4 to-accent/12',
    },
    {
      key: 'openInterest',
      label: t('markets.options.summary.openInterest'),
      value: formatNumber(localeTag, summary?.totalOpenInterest, 0),
      description: t('markets.options.summaryDescriptions.openInterest'),
      accent: 'from-white/12 via-white/4 to-primary-light/15',
    },
    {
      key: 'volume24h',
      label: t('markets.options.summary.volume24h'),
      value: formatNumber(localeTag, summary?.totalVolume24h, 0),
      description: t('markets.options.summaryDescriptions.volume24h'),
      accent: 'from-white/12 via-white/4 to-info/15',
    },
  ]

  return (
    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.key}
          className="relative overflow-hidden rounded-3xl border border-white/10 bg-black px-5 py-5 transition-colors hover:border-white/20"
        >
          <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${item.accent}`} />
          <div className="relative">
            <div className="text-[11px] uppercase tracking-[0.22em] text-white/45">{item.label}</div>
            <div className="mt-3 text-3xl font-bold text-white">{item.value}</div>
            <p className="mt-3 max-w-[24ch] text-sm leading-6 text-white/52">{item.description}</p>
          </div>
        </div>
      ))}
    </section>
  )
}
