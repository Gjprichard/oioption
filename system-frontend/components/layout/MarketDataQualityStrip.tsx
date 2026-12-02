'use client'

import { Clock3, Database, ShieldCheck } from 'lucide-react'
import type { MarketDataQuality } from '@/lib/market-adapters'

function formatAge(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '-'
  if (seconds < 60) return `${Math.round(seconds)}s`
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`
  return `${(seconds / 3600).toFixed(1)}h`
}

function formatSnapshotState(state?: string): string {
  return state === 'last_available_snapshot' ? 'Last available snapshot' : 'Current session snapshot'
}

export default function MarketDataQualityStrip({ quality }: { quality: MarketDataQuality | null }) {
  if (!quality) return null

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border border-border-primary bg-bg-secondary/60 px-3 py-2 text-[11px] text-text-muted">
      <span className="inline-flex items-center gap-1.5">
        <Database size={13} />
        {quality.source}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <Clock3 size={13} />
        {formatSnapshotState(quality.snapshotState)} · {quality.delayed ? 'Delayed' : 'Live'} · age {formatAge(quality.sourceAgeSeconds)}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <ShieldCheck size={13} />
        {quality.quality} · {quality.recordCount} accepted
        {quality.rejectedRecordCount ? ` · ${quality.rejectedRecordCount} rejected` : ''}
      </span>
    </div>
  )
}
