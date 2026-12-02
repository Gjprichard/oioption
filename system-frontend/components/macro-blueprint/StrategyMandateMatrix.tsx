'use client'

import { ShieldCheck } from 'lucide-react'
import {
  asString,
  enumLabel,
  pct,
  score,
  strategyLabel,
  type TranslateFn,
} from '@/lib/macro-blueprint/formatters'
import type { MandateMatrixRow } from '@/lib/macro-blueprint/types'
import { PanelTitle, PermissionPill, Pill, SectionCard } from './shared'

export function StrategyMandateMatrix({
  rows,
  t,
}: {
  rows: MandateMatrixRow[]
  t: TranslateFn
}) {
  return (
    <SectionCard>
      <PanelTitle
        icon={<ShieldCheck size={16} />}
        title={t('quantTrading.strategyMandateMatrix')}
        subtitle={t('quantTrading.strategyMandateMatrixDesc')}
        right={<Pill tone={rows.length ? 'blue' : 'amber'}>{rows.length} {t('quantTrading.strategies')}</Pill>}
      />
      <div className="mt-4 overflow-x-auto">
        <div className="grid min-w-[1180px] grid-cols-[210px_repeat(6,1fr)] gap-3 border-b border-border-primary/50 px-3 pb-3 text-[10px] uppercase tracking-wider text-text-muted">
          <div>{t('quantTrading.strategy')}</div>
          {rows[0]?.cells.map((cell) => (
            <div key={cell.key}>{cell.asset} {cell.horizon}</div>
          ))}
        </div>
        {rows.map((row) => (
          <div key={row.strategyName} className="grid min-w-[1180px] grid-cols-[210px_repeat(6,1fr)] gap-3 border-b border-border-primary/40 px-3 py-3 last:border-b-0">
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-white">{strategyLabel(t, row.strategyName)}</div>
              <div className="mt-1 truncate text-xs text-text-muted">{row.strategyName}</div>
            </div>
            {row.cells.map((cell) => (
              <div key={cell.key} className="rounded-md border border-border-primary/60 bg-bg-secondary/25 p-2">
                {cell.mandate ? (
                  <>
                    <PermissionPill value={cell.mandate.permission} t={t} />
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-text-secondary">
                      <span>{enumLabel(t, 'allowedDirectionLabels', cell.mandate.allowedDirection)}</span>
                      <span className="text-right font-mono">{score(cell.mandate.sizeMultiplier, 2)}x</span>
                      <span>{t('quantTrading.riskBudget')}</span>
                      <span className="text-right font-mono">{pct(Number(cell.mandate.maxRiskPct ?? 0) * 100)}</span>
                    </div>
                    <p className="mt-2 line-clamp-2 text-[11px] leading-4 text-text-muted">{asString(cell.mandate.reason)}</p>
                  </>
                ) : (
                  <div className="flex h-full min-h-[72px] items-center justify-center text-xs text-text-muted">-</div>
                )}
              </div>
            ))}
          </div>
        ))}
        {rows.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-text-muted">{t('common.noData')}</div>
        ) : null}
      </div>
    </SectionCard>
  )
}
