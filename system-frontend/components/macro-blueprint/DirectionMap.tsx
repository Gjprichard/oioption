'use client'

import { Route } from 'lucide-react'
import {
  enumLabel,
  score,
  signedScore,
  type TranslateFn,
} from '@/lib/macro-blueprint/formatters'
import type { HorizonAssetSummary } from '@/lib/macro-blueprint/types'
import { MACRO_HORIZONS } from '@/lib/macro-blueprint/types'
import { DirectionPill, MetricRail, PanelTitle, Pill, riskTone, SectionCard } from './shared'

export function DirectionMap({
  cells,
  t,
}: {
  cells: HorizonAssetSummary[]
  t: TranslateFn
}) {
  const lookup = new Map(cells.map((cell) => [`${cell.asset}-${cell.horizon}`, cell]))
  const assets = Array.from(new Set(cells.map((cell) => cell.asset)))
  return (
    <SectionCard>
      <PanelTitle
        icon={<Route size={16} />}
        title={t('quantTrading.directionMap')}
        subtitle={t('quantTrading.directionMapDeskDesc')}
      />
      <div className="mt-4 overflow-x-auto">
        <div className="min-w-[880px]">
          <div className="grid grid-cols-[80px_repeat(3,1fr)] gap-3 border-b border-border-primary/50 pb-2 text-[10px] uppercase tracking-wider text-text-muted">
            <div>{t('quantTrading.asset')}</div>
            {MACRO_HORIZONS.map((horizon) => (
              <div key={horizon}>{t(`quantTrading.horizonLabels.${horizon}`)}</div>
            ))}
          </div>
          {assets.map((asset) => (
            <div key={asset} className="grid grid-cols-[80px_repeat(3,1fr)] gap-3 border-b border-border-primary/40 py-3 last:border-b-0">
              <div className="flex items-center font-mono text-sm font-semibold text-white">{asset}</div>
              {MACRO_HORIZONS.map((horizon) => {
                const cell = lookup.get(`${asset}-${horizon}`)
                return (
                  <div key={`${asset}-${horizon}`} className="rounded-lg border border-border-primary/60 bg-bg-secondary/25 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <DirectionPill value={cell?.direction ?? 'observe'} t={t} />
                      <div className="text-right font-mono text-lg font-semibold text-white">{signedScore(cell?.directionScore)}</div>
                    </div>
                    <div className="mt-3 space-y-2">
                      <MetricRail label={t('quantTrading.directionScore')} value={cell?.directionScore} signed />
                      <MetricRail label={t('quantTrading.confidenceScore')} value={cell?.confidence} />
                      <MetricRail label={t('quantTrading.riskTemperature')} value={cell?.riskTemperature} tone={riskTone(cell?.riskTemperature)} />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Pill tone="default">{enumLabel(t, 'directionLabels', cell?.baseDirection ?? 'neutral')}</Pill>
                      <Pill tone="purple">{enumLabel(t, 'expressionModeLabels', cell?.expressionMode ?? 'observe')}</Pill>
                      <Pill tone="blue">{enumLabel(t, 'strategyBiasLabels', cell?.strategyBias ?? 'observe')}</Pill>
                      <Pill tone={cell?.capitalIntent === 'inflow' ? 'green' : cell?.capitalIntent === 'outflow' ? 'red' : 'amber'}>
                        {enumLabel(t, 'capitalIntentLabels', cell?.capitalIntent ?? 'unknown')}
                      </Pill>
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </SectionCard>
  )
}
