'use client'

import { AlertTriangle, FileSearch } from 'lucide-react'
import type { TranslateFn } from '@/lib/macro-blueprint/formatters'
import type { BlueprintDiagnostic } from '@/lib/macro-blueprint/types'
import { PanelTitle, Pill, SectionCard } from './shared'

export function BlueprintDiagnostics({
  diagnostics,
  t,
}: {
  diagnostics: BlueprintDiagnostic[]
  t: TranslateFn
}) {
  if (diagnostics.length === 0) return null
  const errors = diagnostics.filter((item) => item.severity === 'error').length
  const warnings = diagnostics.filter((item) => item.severity === 'warning').length
  return (
    <SectionCard className={errors > 0 ? 'border-red-500/30 bg-red-500/5' : 'border-amber-500/25 bg-amber-500/5'}>
      <PanelTitle
        icon={<FileSearch size={16} />}
        title={t('quantTrading.dataContractDiagnostics')}
        subtitle={t('quantTrading.dataContractDiagnosticsDesc')}
        right={<div className="flex gap-2"><Pill tone={errors > 0 ? 'red' : 'default'}>{errors} {t('quantTrading.errors')}</Pill><Pill tone={warnings > 0 ? 'amber' : 'default'}>{warnings} {t('quantTrading.warnings')}</Pill></div>}
      />
      <div className="mt-4 grid gap-2 md:grid-cols-2">
        {diagnostics.map((item, index) => (
          <div key={`${item.code}-${index}`} className="rounded-lg border border-border-primary/60 bg-bg-secondary/25 p-3">
            <div className="flex items-center gap-2">
              <AlertTriangle size={14} className={item.severity === 'error' ? 'text-red-300' : item.severity === 'warning' ? 'text-amber-200' : 'text-accent'} />
              <span className="font-mono text-xs font-semibold text-white">{item.code}</span>
            </div>
            <p className="mt-2 text-xs leading-5 text-text-secondary">{item.message}</p>
            {item.context ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {Object.entries(item.context).map(([key, value]) => (
                  <span key={key} className="rounded-md border border-border-primary/60 px-2 py-1 text-[11px] text-text-muted">
                    {key}: {String(value)}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </SectionCard>
  )
}
