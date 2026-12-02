'use client'

import { AlertTriangle, Compass, Crosshair } from 'lucide-react'
import { PageSectionHeader } from '@/components/layout/PageMetaStrip'
import { extractNoTradeReasons } from '@/lib/macro-blueprint/selectors'
import { ruleLabel, type TranslateFn } from '@/lib/macro-blueprint/formatters'
import type { MacroBlueprintViewModel } from '@/lib/macro-blueprint/types'
import { BlueprintDiagnostics } from './BlueprintEmptyDiagnostics'
import { CapitalIntentBoard } from './CapitalIntentBoard'
import { CommandBar } from './CommandBar'
import { DirectionMap } from './DirectionMap'
import { EventImpactBoard } from './EventImpactBoard'
import { EvidenceFusionBoard } from './EvidenceFusionBoard'
import { ExecutionGovernanceBoard } from './ExecutionGovernanceBoard'
import { HorizonCommandBoard } from './HorizonCommandBoard'
import { MacroCriticalDeskBoard } from './MacroCriticalDeskBoard'
import { MacroTradingCockpit } from './MacroTradingCockpit'
import { SectionCard } from './shared'
import { StrategyMandateMatrix } from './StrategyMandateMatrix'
import { StrategyPlanBoard } from './StrategyPlanBoard'

function NoTradeReasons({ reasons, t }: { reasons: string[]; t: TranslateFn }) {
  if (reasons.length === 0) return null
  return (
    <SectionCard className="border-amber-500/25 bg-amber-500/5">
      <div className="flex items-start gap-3">
        <AlertTriangle size={18} className="mt-0.5 text-amber-200" />
        <div>
          <div className="text-sm font-semibold text-amber-100">{t('quantTrading.noTradeReasons')}</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {reasons.map((reason) => (
              <span key={reason} className="rounded-md border border-amber-500/25 bg-amber-500/10 px-2 py-1 text-xs text-amber-100">
                {ruleLabel(t, reason)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </SectionCard>
  )
}

export function MacroBlueprintDesk({
  vm,
  t,
  onRefresh,
  refreshing,
  onPlanWorkflow,
  canManageWorkflow,
  workflowBusyPlanId,
  onRecalculate,
}: {
  vm: MacroBlueprintViewModel
  t: TranslateFn
  onRefresh: () => void
  refreshing: boolean
  onPlanWorkflow: (planId: string, action: 'approve' | 'pause' | 'invalidate') => Promise<void>
  canManageWorkflow: boolean
  workflowBusyPlanId?: string | null
  onRecalculate: () => Promise<void>
}) {
  const noTradeReasons = extractNoTradeReasons(vm.response)
  return (
    <div className="space-y-6">
      <CommandBar
        vm={vm}
        t={t}
        onRefresh={onRefresh}
        refreshing={refreshing}
        onPlanWorkflow={onPlanWorkflow}
        canManageWorkflow={canManageWorkflow}
        onRecalculate={onRecalculate}
      />

      <MacroTradingCockpit vm={vm} t={t} />

      <section className="space-y-3">
        <PageSectionHeader
          icon={<Compass size={16} className="text-accent" />}
          title={t('quantTrading.horizonCommandBoard')}
          subtitle={t('quantTrading.horizonCommandBoardDesc')}
        />
        <HorizonCommandBoard horizons={vm.horizons} t={t} />
      </section>

      <MacroCriticalDeskBoard vm={vm} t={t} />

      <section className="space-y-3">
        <PageSectionHeader
          icon={<Crosshair size={16} className="text-accent" />}
          title={t('quantTrading.macroBlueprintWorkflow')}
          subtitle={t('quantTrading.macroBlueprintWorkflowDesc')}
        />
        <DirectionMap cells={vm.directionCells} t={t} />
      </section>

      <EventImpactBoard rows={vm.forwardEvents} t={t} />
      <CapitalIntentBoard capitalIntent={vm.capitalIntent} t={t} />
      <EvidenceFusionBoard drivers={vm.driverContributions} t={t} />
      <StrategyPlanBoard
        groups={vm.planGroups}
        t={t}
        onPlanWorkflow={onPlanWorkflow}
        canManageWorkflow={canManageWorkflow}
        workflowBusyPlanId={workflowBusyPlanId}
      />
      <StrategyMandateMatrix rows={vm.mandateMatrix} t={t} />
      <NoTradeReasons reasons={noTradeReasons} t={t} />
      <ExecutionGovernanceBoard vm={vm} t={t} />
      <BlueprintDiagnostics diagnostics={vm.diagnostics} t={t} />

      <SectionCard>
        <div className="text-sm font-semibold text-white">{t('quantTrading.blueprintGovernance')}</div>
        <p className="mt-2 text-xs leading-6 text-text-secondary">{t('quantTrading.blueprintGovernanceDesc')}</p>
      </SectionCard>
    </div>
  )
}
