type Translate = (key: string, params?: Record<string, string | number>) => string

function normalizeKey(raw?: string | null): string {
  return String(raw || '').trim().toLowerCase()
}

export function canonicalStrategyName(raw?: string | null): string {
  const normalized = normalizeKey(raw)
  switch (normalized) {
    case 'strategic_grid':
    case 'sr_support':
    case 'sr_resistance':
      return 'sr_pyramid'
    case 'global_hedge_tranche':
    case 'global_hedge_expiry_unwind':
    case 'global_hedge_expiry_unwind_fallback':
      return 'global_hedge'
    default:
      return normalized
  }
}

function resolveTranslation(t: Translate, key: string): string | null {
  const translated = t(key)
  return translated === key ? null : translated
}

function humanizeKey(raw?: string | null): string {
  const normalized = normalizeKey(raw)
  if (!normalized) return '-'
  return normalized
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function formatStrategyLabel(t: Translate, raw?: string | null): string {
  const normalized = canonicalStrategyName(raw)
  if (!normalized) return '-'
  return (
    resolveTranslation(t, `quantTrading.strategyLabels.${normalized}`)
    || humanizeKey(normalized)
  )
}

export function formatStrategyLogicLabel(t: Translate, raw?: string | null): string {
  const normalized = normalizeKey(raw)
  if (!normalized) return '—'
  return (
    resolveTranslation(t, `quantTrading.strategyLogicLabels.${normalized}`)
    || resolveTranslation(t, `quantTrading.strategyLabels.${normalized}`)
    || humanizeKey(normalized)
  )
}

export function buildStrategyMeta(t: Translate) {
  return {
    mm_reversal: { element: formatStrategyLabel(t, 'mm_reversal'), emoji: 'MR', role: t('quantTrading.roleAssassin'), color: 'text-accent' },
    iv_harvester: { element: formatStrategyLabel(t, 'iv_harvester'), emoji: 'IV', role: t('quantTrading.roleHarvester'), color: 'text-success' },
    range_fighter: { element: formatStrategyLabel(t, 'range_fighter'), emoji: 'RG', role: t('quantTrading.roleGuerrilla'), color: 'text-info' },
    trend_sniper: { element: formatStrategyLabel(t, 'trend_sniper'), emoji: 'TS', role: t('quantTrading.roleSniper'), color: 'text-error' },
    sr_pyramid: { element: formatStrategyLabel(t, 'sr_pyramid'), emoji: 'SR', role: t('quantTrading.roleFoundation'), color: 'text-warning' },
    fat_tail: { element: formatStrategyLabel(t, 'fat_tail'), emoji: 'FT', role: t('quantTrading.roleEagleEye'), color: 'text-accent' },
    global_hedge: { element: formatStrategyLabel(t, 'global_hedge'), emoji: 'GH', role: t('quantTrading.roleShield'), color: 'text-info' },
    doomsday: { element: formatStrategyLabel(t, 'doomsday'), emoji: 'DD', role: t('quantTrading.roleJudgement'), color: 'text-warning' },
    option_buyer: { element: formatStrategyLabel(t, 'option_buyer'), emoji: 'OB', role: t('quantTrading.roleOptionBuyer'), color: 'text-success' },
    whale_option_structure: { element: formatStrategyLabel(t, 'whale_option_structure'), emoji: 'WO', role: t('quantTrading.roleWhaleStructure'), color: 'text-primary' },
  } as Record<string, { element: string; emoji: string; role: string; color: string }>
}
