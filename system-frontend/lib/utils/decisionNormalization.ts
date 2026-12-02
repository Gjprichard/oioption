export type SignalDirection = 'bullish' | 'bearish' | 'neutral'

export type RiskLevel = 'low' | 'medium' | 'high' | 'veryHigh' | 'unknown'

export function normalizeSignalDirection(raw?: string | null): SignalDirection {
  const value = String(raw || '').toLowerCase()

  if (
    value.includes('bull') ||
    value.includes('long') ||
    value.includes('buy call') ||
    value.includes('看涨') ||
    value.includes('涨')
  ) {
    return 'bullish'
  }

  if (
    value.includes('bear') ||
    value.includes('short') ||
    value.includes('buy put') ||
    value.includes('看跌') ||
    value.includes('跌')
  ) {
    return 'bearish'
  }

  return 'neutral'
}

export function isBullishSignal(raw?: string | null): boolean {
  return normalizeSignalDirection(raw) === 'bullish'
}

export function isBearishSignal(raw?: string | null): boolean {
  return normalizeSignalDirection(raw) === 'bearish'
}

export function normalizeRiskLevel(raw?: string | null): RiskLevel {
  const value = String(raw || '').toLowerCase().trim()

  if (!value || value === 'unknown' || value === '未知') return 'unknown'
  if (value === '极高' || value.includes('very high') || value.includes('very_high')) return 'veryHigh'
  if (value === '高' || value === 'high') return 'high'
  if (value === '中' || value === 'medium') return 'medium'
  if (value === '低' || value === 'low') return 'low'

  return 'unknown'
}

export function riskLevelSortValue(level: RiskLevel): number {
  switch (level) {
    case 'low':
      return 0
    case 'medium':
      return 1
    case 'high':
      return 2
    case 'veryHigh':
      return 3
    default:
      return 4
  }
}
