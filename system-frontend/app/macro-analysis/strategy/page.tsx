'use client'

import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Compass, RefreshCw, Target } from 'lucide-react'
import { PageMetaStrip, PageSectionHeader } from '@/components/layout/PageMetaStrip'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import { EmptyState, LoadingState } from '@/components/ui/LoadingEmpty'
import { CapitalIntentBoard } from '@/components/macro-blueprint/CapitalIntentBoard'
import { DirectionMap } from '@/components/macro-blueprint/DirectionMap'
import { EventImpactBoard } from '@/components/macro-blueprint/EventImpactBoard'
import { EvidenceFusionBoard } from '@/components/macro-blueprint/EvidenceFusionBoard'
import { HorizonCommandBoard } from '@/components/macro-blueprint/HorizonCommandBoard'
import { SectionCard } from '@/components/macro-blueprint/shared'
import { StrategyPlanBoard } from '@/components/macro-blueprint/StrategyPlanBoard'
import { useTranslation } from '@/lib/i18n'
import {
  getActiveMacroBlueprint,
  getMacroDashboard,
  type MacroDashboardResponse,
} from '@/lib/macro-api'
import { normalizeMacroBlueprintResponse } from '@/lib/macro-blueprint/normalizers'
import { buildMacroBlueprintViewModel } from '@/lib/macro-blueprint/selectors'
import {
  asString,
  enumLabel,
  formatTime,
  score,
  signedScore,
  type TranslateFn,
} from '@/lib/macro-blueprint/formatters'
import type { MacroBlueprintViewModel, NormalizedMacroBlueprintResponse } from '@/lib/macro-blueprint/types'
import { useMarketFilters } from '@/lib/market-filters'

function StrategicHeader({
  vm,
  t,
  onRefresh,
  refreshing,
  selectedAsset,
}: {
  vm: MacroBlueprintViewModel
  t: TranslateFn
  onRefresh: () => void
  refreshing: boolean
  selectedAsset: string
}) {
  const blueprint = vm.response.blueprint
  const primaryModelCell = vm.directionCells.find((cell) => cell.asset.toUpperCase() === selectedAsset.toUpperCase() && cell.horizon === '15d')
  const displayDirectionScore = primaryModelCell?.directionScore ?? null
  const displayConfidence = primaryModelCell?.confidence ?? null
  return (
    <SectionCard className="space-y-4">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary-light">
            <Target size={17} />
            <span>{t('macroAnalysis.strategyTitle')}</span>
          </div>
          <h1 className="mt-3 text-2xl font-bold text-text-primary md:text-3xl">
            {t('macroAnalysis.strategyHeadline')}
          </h1>
          <p className="mt-2 max-w-5xl text-sm leading-6 text-text-secondary">
            {t('macroAnalysis.strategySubtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-4 text-sm font-semibold text-primary-light transition-colors hover:border-primary hover:text-white"
        >
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          {t('common.refresh')}
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-lg border border-border-primary/60 bg-bg-secondary/25 p-4">
          <div className="text-xs font-semibold uppercase text-text-muted">{t('quantTrading.primaryDirection')}</div>
          <div className="mt-3 text-xl font-bold text-text-primary">{primaryModelCell ? enumLabel(t, 'directionLabels', primaryModelCell.direction) : '-'}</div>
          <div className="mt-1 text-xs text-text-muted">
            {primaryModelCell ? `${enumLabel(t, 'directionLabels', primaryModelCell.baseDirection)} · ${enumLabel(t, 'expressionModeLabels', primaryModelCell.expressionMode)}` : '-'}
          </div>
        </div>
        <div className="rounded-lg border border-border-primary/60 bg-bg-secondary/25 p-4">
          <div className="text-xs font-semibold uppercase text-text-muted">{t('quantTrading.directionScore')}</div>
          <div className="mt-3 text-2xl font-bold text-text-primary">{signedScore(displayDirectionScore)}</div>
        </div>
        <div className="rounded-lg border border-border-primary/60 bg-bg-secondary/25 p-4">
          <div className="text-xs font-semibold uppercase text-text-muted">{t('quantTrading.confidenceScore')}</div>
          <div className="mt-3 text-2xl font-bold text-text-primary">{score(displayConfidence)}</div>
        </div>
        <div className="rounded-lg border border-border-primary/60 bg-bg-secondary/25 p-4">
          <div className="text-xs font-semibold uppercase text-text-muted">{t('quantTrading.riskTemperature')}</div>
          <div className="mt-3 text-2xl font-bold text-text-primary">{score(primaryModelCell?.riskTemperature)}</div>
        </div>
        <div className="rounded-lg border border-border-primary/60 bg-bg-secondary/25 p-4">
          <div className="text-xs font-semibold uppercase text-text-muted">{t('quantTrading.mode')}</div>
          <div className="mt-3 text-sm font-semibold text-text-primary">{primaryModelCell ? enumLabel(t, 'expressionModeLabels', primaryModelCell.expressionMode) : '-'}</div>
          <div className="mt-1 text-xs text-text-muted">{formatTime(blueprint?.generatedAt)}</div>
        </div>
      </div>

      <div className="rounded-lg border border-border-primary/60 bg-bg-secondary/25 px-4 py-3">
        <div className="text-xs font-semibold uppercase text-primary-light">{t('quantTrading.macroBlueprintSummary')}</div>
        <p className="mt-2 text-sm leading-6 text-text-secondary">{asString(blueprint?.summary, '-')}</p>
      </div>
    </SectionCard>
  )
}

export default function MacroStrategicAnalysisPage() {
  const { t } = useTranslation()
  const { market, underlying } = useMarketFilters()
  const [blueprintResponse, setBlueprintResponse] = useState<NormalizedMacroBlueprintResponse | null>(null)
  const [dashboard, setDashboard] = useState<MacroDashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setRefreshing(true)
    setError(null)
    try {
      const [blueprintResult, dashboardResult] = await Promise.allSettled([
        getActiveMacroBlueprint(),
        getMacroDashboard({ limit: 160 }),
      ])

      setDashboard(dashboardResult.status === 'fulfilled' && !dashboardResult.value.error ? dashboardResult.value.data ?? null : null)

      if (blueprintResult.status === 'rejected') throw blueprintResult.reason
      if (blueprintResult.value.error) {
        setError(blueprintResult.value.error)
        setBlueprintResponse(null)
        return
      }
      setBlueprintResponse(normalizeMacroBlueprintResponse(blueprintResult.value.data ?? null))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load macro strategy analysis')
      setBlueprintResponse(null)
      setDashboard(null)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  const vm = useMemo(() => {
    if (!blueprintResponse?.blueprint) return null
    return buildMacroBlueprintViewModel({
      response: blueprintResponse,
      dashboard,
      feedback: null,
      criticalDesk: null,
      links: null,
      pnlAudit: null,
      generationLog: null,
    })
  }, [blueprintResponse, dashboard])

  const scopedDirectionCells = useMemo(() => {
    if (!vm) return []
    return market === 'crypto'
      ? vm.directionCells
      : vm.directionCells.filter((cell) => cell.asset.toUpperCase() === underlying.toUpperCase())
  }, [market, underlying, vm])

  const scopedPlanGroups = useMemo(() => {
    if (!vm) return []
    if (market === 'crypto') return vm.planGroups
    return vm.planGroups.map((group) => ({
      ...group,
      plans: group.plans.filter((plan) => plan.asset.toUpperCase() === underlying.toUpperCase()),
    }))
  }, [market, underlying, vm])

  const scopedHorizons = useMemo(() => {
    if (!vm) return []
    if (market === 'crypto') return vm.horizons
    return vm.horizons.map((horizon) => ({
      ...horizon,
      rows: horizon.rows.filter((row) => row.asset.toUpperCase() === underlying.toUpperCase()),
    }))
  }, [market, underlying, vm])

  return (
    <div className="space-y-6 p-6 animate-fade-in">
      <PageMetaStrip tag={t('nav.macroStrategyAnalysis')} />
      <MarketScopeBar capability="research" />

      {loading && <LoadingState message={t('quantTrading.macroBlueprintLoading')} />}

      {!loading && error ? (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} />
            <span>{error}</span>
          </div>
        </div>
      ) : null}

      {!loading && !error && !vm ? (
        <EmptyState title={t('quantTrading.macroBlueprintEmpty')} message={t('quantTrading.macroBlueprintEmptyDesc')} />
      ) : null}

        {!loading && !error && vm ? (
        <>
          <StrategicHeader vm={{ ...vm, horizons: scopedHorizons, directionCells: scopedDirectionCells, planGroups: scopedPlanGroups }} t={t} onRefresh={() => void load()} refreshing={refreshing} selectedAsset={underlying} />

          <section className="space-y-3">
            <PageSectionHeader
              icon={<Compass size={16} className="text-accent" />}
              title={t('quantTrading.horizonCommandBoard')}
              subtitle={t('macroAnalysis.strategyHorizonDesc')}
            />
            <HorizonCommandBoard horizons={scopedHorizons} t={t} />
          </section>

          <section className="space-y-3">
            <PageSectionHeader
              icon={<Compass size={16} className="text-accent" />}
              title={t('quantTrading.macroBlueprintWorkflow')}
              subtitle={t('macroAnalysis.strategyWorkflowDesc')}
            />
            <DirectionMap cells={scopedDirectionCells} t={t} />
          </section>

          <EventImpactBoard rows={vm.forwardEvents} t={t} />
          <CapitalIntentBoard capitalIntent={vm.capitalIntent} t={t} />
          <EvidenceFusionBoard drivers={vm.driverContributions} t={t} />
          <StrategyPlanBoard groups={scopedPlanGroups} t={t} />

          <SectionCard>
            <div className="text-xs leading-6 text-text-muted">
            {t('macroAnalysis.strategyGovernanceNote')}
            </div>
          </SectionCard>
        </>
      ) : null}
    </div>
  )
}
