import { apiRequest } from './api'

export type MacroCategory =
  | 'monetary_policy'
  | 'inflation'
  | 'growth'
  | 'labor'
  | 'energy'
  | 'geopolitics'
  | 'trade_policy'
  | 'crypto_macro'
  | 'financial_stability'
  | 'breaking_event'

export interface MacroAggregate {
  macroTemperature: number
  policySurpriseRisk: number
  inflationPressure: number
  growthStress: number
  energyGeopoliticalRisk: number
  cryptoLiquidityBias: number
}

export interface MacroCategorySummary {
  category: MacroCategory
  label: string
  count: number
  averageTemperature: number
  topProbability: number
  volume24h: number
  liquidity: number
}

export interface MacroAssetPressure {
  asset: string
  direction: string
  score: number
}

export interface MacroOfficialIndicator {
  key: string
  label: string
  value?: number | null
  priorValue?: number | null
  unit: string
  period?: string | null
  priorPeriod?: string | null
  source: string
  sourceUrl: string
  releaseTimeStatus: string
  consensusStatus: string
  zScore?: number | null
  staleDays?: number | null
  status: string
}

export interface MacroOfficialData {
  status: string
  provider: string
  asOf: string
  configured: boolean
  indicators: MacroOfficialIndicator[]
  dataQualityScore: number
  warnings: string[]
}

export interface MacroOfficialRelease {
  id: string
  country: string
  region: string
  source: string
  sourceUrl: string
  metricName: string
  releaseTime?: string | null
  releaseTimeStatus: string
  period?: string | null
  actualValue?: number | null
  priorValue?: number | null
  revisedPriorValue?: number | null
  consensusValue?: number | null
  consensusStatus: string
  marketImpliedProbability?: number | null
  marketImpliedValue?: number | null
  importance: string
  dataStatus: string
}

export interface MacroCentralBankCommunication {
  id: string
  centralBank: string
  communicationType: string
  title: string
  publishedAt?: string | null
  source: string
  sourceUrl: string
  guidanceBias: string
  guidanceScore: number
  speaker?: string | null
  parsedCommunicationType: string
  policyBias: string
  inflationBias: string
  laborBias: string
  growthBias: string
  confidence: number
  keyThemes: string[]
  structuredSummary: string
  excerpt: string
}

export interface MacroOfficialSourceStatus {
  name: string
  url: string
  status: string
  items: number
  lastFetchedAt: string
  note: string
}

export interface MacroOfficialContext {
  status: string
  asOf: string
  calendarProvider: string
  consensusStatus: string
  centralBankGuidanceScore: number
  releaseCalendar: MacroOfficialRelease[]
  communications: MacroCentralBankCommunication[]
  sources: MacroOfficialSourceStatus[]
  warnings: string[]
}

export interface MacroReactionInput {
  key: string
  value?: number | null
  contribution: number
  note: string
}

export interface MacroReactionFunction {
  status: string
  policyStance: string
  easingProbability?: number | null
  tighteningProbability?: number | null
  policyRatePressure: number
  inflationPressure: number
  laborPressure: number
  growthPressure: number
  yieldCurvePressure: number
  liquidityPressure: number
  surpriseRiskScore: number
  confidence: number
  explanation: string
  inputs: MacroReactionInput[]
}

export interface MacroAssetSignal {
  asset: string
  directionalBias: string
  baseDirection: string
  expressionMode: string
  impactScore: number
  volatilityPressure: number
  drivers: string[]
}

export interface MacroAssetPricing {
  status: string
  regime: string
  crossAssetScore: number
  assets: MacroAssetSignal[]
  scenarioNotes: string[]
}

export interface MacroTradeSetup {
  eventId: string
  title: string
  category: MacroCategory
  marketProbability?: number | null
  modelProbability?: number | null
  expectationGap?: number | null
  tradeDirection: string
  expectedValueScore: number
  confidence: number
  riskState: string
  rationale: string
  invalidation: string
  requiredConfirmations: string[]
}

export interface MacroTradeAnalysis {
  status: string
  overallScore: number
  regime: string
  baseCase: string
  topSetups: MacroTradeSetup[]
  noTradeReasons: string[]
}

export interface MacroModelParameters {
  version: string
  parameterVersion: string
  officialDataProvider: string
  officialSeries: string[]
  reactionWeights: Array<{ name: string; weight: number }>
  evPolicy: string[]
}

export interface MacroMarketView {
  id: string
  question: string
  outcomes: string[]
  outcomePrices: number[]
  clobTokenIds: string[]
  outcomeLabelsInferred: boolean
  yesProbability?: number | null
  noProbability?: number | null
  bestBid?: number | null
  bestAsk?: number | null
  spread?: number | null
  volume: number
  liquidity: number
  probability1hChange?: number | null
  probability4hChange?: number | null
  probability24hChange?: number | null
  probabilityAcceleration?: number | null
  historyPoints: Array<{ at: string; yesProbability: number }>
  groupKey: string
  parsedMetricName?: string | null
  parsedThreshold?: number | null
  parsedOperator?: string | null
  parsedWindow?: string | null
  thresholdUnit?: string | null
  normalizedThreshold?: number | null
  liquidityTier: string
  liquidityScore: number
  modelProbability?: number | null
  expectationGap?: number | null
  expectationGapExplanation: string
}

export interface MacroExpectationEvent {
  id: string
  title: string
  slug: string
  category: MacroCategory
  categories: MacroCategory[]
  matchedKeywords: string[]
  endTime?: string | null
  probability?: number | null
  marketImpliedProbability?: number | null
  probabilityLabel: string
  probability1hChange?: number | null
  probability4hChange?: number | null
  probability24hChange?: number | null
  probabilityAcceleration?: number | null
  volume24h: number
  liquidity: number
  marketCount: number
  eventQualityScore: number
  priorityScore: number
  macroImpactScore: number
  temperatureScore: number
  riskTemperature: number
  assetPressure: MacroAssetPressure[]
  topMarkets: MacroMarketView[]
  researchNote: string
  sourceUrl: string
}

export interface MacroDashboardResponse {
  status: string
  asOf: string
  nextRefreshAfter: string
  source: string
  sourceNote: string
  totalEvents: number
  displayedEvents: number
  aggregate: MacroAggregate
  categories: MacroCategorySummary[]
  officialData: MacroOfficialData
  officialContext: MacroOfficialContext
  reactionFunction: MacroReactionFunction
  assetPricing: MacroAssetPricing
  tradeAnalysis: MacroTradeAnalysis
  modelParameters: MacroModelParameters
  events: MacroExpectationEvent[]
  warnings: string[]
}

export interface MacroTradingBlueprint {
  id?: number | null
  blueprintId: string
  version: number
  generatedAt: string
  validFrom: string
  validUntil: string
  status: string
  scope: string
  baseRegime: string
  primaryDirection: string
  baseDirection: string
  expressionMode: string
  directionScore: number
  confidenceScore: number
  riskTemperature: number
  dataQualityScore: number
  eventRiskLevel: string
  summary: string
  modelVersion: string
  parameterVersion: string
  inputFingerprint?: string | null
  operatingMode: string
  capitalIntentScore?: number | null
  capitalIntentState?: string | null
  capitalIntentConfidence?: number | null
  capitalIntentJson: Record<string, any>
  sourceSnapshot: Record<string, any>
  evidenceJson: Record<string, any>
  createdAt?: string | null
  updatedAt?: string | null
}

export interface MacroDirectionalView {
  id?: number | null
  blueprintId: string
  asset: string
  horizon: string
  direction: string
  baseDirection: string
  expressionMode: string
  directionScore: number
  longScore: number
  shortScore: number
  neutralScore: number
  volatilityScore: number
  confidence: number
  macroDriverScores: Record<string, any>
  supportingEvents: any
  opposingEvents: any
  requiredConfirmations: any
  invalidationConditions: any
  explanation: string
  createdAt?: string | null
}

export interface MacroEventWindow {
  id?: number | null
  blueprintId: string
  eventId: string
  source: string
  eventType: string
  title: string
  releaseTime?: string | null
  preWindowStart?: string | null
  preWindowEnd?: string | null
  eventWindowStart?: string | null
  eventWindowEnd?: string | null
  postWindowStart?: string | null
  postWindowEnd?: string | null
  eventImportance: number
  directionalRelevance: string
  blackoutPolicy: string
  expectedVolatilityImpact: number
  impact7d: number
  impact15d: number
  impact30d: number
  volatilityRelevance: number
  windowStatus: string
  evidenceJson: Record<string, any>
  createdAt?: string | null
}

export interface MacroStrategyMandate {
  id?: number | null
  mandateId: string
  blueprintId: string
  asset: string
  strategyName: string
  horizon: string
  permission: string
  allowedDirection: string
  maxNotionalUsd?: number | null
  maxRiskPct?: number | null
  sizeMultiplier: number
  confidenceFloor: number
  requiredSignalScore: number
  requiredTechnicalAlignment: string
  requiredOptionAlignment: string
  eventBlackoutPolicy: string
  invalidationConditions: any
  reason: string
  evidenceJson: Record<string, any>
  createdAt?: string | null
}

export interface MacroTradePlan {
  id?: number | null
  planId: string
  blueprintId: string
  asset: string
  planType: string
  horizon: string
  status: string
  modelStatus: string
  approvalStatus: string
  executionStatus: string
  approvedBy?: string | null
  approvedAt?: string | null
  approvalReason?: string | null
  entryZone: Record<string, any>
  confirmationRules: any
  strategyCandidates: any
  riskBudget: Record<string, any>
  takeProfitLogic: Record<string, any>
  stopLossLogic: Record<string, any>
  timeStop: Record<string, any>
  eventRules: any
  noTradeReasons: any
  explanation: string
  createdAt?: string | null
  updatedAt?: string | null
}

export interface MacroBlueprintResponse {
  status: string
  blueprint?: MacroTradingBlueprint | null
  directionalViews: MacroDirectionalView[]
  eventWindows: MacroEventWindow[]
  strategyMandates: MacroStrategyMandate[]
  tradePlans: MacroTradePlan[]
  audit: Record<string, any>
}

export interface MacroExecutionLinksResponse {
  status: string
  blueprintId: string
  links: Array<Record<string, any>>
}

export interface MacroPnlAuditResponse {
  status: string
  blueprintId: string
  summary: Record<string, any>
  rows: Array<Record<string, any>>
}

export interface MacroGenerationLogResponse {
  status: string
  blueprintId: string
  logs: Array<Record<string, any>>
}

export interface MacroBottomUpFeedbackResponse {
  status: string
  feedback: Record<string, any>
  aggregate: Record<string, any>
}

export interface MacroCriticalDeskResponse {
  status: string
  generatedAt: string
  mode: string
  criticalLoop: Record<string, any>
  evidenceLadder: Record<string, any>
  riskControls: Record<string, any>
  expressionPolicy: Record<string, any>
  selfCorrection: Record<string, any>
  audit: Record<string, any>
}

export interface MacroPlanWorkflowResponse {
  status: string
  planId: string
  blueprintId: string
  modelStatus: string
  approvalStatus: string
  executionStatus: string
}

export interface MacroCapitalFlowObservation {
  id?: number | null
  source: string
  sourceUrl: string
  assetType: string
  assetSymbol: string
  metricType: string
  metricValue: number
  currency?: string | null
  observationDate: string
  asOfTime: string
  rawJson: Record<string, any>
  parserVersion: string
  confidenceScore: number
  createdAt?: string | null
  updatedAt?: string | null
}

export interface MacroCapitalIntentSnapshot {
  id?: number | null
  snapshotDate: string
  asOfTime: string
  etfFlowScore: number
  stablecoinCashShiftScore: number
  leverageAppetiteScore: number
  regulatoryChannelScore: number
  holderPsychologyScore: number
  finalCapitalIntentScore: number
  state: string
  confidenceScore: number
  observationCount: number
  sourceSummary: Record<string, any>
  evidenceJson: Record<string, any>
  createdAt?: string | null
  updatedAt?: string | null
}

export interface MacroCapitalFlowResponse {
  status: string
  snapshot?: MacroCapitalIntentSnapshot | null
  observations: MacroCapitalFlowObservation[]
  warnings: string[]
}

export interface MacroCapitalFlowRefreshResponse {
  status: string
  snapshot?: MacroCapitalIntentSnapshot | null
  observationCount: number
  warnings: string[]
}

export async function getMacroDashboard(params: {
  limit?: number
  category?: string
  refresh?: boolean
} = {}) {
  const query = new URLSearchParams()
  if (params.limit) query.set('limit', String(params.limit))
  if (params.category && params.category !== 'all') query.set('category', params.category)
  if (params.refresh) query.set('refresh', 'true')
  const suffix = query.toString() ? `?${query.toString()}` : ''
  return apiRequest<MacroDashboardResponse>(`/data/macro/dashboard${suffix}`, { signal: AbortSignal.timeout(15_000) })
}

export async function getActiveMacroBlueprint() {
  return apiRequest<MacroBlueprintResponse>('/data/macro/blueprint/active', { signal: AbortSignal.timeout(15_000) })
}

export async function refreshMacroBlueprint() {
  return apiRequest<MacroBlueprintResponse>('/data/macro/blueprint/refresh', {
    method: 'POST',
  })
}

export async function getMacroBlueprintExecutionLinks(blueprintId: string) {
  return apiRequest<MacroExecutionLinksResponse>(
    `/data/macro/blueprint/${encodeURIComponent(blueprintId)}/execution-links`,
    { signal: AbortSignal.timeout(15_000) },
  )
}

export async function getMacroBlueprintPnlAudit(blueprintId: string) {
  return apiRequest<MacroPnlAuditResponse>(
    `/data/macro/blueprint/${encodeURIComponent(blueprintId)}/pnl-audit`,
    { signal: AbortSignal.timeout(15_000) },
  )
}

export async function getMacroBlueprintGenerationLog(blueprintId: string) {
  return apiRequest<MacroGenerationLogResponse>(
    `/data/macro/blueprint/${encodeURIComponent(blueprintId)}/generation-log`,
    { signal: AbortSignal.timeout(15_000) },
  )
}

export async function getMacroBottomUpFeedback() {
  return apiRequest<MacroBottomUpFeedbackResponse>('/data/macro/blueprint/feedback', { signal: AbortSignal.timeout(15_000) })
}

export async function getMacroCriticalDesk() {
  return apiRequest<MacroCriticalDeskResponse>('/data/macro/blueprint/critical-desk', { signal: AbortSignal.timeout(15_000) })
}

export async function updateMacroTradePlanWorkflow(
  planId: string,
  action: 'approve' | 'pause' | 'invalidate',
  reason?: string,
) {
  return apiRequest<MacroPlanWorkflowResponse>(
    `/data/macro/blueprint/plans/${encodeURIComponent(planId)}/${action}`,
    {
      method: 'POST',
      body: JSON.stringify({ reason }),
    },
  )
}

export async function getMacroCapitalFlowLatest() {
  return apiRequest<MacroCapitalFlowResponse>('/data/macro/capital-flow/latest')
}

export async function getMacroCapitalFlowObservations(params: {
  days?: number
  limit?: number
} = {}) {
  const query = new URLSearchParams()
  if (params.days) query.set('days', String(params.days))
  if (params.limit) query.set('limit', String(params.limit))
  const suffix = query.toString() ? `?${query.toString()}` : ''
  return apiRequest<MacroCapitalFlowResponse>(`/data/macro/capital-flow/observations${suffix}`)
}

export async function refreshMacroCapitalFlow() {
  return apiRequest<MacroCapitalFlowRefreshResponse>('/data/macro/capital-flow/refresh', {
    method: 'POST',
  })
}
