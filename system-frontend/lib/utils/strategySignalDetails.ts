export type StrategySignalOptionLeg = {
  instId: string
  optionType: string
  contracts: number | null
  strike: number | null
  expiry: string
  premiumUsd: number | null
}

export type StrategySignalDetails = {
  executionStyle: string
  isContractEntryLadder: boolean
  triggerReason: string
  strategyLogic: string
  referencePrice: number | null
  bandLow: number | null
  bandHigh: number | null
  entryPrice: number | null
  targetPremiumUsd: number | null
  executableBudgetUsd: number | null
  budgetedPremiumUsd: number | null
  actualPremiumUsedUsd: number | null
  optionNotionalUsd: number | null
  premiumScale: number | null
  comboQtyScale: number | null
  premiumTier: string
  dailyCapUsd: number | null
  remainingBudgetUsd: number | null
  executedLegCount: number | null
  failedLegCount: number | null
  requestedLegCount: number | null
  ladderGroupId: string
  ladderStatus: string
  ladderReferencePrice: number | null
  ladderEntryBandPct: number | null
  ladderTargetNotionalUsd: number | null
  ladderPlannedNotionalUsd: number | null
  ladderSubmittedCount: number | null
  ladderFailedCount: number | null
  ladderCancelledCount: number | null
  ladderWeightedEntryPrice: number | null
  ladderFilledContracts: number | null
  ladderFilledNotionalUsd: number | null
  protectionRequested: boolean | null
  protectionAttached: string
  protectionTpPrice: number | null
  protectionSlPrice: number | null
  legs: StrategySignalOptionLeg[]
}

export function numeric(value: any): number | null {
  if (value == null || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function firstNumber(values: any[]): number | null {
  for (const value of values) {
    const parsed = numeric(value)
    if (parsed != null) return parsed
  }
  return null
}

function firstString(values: any[], fallback = '-'): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value
  }
  return fallback
}

function normalizeLeg(row: any): StrategySignalOptionLeg {
  const plan = row?.option_plan || row?.plan || row || {}
  const order = row?.option_order || {}
  return {
    instId: firstString([plan.option_inst_id, row?.option_inst_id]),
    optionType: firstString([plan.option_type, row?.option_type, plan.optType]).toUpperCase(),
    contracts: firstNumber([order.contracts, plan.option_contracts, row?.contracts]),
    strike: firstNumber([plan.option_strike, row?.option_strike, plan.strikePx]),
    expiry: firstString([plan.option_expiry, row?.option_expiry, plan.expiry]),
    premiumUsd: firstNumber([
      row?.scaled_premium_estimate,
      row?.executable_premium_estimate_usd,
      plan.premium_estimate_usd,
    ]),
  }
}

function estimateWhaleSizing(row: any, accountEquityUsd?: number | null) {
  const metadata = row?.metadata || {}
  const profileSizing = metadata?.execution_profile?.premium_sizing || {}
  const runtimeSizing = row?.strategy_data?.premium_budget?.sizing || {}
  const confidence = numeric(row?.confidence) ?? 0
  const accountEquity = numeric(accountEquityUsd)

  let tier = firstString([runtimeSizing.tier], '')
  let targetPct = numeric(runtimeSizing.target_premium_pct)
  let targetUsd = numeric(runtimeSizing.target_premium_usd)

  if (targetPct == null && Object.keys(profileSizing).length > 0) {
    const extremeConfidence = numeric(profileSizing.extreme_confidence) ?? 0.88
    const strongConfidence = numeric(profileSizing.strong_confidence) ?? 0.78
    if (confidence >= extremeConfidence) {
      tier = tier || 'extreme_elephant'
      targetPct = numeric(profileSizing.extreme_equity_pct)
    } else if (confidence >= strongConfidence) {
      tier = tier || 'strong_elephant'
      targetPct = numeric(profileSizing.strong_equity_pct)
    } else {
      tier = tier || 'standard_elephant'
      targetPct = numeric(profileSizing.normal_equity_pct)
    }
  }

  if (targetUsd == null && targetPct != null && accountEquity != null && accountEquity > 0) {
    targetUsd = accountEquity * targetPct
  }

  return {
    tier: tier || '-',
    targetPremiumUsd: targetUsd,
    executableBudgetUsd: firstNumber([runtimeSizing.executable_budget_usd]),
    dailyCapUsd: firstNumber([
      runtimeSizing.daily_cap_usd,
      accountEquity != null && accountEquity > 0 && profileSizing.daily_cap_pct != null
        ? accountEquity * Number(profileSizing.daily_cap_pct)
        : null,
    ]),
    remainingBudgetUsd: firstNumber([runtimeSizing.remaining_daily_budget_usd]),
    premiumScale: firstNumber([runtimeSizing.premium_scale]),
  }
}

export function deriveStrategySignalDetails(
  row: any,
  accountEquityUsd?: number | null,
): StrategySignalDetails {
  const metadata = row?.metadata || {}
  const strategyData = row?.strategy_data || {}
  const plan = metadata?.option_multi_leg_plan || strategyData?.option_multi_leg_plan || {}
  const executionSummary = strategyData?.execution_summary || {}
  const premiumBudget = strategyData?.premium_budget || {}
  const executionStyle = firstString([strategyData?.execution_style, metadata?.execution_style], '')
  const ladderPlan = strategyData?.ladder_plan || metadata?.ladder_plan || {}
  const ladderProtection = strategyData?.tp_sl_protection || {}
  const ladderOrders = Array.isArray(strategyData?.orders) ? strategyData.orders : []
  const whaleSizing = estimateWhaleSizing(row, accountEquityUsd)
  const planLegs = Array.isArray(plan?.legs) ? plan.legs : []
  const executedLegs = Array.isArray(strategyData?.executed_legs) ? strategyData.executed_legs : []
  const failedLegs = Array.isArray(strategyData?.failed_legs) ? strategyData.failed_legs : []
  const legs = (executedLegs.length > 0 ? executedLegs : planLegs).map(normalizeLeg)

  return {
    executionStyle,
    isContractEntryLadder: executionStyle === 'contract_entry_ladder',
    triggerReason: firstString([
      strategyData?.execution_profile,
      strategyData?.reason,
      metadata?.volatility_overlay?.mode,
      metadata?.persist_source,
      row?.signal_type,
    ]),
    strategyLogic: firstString([
      metadata?.strategy_logic,
      metadata?.volatility_overlay?.mode,
      plan?.mode,
      row?.signal_type,
    ]),
    referencePrice: firstNumber([
      ladderPlan?.reference_price,
      strategyData?.execution_entry_price,
      metadata?.elephant_order?.reference_price,
      metadata?.structure?.strike,
      plan?.elephant_reference_price,
    ]),
    bandLow: firstNumber([
      metadata?.elephant_order?.execution_band_low,
      ladderPlan?.reference_price != null && ladderPlan?.entry_band_pct != null
        ? Number(ladderPlan.reference_price) * (1 - Number(ladderPlan.entry_band_pct))
        : null,
    ]),
    bandHigh: firstNumber([
      metadata?.elephant_order?.execution_band_high,
      ladderPlan?.reference_price != null && ladderPlan?.entry_band_pct != null
        ? Number(ladderPlan.reference_price) * (1 + Number(ladderPlan.entry_band_pct))
        : null,
    ]),
    entryPrice: firstNumber([
      strategyData?.weighted_entry_price,
      row?.execution_price,
      row?.entry_price,
      row?.price,
      plan?.entry_price,
    ]),
    targetPremiumUsd: whaleSizing.targetPremiumUsd,
    executableBudgetUsd: firstNumber([
      premiumBudget?.sizing?.executable_budget_usd,
      premiumBudget?.per_trade_budget_usd,
      whaleSizing.executableBudgetUsd,
    ]),
    budgetedPremiumUsd: firstNumber([
      premiumBudget?.budgeted_premium_usd,
      executionSummary?.total_budgeted_premium_usd,
      metadata?.execution_profile?.total_premium_estimate_usd,
      plan?.total_premium_estimate_usd,
    ]),
    actualPremiumUsedUsd: firstNumber([executionSummary?.actual_premium_used_usd]),
    optionNotionalUsd: firstNumber([
      executionSummary?.total_scaled_option_notional_usd,
      metadata?.execution_profile?.total_option_notional_usd,
      plan?.total_option_notional_usd,
    ]),
    premiumScale: firstNumber([premiumBudget?.sizing?.premium_scale, whaleSizing.premiumScale]),
    comboQtyScale: firstNumber([executionSummary?.combo_qty_scale]),
    premiumTier: whaleSizing.tier,
    dailyCapUsd: whaleSizing.dailyCapUsd,
    remainingBudgetUsd: firstNumber([
      premiumBudget?.sizing?.remaining_daily_budget_usd,
      premiumBudget?.remaining_budget_usd,
      whaleSizing.remainingBudgetUsd,
    ]),
    executedLegCount: firstNumber([executionSummary?.executed_leg_count, executedLegs.length || null]),
    failedLegCount: firstNumber([executionSummary?.failed_leg_count, failedLegs.length || null]),
    requestedLegCount: firstNumber([
      executionSummary?.requested_leg_count,
      ladderPlan?.legs?.length,
      planLegs.length || null,
    ]),
    ladderGroupId: firstString([strategyData?.ladder_group_id, ladderPlan?.ladder_group_id], ''),
    ladderStatus: firstString([strategyData?.reason, strategyData?.status], ''),
    ladderReferencePrice: firstNumber([ladderPlan?.reference_price, strategyData?.execution_entry_price]),
    ladderEntryBandPct: firstNumber([ladderPlan?.entry_band_pct]),
    ladderTargetNotionalUsd: firstNumber([
      strategyData?.notional_value,
      ladderPlan?.requested_notional_usd,
    ]),
    ladderPlannedNotionalUsd: firstNumber([ladderPlan?.planned_notional_usd]),
    ladderSubmittedCount: firstNumber([
      strategyData?.submitted_count,
      ladderOrders.filter((order: any) => order?.success).length || null,
    ]),
    ladderFailedCount: firstNumber([strategyData?.failed_count]),
    ladderCancelledCount: firstNumber([
      strategyData?.stale_cancel?.cancelled,
      strategyData?.stale_cancel?.cancelled_count,
    ]),
    ladderWeightedEntryPrice: firstNumber([
      strategyData?.weighted_entry_price,
      strategyData?.execution_summary?.weighted_entry_price,
    ]),
    ladderFilledContracts: firstNumber([
      strategyData?.filled_contracts,
      strategyData?.execution_summary?.filled_contracts,
    ]),
    ladderFilledNotionalUsd: firstNumber([
      strategyData?.filled_notional_usd,
      strategyData?.execution_summary?.filled_notional_usd,
    ]),
    protectionRequested: typeof ladderProtection?.requested === 'boolean' ? ladderProtection.requested : null,
    protectionAttached: firstString([ladderProtection?.attached], ''),
    protectionTpPrice: firstNumber([ladderProtection?.tp_price]),
    protectionSlPrice: firstNumber([ladderProtection?.sl_price]),
    legs,
  }
}

export function formatUsd(value: any, digits = 2, fallback = '-'): string {
  const parsed = numeric(value)
  if (parsed == null) return fallback
  const abs = Math.abs(parsed)
  const sign = parsed < 0 ? '-' : ''
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`
  return `${sign}$${abs.toFixed(digits)}`
}

export function formatPercent(value: any, digits = 0, fallback = '-'): string {
  const parsed = numeric(value)
  if (parsed == null) return fallback
  return `${(parsed * 100).toFixed(digits)}%`
}

export function formatScalar(value: any, digits = 2, fallback = '-'): string {
  const parsed = numeric(value)
  if (parsed == null) return fallback
  return parsed.toFixed(digits)
}

export function formatPrice(value: any, digits = 2, fallback = '-'): string {
  const parsed = numeric(value)
  if (parsed == null) return fallback
  return `$${parsed.toFixed(digits)}`
}

export function formatBand(low: any, high: any): string {
  const lowNum = numeric(low)
  const highNum = numeric(high)
  if (lowNum == null || highNum == null) return '-'
  return `$${lowNum.toFixed(2)} - $${highNum.toFixed(2)}`
}

export function optionLegSummary(legs: StrategySignalOptionLeg[], limit = 2): string {
  if (legs.length === 0) return '-'
  return legs
    .slice(0, limit)
    .map((leg) => {
      const contracts = leg.contracts != null ? ` x${formatScalar(leg.contracts, 4)}` : ''
      return `${leg.optionType || 'OPTION'} ${leg.strike ?? ''}${contracts}`.trim()
    })
    .join(' / ')
}
