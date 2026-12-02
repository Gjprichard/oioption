'use client'

import { ListChecks } from 'lucide-react'
import {
  asArray,
  asRecord,
  asString,
  enumLabel,
  pct,
  ruleLabel,
  score,
  signedScore,
  strategyLabel,
  type TranslateFn,
} from '@/lib/macro-blueprint/formatters'
import type { NormalizedTradePlan, StrategyPlanGroup } from '@/lib/macro-blueprint/types'
import { MetricTile, PanelTitle, Pill, SectionCard, StatusPill } from './shared'

function TokenList({ items, t, limit = 5 }: { items: unknown[]; t: TranslateFn; limit?: number }) {
  if (items.length === 0) return <span className="text-xs text-text-muted">-</span>
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.slice(0, limit).map((item, index) => (
        <span key={`${String(item)}-${index}`} className="rounded-md border border-border-primary/60 bg-bg-secondary/35 px-2 py-1 text-[11px] text-text-secondary">
          {ruleLabel(t, item)}
        </span>
      ))}
    </div>
  )
}

function fieldValue(value: unknown, t: TranslateFn): string {
  if (Array.isArray(value)) return value.map((part) => fieldValue(part, t)).join(', ')
  if (typeof value === 'boolean') return value ? t('common.yes') : t('common.no')
  if (typeof value === 'number' && Number.isFinite(value)) return score(value)
  return asString(value)
}

function JsonLines({
  value,
  t,
  limit = 5,
}: {
  value: unknown
  t: TranslateFn
  limit?: number
}) {
  const record = asRecord(value)
  const entries = Object.entries(record).filter(([, item]) => item !== null && item !== undefined && item !== '')
  if (entries.length === 0) return <span className="text-xs text-text-muted">-</span>
  return (
    <div className="space-y-1.5">
      {entries.slice(0, limit).map(([key, item]) => (
        <div key={key} className="grid grid-cols-[116px_1fr] gap-2 text-xs leading-5">
          <span className="truncate text-text-muted">{enumLabel(t, 'planFieldLabels', key)}</span>
          <span className="text-text-secondary">{fieldValue(item, t)}</span>
        </div>
      ))}
    </div>
  )
}

function StrategyCandidateList({
  plan,
  t,
}: {
  plan: NormalizedTradePlan
  t: TranslateFn
}) {
  const candidatePayload = plan.strategyCandidates.length === 1
    ? asRecord(plan.strategyCandidates[0])
    : asRecord(plan.strategyCandidates)
  const rawCandidates = asArray(candidatePayload.candidates).length > 0
    ? asArray(candidatePayload.candidates)
    : plan.strategyCandidates
  const candidates = rawCandidates.map((item) => {
    const record = asRecord(item)
    return {
      strategy: asString(record.strategy, asString(item)),
      allowedDirection: asString(record.allowed_direction ?? record.allowedDirection, '-'),
      fitScore: Number(record.fit_score ?? record.fitScore ?? 0),
      role: asString(record.role, '-'),
      reason: asString(record.reason, ''),
    }
  }).filter((item) => item.strategy && item.strategy !== '-')
  if (candidates.length === 0) return <span className="text-xs text-text-muted">-</span>
  return (
    <div className="grid gap-2 lg:grid-cols-2">
      {candidates.slice(0, 6).map((candidate) => (
        <div key={`${plan.planId}-${candidate.strategy}-${candidate.role}`} className="rounded-md border border-border-primary/50 bg-bg-secondary/25 p-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-white">{strategyLabel(t, candidate.strategy)}</div>
              <div className="mt-1 truncate text-[11px] text-text-muted">{enumLabel(t, 'strategyRoleLabels', candidate.role)}</div>
            </div>
            <div className="text-right">
              <div className="font-mono text-xs text-white">{score(Number.isFinite(candidate.fitScore) ? candidate.fitScore : null)}</div>
              <div className="text-[10px] text-text-muted">{enumLabel(t, 'allowedDirectionLabels', candidate.allowedDirection)}</div>
            </div>
          </div>
          {candidate.reason ? <p className="mt-2 line-clamp-2 text-[11px] leading-4 text-text-secondary">{candidate.reason}</p> : null}
        </div>
      ))}
    </div>
  )
}

function PlanCard({
  plan,
  t,
  onPlanWorkflow,
  canManageWorkflow = false,
  workflowBusyPlanId,
}: {
  plan: NormalizedTradePlan
  t: TranslateFn
  onPlanWorkflow?: (planId: string, action: 'approve' | 'pause' | 'invalidate') => Promise<void>
  canManageWorkflow?: boolean
  workflowBusyPlanId?: string | null
}) {
  const riskPct = Number(plan.riskBudget.max_directional_risk_pct ?? 0) * 100
  const convexityPct = Number(plan.riskBudget.convexity_budget_pct ?? 0) * 100
  const sizeMultiplier = Number(plan.riskBudget.size_multiplier ?? 0)
  const entryNote = asString(plan.entryZone.note ?? plan.entryZone.mode, '-')
  const directionBucket = asString(plan.riskBudget.direction_bucket ?? plan.entryZone.direction_bucket, '-')
  const recommendedBias = asString(plan.riskBudget.recommended_bias ?? plan.entryZone.recommended_bias, '-')
  const strategyStack = asRecord(plan.riskBudget.strategy_stack)
  const executionPath = asRecord(plan.entryZone.execution_path)
  const triggerConditions = asRecord(plan.entryZone.trigger_conditions)
  const marketRegime = asRecord(plan.entryZone.market_regime_requirements)
  const takeProfit = asString(plan.takeProfitLogic.macro_plan_rule ?? plan.takeProfitLogic.mode, '-')
  const stopNote = asString(plan.stopLossLogic.note ?? plan.stopLossLogic.mode, '-')
  const directionScore = Number(plan.entryZone.direction_score ?? plan.riskBudget.direction_score)
  const workflowBusy = workflowBusyPlanId === plan.planId
  const workflowDisabledReason = !canManageWorkflow ? t('quantTrading.workflowAdminOnly') : ''
  return (
    <div className="rounded-lg border border-border-primary/60 bg-bg-secondary/25 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs text-text-muted">{plan.asset} · {plan.horizon}</div>
          <div className="mt-1 truncate text-base font-semibold text-white">{enumLabel(t, 'planTypeLabels', plan.planType)}</div>
        </div>
        <StatusPill value={plan.approvalStatus === 'approved' ? 'approved' : plan.modelStatus || plan.status} t={t} />
      </div>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <MetricTile label={t('quantTrading.modelStatus')} value={enumLabel(t, 'planStatusLabels', plan.modelStatus)} tone={plan.modelStatus === 'approved_by_model' ? 'green' : plan.modelStatus === 'candidate' ? 'blue' : 'amber'} />
        <MetricTile label={t('quantTrading.approvalStatus')} value={enumLabel(t, 'approvalStatusLabels', plan.approvalStatus)} tone={plan.approvalStatus === 'approved' ? 'green' : plan.approvalStatus === 'invalidated' ? 'red' : 'amber'} />
        <MetricTile label={t('quantTrading.executionStatus')} value={enumLabel(t, 'executionStatusLabels', plan.executionStatus)} tone={plan.executionStatus === 'linked' || plan.executionStatus === 'executing' ? 'blue' : 'default'} />
      </div>
      <p className="mt-3 line-clamp-3 min-h-[60px] text-xs leading-5 text-text-secondary">{plan.explanation}</p>
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <MetricTile label={t('quantTrading.riskBudget')} value={pct(riskPct)} tone={riskPct >= 35 ? 'red' : 'amber'} />
        <MetricTile label={t('quantTrading.size')} value={`${score(sizeMultiplier, 2)}x`} tone={sizeMultiplier >= 0.8 ? 'green' : 'amber'} />
        <MetricTile label={t('quantTrading.convexityBudget')} value={pct(convexityPct)} tone="blue" />
      </div>
      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <MetricTile label={t('quantTrading.signedDirectionScore')} value={signedScore(Number.isFinite(directionScore) ? directionScore : null)} tone={Number.isFinite(directionScore) && directionScore < -8 ? 'red' : Number.isFinite(directionScore) && directionScore > 8 ? 'green' : 'amber'} />
        <MetricTile label={t('quantTrading.directionBucket')} value={enumLabel(t, 'directionBucketLabels', directionBucket)} tone={directionBucket.includes('short') ? 'red' : directionBucket.includes('long') ? 'green' : 'amber'} />
        <MetricTile label={t('quantTrading.recommendedBias')} value={enumLabel(t, 'recommendedBiasLabels', recommendedBias)} tone={recommendedBias.includes('short') ? 'red' : recommendedBias.includes('long') ? 'green' : recommendedBias.includes('vol') ? 'blue' : 'amber'} />
      </div>
      <div className="mt-4 rounded-md border border-border-primary/50 bg-bg-secondary/25 p-3">
        <div className="text-[10px] uppercase tracking-wider text-text-muted">{t('quantTrading.strategyCandidates')}</div>
        <div className="mt-2"><StrategyCandidateList plan={plan} t={t} /></div>
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <div className="rounded-md border border-border-primary/50 bg-bg-secondary/25 p-3">
          <div className="text-[10px] uppercase tracking-wider text-text-muted">{t('quantTrading.strategyStack')}</div>
          <div className="mt-2"><JsonLines value={strategyStack} t={t} limit={7} /></div>
        </div>
        <div className="rounded-md border border-border-primary/50 bg-bg-secondary/25 p-3">
          <div className="text-[10px] uppercase tracking-wider text-text-muted">{t('quantTrading.executionPath')}</div>
          <div className="mt-2"><JsonLines value={executionPath} t={t} limit={6} /></div>
        </div>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="rounded-md border border-border-primary/50 bg-bg-secondary/25 p-3">
          <div className="text-[10px] uppercase tracking-wider text-text-muted">{t('quantTrading.entryLogic')}</div>
          <p className="mt-1 text-xs leading-5 text-text-secondary">{entryNote}</p>
          <div className="mt-2"><JsonLines value={triggerConditions} t={t} limit={6} /></div>
        </div>
        <div className="rounded-md border border-border-primary/50 bg-bg-secondary/25 p-3">
          <div className="text-[10px] uppercase tracking-wider text-text-muted">{t('quantTrading.regimeRequirements')}</div>
          <div className="mt-2"><JsonLines value={marketRegime} t={t} limit={5} /></div>
        </div>
      </div>
      <div className="mt-4 rounded-md border border-border-primary/50 bg-bg-secondary/25 p-3">
        <div className="text-[10px] uppercase tracking-wider text-text-muted">{t('quantTrading.invalidation')}</div>
          <p className="mt-1 text-xs leading-5 text-text-secondary">{stopNote}</p>
      </div>
      <div className="mt-4">
        <div className="text-[10px] uppercase tracking-wider text-text-muted">{t('quantTrading.confirmationStack')}</div>
        <div className="mt-2"><TokenList items={plan.confirmationRules} t={t} limit={6} /></div>
      </div>
      <div className="mt-4 rounded-md border border-border-primary/50 bg-bg-secondary/25 p-3">
        <div className="text-[10px] uppercase tracking-wider text-text-muted">{t('quantTrading.takeProfit')}</div>
        <p className="mt-1 text-xs leading-5 text-text-secondary">{takeProfit}</p>
      </div>
      {onPlanWorkflow ? (
        <div className="mt-4 flex flex-col gap-3 border-t border-border-primary/50 pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="text-xs text-text-muted">
            {t('quantTrading.approvalWorkflow')}
            {!canManageWorkflow ? (
              <span className="ml-2 text-amber-200">{t('quantTrading.workflowAdminOnlyShort')}</span>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              title={workflowDisabledReason}
              disabled={!plan.planId || !canManageWorkflow || workflowBusy || plan.approvalStatus === 'approved'}
              onClick={() => void onPlanWorkflow(plan.planId, 'approve')}
              className="h-8 min-w-[96px] rounded-md border border-emerald-500/35 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-100 disabled:cursor-not-allowed disabled:border-border-primary disabled:bg-bg-secondary/45 disabled:text-text-muted"
            >
              {workflowBusy ? t('common.checking') : t('quantTrading.approvePlan')}
            </button>
            <button
              title={workflowDisabledReason}
              disabled={!plan.planId || !canManageWorkflow || workflowBusy || plan.approvalStatus === 'paused'}
              onClick={() => void onPlanWorkflow(plan.planId, 'pause')}
              className="h-8 min-w-[96px] rounded-md border border-amber-500/35 bg-amber-500/10 px-3 text-xs font-semibold text-amber-100 disabled:cursor-not-allowed disabled:border-border-primary disabled:bg-bg-secondary/45 disabled:text-text-muted"
            >
              {t('quantTrading.pausePlan')}
            </button>
            <button
              title={workflowDisabledReason}
              disabled={!plan.planId || !canManageWorkflow || workflowBusy || plan.approvalStatus === 'invalidated'}
              onClick={() => void onPlanWorkflow(plan.planId, 'invalidate')}
              className="h-8 min-w-[96px] rounded-md border border-red-500/35 bg-red-500/10 px-3 text-xs font-semibold text-red-100 disabled:cursor-not-allowed disabled:border-border-primary disabled:bg-bg-secondary/45 disabled:text-text-muted"
            >
              {t('quantTrading.invalidatePlan')}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export function StrategyPlanBoard({
  groups,
  t,
  onPlanWorkflow,
  canManageWorkflow = false,
  workflowBusyPlanId,
}: {
  groups: StrategyPlanGroup[]
  t: TranslateFn
  onPlanWorkflow?: (planId: string, action: 'approve' | 'pause' | 'invalidate') => Promise<void>
  canManageWorkflow?: boolean
  workflowBusyPlanId?: string | null
}) {
  const planCount = groups.reduce((sum, group) => sum + group.plans.length, 0)
  return (
    <SectionCard>
      <PanelTitle
        icon={<ListChecks size={16} />}
        title={t('quantTrading.strategyPlanBoard')}
        subtitle={t('quantTrading.strategyPlanBoardDesc')}
        right={<Pill tone={planCount > 0 ? 'green' : 'amber'}>{planCount} {t('quantTrading.tradePlans')}</Pill>}
      />
      <div className="mt-4 space-y-5">
        {groups.map((group) => (
          <div key={group.horizon}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="text-sm font-semibold text-white">{t(`quantTrading.horizonLabels.${group.horizon}`)}</div>
              <Pill tone={group.plans.some((plan) => plan.status === 'approved') ? 'green' : group.plans.length ? 'amber' : 'default'}>
                {group.plans.length} {t('quantTrading.plans')}
              </Pill>
            </div>
            <div className="grid gap-3 xl:grid-cols-2">
              {group.plans.map((plan) => (
                <PlanCard
                  key={plan.planId || `${plan.asset}-${plan.horizon}-${plan.planType}`}
                  plan={plan}
                  t={t}
                  onPlanWorkflow={onPlanWorkflow}
                  canManageWorkflow={canManageWorkflow}
                  workflowBusyPlanId={workflowBusyPlanId}
                />
              ))}
              {group.plans.length === 0 ? (
                <div className="rounded-lg border border-border-primary/60 bg-bg-secondary/25 p-6 text-center text-sm text-text-muted">{t('common.noData')}</div>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </SectionCard>
  )
}
