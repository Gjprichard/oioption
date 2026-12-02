import type {
  MacroDashboardResponse,
  MacroBottomUpFeedbackResponse,
  MacroCriticalDeskResponse,
  MacroExecutionLinksResponse,
  MacroGenerationLogResponse,
  MacroPnlAuditResponse,
} from '@/lib/macro-api'

export type MacroHorizon = '7d' | '15d' | '30d'
export type MacroAsset = string
export type Tone = 'default' | 'green' | 'red' | 'amber' | 'blue' | 'purple'

export const MACRO_HORIZONS: MacroHorizon[] = ['7d', '15d', '30d']

export interface NormalizedMacroBlueprint {
  id?: number | null
  blueprintId: string
  version: number | null
  generatedAt: string | null
  validFrom: string | null
  validUntil: string | null
  status: string
  scope: string
  baseRegime: string
  primaryDirection: string
  baseDirection: string
  expressionMode: string
  directionScore: number | null
  confidenceScore: number | null
  riskTemperature: number | null
  dataQualityScore: number | null
  eventRiskLevel: string
  summary: string
  modelVersion: string
  parameterVersion: string
  inputFingerprint?: string | null
  operatingMode: string
  capitalIntentScore: number | null
  capitalIntentState: string | null
  capitalIntentConfidence: number | null
  capitalIntentJson: Record<string, unknown>
  sourceSnapshot: Record<string, unknown>
  evidenceJson: Record<string, unknown>
  createdAt?: string | null
  updatedAt?: string | null
}

export interface NormalizedDirectionalView {
  id?: number | null
  blueprintId: string
  asset: string
  horizon: string
  direction: string
  baseDirection: string
  expressionMode: string
  directionScore: number | null
  longScore: number | null
  shortScore: number | null
  neutralScore: number | null
  volatilityScore: number | null
  confidence: number | null
  macroDriverScores: Record<string, unknown>
  supportingEvents: unknown[]
  opposingEvents: unknown[]
  requiredConfirmations: unknown[]
  invalidationConditions: unknown[]
  explanation: string
  createdAt?: string | null
}

export interface NormalizedEventWindow {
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
  eventImportance: number | null
  directionalRelevance: string
  blackoutPolicy: string
  expectedVolatilityImpact: number | null
  impact7d: number | null
  impact15d: number | null
  impact30d: number | null
  volatilityRelevance: number | null
  windowStatus: string
  evidenceJson: Record<string, unknown>
  createdAt?: string | null
}

export interface NormalizedStrategyMandate {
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
  sizeMultiplier: number | null
  confidenceFloor: number | null
  requiredSignalScore: number | null
  requiredTechnicalAlignment: string
  requiredOptionAlignment: string
  eventBlackoutPolicy: string
  invalidationConditions: unknown[]
  reason: string
  evidenceJson: Record<string, unknown>
  createdAt?: string | null
}

export interface NormalizedTradePlan {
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
  entryZone: Record<string, unknown>
  confirmationRules: unknown[]
  strategyCandidates: unknown[]
  riskBudget: Record<string, unknown>
  takeProfitLogic: Record<string, unknown>
  stopLossLogic: Record<string, unknown>
  timeStop: Record<string, unknown>
  eventRules: unknown[]
  noTradeReasons: unknown[]
  explanation: string
  createdAt?: string | null
  updatedAt?: string | null
}

export interface NormalizedMacroBlueprintResponse {
  status: string
  blueprint: NormalizedMacroBlueprint | null
  directionalViews: NormalizedDirectionalView[]
  eventWindows: NormalizedEventWindow[]
  strategyMandates: NormalizedStrategyMandate[]
  tradePlans: NormalizedTradePlan[]
  audit: Record<string, unknown>
  diagnostics: BlueprintDiagnostic[]
}

export interface BlueprintDiagnostic {
  code: string
  severity: 'info' | 'warning' | 'error'
  message: string
  context?: Record<string, string | number | null>
}

export interface ForwardEventRow {
  id: string
  title: string
  category: string
  eventTime: number
  eventTimeIso: string | null
  horizonBucket: MacroHorizon | 'later'
  marketQuestion: string
  marketProbability: number | null
  modelProbability: number | null
  expectationGap: number | null
  probability24hChange: number | null
  liquidity: number | null
  volume24h: number | null
  liquidityTier: string
  liquiditySignal: 'institutional' | 'strong' | 'active' | 'thin' | 'unknown'
  riskTemperature: number | null
  temperatureScore: number | null
  macroImpactScore: number | null
  impact7d: number | null
  impact15d: number | null
  impact30d: number | null
  volatilityRelevance: number | null
  windowStatus: string
  priorityScore: number | null
  topAssetPressure: string
  thresholdLabel: string
  sourceUrl: string
  rawEvent: Record<string, unknown>
}

export interface DriverContribution {
  key: string
  labelKey: string
  rawScore: number | null
  weight: number
  contribution: number | null
}

export interface HorizonAssetSummary {
  asset: MacroAsset
  horizon: MacroHorizon
  direction: string
  baseDirection: string
  expressionMode: string
  directionScore: number | null
  confidence: number | null
  riskTemperature: number | null
  volatilityScore: number | null
  eventRisk: string
  capitalIntent: string
  capitalIntentScore: number | null
  planState: string
  strategyBias: string
  mandatePermission: string
  explanation: string
  view: NormalizedDirectionalView | null
  plan: NormalizedTradePlan | null
  mandate: NormalizedStrategyMandate | null
}

export interface HorizonSummary {
  horizon: MacroHorizon
  labelKey: string
  roleKey: string
  directionScore: number | null
  confidence: number | null
  riskTemperature: number | null
  eventCount: number
  highImpactEventCount: number
  capitalIntent: string
  capitalIntentScore: number | null
  planState: string
  strategyBias: string
  rows: HorizonAssetSummary[]
}

export interface CapitalIntentSignal {
  key: string
  labelKey: string
  status: string
  score: number | null
  evidence: string
  evidenceKey?: string
  evidenceParams?: Record<string, string | number>
  sourceState: 'connected' | 'proxy' | 'missing'
}

export interface CapitalIntentSummary {
  state: string
  score: number | null
  confidence: number | null
  signals: CapitalIntentSignal[]
  note: string
}

export interface StrategyPlanGroup {
  horizon: MacroHorizon
  plans: NormalizedTradePlan[]
}

export interface MandateMatrixRow {
  strategyName: string
  cells: Array<{
    key: string
    asset: MacroAsset
    horizon: MacroHorizon
    mandate: NormalizedStrategyMandate | null
  }>
}

export interface MacroBlueprintViewModel {
  response: NormalizedMacroBlueprintResponse
  dashboard: MacroDashboardResponse | null
  feedback: MacroBottomUpFeedbackResponse | null
  criticalDesk: MacroCriticalDeskResponse | null
  criticalDeskError: string | null
  links: MacroExecutionLinksResponse | null
  pnlAudit: MacroPnlAuditResponse | null
  generationLog: MacroGenerationLogResponse | null
  horizons: HorizonSummary[]
  directionCells: HorizonAssetSummary[]
  forwardEvents: ForwardEventRow[]
  driverContributions: DriverContribution[]
  capitalIntent: CapitalIntentSummary
  planGroups: StrategyPlanGroup[]
  mandateMatrix: MandateMatrixRow[]
  diagnostics: BlueprintDiagnostic[]
  commandState: {
    dataLive: boolean
    blueprintActive: boolean
    planReady: boolean
    executionLinked: boolean
  }
  pnlSummary: {
    roundTrips: number
    realizedPnlUsd: number
    avgPnlPct: number
    winRate: number
  }
}
