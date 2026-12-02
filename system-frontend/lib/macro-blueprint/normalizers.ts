import type { MacroBlueprintResponse } from '@/lib/macro-api'
import { asArray, asRecord, asString, finiteNumber } from './formatters'
import type {
  BlueprintDiagnostic,
  NormalizedDirectionalView,
  NormalizedEventWindow,
  NormalizedMacroBlueprint,
  NormalizedMacroBlueprintResponse,
  NormalizedStrategyMandate,
  NormalizedTradePlan,
} from './types'

function read(record: Record<string, unknown>, camel: string, snake: string = camel): unknown {
  if (record[camel] !== undefined) return record[camel]
  return record[snake]
}

function readString(record: Record<string, unknown>, camel: string, snake: string = camel, fallback = ''): string {
  return asString(read(record, camel, snake), fallback)
}

function readOptionalString(record: Record<string, unknown>, camel: string, snake: string = camel): string | null {
  const value = read(record, camel, snake)
  if (typeof value === 'string' && value.trim() !== '') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return null
}

function readNumber(record: Record<string, unknown>, camel: string, snake: string = camel): number | null {
  return finiteNumber(read(record, camel, snake))
}

function readRecord(record: Record<string, unknown>, camel: string, snake: string = camel): Record<string, unknown> {
  return asRecord(read(record, camel, snake))
}

function readJsonArray(record: Record<string, unknown>, camel: string, snake: string = camel): unknown[] {
  const value = read(record, camel, snake)
  if (Array.isArray(value)) return value
  if (value === null || value === undefined) return []
  return [value]
}

function normalizeBlueprint(raw: unknown): NormalizedMacroBlueprint | null {
  const record = asRecord(raw)
  const blueprintId = readString(record, 'blueprintId', 'blueprint_id')
  if (!blueprintId) return null
  return {
    id: readNumber(record, 'id'),
    blueprintId,
    version: readNumber(record, 'version'),
    generatedAt: readOptionalString(record, 'generatedAt', 'generated_at'),
    validFrom: readOptionalString(record, 'validFrom', 'valid_from'),
    validUntil: readOptionalString(record, 'validUntil', 'valid_until'),
    status: readString(record, 'status', 'status', 'unknown'),
    scope: readString(record, 'scope', 'scope', 'portfolio'),
    baseRegime: readString(record, 'baseRegime', 'base_regime', 'unknown'),
    primaryDirection: readString(record, 'primaryDirection', 'primary_direction', 'observe'),
    baseDirection: readString(record, 'baseDirection', 'base_direction', 'neutral'),
    expressionMode: readString(record, 'expressionMode', 'expression_mode', 'observe'),
    directionScore: readNumber(record, 'directionScore', 'direction_score'),
    confidenceScore: readNumber(record, 'confidenceScore', 'confidence_score'),
    riskTemperature: readNumber(record, 'riskTemperature', 'risk_temperature'),
    dataQualityScore: readNumber(record, 'dataQualityScore', 'data_quality_score'),
    eventRiskLevel: readString(record, 'eventRiskLevel', 'event_risk_level', 'unknown'),
    summary: readString(record, 'summary', 'summary', ''),
    modelVersion: readString(record, 'modelVersion', 'model_version', 'unknown'),
    parameterVersion: readString(record, 'parameterVersion', 'parameter_version', 'unknown'),
    inputFingerprint: readOptionalString(record, 'inputFingerprint', 'input_fingerprint'),
    operatingMode: readString(record, 'operatingMode', 'operating_mode', 'observe'),
    capitalIntentScore: readNumber(record, 'capitalIntentScore', 'capital_intent_score'),
    capitalIntentState: readOptionalString(record, 'capitalIntentState', 'capital_intent_state'),
    capitalIntentConfidence: readNumber(record, 'capitalIntentConfidence', 'capital_intent_confidence'),
    capitalIntentJson: readRecord(record, 'capitalIntentJson', 'capital_intent_json'),
    sourceSnapshot: readRecord(record, 'sourceSnapshot', 'source_snapshot'),
    evidenceJson: readRecord(record, 'evidenceJson', 'evidence_json'),
    createdAt: readOptionalString(record, 'createdAt', 'created_at'),
    updatedAt: readOptionalString(record, 'updatedAt', 'updated_at'),
  }
}

function normalizeDirectionalView(raw: unknown): NormalizedDirectionalView | null {
  const record = asRecord(raw)
  const asset = readString(record, 'asset')
  const horizon = readString(record, 'horizon')
  if (!asset || !horizon) return null
  return {
    id: readNumber(record, 'id'),
    blueprintId: readString(record, 'blueprintId', 'blueprint_id'),
    asset,
    horizon,
    direction: readString(record, 'direction', 'direction', 'observe'),
    baseDirection: readString(record, 'baseDirection', 'base_direction', 'neutral'),
    expressionMode: readString(record, 'expressionMode', 'expression_mode', 'observe'),
    directionScore: readNumber(record, 'directionScore', 'direction_score'),
    longScore: readNumber(record, 'longScore', 'long_score'),
    shortScore: readNumber(record, 'shortScore', 'short_score'),
    neutralScore: readNumber(record, 'neutralScore', 'neutral_score'),
    volatilityScore: readNumber(record, 'volatilityScore', 'volatility_score'),
    confidence: readNumber(record, 'confidence'),
    macroDriverScores: readRecord(record, 'macroDriverScores', 'macro_driver_scores'),
    supportingEvents: readJsonArray(record, 'supportingEvents', 'supporting_events'),
    opposingEvents: readJsonArray(record, 'opposingEvents', 'opposing_events'),
    requiredConfirmations: readJsonArray(record, 'requiredConfirmations', 'required_confirmations'),
    invalidationConditions: readJsonArray(record, 'invalidationConditions', 'invalidation_conditions'),
    explanation: readString(record, 'explanation'),
    createdAt: readOptionalString(record, 'createdAt', 'created_at'),
  }
}

function normalizeEventWindow(raw: unknown): NormalizedEventWindow | null {
  const record = asRecord(raw)
  const eventId = readString(record, 'eventId', 'event_id')
  const title = readString(record, 'title')
  if (!eventId && !title) return null
  return {
    id: readNumber(record, 'id'),
    blueprintId: readString(record, 'blueprintId', 'blueprint_id'),
    eventId,
    source: readString(record, 'source'),
    eventType: readString(record, 'eventType', 'event_type'),
    title,
    releaseTime: readOptionalString(record, 'releaseTime', 'release_time'),
    preWindowStart: readOptionalString(record, 'preWindowStart', 'pre_window_start'),
    preWindowEnd: readOptionalString(record, 'preWindowEnd', 'pre_window_end'),
    eventWindowStart: readOptionalString(record, 'eventWindowStart', 'event_window_start'),
    eventWindowEnd: readOptionalString(record, 'eventWindowEnd', 'event_window_end'),
    postWindowStart: readOptionalString(record, 'postWindowStart', 'post_window_start'),
    postWindowEnd: readOptionalString(record, 'postWindowEnd', 'post_window_end'),
    eventImportance: readNumber(record, 'eventImportance', 'event_importance'),
    directionalRelevance: readString(record, 'directionalRelevance', 'directional_relevance', 'neutral'),
    blackoutPolicy: readString(record, 'blackoutPolicy', 'blackout_policy', 'none'),
    expectedVolatilityImpact: readNumber(record, 'expectedVolatilityImpact', 'expected_volatility_impact'),
    impact7d: readNumber(record, 'impact7d', 'impact_7d'),
    impact15d: readNumber(record, 'impact15d', 'impact_15d'),
    impact30d: readNumber(record, 'impact30d', 'impact_30d'),
    volatilityRelevance: readNumber(record, 'volatilityRelevance', 'volatility_relevance'),
    windowStatus: readString(record, 'windowStatus', 'window_status', 'scheduled'),
    evidenceJson: readRecord(record, 'evidenceJson', 'evidence_json'),
    createdAt: readOptionalString(record, 'createdAt', 'created_at'),
  }
}

function normalizeMandate(raw: unknown): NormalizedStrategyMandate | null {
  const record = asRecord(raw)
  const mandateId = readString(record, 'mandateId', 'mandate_id')
  const strategyName = readString(record, 'strategyName', 'strategy_name')
  if (!mandateId && !strategyName) return null
  return {
    id: readNumber(record, 'id'),
    mandateId,
    blueprintId: readString(record, 'blueprintId', 'blueprint_id'),
    asset: readString(record, 'asset'),
    strategyName,
    horizon: readString(record, 'horizon'),
    permission: readString(record, 'permission', 'permission', 'watch'),
    allowedDirection: readString(record, 'allowedDirection', 'allowed_direction', 'none'),
    maxNotionalUsd: readNumber(record, 'maxNotionalUsd', 'max_notional_usd'),
    maxRiskPct: readNumber(record, 'maxRiskPct', 'max_risk_pct'),
    sizeMultiplier: readNumber(record, 'sizeMultiplier', 'size_multiplier'),
    confidenceFloor: readNumber(record, 'confidenceFloor', 'confidence_floor'),
    requiredSignalScore: readNumber(record, 'requiredSignalScore', 'required_signal_score'),
    requiredTechnicalAlignment: readString(record, 'requiredTechnicalAlignment', 'required_technical_alignment'),
    requiredOptionAlignment: readString(record, 'requiredOptionAlignment', 'required_option_alignment'),
    eventBlackoutPolicy: readString(record, 'eventBlackoutPolicy', 'event_blackout_policy', 'none'),
    invalidationConditions: readJsonArray(record, 'invalidationConditions', 'invalidation_conditions'),
    reason: readString(record, 'reason'),
    evidenceJson: readRecord(record, 'evidenceJson', 'evidence_json'),
    createdAt: readOptionalString(record, 'createdAt', 'created_at'),
  }
}

function normalizeTradePlan(raw: unknown): NormalizedTradePlan | null {
  const record = asRecord(raw)
  const planId = readString(record, 'planId', 'plan_id')
  const asset = readString(record, 'asset')
  const horizon = readString(record, 'horizon')
  if (!planId && (!asset || !horizon)) return null
  return {
    id: readNumber(record, 'id'),
    planId,
    blueprintId: readString(record, 'blueprintId', 'blueprint_id'),
    asset,
    planType: readString(record, 'planType', 'plan_type', 'observe'),
    horizon,
    status: readString(record, 'status', 'status', 'watch'),
    modelStatus: readString(record, 'modelStatus', 'model_status', readString(record, 'status', 'status', 'watch')),
    approvalStatus: readString(record, 'approvalStatus', 'approval_status', 'pending'),
    executionStatus: readString(record, 'executionStatus', 'execution_status', 'idle'),
    approvedBy: readOptionalString(record, 'approvedBy', 'approved_by'),
    approvedAt: readOptionalString(record, 'approvedAt', 'approved_at'),
    approvalReason: readOptionalString(record, 'approvalReason', 'approval_reason'),
    entryZone: readRecord(record, 'entryZone', 'entry_zone'),
    confirmationRules: readJsonArray(record, 'confirmationRules', 'confirmation_rules'),
    strategyCandidates: readJsonArray(record, 'strategyCandidates', 'strategy_candidates'),
    riskBudget: readRecord(record, 'riskBudget', 'risk_budget'),
    takeProfitLogic: readRecord(record, 'takeProfitLogic', 'take_profit_logic'),
    stopLossLogic: readRecord(record, 'stopLossLogic', 'stop_loss_logic'),
    timeStop: readRecord(record, 'timeStop', 'time_stop'),
    eventRules: readJsonArray(record, 'eventRules', 'event_rules'),
    noTradeReasons: readJsonArray(record, 'noTradeReasons', 'no_trade_reasons'),
    explanation: readString(record, 'explanation'),
    createdAt: readOptionalString(record, 'createdAt', 'created_at'),
    updatedAt: readOptionalString(record, 'updatedAt', 'updated_at'),
  }
}

function buildDiagnostics(response: NormalizedMacroBlueprintResponse): BlueprintDiagnostic[] {
  const diagnostics: BlueprintDiagnostic[] = [...response.diagnostics]
  const { blueprint } = response
  if (!blueprint) {
    diagnostics.push({
      code: 'blueprint_missing',
      severity: 'error',
      message: 'Active blueprint payload is empty.',
    })
    return diagnostics
  }
  const coreFields: Array<[keyof NormalizedMacroBlueprint, string]> = [
    ['directionScore', 'blueprint_metric_missing'],
    ['confidenceScore', 'blueprint_metric_missing'],
    ['riskTemperature', 'blueprint_metric_missing'],
    ['dataQualityScore', 'blueprint_metric_missing'],
  ]
  for (const [field, code] of coreFields) {
    if (blueprint[field] === null || blueprint[field] === undefined) {
      diagnostics.push({
        code,
        severity: 'error',
        message: `Blueprint core field ${String(field)} is missing after normalization.`,
        context: { blueprintId: blueprint.blueprintId, field: String(field) },
      })
    }
  }
  if (response.directionalViews.length === 0) {
    diagnostics.push({
      code: 'directional_views_empty',
      severity: 'error',
      message: 'No directional views were returned for the active blueprint.',
      context: { blueprintId: blueprint.blueprintId },
    })
  }
  for (const view of response.directionalViews) {
    if (view.directionScore === null || view.confidence === null) {
      diagnostics.push({
        code: 'directional_view_metric_missing',
        severity: 'error',
        message: 'Directional view score or confidence is missing after normalization.',
        context: {
          blueprintId: blueprint.blueprintId,
          asset: view.asset,
          horizon: view.horizon,
        },
      })
    }
  }
  const driverScores = asRecord(blueprint.evidenceJson.driver_scores)
  if (Object.keys(driverScores).length === 0) {
    diagnostics.push({
      code: 'driver_scores_missing',
      severity: 'warning',
      message: 'Blueprint evidence does not contain driver_scores.',
      context: { blueprintId: blueprint.blueprintId },
    })
  }
  const capitalIntent = blueprint.capitalIntentJson
  if (!blueprint.capitalIntentState && Object.keys(capitalIntent).length === 0) {
    diagnostics.push({
      code: 'capital_intent_missing',
      severity: 'warning',
      message: 'Blueprint does not contain backend capital intent evidence; UI will use proxy only.',
      context: { blueprintId: blueprint.blueprintId },
    })
  }
  if (response.tradePlans.length === 0) {
    diagnostics.push({
      code: 'trade_plans_empty',
      severity: 'warning',
      message: 'No trade plans were returned for the active blueprint.',
      context: { blueprintId: blueprint.blueprintId },
    })
  }
  if (response.strategyMandates.length === 0) {
    diagnostics.push({
      code: 'mandates_empty',
      severity: 'warning',
      message: 'No strategy mandates were returned for the active blueprint.',
      context: { blueprintId: blueprint.blueprintId },
    })
  }
  return diagnostics
}

export function normalizeMacroBlueprintResponse(raw: MacroBlueprintResponse | unknown): NormalizedMacroBlueprintResponse {
  const record = asRecord(raw)
  const response: NormalizedMacroBlueprintResponse = {
    status: readString(record, 'status', 'status', 'unknown'),
    blueprint: normalizeBlueprint(read(record, 'blueprint')),
    directionalViews: asArray(read(record, 'directionalViews', 'directional_views'))
      .map(normalizeDirectionalView)
      .filter((item): item is NormalizedDirectionalView => Boolean(item)),
    eventWindows: asArray(read(record, 'eventWindows', 'event_windows'))
      .map(normalizeEventWindow)
      .filter((item): item is NormalizedEventWindow => Boolean(item)),
    strategyMandates: asArray(read(record, 'strategyMandates', 'strategy_mandates'))
      .map(normalizeMandate)
      .filter((item): item is NormalizedStrategyMandate => Boolean(item)),
    tradePlans: asArray(read(record, 'tradePlans', 'trade_plans'))
      .map(normalizeTradePlan)
      .filter((item): item is NormalizedTradePlan => Boolean(item)),
    audit: readRecord(record, 'audit'),
    diagnostics: [],
  }
  response.diagnostics = buildDiagnostics(response)
  return response
}
