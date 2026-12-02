import type {
  MacroDashboardResponse,
  MacroBottomUpFeedbackResponse,
  MacroCriticalDeskResponse,
  MacroExecutionLinksResponse,
  MacroGenerationLogResponse,
  MacroExpectationEvent,
  MacroMarketView,
  MacroPnlAuditResponse,
} from '@/lib/macro-api'
import {
  asArray,
  asRecord,
  asString,
  clamp,
  daysUntil,
  finiteNumber,
  liquiditySignal,
  numberOr,
  score,
  usd,
} from './formatters'
import type {
  CapitalIntentSignal,
  CapitalIntentSummary,
  DriverContribution,
  ForwardEventRow,
  HorizonAssetSummary,
  HorizonSummary,
  MacroAsset,
  MacroBlueprintViewModel,
  MacroHorizon,
  MandateMatrixRow,
  NormalizedDirectionalView,
  NormalizedEventWindow,
  NormalizedMacroBlueprintResponse,
  NormalizedStrategyMandate,
  NormalizedTradePlan,
  StrategyPlanGroup,
} from './types'
import { MACRO_HORIZONS } from './types'

export const DRIVER_WEIGHTS: Array<{ key: string; weight: number }> = [
  { key: 'policy_liquidity', weight: 0.22 / 0.88 },
  { key: 'growth_risk', weight: 0.18 / 0.88 },
  { key: 'inflation_shock', weight: 0.14 / 0.88 },
  { key: 'geopolitical_risk', weight: 0.12 / 0.88 },
  { key: 'polymarket_gap', weight: 0.12 / 0.88 },
  { key: 'asset_pricing', weight: 0.1 / 0.88 },
  { key: 'options_alignment', weight: 0 },
  { key: 'technical_alignment', weight: 0 },
]

const LEGACY_DRIVER_WEIGHTS: Array<{ key: string; weight: number }> = [
  { key: 'policy_liquidity', weight: 0.22 },
  { key: 'growth_risk', weight: 0.18 },
  { key: 'inflation_shock', weight: 0.14 },
  { key: 'geopolitical_risk', weight: 0.12 },
  { key: 'polymarket_gap', weight: 0.12 },
  { key: 'asset_pricing', weight: 0.10 },
  { key: 'options_alignment', weight: 0.07 },
  { key: 'technical_alignment', weight: 0.05 },
]

function normalizeAsset(value: unknown): MacroAsset | null {
  const asset = asString(value, '').toUpperCase()
  return /^[A-Z0-9.]{1,10}$/.test(asset) ? asset : null
}

const ASSET_PRIORITY = ['BTC', 'ETH', 'SPY', 'QQQ']

function responseAssets(response: NormalizedMacroBlueprintResponse): MacroAsset[] {
  const assets = Array.from(new Set(response.directionalViews
    .map((view) => normalizeAsset(view.asset))
    .filter((asset): asset is MacroAsset => asset !== null)))
  return assets.sort((left, right) => {
    const leftRank = ASSET_PRIORITY.indexOf(left)
    const rightRank = ASSET_PRIORITY.indexOf(right)
    if (leftRank >= 0 || rightRank >= 0) {
      return (leftRank >= 0 ? leftRank : ASSET_PRIORITY.length)
        - (rightRank >= 0 ? rightRank : ASSET_PRIORITY.length)
    }
    return left.localeCompare(right)
  })
}

function normalizeHorizon(value: unknown): MacroHorizon | null {
  const horizon = asString(value, '').toLowerCase()
  return horizon === '7d' || horizon === '15d' || horizon === '30d' ? horizon : null
}

function selectTopMarket(event: MacroExpectationEvent): MacroMarketView | null {
  const markets = event.topMarkets ?? []
  if (markets.length === 0) return null
  return markets
    .slice()
    .sort((a, b) => {
      const liquidityDiff = numberOr(b.liquidity) - numberOr(a.liquidity)
      if (liquidityDiff !== 0) return liquidityDiff
      return numberOr(b.volume) - numberOr(a.volume)
    })[0] ?? null
}

function eventProbability(event: MacroExpectationEvent): number | null {
  return finiteNumber(event.marketImpliedProbability) ?? finiteNumber(event.probability)
}

function thresholdLabel(market?: MacroMarketView | null): string {
  if (!market || market.parsedThreshold == null) return '-'
  const value = market.parsedThreshold
  if (market.thresholdUnit === 'usd') return `$${score(value, value >= 100 ? 0 : 2)}`
  if (market.thresholdUnit === 'percent') return `${score(value, 2)}%`
  if (market.thresholdUnit === 'bps') return `${score(value, 0)}bp`
  return score(value, 2)
}

function thresholdLabelFromEvidence(evidence: Record<string, unknown>): string {
  const value = finiteNumber(evidence.parsed_threshold)
  if (value === null) return '-'
  const unit = asString(evidence.threshold_unit, '')
  if (unit === 'usd') return `$${score(value, value >= 100 ? 0 : 2)}`
  if (unit === 'percent') return `${score(value, 2)}%`
  if (unit === 'bps') return `${score(value, 0)}bp`
  return score(value, 2)
}

function eventBucket(timestamp?: string | null): MacroHorizon | 'later' {
  const days = daysUntil(timestamp)
  if (days === null) return 'later'
  if (days <= 7) return '7d'
  if (days <= 15) return '15d'
  if (days <= 30) return '30d'
  return 'later'
}

function eventWindowBucket(window: NormalizedEventWindow): MacroHorizon | 'later' {
  const maxImpact = [
    { horizon: '7d' as MacroHorizon, value: Math.abs(numberOr(window.impact7d)) },
    { horizon: '15d' as MacroHorizon, value: Math.abs(numberOr(window.impact15d)) },
    { horizon: '30d' as MacroHorizon, value: Math.abs(numberOr(window.impact30d)) },
  ].sort((a, b) => b.value - a.value)[0]
  return maxImpact?.value ? maxImpact.horizon : eventBucket(window.releaseTime)
}

function buildWindowEvents(windows: NormalizedEventWindow[]): ForwardEventRow[] {
  return windows.map((window) => {
    const evidence = asRecord(window.evidenceJson)
    const eventTime = window.releaseTime ? new Date(window.releaseTime).getTime() : Number.POSITIVE_INFINITY
    const liquidity = finiteNumber(evidence.liquidity)
    const marketProbability = finiteNumber(evidence.market_implied_probability)
      ?? finiteNumber(evidence.probability)
      ?? finiteNumber(evidence.yes_probability)
    return {
      id: window.eventId || `${window.title}-${window.releaseTime ?? ''}`,
      title: window.title,
      category: window.eventType,
      eventTime,
      eventTimeIso: window.releaseTime ?? null,
      horizonBucket: eventWindowBucket(window),
      marketQuestion: asString(evidence.market_question, window.title),
      marketProbability,
      modelProbability: finiteNumber(evidence.model_probability),
      expectationGap: finiteNumber(evidence.expectation_gap),
      probability24hChange: finiteNumber(evidence.probability_24h_change),
      liquidity,
      volume24h: finiteNumber(evidence.volume_24h),
      liquidityTier: asString(evidence.liquidity_tier, liquiditySignal(liquidity)),
      liquiditySignal: liquiditySignal(liquidity),
      riskTemperature: window.expectedVolatilityImpact,
      temperatureScore: window.volatilityRelevance,
      macroImpactScore: window.eventImportance,
      impact7d: window.impact7d,
      impact15d: window.impact15d,
      impact30d: window.impact30d,
      volatilityRelevance: window.volatilityRelevance,
      windowStatus: window.windowStatus,
      priorityScore: window.eventImportance,
      topAssetPressure: window.directionalRelevance,
      thresholdLabel: thresholdLabelFromEvidence(evidence),
      sourceUrl: asString(evidence.source_url, ''),
      rawEvent: {
        ...evidence,
        blackoutPolicy: window.blackoutPolicy,
        directionalRelevance: window.directionalRelevance,
      },
    } satisfies ForwardEventRow
  })
}

function buildForwardEvents(
  dashboard: MacroDashboardResponse | null,
  windows: NormalizedEventWindow[],
): ForwardEventRow[] {
  const events = dashboard?.events ?? []
  const now = Date.now()
  const maxTime = now + 30 * 86_400_000
  const dashboardRows = events
    .map((event) => {
      const eventTime = event.endTime ? new Date(event.endTime).getTime() : Number.POSITIVE_INFINITY
      const market = selectTopMarket(event)
      const topPressure = (event.assetPressure ?? [])
        .slice()
        .sort((a, b) => numberOr(b.score) - numberOr(a.score))[0]
      const liquidity = finiteNumber(event.liquidity) ?? finiteNumber(market?.liquidity)
      return {
        id: event.id,
        title: event.title,
        category: event.category,
        eventTime,
        eventTimeIso: event.endTime ?? null,
        horizonBucket: eventBucket(event.endTime),
        marketQuestion: market?.question ?? event.title,
        marketProbability: eventProbability(event),
        modelProbability: finiteNumber(market?.modelProbability),
        expectationGap: finiteNumber(market?.expectationGap),
        probability24hChange: finiteNumber(event.probability24hChange) ?? finiteNumber(market?.probability24hChange),
        liquidity,
        volume24h: finiteNumber(event.volume24h) ?? finiteNumber(market?.volume),
        liquidityTier: market?.liquidityTier ?? liquiditySignal(liquidity),
        liquiditySignal: liquiditySignal(liquidity),
        riskTemperature: finiteNumber(event.riskTemperature),
        temperatureScore: finiteNumber(event.temperatureScore),
        macroImpactScore: finiteNumber(event.macroImpactScore),
        impact7d: null,
        impact15d: null,
        impact30d: null,
        volatilityRelevance: finiteNumber(event.riskTemperature),
        windowStatus: 'market_window',
        priorityScore: finiteNumber(event.priorityScore),
        topAssetPressure: topPressure ? `${topPressure.asset} ${topPressure.direction}` : '-',
        thresholdLabel: thresholdLabel(market),
        sourceUrl: event.sourceUrl,
        rawEvent: event as unknown as Record<string, unknown>,
      } satisfies ForwardEventRow
    })
    .filter((row) => Number.isFinite(row.eventTime) && row.eventTime >= now && row.eventTime <= maxTime)
    .sort((a, b) => {
      const priorityDiff = numberOr(b.priorityScore) - numberOr(a.priorityScore)
      if (priorityDiff !== 0) return priorityDiff
      const liquidityDiff = numberOr(b.liquidity) - numberOr(a.liquidity)
      if (liquidityDiff !== 0) return liquidityDiff
      return a.eventTime - b.eventTime
    })
  const windowRows = buildWindowEvents(windows).filter((row) => Number.isFinite(row.eventTime) && row.eventTime >= now - 6 * 3_600_000 && row.eventTime <= maxTime)
  const byId = new Map<string, ForwardEventRow>()
  for (const row of [...dashboardRows, ...windowRows]) {
    const existing = byId.get(row.id)
    if (!existing || numberOr(row.priorityScore) > numberOr(existing.priorityScore)) byId.set(row.id, row)
  }
  return Array.from(byId.values()).sort((a, b) => {
    const priorityDiff = numberOr(b.priorityScore) - numberOr(a.priorityScore)
    if (priorityDiff !== 0) return priorityDiff
    const liquidityDiff = numberOr(b.liquidity) - numberOr(a.liquidity)
    if (liquidityDiff !== 0) return liquidityDiff
    return a.eventTime - b.eventTime
  })
}

function buildDriverContributions(response: NormalizedMacroBlueprintResponse): DriverContribution[] {
  const blueprintScores = asRecord(response.blueprint?.evidenceJson.driver_scores)
  const weightedScores = asRecord(response.blueprint?.evidenceJson.driver_contributions)
  const firstViewScores = response.directionalViews.find((view) => Object.keys(view.macroDriverScores).length > 0)?.macroDriverScores
  const nestedRaw = asRecord(firstViewScores?.raw)
  const nestedWeighted = asRecord(firstViewScores?.weighted)
  const source = Object.keys(blueprintScores).length > 0 ? blueprintScores : Object.keys(nestedRaw).length > 0 ? nestedRaw : (firstViewScores ?? {})
  const weightedSource = Object.keys(weightedScores).length > 0 ? weightedScores : nestedWeighted
  const fallbackWeights = response.blueprint?.modelVersion === 'macro-blueprint-v1.4' ? DRIVER_WEIGHTS : LEGACY_DRIVER_WEIGHTS
  return fallbackWeights.map(({ key, weight }) => {
    const weighted = asRecord(weightedSource[key])
    const rawScore = finiteNumber(weighted.score) ?? finiteNumber(source[key])
    const effectiveWeight = finiteNumber(weighted.weight) ?? weight
    return {
      key,
      labelKey: `quantTrading.macroDrivers.${key}`,
      rawScore,
      weight: effectiveWeight,
      contribution: finiteNumber(weighted.contribution) ?? (rawScore === null ? null : rawScore * effectiveWeight),
    }
  }).sort((a, b) => Math.abs(numberOr(b.contribution)) - Math.abs(numberOr(a.contribution)))
}

function buildCapitalIntent(
  response: NormalizedMacroBlueprintResponse,
  dashboard: MacroDashboardResponse | null,
  forwardEvents: ForwardEventRow[],
): CapitalIntentSummary {
  const backend = response.blueprint?.capitalIntentJson ?? {}
  const backendComponents = asRecord(backend.components)
  const backendEvidence = asRecord(backend.evidence)
  const sourceQuality = asRecord(backendEvidence.source_quality)
  const snapshot = asRecord(backendEvidence.capital_flow_snapshot)
  const sourceSummary = asRecord(snapshot.source_summary)
  const etfObservationCount = numberOr(sourceQuality.etf_observation_count)
  const stablecoinObservationCount = numberOr(sourceQuality.stablecoin_observation_count)
  const etfLatestFlowUsd = finiteNumber(sourceSummary.etf_latest_flow_usd)
  const etf7dFlowUsd = finiteNumber(sourceSummary.etf_7d_flow_usd)
  const stablecoinTotalUsd = finiteNumber(sourceSummary.stablecoin_total_usd)
  const backendScore = response.blueprint?.capitalIntentScore ?? finiteNumber(backend.score)
  if (backendScore !== null) {
    const componentSignal = (
      key: string,
      labelKey: string,
      sourceState: CapitalIntentSignal['sourceState'],
      evidenceKey: string,
      evidenceParams?: Record<string, string | number>,
    ): CapitalIntentSignal => {
      const component = asRecord(backendComponents[key])
      const scoreValue = finiteNumber(component.score)
      return {
        key,
        labelKey,
        status: scoreValue === null ? 'missing' : scoreValue >= 15 ? 'constructive' : scoreValue <= -15 ? 'defensive' : 'waiting',
        score: scoreValue,
        evidence: '',
        evidenceKey,
        evidenceParams,
        sourceState,
      }
    }
    const directEtfConnected = sourceQuality.direct_etf_flow_connected === true
    const directStablecoinConnected = sourceQuality.direct_stablecoin_flow_connected === true
    return {
      state: response.blueprint?.capitalIntentState ?? asString(backend.state, 'unknown'),
      score: backendScore,
      confidence: response.blueprint?.capitalIntentConfidence ?? finiteNumber(backend.confidence),
      signals: [
        componentSignal(
          'etf_and_fund_flow',
          'quantTrading.capitalFundFlow',
          directEtfConnected ? 'connected' : 'proxy',
          directEtfConnected ? 'quantTrading.capitalFundFlowConnectedEvidence' : 'quantTrading.capitalFundFlowEvidence',
          {
            latest: usd(etfLatestFlowUsd),
            sevenDay: usd(etf7dFlowUsd),
            count: etfObservationCount,
          },
        ),
        componentSignal(
          'stablecoin_cash_shift',
          'quantTrading.capitalStablecoinCash',
          directStablecoinConnected ? 'connected' : 'proxy',
          directStablecoinConnected ? 'quantTrading.capitalStablecoinConnectedEvidence' : 'quantTrading.capitalStablecoinEvidence',
          {
            total: usd(stablecoinTotalUsd),
            count: stablecoinObservationCount,
          },
        ),
        componentSignal('leverage_appetite', 'quantTrading.capitalLeverageAppetite', 'proxy', 'quantTrading.capitalLeverageEvidence'),
        componentSignal('regulatory_channel', 'quantTrading.capitalRegulatoryChannel', 'proxy', 'quantTrading.capitalRegulatoryEvidence'),
        componentSignal('holder_psychology', 'quantTrading.capitalHolderPsychology', 'proxy', 'quantTrading.capitalHolderEvidence'),
      ],
      note: 'capitalIntentBackendNote',
    }
  }
  const aggregate = dashboard?.aggregate
  const driverScores = asRecord(response.blueprint?.evidenceJson.driver_scores)
  const policyLiquidity = finiteNumber(driverScores.policy_liquidity)
  const cryptoLiquidity = finiteNumber(aggregate?.cryptoLiquidityBias)
  const strongVoteCount = forwardEvents.filter((event) => event.liquiditySignal === 'strong' || event.liquiditySignal === 'institutional').length
  const avgGap = (() => {
    const gaps = forwardEvents
      .map((event) => event.expectationGap)
      .filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
    if (gaps.length === 0) return null
    return gaps.reduce((sum, value) => sum + value, 0) / gaps.length
  })()
  const leverageProxy = dashboard?.tradeAnalysis?.overallScore ?? null
  const components = [
    cryptoLiquidity,
    policyLiquidity,
    strongVoteCount > 0 ? clamp(strongVoteCount * 12, 10, 80) : null,
    avgGap === null ? null : clamp(avgGap * 250, -80, 80),
    finiteNumber(leverageProxy),
  ].filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
  const scoreValue = components.length
    ? clamp(components.reduce((sum, value) => sum + value, 0) / components.length, -100, 100)
    : null
  const confidence = components.length ? clamp(components.length * 18, 20, 76) : null
  let state = 'unknown'
  if (scoreValue !== null) {
    if (scoreValue >= 35) state = 'inflow'
    else if (scoreValue <= -35) state = 'outflow'
    else if (scoreValue >= 12) state = 'rotation'
    else if (scoreValue <= -12) state = 'defensive'
    else state = 'waiting'
  }
  const signals: CapitalIntentSignal[] = [
    {
      key: 'fundFlow',
      labelKey: 'quantTrading.capitalFundFlow',
      status: cryptoLiquidity === null ? 'missing' : cryptoLiquidity >= 15 ? 'constructive' : cryptoLiquidity <= -15 ? 'defensive' : 'waiting',
      score: cryptoLiquidity,
      evidence: '',
      evidenceKey: 'quantTrading.capitalFundFlowEvidence',
      sourceState: cryptoLiquidity === null ? 'missing' : 'proxy',
    },
    {
      key: 'stablecoinCash',
      labelKey: 'quantTrading.capitalStablecoinCash',
      status: policyLiquidity === null ? 'missing' : policyLiquidity >= 15 ? 'cash_ready' : policyLiquidity <= -15 ? 'cash_tight' : 'waiting',
      score: policyLiquidity,
      evidence: '',
      evidenceKey: 'quantTrading.capitalStablecoinEvidence',
      sourceState: policyLiquidity === null ? 'missing' : 'proxy',
    },
    {
      key: 'marketVoting',
      labelKey: 'quantTrading.capitalMarketVoting',
      status: strongVoteCount >= 5 ? 'broad' : strongVoteCount > 0 ? 'selective' : 'thin',
      score: strongVoteCount > 0 ? clamp(strongVoteCount * 12, 0, 100) : null,
      evidence: '',
      evidenceKey: 'quantTrading.capitalMarketVotingEvidence',
      evidenceParams: { count: strongVoteCount },
      sourceState: 'connected',
    },
    {
      key: 'holderPsychology',
      labelKey: 'quantTrading.capitalHolderPsychology',
      status: avgGap === null ? 'missing' : Math.abs(avgGap) >= 0.08 ? 'diverged' : 'balanced',
      score: avgGap === null ? null : clamp(avgGap * 250, -100, 100),
      evidence: '',
      evidenceKey: 'quantTrading.capitalHolderEvidence',
      sourceState: avgGap === null ? 'missing' : 'proxy',
    },
  ]
  return {
    state,
    score: scoreValue,
    confidence,
    signals,
    note: 'capitalIntentProxyNote',
  }
}

function findView(
  views: NormalizedDirectionalView[],
  asset: MacroAsset,
  horizon: MacroHorizon,
): NormalizedDirectionalView | null {
  return views.find((view) => normalizeAsset(view.asset) === asset && normalizeHorizon(view.horizon) === horizon) ?? null
}

function findPlan(
  plans: NormalizedTradePlan[],
  asset: MacroAsset,
  horizon: MacroHorizon,
): NormalizedTradePlan | null {
  const candidates = plans.filter((plan) => normalizeAsset(plan.asset) === asset && normalizeHorizon(plan.horizon) === horizon)
  return candidates.find((plan) => plan.approvalStatus === 'approved')
    ?? candidates.find((plan) => plan.modelStatus === 'approved_by_model')
    ?? candidates.find((plan) => plan.status === 'approved')
    ?? candidates.find((plan) => plan.status === 'candidate')
    ?? candidates[0]
    ?? null
}

function findMandate(
  mandates: NormalizedStrategyMandate[],
  asset: MacroAsset,
  horizon: MacroHorizon,
): NormalizedStrategyMandate | null {
  const candidates = mandates.filter((mandate) => normalizeAsset(mandate.asset) === asset && normalizeHorizon(mandate.horizon) === horizon)
  return candidates.find((mandate) => mandate.permission === 'prefer') ?? candidates.find((mandate) => mandate.permission === 'allow') ?? candidates[0] ?? null
}

function strategyBiasFrom(view: NormalizedDirectionalView | null, plan: NormalizedTradePlan | null, mandate: NormalizedStrategyMandate | null): string {
  const direction = asString(view?.direction, '').toLowerCase()
  const planType = asString(plan?.planType, '').toLowerCase()
  const strategy = asString(mandate?.strategyName, '').toLowerCase()
  if (direction.includes('vol') || planType.includes('vol')) return 'prefer_volatility'
  if (direction.includes('protect') || planType.includes('hedge')) return 'prefer_hedge'
  if (direction.includes('long') || direction.includes('short')) {
    if (strategy.includes('grid') || strategy.includes('sr')) return 'prefer_grid'
    return 'prefer_trend'
  }
  if (direction.includes('range')) return 'prefer_grid'
  return 'observe'
}

function buildHorizonRows(
  response: NormalizedMacroBlueprintResponse,
  forwardEvents: ForwardEventRow[],
  capitalIntent: CapitalIntentSummary,
): HorizonAssetSummary[] {
  const assets = responseAssets(response)
  return MACRO_HORIZONS.flatMap((horizon) =>
    assets.map((asset) => {
      const view = findView(response.directionalViews, asset, horizon)
      const plan = findPlan(response.tradePlans, asset, horizon)
      const mandate = findMandate(response.strategyMandates, asset, horizon)
      const eventRisk = forwardEvents.some((event) => event.horizonBucket === horizon && numberOr(event.riskTemperature) >= 75)
        ? 'high'
        : response.blueprint?.eventRiskLevel ?? 'unknown'
      return {
        asset,
        horizon,
        direction: view?.direction ?? 'observe',
        baseDirection: view?.baseDirection ?? 'neutral',
        expressionMode: view?.expressionMode ?? 'observe',
        directionScore: view?.directionScore ?? null,
        confidence: view?.confidence ?? null,
        riskTemperature: response.blueprint?.riskTemperature ?? null,
        volatilityScore: view?.volatilityScore ?? null,
        eventRisk,
        capitalIntent: capitalIntent.state,
        capitalIntentScore: capitalIntent.score,
        planState: plan?.approvalStatus === 'approved' ? 'approved' : plan?.modelStatus ?? plan?.status ?? 'missing',
        strategyBias: strategyBiasFrom(view, plan, mandate),
        mandatePermission: mandate?.permission ?? 'missing',
        explanation: view?.explanation ?? plan?.explanation ?? '',
        view,
        plan,
        mandate,
      } satisfies HorizonAssetSummary
    }),
  )
}

function average(values: Array<number | null | undefined>): number | null {
  const usable = values.filter((value): value is number => typeof value === 'number' && Number.isFinite(value))
  if (usable.length === 0) return null
  return usable.reduce((sum, value) => sum + value, 0) / usable.length
}

function buildHorizonSummaries(
  rows: HorizonAssetSummary[],
  forwardEvents: ForwardEventRow[],
  capitalIntent: CapitalIntentSummary,
): HorizonSummary[] {
  return MACRO_HORIZONS.map((horizon) => {
    const horizonRows = rows.filter((row) => row.horizon === horizon)
    const events = forwardEvents.filter((event) => event.horizonBucket === horizon)
    const approved = horizonRows.some((row) => row.planState === 'approved')
    const candidate = horizonRows.some((row) => row.planState === 'candidate' || row.planState === 'approved_by_model')
    return {
      horizon,
      labelKey: `quantTrading.horizonLabels.${horizon}`,
      roleKey: `quantTrading.horizonRoles.${horizon}`,
      directionScore: average(horizonRows.map((row) => row.directionScore)),
      confidence: average(horizonRows.map((row) => row.confidence)),
      riskTemperature: average(horizonRows.map((row) => row.riskTemperature)),
      eventCount: events.length,
      highImpactEventCount: events.filter((event) => numberOr(event.riskTemperature) >= 70 || numberOr(event.macroImpactScore) >= 70).length,
      capitalIntent: capitalIntent.state,
      capitalIntentScore: capitalIntent.score,
      planState: approved ? 'approved' : candidate ? 'candidate' : horizonRows.some((row) => row.planState === 'watch') ? 'watch' : 'missing',
      strategyBias: horizonRows.find((row) => row.strategyBias !== 'observe')?.strategyBias ?? 'observe',
      rows: horizonRows,
    }
  })
}

function buildPlanGroups(plans: NormalizedTradePlan[]): StrategyPlanGroup[] {
  return MACRO_HORIZONS.map((horizon) => ({
    horizon,
    plans: plans
      .filter((plan) => normalizeHorizon(plan.horizon) === horizon)
      .sort((a, b) => {
        const statusRank = (plan: NormalizedTradePlan) => (
          { approved: 0, approved_by_model: 1, candidate: 2, pending: 3, watch: 4 }[plan.approvalStatus === 'approved' ? 'approved' : plan.modelStatus] ?? 9
        )
        return statusRank(a) - statusRank(b) || asString(a.asset).localeCompare(asString(b.asset))
      }),
  }))
}

function buildMandateMatrix(mandates: NormalizedStrategyMandate[]): MandateMatrixRow[] {
  const strategies = Array.from(new Set(mandates.map((mandate) => mandate.strategyName).filter(Boolean))).sort()
  const assets = Array.from(new Set(mandates
    .map((mandate) => normalizeAsset(mandate.asset))
    .filter((asset): asset is MacroAsset => asset !== null)))
  return strategies.slice(0, 10).map((strategyName) => ({
    strategyName,
    cells: assets.flatMap((asset) =>
      MACRO_HORIZONS.map((horizon) => ({
        key: `${strategyName}-${asset}-${horizon}`,
        asset,
        horizon,
        mandate: mandates.find((mandate) =>
          mandate.strategyName === strategyName
          && normalizeAsset(mandate.asset) === asset
          && normalizeHorizon(mandate.horizon) === horizon,
        ) ?? null,
      })),
    ),
  }))
}

function buildPnlSummary(pnlAudit: MacroPnlAuditResponse | null) {
  const summary = asRecord(pnlAudit?.summary)
  return {
    roundTrips: numberOr(summary.roundTrips ?? summary.round_trips),
    realizedPnlUsd: numberOr(summary.realizedPnlUsd ?? summary.realized_pnl_usd),
    avgPnlPct: numberOr(summary.avgPnlPct ?? summary.avg_pnl_pct),
    winRate: numberOr(summary.winRate ?? summary.win_rate),
  }
}

export function buildMacroBlueprintViewModel(args: {
  response: NormalizedMacroBlueprintResponse
  dashboard: MacroDashboardResponse | null
  feedback: MacroBottomUpFeedbackResponse | null
  criticalDesk: MacroCriticalDeskResponse | null
  criticalDeskError?: string | null
  links: MacroExecutionLinksResponse | null
  pnlAudit: MacroPnlAuditResponse | null
  generationLog: MacroGenerationLogResponse | null
}): MacroBlueprintViewModel {
  const forwardEvents = buildForwardEvents(args.dashboard, args.response.eventWindows)
  const capitalIntent = buildCapitalIntent(args.response, args.dashboard, forwardEvents)
  const directionCells = buildHorizonRows(args.response, forwardEvents, capitalIntent)
  const horizons = buildHorizonSummaries(directionCells, forwardEvents, capitalIntent)
  const driverContributions = buildDriverContributions(args.response)
  const planGroups = buildPlanGroups(args.response.tradePlans)
  const mandateMatrix = buildMandateMatrix(args.response.strategyMandates)
  const dashboardAgeMs = args.dashboard?.asOf ? Date.now() - new Date(args.dashboard.asOf).getTime() : Number.POSITIVE_INFINITY
  const commandState = {
    dataLive: Number.isFinite(dashboardAgeMs) && dashboardAgeMs <= 90 * 60 * 1000,
    blueprintActive: args.response.blueprint?.status === 'active',
    planReady: args.response.tradePlans.some((plan) => plan.approvalStatus === 'approved'),
    executionLinked: (args.links?.links ?? []).length > 0,
  }
  return {
    response: args.response,
    dashboard: args.dashboard,
    feedback: args.feedback,
    criticalDesk: args.criticalDesk,
    criticalDeskError: args.criticalDeskError ?? null,
    links: args.links,
    pnlAudit: args.pnlAudit,
    generationLog: args.generationLog,
    horizons,
    directionCells,
    forwardEvents,
    driverContributions,
    capitalIntent,
    planGroups,
    mandateMatrix,
    diagnostics: args.response.diagnostics,
    commandState,
    pnlSummary: buildPnlSummary(args.pnlAudit),
  }
}

export function extractNoTradeReasons(response: NormalizedMacroBlueprintResponse): string[] {
  const evidenceReasons = asArray(response.blueprint?.evidenceJson.no_trade_reasons).map((item) => String(item))
  const planReasons = response.tradePlans.flatMap((plan) => plan.noTradeReasons.map((item) => String(item)))
  return Array.from(new Set([...evidenceReasons, ...planReasons])).filter(Boolean)
}
