'use client'

import { useI18n } from '@/lib/i18n'
import type { StreamState } from '@/lib/types/market'

export default function ConnectionStatusBadge({ state }: { state: StreamState }) {
  const { t } = useI18n()

  const config = {
    live: { label: t('markets.options.live'), className: 'text-call border-call/30 bg-call/10' },
    reconnecting: { label: t('markets.options.reconnecting'), className: 'text-warning border-warning/30 bg-warning/10' },
    degraded: { label: t('markets.options.degraded'), className: 'text-error border-error/30 bg-error/10' },
    idle: { label: t('markets.options.idle'), className: 'text-white/60 border-white/10 bg-white/[0.03]' },
  }[state.status]

  return (
    <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${config.className}`}>
      {config.label}
    </span>
  )
}
