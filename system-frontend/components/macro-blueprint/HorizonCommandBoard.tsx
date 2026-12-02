'use client'

import { CalendarDays, Gauge, ShieldAlert } from 'lucide-react'
import {
  asString,
  enumLabel,
  score,
  signedScore,
  type TranslateFn,
} from '@/lib/macro-blueprint/formatters'
import type { HorizonSummary } from '@/lib/macro-blueprint/types'
import { DirectionPill, MetricRail, MetricTile, PermissionPill, Pill, riskTone, scoreTone, SectionCard, StatusPill } from './shared'

export function HorizonCommandBoard({
  horizons,
  t,
}: {
  horizons: HorizonSummary[]
  t: TranslateFn
}) {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
      {horizons.map((horizon) => (
        <SectionCard key={horizon.horizon} className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <CalendarDays size={16} className="text-accent" />
                {t(horizon.labelKey)}
              </div>
              <p className="mt-1 text-xs leading-5 text-text-muted">{t(horizon.roleKey)}</p>
            </div>
            <StatusPill value={horizon.planState} t={t} />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <MetricTile label={t('quantTrading.directionScore')} value={signedScore(horizon.directionScore)} tone={horizon.directionScore != null && horizon.directionScore < -8 ? 'red' : horizon.directionScore != null && horizon.directionScore > 8 ? 'green' : 'amber'} />
            <MetricTile label={t('quantTrading.confidenceScore')} value={score(horizon.confidence)} tone={scoreTone(horizon.confidence)} />
            <MetricTile label={t('quantTrading.riskTemperature')} value={score(horizon.riskTemperature)} tone={riskTone(horizon.riskTemperature)} />
          </div>

          <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
            <div className="rounded-md border border-border-primary/60 bg-bg-secondary/30 px-3 py-2">
              <div className="text-text-muted">{t('quantTrading.forwardEvents')}</div>
              <div className="mt-1 flex items-center gap-2 text-white">
                <Gauge size={13} className="text-accent" />
                {horizon.eventCount} / {horizon.highImpactEventCount} {t('quantTrading.highImpact')}
              </div>
            </div>
            <div className="rounded-md border border-border-primary/60 bg-bg-secondary/30 px-3 py-2">
              <div className="text-text-muted">{t('quantTrading.capitalIntent')}</div>
              <div className="mt-1 flex items-center gap-2 text-white">
                <ShieldAlert size={13} className="text-accent" />
                {enumLabel(t, 'capitalIntentLabels', horizon.capitalIntent)} {score(horizon.capitalIntentScore)}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {horizon.rows.map((row) => (
              <div key={`${row.asset}-${row.horizon}`} className="rounded-lg border border-border-primary/60 bg-bg-secondary/25 p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-white">{row.asset}</span>
                      <DirectionPill value={row.direction} t={t} />
                    </div>
                    <p className="mt-2 line-clamp-2 text-xs leading-5 text-text-secondary">{asString(row.explanation, t('quantTrading.noEvidence'))}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <StatusPill value={row.planState} t={t} />
                    <PermissionPill value={row.mandatePermission} t={t} />
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <MetricRail label={t('quantTrading.score')} value={row.directionScore} signed />
                  <MetricRail label={t('quantTrading.confidence')} value={row.confidence} />
                  <MetricRail label={t('quantTrading.volatilityScore')} value={row.volatilityScore} tone="blue" />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Pill tone="blue">{enumLabel(t, 'strategyBiasLabels', row.strategyBias)}</Pill>
                  <Pill tone={riskTone(row.riskTemperature)}>{enumLabel(t, 'eventRiskLabels', row.eventRisk)}</Pill>
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      ))}
    </div>
  )
}
