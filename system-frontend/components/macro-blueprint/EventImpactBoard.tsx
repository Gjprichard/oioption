'use client'

import { CalendarClock } from 'lucide-react'
import {
  compact,
  enumLabel,
  formatDateTimeShort,
  probability,
  score,
  signedScore,
  signedProbability,
  type TranslateFn,
} from '@/lib/macro-blueprint/formatters'
import type { ForwardEventRow } from '@/lib/macro-blueprint/types'
import { MACRO_HORIZONS } from '@/lib/macro-blueprint/types'
import { PanelTitle, Pill, SectionCard } from './shared'

function EventRow({ row, t }: { row: ForwardEventRow; t: TranslateFn }) {
  return (
    <div className="grid min-w-[1280px] grid-cols-[112px_minmax(260px,1.1fr)_90px_90px_94px_104px_70px_70px_70px_94px_minmax(220px,0.9fr)] gap-3 border-b border-border-primary/40 px-3 py-3 text-sm last:border-b-0">
      <div className="text-xs leading-5 text-text-secondary">{formatDateTimeShort(row.eventTimeIso)}</div>
      <div className="min-w-0">
        <div className="line-clamp-2 font-semibold leading-5 text-white">{row.title}</div>
        <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-text-muted">
          <span>{enumLabel(t, 'macroCategoryLabels', row.category)}</span>
          <span>{row.topAssetPressure}</span>
        </div>
      </div>
      <div className="font-mono text-amber-200">{probability(row.marketProbability)}</div>
      <div className="font-mono text-text-secondary">{probability(row.modelProbability)}</div>
      <div className={`font-mono ${Number(row.expectationGap) >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>
        {signedProbability(row.expectationGap)}
      </div>
      <div>
        <div className="font-mono text-text-secondary">{compact(row.liquidity, '$')}</div>
        <div className="mt-1 text-[11px] text-accent">{enumLabel(t, 'liquiditySignalLabels', row.liquiditySignal)}</div>
      </div>
      <div className={`font-mono ${Number(row.impact7d) >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>{signedScore(row.impact7d)}</div>
      <div className={`font-mono ${Number(row.impact15d) >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>{signedScore(row.impact15d)}</div>
      <div className={`font-mono ${Number(row.impact30d) >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>{signedScore(row.impact30d)}</div>
      <div className="font-mono text-text-secondary">{score(row.riskTemperature ?? row.temperatureScore)}</div>
      <div className="min-w-0">
        <div className="line-clamp-2 text-xs leading-5 text-text-secondary">{row.marketQuestion}</div>
        <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-text-muted">
          <span>{enumLabel(t, 'windowStatusLabels', row.windowStatus)}</span>
          <span>{t('quantTrading.threshold')}: {row.thresholdLabel}</span>
          <span>{t('quantTrading.history24h')}: {signedProbability(row.probability24hChange)}</span>
        </div>
      </div>
    </div>
  )
}

export function EventImpactBoard({
  rows,
  t,
}: {
  rows: ForwardEventRow[]
  t: TranslateFn
}) {
  return (
    <SectionCard>
      <PanelTitle
        icon={<CalendarClock size={16} />}
        title={t('quantTrading.eventImpactBoard')}
        subtitle={t('quantTrading.eventImpactBoardDesc')}
        right={<Pill tone="blue">{rows.length} {t('quantTrading.forwardEvents')}</Pill>}
      />
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        {MACRO_HORIZONS.map((horizon) => {
          const count = rows.filter((row) => row.horizonBucket === horizon).length
          const high = rows.filter((row) => row.horizonBucket === horizon && Number(row.riskTemperature ?? row.macroImpactScore ?? 0) >= 70).length
          return (
            <div key={horizon} className="rounded-lg border border-border-primary/60 bg-bg-secondary/25 p-3">
              <div className="text-xs font-semibold text-white">{t(`quantTrading.horizonLabels.${horizon}`)}</div>
              <div className="mt-2 flex items-end justify-between">
                <span className="text-2xl font-semibold text-white">{count}</span>
                <span className="text-xs text-amber-200">{high} {t('quantTrading.highImpact')}</span>
              </div>
            </div>
          )
        })}
      </div>
      <div className="mt-4 overflow-x-auto">
        <div className="grid min-w-[1280px] grid-cols-[112px_minmax(260px,1.1fr)_90px_90px_94px_104px_70px_70px_70px_94px_minmax(220px,0.9fr)] gap-3 border-b border-border-primary/50 px-3 pb-3 text-[10px] uppercase tracking-wider text-text-muted">
          <div>{t('quantTrading.eventTime')}</div>
          <div>{t('quantTrading.event')}</div>
          <div>{t('quantTrading.marketProbability')}</div>
          <div>{t('quantTrading.modelProbability')}</div>
          <div>{t('quantTrading.expectationGap')}</div>
          <div>{t('quantTrading.liquidity')}</div>
          <div>{t('quantTrading.impact7d')}</div>
          <div>{t('quantTrading.impact15d')}</div>
          <div>{t('quantTrading.impact30d')}</div>
          <div>{t('quantTrading.riskTemperature')}</div>
          <div>{t('quantTrading.marketLine')}</div>
        </div>
        {rows.slice(0, 14).map((row) => <EventRow key={row.id} row={row} t={t} />)}
        {rows.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-text-muted">{t('quantTrading.forwardEventsEmpty')}</div>
        ) : null}
      </div>
    </SectionCard>
  )
}
