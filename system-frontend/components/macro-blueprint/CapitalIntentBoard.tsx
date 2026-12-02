'use client'

import { Landmark } from 'lucide-react'
import {
  enumLabel,
  score,
  type TranslateFn,
} from '@/lib/macro-blueprint/formatters'
import type { CapitalIntentSummary } from '@/lib/macro-blueprint/types'
import { MetricRail, MetricTile, PanelTitle, Pill, SectionCard } from './shared'

function sourceTone(sourceState: string) {
  if (sourceState === 'connected') return 'green' as const
  if (sourceState === 'proxy') return 'amber' as const
  return 'red' as const
}

export function CapitalIntentBoard({
  capitalIntent,
  t,
}: {
  capitalIntent: CapitalIntentSummary
  t: TranslateFn
}) {
  return (
    <SectionCard>
      <PanelTitle
        icon={<Landmark size={16} />}
        title={t('quantTrading.capitalIntentBoard')}
        subtitle={t('quantTrading.capitalIntentBoardDesc')}
        right={<Pill tone={capitalIntent.state === 'inflow' ? 'green' : capitalIntent.state === 'outflow' ? 'red' : 'amber'}>{enumLabel(t, 'capitalIntentLabels', capitalIntent.state)}</Pill>}
      />
      <div className="mt-4 grid gap-4 xl:grid-cols-[260px_1fr]">
        <div className="space-y-3">
          <MetricTile label={t('quantTrading.capitalIntentScore')} value={score(capitalIntent.score)} tone={capitalIntent.score != null && capitalIntent.score >= 15 ? 'green' : capitalIntent.score != null && capitalIntent.score <= -15 ? 'red' : 'amber'} />
          <MetricTile label={t('quantTrading.confidenceScore')} value={score(capitalIntent.confidence)} tone="blue" />
          <p className="rounded-lg border border-border-primary/60 bg-bg-secondary/25 p-3 text-xs leading-5 text-text-secondary">
            {t(`quantTrading.${capitalIntent.note}`)}
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {capitalIntent.signals.map((signal) => (
            <div key={signal.key} className="rounded-lg border border-border-primary/60 bg-bg-secondary/25 p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-white">{t(signal.labelKey)}</div>
                  <div className="mt-1 text-xs text-text-muted">{enumLabel(t, 'capitalStatusLabels', signal.status)}</div>
                </div>
                <Pill tone={sourceTone(signal.sourceState)}>{enumLabel(t, 'sourceStateLabels', signal.sourceState)}</Pill>
              </div>
              <div className="mt-3">
                <MetricRail label={t('quantTrading.score')} value={signal.score} signed />
              </div>
              <p className="mt-3 text-xs leading-5 text-text-secondary">
                {signal.evidenceKey ? t(signal.evidenceKey, signal.evidenceParams) : signal.evidence}
              </p>
            </div>
          ))}
        </div>
      </div>
    </SectionCard>
  )
}
