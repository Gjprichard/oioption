'use client'

import { AlertOctagon, AlertTriangle, BrainCircuit, CheckCircle2, GitBranch, Scale, ShieldCheck } from 'lucide-react'
import {
  asArray,
  asRecord,
  asString,
  compact,
  formatDateTimeShort,
  probability,
  score,
  type TranslateFn,
} from '@/lib/macro-blueprint/formatters'
import type { MacroBlueprintViewModel } from '@/lib/macro-blueprint/types'
import { DirectionPill, MetricTile, PanelTitle, Pill, SectionCard } from './shared'

const LOOP_KEYS = [
  'seeMarketExpectation',
  'doubtMarketExpectation',
  'searchEvidence',
  'identifyCounterEvidence',
  'measureOdds',
  'controlRisk',
  'carefulExpression',
  'selfCorrectWithResults',
] as const

function countItems(value: unknown): number {
  if (Array.isArray(value)) return value.length
  if (!value || typeof value !== 'object') return 0
  return Object.values(value as Record<string, unknown>).filter((item) => Array.isArray(item)).reduce((sum, item) => sum + (item as unknown[]).length, 0)
}

function stepMetric(key: string, step: Record<string, unknown>): string {
  if (key === 'seeMarketExpectation') return String(countItems(step.marketExpectations))
  if (key === 'doubtMarketExpectation') return String(step.contradictionCount ?? countItems(step.highContradictions))
  if (key === 'searchEvidence') return String(countItems(step.officialReleases) + countItems(step.centralBankCommunications))
  if (key === 'identifyCounterEvidence') return String(countItems(step.items))
  if (key === 'measureOdds') return String(countItems(asRecord(step.tradeAnalysis).topSetups))
  if (key === 'controlRisk') return score(Number(step.maxDrawdownPressure ?? 0))
  if (key === 'carefulExpression') return String(countItems(step.allowedLanguage))
  if (key === 'selfCorrectWithResults') {
    const feedback = asRecord(step.feedback)
    return String(Number(asRecord(feedback.summary).strategyRows ?? 0) + Number(asRecord(feedback.summary).planFeedbackRows ?? 0))
  }
  return '-'
}

function MarketExpectationRows({ rows, t }: { rows: unknown[]; t: TranslateFn }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border-primary/60 bg-bg-secondary/20">
      <div className="grid min-w-[860px] grid-cols-[minmax(240px,1fr)_100px_100px_100px_100px_120px] gap-3 border-b border-border-primary/50 px-3 py-2 text-[10px] uppercase tracking-wider text-text-muted">
        <div>{t('quantTrading.criticalEvent')}</div>
        <div>{t('quantTrading.marketProbability')}</div>
        <div>{t('quantTrading.history24h')}</div>
        <div>{t('quantTrading.liquidity')}</div>
        <div>{t('quantTrading.temperature')}</div>
        <div>{t('quantTrading.releaseTime')}</div>
      </div>
      {rows.slice(0, 6).map((item, index) => {
        const row = asRecord(item)
        return (
          <div key={`${asString(row.eventId, String(index))}-${index}`} className="grid min-w-[860px] grid-cols-[minmax(240px,1fr)_100px_100px_100px_100px_120px] gap-3 border-b border-border-primary/40 px-3 py-3 text-sm last:border-b-0">
            <div className="min-w-0">
              <div className="truncate font-medium text-white">{asString(row.title)}</div>
              <div className="mt-1 truncate text-xs text-text-muted">{asString(asRecord(row.topMarket).question, asString(row.category))}</div>
            </div>
            <div className="font-mono text-text-secondary">{probability(Number(row.probability), 0)}</div>
            <div className="font-mono text-text-secondary">{probability(Number(row.probability24hChange), 1)}</div>
            <div className="font-mono text-text-secondary">{compact(Number(row.liquidity))}</div>
            <div className="font-mono text-text-secondary">{score(Number(row.riskTemperature))}</div>
            <div className="text-xs text-text-secondary">{formatDateTimeShort(asString(row.endTime, ''))}</div>
          </div>
        )
      })}
      {rows.length === 0 ? <div className="px-4 py-8 text-center text-sm text-text-muted">{t('common.noData')}</div> : null}
    </div>
  )
}

function CounterEvidenceRows({ rows, t }: { rows: unknown[]; t: TranslateFn }) {
  return (
    <div className="space-y-2">
      {rows.slice(0, 5).map((item, index) => {
        const row = asRecord(item)
        return (
          <div key={`${asString(row.evidenceId, String(index))}-${index}`} className="rounded-lg border border-border-primary/60 bg-bg-secondary/20 p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-white">{asString(row.variableKey)}</div>
                <p className="mt-1 line-clamp-2 text-xs leading-5 text-text-secondary">{asString(row.summary)}</p>
              </div>
              <Pill tone={Number(row.contradictionScore) >= 70 ? 'red' : 'amber'}>
                {score(Number(row.contradictionScore))}
              </Pill>
            </div>
          </div>
        )
      })}
      {rows.length === 0 ? <div className="rounded-lg border border-border-primary/60 bg-bg-secondary/20 px-4 py-8 text-center text-sm text-text-muted">{t('quantTrading.noCounterEvidence')}</div> : null}
    </div>
  )
}

function HypothesisEvidenceChain({ rows, t }: { rows: unknown[]; t: TranslateFn }) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-border-primary/60 bg-bg-secondary/20 px-4 py-8 text-center text-sm text-text-muted">
        {t('quantTrading.noHypothesisEvidence')}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
      {rows.slice(0, 6).map((item, index) => {
        const row = asRecord(item)
        const supporting = asArray(row.supportingEvidence)
        const opposing = asArray(row.opposingEvidence)
        const contradiction = Number(row.contradictionScore ?? 0)
        return (
          <div key={`${asString(row.hypothesisId, String(index))}-${index}`} className="rounded-lg border border-border-primary/60 bg-bg-secondary/20 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <DirectionPill value={row.direction} t={t} />
                  <Pill tone={contradiction >= 70 ? 'red' : contradiction >= 45 ? 'amber' : 'blue'}>{asString(row.status)}</Pill>
                </div>
                <div className="mt-2 text-sm font-semibold text-white">
                  {asString(row.asset)} · {asString(row.horizon)}
                </div>
              </div>
              <div className="grid min-w-[140px] grid-cols-2 gap-2 text-right text-xs">
                <div>
                  <div className="text-text-muted">{t('quantTrading.evidenceScore')}</div>
                  <div className="font-mono text-text-secondary">{score(Number(row.evidenceScore))}</div>
                </div>
                <div>
                  <div className="text-text-muted">{t('quantTrading.contradictionScore')}</div>
                  <div className="font-mono text-text-secondary">{score(contradiction)}</div>
                </div>
              </div>
            </div>
            <p className="mt-3 line-clamp-2 text-xs leading-5 text-text-secondary">{asString(row.thesis)}</p>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              <div>
                <div className="mb-2 text-[10px] uppercase tracking-wider text-emerald-200">{t('quantTrading.supportingEvidence')}</div>
                <div className="space-y-2">
                  {supporting.slice(0, 3).map((evidence, evidenceIndex) => {
                    const evidenceRow = asRecord(evidence)
                    return (
                      <div key={`${asString(evidenceRow.evidenceId, String(evidenceIndex))}-support`} className="rounded-md border border-emerald-500/20 bg-emerald-500/5 p-2">
                        <div className="truncate text-xs font-semibold text-emerald-100">{asString(evidenceRow.variableKey)}</div>
                        <div className="mt-1 text-[10px] uppercase tracking-wider text-text-muted">{asString(evidenceRow.sourceType)} · {asString(evidenceRow.source)}</div>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-text-secondary">{asString(evidenceRow.summary)}</p>
                      </div>
                    )
                  })}
                  {supporting.length === 0 ? <div className="text-xs text-text-muted">{t('common.noData')}</div> : null}
                </div>
              </div>

              <div>
                <div className="mb-2 text-[10px] uppercase tracking-wider text-amber-200">{t('quantTrading.opposingEvidence')}</div>
                <div className="space-y-2">
                  {opposing.slice(0, 3).map((evidence, evidenceIndex) => {
                    const evidenceRow = asRecord(evidence)
                    return (
                      <div key={`${asString(evidenceRow.evidenceId, String(evidenceIndex))}-oppose`} className="rounded-md border border-amber-500/20 bg-amber-500/5 p-2">
                        <div className="truncate text-xs font-semibold text-amber-100">{asString(evidenceRow.variableKey)}</div>
                        <div className="mt-1 text-[10px] uppercase tracking-wider text-text-muted">{asString(evidenceRow.sourceType)} · {asString(evidenceRow.source)}</div>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-text-secondary">{asString(evidenceRow.summary)}</p>
                      </div>
                    )
                  })}
                  {opposing.length === 0 ? <div className="text-xs text-text-muted">{t('quantTrading.noCounterEvidence')}</div> : null}
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function BlackSwanRows({ rows, t }: { rows: unknown[]; t: TranslateFn }) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-border-primary/60 bg-bg-secondary/20 px-4 py-8 text-center text-sm text-text-muted">
        {t('quantTrading.noBlackSwanCandidates')}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
      {rows.slice(0, 6).map((item, index) => {
        const row = asRecord(item)
        const evidence = asRecord(row.evidence)
        const playbook = asRecord(row.playbook)
        const allowedActions = asArray(playbook.allowed_actions ?? playbook.allowedActions)
        const blockedActions = asArray(playbook.blocked_actions ?? playbook.blockedActions)
        const markets = asArray(evidence.markets)
        const severity = Number(row.severity ?? 0)
        const reduceOnly = Boolean(row.reduceOnlyRecommended)
        return (
          <div key={`${asString(row.snapshotId, String(index))}-${index}`} className="rounded-lg border border-border-primary/60 bg-bg-secondary/20 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone={severity >= 85 ? 'red' : severity >= 65 ? 'amber' : 'blue'}>{asString(row.status)}</Pill>
                  <Pill tone={reduceOnly ? 'red' : 'amber'}>{asString(row.scenarioKey)}</Pill>
                  <Pill tone="blue">{asString(row.confirmationState)}</Pill>
                </div>
                <div className="mt-2 truncate text-sm font-semibold text-white">
                  {asString(evidence.title, asString(row.riskType))}
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-5 text-text-secondary">{asString(row.impactPathway)}</p>
              </div>
              <div className="grid min-w-[150px] grid-cols-2 gap-2 text-right text-xs">
                <div>
                  <div className="text-text-muted">{t('quantTrading.severity')}</div>
                  <div className="font-mono text-text-secondary">{score(severity)}</div>
                </div>
                <div>
                  <div className="text-text-muted">{t('quantTrading.counterEvidenceShort')}</div>
                  <div className="font-mono text-text-secondary">{score(Number(row.counterEvidenceScore ?? 0))}</div>
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-md border border-border-primary/50 bg-bg-secondary/30 p-3">
              <div className="text-[10px] uppercase tracking-wider text-text-muted">{t('quantTrading.playbookAction')}</div>
              <div className="mt-1 text-xs leading-5 text-white">{asString(row.playbookAction)}</div>
              <div className="mt-2 text-[11px] leading-5 text-text-secondary">{asString(row.recommendedAction)}</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Pill tone="blue">{asString(row.playbookVersion)}</Pill>
                <Pill tone={reduceOnly ? 'red' : 'amber'}>{reduceOnly ? t('quantTrading.reduceOnlyException') : t('quantTrading.riskTighteningOnly')}</Pill>
              </div>
            </div>

            {allowedActions.length || blockedActions.length ? (
              <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
                <div className="rounded-md border border-emerald-500/20 bg-emerald-500/5 p-2">
                  <div className="text-[10px] uppercase tracking-wider text-emerald-200">{t('quantTrading.allowedActions')}</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {allowedActions.slice(0, 5).map((item, actionIndex) => (
                      <Pill key={`${asString(item)}-${actionIndex}`} tone="green">{asString(item)}</Pill>
                    ))}
                  </div>
                </div>
                <div className="rounded-md border border-red-500/20 bg-red-500/5 p-2">
                  <div className="text-[10px] uppercase tracking-wider text-red-200">{t('quantTrading.blockedActions')}</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {blockedActions.slice(0, 5).map((item, actionIndex) => (
                      <Pill key={`${asString(item)}-${actionIndex}`} tone="red">{asString(item)}</Pill>
                    ))}
                  </div>
                </div>
              </div>
            ) : null}

            <div className="mt-3 grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
              <div>
                <div className="text-text-muted">{t('quantTrading.probabilityProxy')}</div>
                <div className="font-mono text-text-secondary">{score(Number(row.probabilityProxy ?? 0))}</div>
              </div>
              <div>
                <div className="text-text-muted">{t('quantTrading.sourceCount')}</div>
                <div className="font-mono text-text-secondary">{String(Number(row.sourceCount ?? 0))}</div>
              </div>
              <div>
                <div className="text-text-muted">{t('quantTrading.liquidity')}</div>
                <div className="font-mono text-text-secondary">{compact(Number(evidence.liquidity ?? 0))}</div>
              </div>
              <div>
                <div className="text-text-muted">{t('quantTrading.history24h')}</div>
                <div className="font-mono text-text-secondary">{probability(Number(evidence.probability_change_24h ?? 0), 1)}</div>
              </div>
            </div>

            {markets.length > 0 ? (
              <div className="mt-3 space-y-2">
                {markets.slice(0, 2).map((market, marketIndex) => {
                  const marketRow = asRecord(market)
                  return (
                    <div key={`${asString(marketRow.market_id, String(marketIndex))}-${marketIndex}`} className="rounded-md border border-border-primary/40 bg-bg-secondary/25 p-2">
                      <div className="truncate text-xs font-medium text-white">{asString(marketRow.question)}</div>
                      <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-text-muted">
                        <span>{t('quantTrading.marketProbability')}: <span className="font-mono text-text-secondary">{probability(Number(marketRow.yes_probability), 0)}</span></span>
                        <span>{t('quantTrading.spread')}: <span className="font-mono text-text-secondary">{probability(Number(marketRow.spread), 1)}</span></span>
                        <span>{t('quantTrading.expectationGap')}: <span className="font-mono text-text-secondary">{probability(Number(marketRow.expectation_gap), 1)}</span></span>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

function BreakingNewsEvidenceRows({ rows, t }: { rows: unknown[]; t: TranslateFn }) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-border-primary/60 bg-bg-secondary/20 px-4 py-6 text-center text-sm text-text-muted">
        {t('quantTrading.noBreakingNewsEvidence')}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {rows.slice(0, 6).map((item, index) => {
        const row = asRecord(item)
        const severity = Number(row.severity ?? 0)
        return (
          <div key={`${asString(row.eventId, String(index))}-${index}`} className="rounded-lg border border-border-primary/60 bg-bg-secondary/20 p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone={severity >= 80 ? 'red' : severity >= 60 ? 'amber' : 'blue'}>{asString(row.scenarioKey)}</Pill>
                  <Pill tone="blue">{asString(row.sourceTier)}</Pill>
                  <Pill tone="amber">{asString(row.confirmationState)}</Pill>
                </div>
                <div className="mt-2 truncate text-sm font-semibold text-white">{asString(row.title)}</div>
                <div className="mt-1 truncate text-[11px] text-text-muted">{asString(row.source)} · {formatDateTimeShort(asString(row.observedAt))}</div>
              </div>
              <div className="grid min-w-[130px] grid-cols-2 gap-2 text-right text-xs">
                <div>
                  <div className="text-text-muted">{t('quantTrading.severity')}</div>
                  <div className="font-mono text-text-secondary">{score(severity)}</div>
                </div>
                <div>
                  <div className="text-text-muted">{t('quantTrading.credibility')}</div>
                  <div className="font-mono text-text-secondary">{score(Number(row.credibilityScore ?? 0))}</div>
                </div>
              </div>
            </div>
            <p className="mt-3 line-clamp-2 text-xs leading-5 text-text-secondary">
              {asString(asRecord(row.evidence).policy, t('quantTrading.breakingNewsEvidencePolicy'))}
            </p>
          </div>
        )
      })}
    </div>
  )
}

function PlaybookBoundaryRows({ rows, t }: { rows: unknown[]; t: TranslateFn }) {
  if (rows.length === 0) return null
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {rows.slice(0, 6).map((item, index) => {
        const row = asRecord(item)
        return (
          <div key={`${asString(row.scenarioKey, String(index))}-${index}`} className="rounded-lg border border-border-primary/60 bg-bg-secondary/20 p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-white">{asString(row.scenarioKey)}</div>
                <div className="mt-1 text-[11px] text-text-muted">{asString(row.confirmationRequired)} · {asString(row.version)}</div>
              </div>
              <Pill tone="amber">{score(Number(row.severityFloor ?? 0))}</Pill>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-emerald-200">{t('quantTrading.allowedActions')}</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {asArray(row.allowedActions).slice(0, 4).map((action, actionIndex) => (
                    <Pill key={`${asString(action)}-${actionIndex}`} tone="green">{asString(action)}</Pill>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-red-200">{t('quantTrading.blockedActions')}</div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {asArray(row.blockedActions).slice(0, 4).map((action, actionIndex) => (
                    <Pill key={`${asString(action)}-${actionIndex}`} tone="red">{asString(action)}</Pill>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function MacroCriticalDeskBoard({
  vm,
  t,
}: {
  vm: MacroBlueprintViewModel
  t: TranslateFn
}) {
  const desk = vm.criticalDesk
  const criticalDeskError = vm.criticalDeskError
  const loop = asRecord(desk?.criticalLoop)
  const seeMarket = asRecord(loop.seeMarketExpectation)
  const doubt = asRecord(loop.doubtMarketExpectation)
  const search = asRecord(loop.searchEvidence)
  const counter = asRecord(loop.identifyCounterEvidence)
  const controlRisk = asRecord(loop.controlRisk)
  const selfCorrection = asRecord(desk?.selfCorrection)
  const evidenceLadder = asRecord(desk?.evidenceLadder)
  const riskControls = asRecord(desk?.riskControls)
  const correction = asRecord(desk?.selfCorrection)
  const marketRows = asArray(seeMarket.marketExpectations)
  const hypothesisEvidenceChain = asArray(search.evidenceAuditChain).length
    ? asArray(search.evidenceAuditChain)
    : asArray(search.hypothesisEvidenceChain)
  const counterRows = asArray(counter.items).length ? asArray(counter.items) : asArray(doubt.highContradictions)
  const blackSwanRows = asArray(controlRisk.blackSwanCandidates)
  const criticalDeskBreakingNewsRows = asArray(controlRisk.breakingNewsEvidence)
  const feedbackAggregate = asRecord(vm.feedback?.aggregate)
  const feedbackRecord = asRecord(vm.feedback?.feedback)
  const aggregateBreakingNewsRows = asArray(feedbackAggregate.breakingNews)
  const feedbackBreakingNewsRows = aggregateBreakingNewsRows.length
    ? aggregateBreakingNewsRows
    : asArray(feedbackRecord.breakingNews)
  const breakingNewsRows = criticalDeskBreakingNewsRows.length
    ? criticalDeskBreakingNewsRows
    : feedbackBreakingNewsRows
  const tailPlaybooks = asArray(controlRisk.tailPlaybooks)
  const evolutionCandidates = asArray(correction.evolutionCandidates)
  const avgExecutionQuality = Number(controlRisk.avgExecutionQuality ?? selfCorrection.avgExecutionQuality ?? 0)
  const maxDrawdownPressure = Number(controlRisk.maxDrawdownPressure ?? selfCorrection.maxDrawdownPressure ?? 0)
  const maxTailRisk = Number(controlRisk.maxTailRisk ?? selfCorrection.maxTailRisk ?? 0)
  const weakStrategyCount = Number(controlRisk.weakStrategyCount ?? selfCorrection.weakStrategyCount ?? 0)
  const reduceOnlyTailCount = Number(controlRisk.reduceOnlyTailCount ?? 0)

  return (
    <SectionCard>
      <PanelTitle
        icon={<BrainCircuit size={16} />}
        title={t('quantTrading.macroCriticalDesk')}
        subtitle={t('quantTrading.macroCriticalDeskDesc')}
        right={<Pill tone={desk ? 'green' : 'amber'}>{desk ? asString(desk.mode) : t('quantTrading.criticalDeskDegraded')}</Pill>}
      />

      {criticalDeskError ? (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-100">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          <span>{t('quantTrading.criticalDeskDegraded')}: {criticalDeskError}</span>
        </div>
      ) : null}

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricTile label={t('quantTrading.counterEvidence')} value={String(counterRows.length)} tone={counterRows.length ? 'amber' : 'green'} />
        <MetricTile label={t('quantTrading.weakStrategies')} value={String(weakStrategyCount)} tone={weakStrategyCount ? 'amber' : 'green'} />
        <MetricTile label={t('quantTrading.criticalExecutionQuality')} value={score(avgExecutionQuality)} tone={avgExecutionQuality >= 70 ? 'green' : avgExecutionQuality >= 45 ? 'amber' : 'red'} />
        <MetricTile label={t('quantTrading.criticalTailRisk')} value={score(Math.max(maxDrawdownPressure, maxTailRisk))} tone={Math.max(maxDrawdownPressure, maxTailRisk) >= 70 ? 'red' : Math.max(maxDrawdownPressure, maxTailRisk) >= 45 ? 'amber' : 'green'} />
      </div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricTile label={t('quantTrading.blackSwanCandidates')} value={String(blackSwanRows.length)} tone={blackSwanRows.length ? 'amber' : 'green'} />
        <MetricTile label={t('quantTrading.reduceOnlyTailCount')} value={String(reduceOnlyTailCount)} tone={reduceOnlyTailCount ? 'red' : 'green'} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-4">
        {LOOP_KEYS.map((key, index) => {
          const step = asRecord(loop[key])
          return (
            <div key={key} className="rounded-lg border border-border-primary/60 bg-bg-secondary/20 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] uppercase tracking-wider text-text-muted">{String(index + 1).padStart(2, '0')}</div>
                  <div className="mt-1 text-sm font-semibold text-white">{t(`quantTrading.criticalLoop.${key}`)}</div>
                </div>
                <Pill tone={asString(step.status).includes('counter') || asString(step.status).includes('active') ? 'amber' : 'blue'}>
                  {stepMetric(key, step)}
                </Pill>
              </div>
              <p className="mt-2 line-clamp-3 text-xs leading-5 text-text-secondary">
                {asString(step.description, t(`quantTrading.criticalLoopDesc.${key}`))}
              </p>
            </div>
          )
        })}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 2xl:grid-cols-[1.3fr_.7fr]">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Scale size={15} className="text-accent" />
            {t('quantTrading.marketExpectationAndOdds')}
          </div>
          <MarketExpectationRows rows={marketRows} t={t} />
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <AlertTriangle size={15} className="text-accent" />
            {t('quantTrading.counterEvidence')}
          </div>
          <CounterEvidenceRows rows={counterRows} t={t} />
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <GitBranch size={15} className="text-accent" />
          {t('quantTrading.hypothesisEvidenceChain')}
        </div>
        <HypothesisEvidenceChain rows={hypothesisEvidenceChain} t={t} />
      </div>

      <div className="mt-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <AlertOctagon size={15} className="text-accent" />
          {t('quantTrading.blackSwanBreakingDesk')}
        </div>
        <p className="text-xs leading-5 text-text-secondary">{t('quantTrading.blackSwanBreakingDeskDesc')}</p>
        <BlackSwanRows rows={blackSwanRows} t={t} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <AlertTriangle size={15} className="text-accent" />
            {t('quantTrading.breakingNewsEvidence')}
          </div>
          <BreakingNewsEvidenceRows rows={breakingNewsRows} t={t} />
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShieldCheck size={15} className="text-accent" />
            {t('quantTrading.tailRiskPlaybooks')}
          </div>
          <PlaybookBoundaryRows rows={tailPlaybooks} t={t} />
        </div>
      </div>

      {evolutionCandidates.length > 0 ? (
        <div className="mt-4 rounded-lg border border-border-primary/60 bg-bg-secondary/20 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <BrainCircuit size={15} className="text-accent" />
            {t('quantTrading.evolutionCandidates')}
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 lg:grid-cols-2">
            {evolutionCandidates.slice(0, 4).map((item, index) => {
              const row = asRecord(item)
              return (
                <div key={`${asString(row.candidateId, String(index))}-${index}`} className="rounded-lg border border-border-primary/60 bg-bg-secondary/30 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-white">{asString(row.candidateParameterVersion)}</div>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-text-secondary">{asString(row.reason)}</p>
                    </div>
                    <Pill tone="amber">{asString(row.status)}</Pill>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="text-text-muted">{t('quantTrading.expectedImprovement')}: <span className="font-mono text-text-secondary">{score(Number(row.expectedImprovementScore))}</span></div>
                    <div className="text-text-muted">{t('quantTrading.riskScore')}: <span className="font-mono text-text-secondary">{score(Number(row.riskScore))}</span></div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : null}

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-border-primary/60 bg-bg-secondary/20 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <CheckCircle2 size={15} className="text-accent" />
            {t('quantTrading.evidenceLadder')}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {asArray(evidenceLadder.order).map((item) => (
              <Pill key={asString(item)} tone="blue">{asString(item)}</Pill>
            ))}
          </div>
          <p className="mt-3 text-xs leading-5 text-text-secondary">{asString(evidenceLadder.rule, t('quantTrading.evidenceLadderRule'))}</p>
        </div>

        <div className="rounded-lg border border-border-primary/60 bg-bg-secondary/20 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShieldCheck size={15} className="text-accent" />
            {t('quantTrading.riskControlPolicy')}
          </div>
          <div className="mt-3 space-y-2">
            {asArray(riskControls.allowedActions).slice(0, 5).map((item) => (
              <div key={asString(item)} className="text-xs leading-5 text-text-secondary">{asString(item)}</div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border-primary/60 bg-bg-secondary/20 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <AlertTriangle size={15} className="text-accent" />
            {t('quantTrading.blockedRiskActions')}
          </div>
          <div className="mt-3 space-y-2">
            {asArray(riskControls.blockedActions).slice(0, 5).map((item) => (
              <div key={asString(item)} className="text-xs leading-5 text-red-200">{asString(item)}</div>
            ))}
          </div>
        </div>
      </div>
    </SectionCard>
  )
}
