'use client'

import type { AggregatedOptionQuote } from '@/lib/types/market'

function fmt(value: number | null | undefined, digits = 2) {
  if (value == null) return '--'
  return value.toFixed(digits)
}

export default function OptionMobileCard({ row }: { row: AggregatedOptionQuote }) {
  return (
    <div className={`rounded-2xl border p-4 ${row.stale ? 'border-border-secondary opacity-60' : 'border-border-primary bg-bg-card'}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-bold text-text-primary">{row.expiry}</div>
          <div className="mt-1 text-xs text-text-secondary">{row.underlying} · {row.strike} · {row.type}</div>
        </div>
        <div className={`rounded-lg px-2 py-1 text-xs font-bold ${row.type === 'C' ? 'bg-call/10 text-call' : 'bg-error/10 text-error'}`}>
          {row.type}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <div className="text-text-muted">Mark</div>
          <div className="mt-1 font-mono text-text-primary">{fmt(row.mark, 4)}</div>
        </div>
        <div>
          <div className="text-text-muted">IV</div>
          <div className="mt-1 font-mono text-text-primary">{fmt(row.iv, 4)}</div>
        </div>
        <div>
          <div className="text-text-muted">OI</div>
          <div className="mt-1 font-mono text-text-primary">{fmt(row.openInterest, 0)}</div>
        </div>
        <div>
          <div className="text-text-muted">Updated</div>
          <div className="mt-1 font-mono text-text-primary">{row.updatedAt || '--'}</div>
        </div>
      </div>
    </div>
  )
}
