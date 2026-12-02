'use client'

import { Layers3 } from 'lucide-react'
import {
  driverLabel,
  score,
  signedScore,
  type TranslateFn,
} from '@/lib/macro-blueprint/formatters'
import type { DriverContribution } from '@/lib/macro-blueprint/types'
import { MetricRail, PanelTitle, Pill, SectionCard } from './shared'

export function EvidenceFusionBoard({
  drivers,
  t,
}: {
  drivers: DriverContribution[]
  t: TranslateFn
}) {
  const total = drivers.reduce((sum, driver) => sum + (driver.contribution ?? 0), 0)
  return (
    <SectionCard>
      <PanelTitle
        icon={<Layers3 size={16} />}
        title={t('quantTrading.evidenceFusionBoard')}
        subtitle={t('quantTrading.evidenceFusionBoardDesc')}
        right={<Pill tone={total >= 0 ? 'green' : 'red'}>{t('quantTrading.weightedScore')} {signedScore(total)}</Pill>}
      />
      <div className="mt-4 overflow-x-auto">
        <div className="grid min-w-[840px] grid-cols-[minmax(180px,1fr)_100px_100px_110px_minmax(240px,1fr)] gap-3 border-b border-border-primary/50 px-3 pb-3 text-[10px] uppercase tracking-wider text-text-muted">
          <div>{t('quantTrading.driver')}</div>
          <div>{t('quantTrading.rawScore')}</div>
          <div>{t('quantTrading.weight')}</div>
          <div>{t('quantTrading.contribution')}</div>
          <div>{t('quantTrading.distribution')}</div>
        </div>
        {drivers.map((driver) => (
          <div key={driver.key} className="grid min-w-[840px] grid-cols-[minmax(180px,1fr)_100px_100px_110px_minmax(240px,1fr)] gap-3 border-b border-border-primary/40 px-3 py-3 text-sm last:border-b-0">
            <div className="font-semibold text-white">{driverLabel(t, driver.key)}</div>
            <div className="font-mono text-text-secondary">{score(driver.rawScore)}</div>
            <div className="font-mono text-text-secondary">{(driver.weight * 100).toFixed(0)}%</div>
            <div className={`font-mono ${Number(driver.contribution) >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>{signedScore(driver.contribution)}</div>
            <MetricRail label="" value={driver.contribution} signed />
          </div>
        ))}
        {drivers.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-text-muted">{t('quantTrading.driverScoresMissing')}</div>
        ) : null}
      </div>
    </SectionCard>
  )
}
