'use client'

import type { AggregatedOptionQuote } from '@/lib/types/market'

function fmt(value: number | null | undefined, digits = 4) {
  if (value == null) return '--'
  return value.toFixed(digits)
}

export default function OptionRowDetails({ row }: { row: AggregatedOptionQuote }) {
  const items = [
    ['Delta', fmt(row.delta)],
    ['Gamma', fmt(row.gamma, 6)],
    ['Theta', fmt(row.theta)],
    ['Vega', fmt(row.vega)],
    ['Sources', String(row.sourceCount)],
  ]

  return (
    <div className="grid gap-3 rounded-xl bg-bg-hover p-4 text-sm md:grid-cols-5">
      {items.map(([label, value]) => (
        <div key={label}>
          <div className="text-xs uppercase tracking-[0.16em] text-text-muted">{label}</div>
          <div className="mt-1 font-mono text-text-primary">{value}</div>
        </div>
      ))}
    </div>
  )
}
