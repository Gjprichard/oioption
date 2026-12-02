'use client'

import type { ReactNode } from 'react'
import {
  enumLabel,
  directionTone,
  permissionTone,
  score,
  toneForRisk,
  toneForScore,
  toneForSigned,
  type TranslateFn,
} from '@/lib/macro-blueprint/formatters'
import type { Tone } from '@/lib/macro-blueprint/types'
import { ArrowDownRight, ArrowUpRight, Compass, Shield, Waves } from 'lucide-react'

const pillClasses: Record<Tone, string> = {
  default: 'border-border-primary bg-bg-secondary/45 text-text-secondary',
  green: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200',
  red: 'border-red-500/35 bg-red-500/10 text-red-200',
  amber: 'border-amber-500/35 bg-amber-500/10 text-amber-200',
  blue: 'border-sky-500/35 bg-sky-500/10 text-sky-200',
  purple: 'border-violet-500/35 bg-violet-500/10 text-violet-200',
}

const railColors: Record<Tone, string> = {
  default: '#9ca3af',
  green: '#34d399',
  red: '#f87171',
  amber: '#fbbf24',
  blue: '#38bdf8',
  purple: '#a78bfa',
}

export function SectionCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`professional-card min-w-0 p-4 ${className}`}>{children}</section>
}

export function PanelTitle({
  icon,
  title,
  subtitle,
  right,
}: {
  icon?: ReactNode
  title: string
  subtitle?: string
  right?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          {icon ? <span className="text-accent">{icon}</span> : null}
          <span className="min-w-0">{title}</span>
        </div>
        {subtitle ? <p className="mt-1 text-xs leading-5 text-text-muted">{subtitle}</p> : null}
      </div>
      {right ? <div className="shrink-0 self-start">{right}</div> : null}
    </div>
  )
}

export function Pill({ children, tone = 'default', className = '' }: { children: ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={`inline-flex max-w-full items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold leading-4 ${pillClasses[tone]} ${className}`}>
      {children}
    </span>
  )
}

export function DirectionPill({ value, t }: { value: unknown; t: TranslateFn }) {
  const direction = String(value ?? '').toLowerCase()
  const Icon = direction.includes('long') ? ArrowUpRight
    : direction.includes('short') ? ArrowDownRight
      : direction.includes('vol') ? Waves
        : direction.includes('protect') ? Shield
          : Compass
  return (
    <Pill tone={directionTone(value)}>
      <Icon size={13} />
      {enumLabel(t, 'directionLabels', value)}
    </Pill>
  )
}

export function PermissionPill({ value, t }: { value: unknown; t: TranslateFn }) {
  return <Pill tone={permissionTone(value)}>{enumLabel(t, 'permissionLabels', value)}</Pill>
}

export function StatusPill({ value, t }: { value: unknown; t: TranslateFn }) {
  return <Pill tone={permissionTone(value)}>{enumLabel(t, 'statusLabels', value)}</Pill>
}

export function MetricTile({
  label,
  value,
  detail,
  tone = 'default',
}: {
  label: string
  value: string
  detail?: string
  tone?: Tone
}) {
  return (
    <div className={`min-h-[92px] min-w-0 rounded-lg border p-3 ${pillClasses[tone]}`}>
      <div className="break-words text-[10px] uppercase tracking-wider text-text-muted">{label}</div>
      <div className="mt-2 break-words text-lg font-semibold leading-tight text-white sm:text-xl">{value}</div>
      {detail ? <div className="mt-1 break-words text-xs leading-5 text-text-secondary">{detail}</div> : null}
    </div>
  )
}

export function ScoreRail({
  value,
  tone = 'blue',
  max = 100,
}: {
  value?: number | null
  tone?: Tone
  max?: number
}) {
  const width = typeof value === 'number' && Number.isFinite(value)
    ? Math.max(2, Math.min(100, Math.abs(value) / max * 100))
    : 0
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-bg-secondary">
      <div
        className="h-full rounded-full"
        style={{ width: `${width}%`, backgroundColor: railColors[tone], opacity: 0.9 }}
      />
    </div>
  )
}

export function MetricRail({
  label,
  value,
  tone,
  signed = false,
}: {
  label: string
  value?: number | null
  tone?: Tone
  signed?: boolean
}) {
  const resolvedTone = tone ?? (signed ? toneForSigned(value) : toneForScore(value))
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="truncate text-text-muted">{label}</span>
        <span className="font-mono text-text-secondary">{score(value)}</span>
      </div>
      <ScoreRail value={value} tone={resolvedTone} />
    </div>
  )
}

export function DataDot({ active, label }: { active: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs text-text-secondary">
      <span className={`h-2 w-2 rounded-full ${active ? 'bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.55)]' : 'bg-red-400'}`} />
      {label}
    </span>
  )
}

export function riskTone(value?: number | null): Tone {
  return toneForRisk(value)
}

export function scoreTone(value?: number | null): Tone {
  return toneForScore(value)
}
