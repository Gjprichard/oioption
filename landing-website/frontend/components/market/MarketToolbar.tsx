'use client'

import { useI18n } from '@/lib/i18n'

interface ToolbarProps {
  expiry: string | null
  expiries: string[]
  hideStale: boolean
  showAllOption?: boolean
  showHideStale?: boolean
  allChainHref?: string
  onExpiryChange: (value: string | null) => void
  onHideStaleChange: (value: boolean) => void
}

export default function MarketToolbar(props: ToolbarProps) {
  const { t } = useI18n()
  const showAllOption = props.showAllOption ?? true
  const showHideStale = props.showHideStale ?? true

  return (
    <section className="rounded-[28px] border border-white/10 bg-black px-5 py-5 shadow-[0_18px_48px_rgba(0,0,0,0.28)]">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0 space-y-3">
          <div className="text-[11px] uppercase tracking-[0.22em] text-white/45">{t('markets.options.filters.expiry')}</div>
          <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
            {showAllOption ? (
              <button
                type="button"
                onClick={() => props.onExpiryChange(null)}
                className={`shrink-0 rounded-2xl border px-4 py-2 text-sm font-medium tracking-[0.04em] transition-all ${
                  props.expiry == null
                    ? 'border-white bg-white text-black shadow-[0_10px_28px_rgba(255,255,255,0.18)]'
                    : 'border-white/10 bg-white/[0.03] text-white/60 hover:border-white/25 hover:bg-white/[0.05] hover:text-white'
                }`}
              >
                {t('markets.options.filters.all')}
              </button>
            ) : null}
            {props.expiries.map((item) => {
              const active = props.expiry === item
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => props.onExpiryChange(item)}
                  className={`shrink-0 rounded-2xl border px-4 py-2 text-sm font-medium tracking-[0.04em] transition-all ${
                    active
                      ? 'border-white bg-white text-black shadow-[0_10px_28px_rgba(255,255,255,0.18)]'
                      : 'border-white/10 bg-white/[0.03] text-white/60 hover:border-white/25 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  {item}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {props.allChainHref ? (
            <a
              href={props.allChainHref}
              className="inline-flex items-center rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm font-semibold text-white/72 transition-all hover:border-white/25 hover:bg-white/[0.06] hover:text-white"
            >
              {t('markets.options.sections.fullLink')}
            </a>
          ) : null}
          {showHideStale ? (
            <label className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white">
              <input
                type="checkbox"
                checked={props.hideStale}
                onChange={(e) => props.onHideStaleChange(e.target.checked)}
                className="h-4 w-4 accent-white"
              />
              <span>{t('markets.options.filters.hideStale')}</span>
            </label>
          ) : null}
        </div>
      </div>
    </section>
  )
}
