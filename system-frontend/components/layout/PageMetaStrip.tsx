'use client'

import type { ReactNode } from 'react'
import { formatNowSGT } from '@/lib/utils/dateTime'

interface PageMetaStripProps {
  tag: string
}

interface PageSectionHeaderProps {
  icon?: ReactNode
  title: string
  subtitle?: string
}

export function PageMetaStrip({ tag }: PageMetaStripProps) {
  return (
    <div className="flex items-center justify-between">
      <div className="text-xs text-text-muted font-mono tracking-wide flex items-center gap-1.5">
        SGT {formatNowSGT()}
      </div>
      <div className="text-xs text-text-muted font-mono tracking-wide">
        EAGLE EYE v3.0 · {tag}
      </div>
    </div>
  )
}

export function PageSectionHeader({ icon, title, subtitle }: PageSectionHeaderProps) {
  return (
    <div className="flex items-center gap-2">
      {icon ?? <span className="inline-block w-2 h-2 rounded-full bg-accent" />}
      <div className="min-w-0">
        <h2 className="text-xs font-semibold text-text-muted uppercase tracking-widest">{title}</h2>
        {subtitle && <div className="mt-0.5 text-[10px] normal-case tracking-normal text-text-muted/75">{subtitle}</div>}
      </div>
      <div className="flex-1 h-px bg-gradient-to-r from-[rgba(255,193,7,0.25)] to-transparent" />
    </div>
  )
}
