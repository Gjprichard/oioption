'use client'

import { RefreshCw, Download, PauseCircle, RotateCw, ShieldCheck } from 'lucide-react'
import {
  asString,
  enumLabel,
  formatTime,
  score,
  toneForScore,
  type TranslateFn,
} from '@/lib/macro-blueprint/formatters'
import type { MacroBlueprintViewModel } from '@/lib/macro-blueprint/types'
import { DataDot, DirectionPill, Pill, SectionCard, StatusPill } from './shared'

export function CommandBar({
  vm,
  t,
  onRefresh,
  refreshing,
  onPlanWorkflow,
  canManageWorkflow,
  onRecalculate,
}: {
  vm: MacroBlueprintViewModel
  t: TranslateFn
  onRefresh: () => void
  refreshing: boolean
  onPlanWorkflow: (planId: string, action: 'approve' | 'pause' | 'invalidate') => Promise<void>
  canManageWorkflow: boolean
  onRecalculate: () => Promise<void>
}) {
  const blueprint = vm.response.blueprint
  const targetPlan = vm.response.tradePlans.find((plan) => plan.approvalStatus === 'pending' && (plan.modelStatus === 'approved_by_model' || plan.status === 'candidate'))
    ?? vm.response.tradePlans.find((plan) => plan.approvalStatus === 'approved')
    ?? vm.response.tradePlans[0]
  const commandDisabled = !targetPlan || refreshing || !canManageWorkflow
  const disabledReason = !targetPlan
    ? t('quantTrading.commandNoPlan')
    : !canManageWorkflow
      ? t('quantTrading.workflowAdminOnly')
      : ''
  const exportSnapshot = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      blueprint: vm.response.blueprint,
      horizons: vm.horizons,
      directionCells: vm.directionCells,
      events: vm.forwardEvents,
      capitalIntent: vm.capitalIntent,
      drivers: vm.driverContributions,
      plans: vm.response.tradePlans,
      mandates: vm.response.strategyMandates,
      executionLinks: vm.links,
      pnlAudit: vm.pnlAudit,
      generationLog: vm.generationLog,
      diagnostics: vm.diagnostics,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${blueprint?.blueprintId ?? 'macro-blueprint'}-audit.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }
  return (
    <SectionCard className="space-y-4">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <DirectionPill value={blueprint?.primaryDirection ?? 'observe'} t={t} />
            <Pill tone="default">{blueprint?.baseDirection ?? 'neutral'}</Pill>
            <Pill tone="purple">{blueprint?.expressionMode ?? 'observe'}</Pill>
            <StatusPill value={blueprint?.status ?? 'unknown'} t={t} />
            <Pill tone={toneForScore(blueprint?.dataQualityScore)}>
              {t('quantTrading.dataQuality')} {score(blueprint?.dataQualityScore)}
            </Pill>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-text-secondary">
            <span className="font-mono text-amber-100">{blueprint?.blueprintId ?? '-'}</span>
            <span>{t('quantTrading.version')}: {blueprint?.version ?? '-'}</span>
            <span>{t('quantTrading.modelVersion')}: {blueprint?.parameterVersion ?? blueprint?.modelVersion ?? '-'}</span>
            <span>{t('quantTrading.generatedAt')}: {formatTime(blueprint?.generatedAt)}</span>
            <span>{t('quantTrading.validUntil')}: {formatTime(blueprint?.validUntil)}</span>
            <span>{t('quantTrading.mode')}: {enumLabel(t, 'operatingModeLabels', blueprint?.operatingMode ?? 'observe')}</span>
          </div>
          {blueprint?.summary ? (
            <p className="mt-3 max-w-5xl text-sm leading-6 text-text-secondary">{blueprint.summary}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={onRefresh}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-primary/40 bg-primary/10 px-3 text-xs font-semibold text-primary hover:bg-primary/15"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            {t('common.refresh')}
          </button>
          <button
            onClick={() => void onRecalculate()}
            title={!canManageWorkflow ? t('quantTrading.workflowAdminOnly') : ''}
            disabled={refreshing || !canManageWorkflow}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-border-primary bg-bg-secondary/45 px-3 text-xs text-text-secondary hover:bg-bg-secondary disabled:cursor-not-allowed disabled:text-text-muted"
          >
            <RotateCw size={14} />
            {t('quantTrading.recalculateBlueprint')}
          </button>
          <button
            title={disabledReason}
            disabled={commandDisabled || targetPlan?.approvalStatus === 'approved'}
            onClick={() => targetPlan && void onPlanWorkflow(targetPlan.planId, 'approve')}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-100 disabled:cursor-not-allowed disabled:border-border-primary disabled:bg-bg-secondary/45 disabled:text-text-muted"
          >
            <ShieldCheck size={14} />
            {t('quantTrading.approvePlan')}
          </button>
          <button
            title={disabledReason}
            disabled={commandDisabled || targetPlan?.approvalStatus === 'invalidated'}
            onClick={() => targetPlan && void onPlanWorkflow(targetPlan.planId, 'invalidate')}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-red-500/35 bg-red-500/10 px-3 text-xs font-semibold text-red-100 disabled:cursor-not-allowed disabled:border-border-primary disabled:bg-bg-secondary/45 disabled:text-text-muted"
          >
            <PauseCircle size={14} />
            {t('quantTrading.invalidatePlan')}
          </button>
          <button
            onClick={exportSnapshot}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-border-primary bg-bg-secondary/45 px-3 text-xs text-text-secondary hover:bg-bg-secondary"
          >
            <Download size={14} />
            {t('quantTrading.exportAuditSnapshot')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-border-primary/50 pt-4 md:grid-cols-4">
        <DataDot active={vm.commandState.dataLive} label={t('quantTrading.dataLive')} />
        <DataDot active={vm.commandState.blueprintActive} label={t('quantTrading.blueprintActive')} />
        <DataDot active={vm.commandState.planReady} label={t('quantTrading.planReady')} />
        <DataDot active={vm.commandState.executionLinked} label={t('quantTrading.executionLinked')} />
      </div>
      {!canManageWorkflow ? (
        <div className="rounded-md border border-amber-500/25 bg-amber-500/5 px-3 py-2 text-xs leading-5 text-amber-100">
          {t('quantTrading.workflowAdminOnlyDesc')}
        </div>
      ) : null}

      <div className="grid gap-3 md:grid-cols-4">
        <div className="rounded-md border border-border-primary/60 bg-bg-secondary/30 px-3 py-2">
          <div className="text-[10px] uppercase tracking-wider text-text-muted">{t('quantTrading.auditFingerprint')}</div>
          <div className="mt-1 truncate font-mono text-xs text-amber-100">{asString(blueprint?.inputFingerprint ?? blueprint?.blueprintId)}</div>
        </div>
        <div className="rounded-md border border-border-primary/60 bg-bg-secondary/30 px-3 py-2">
          <div className="text-[10px] uppercase tracking-wider text-text-muted">{t('quantTrading.modelVersion')}</div>
          <div className="mt-1 truncate text-xs text-text-secondary">{asString(blueprint?.modelVersion)}</div>
        </div>
        <div className="rounded-md border border-border-primary/60 bg-bg-secondary/30 px-3 py-2">
          <div className="text-[10px] uppercase tracking-wider text-text-muted">{t('quantTrading.baseRegime')}</div>
          <div className="mt-1 truncate text-xs text-text-secondary">{enumLabel(t, 'regimeLabels', blueprint?.baseRegime)}</div>
        </div>
        <div className="rounded-md border border-border-primary/60 bg-bg-secondary/30 px-3 py-2">
          <div className="text-[10px] uppercase tracking-wider text-text-muted">{t('quantTrading.eventRisk')}</div>
          <div className="mt-1 truncate text-xs text-text-secondary">{enumLabel(t, 'eventRiskLabels', blueprint?.eventRiskLevel)}</div>
        </div>
      </div>
    </SectionCard>
  )
}
