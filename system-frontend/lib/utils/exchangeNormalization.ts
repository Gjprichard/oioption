export type FreshnessTranslationKey =
  | 'freshnessRealtime'
  | 'freshnessRecent'
  | 'freshnessDelayed'
  | 'freshnessStale'
  | 'statusChecking'
  | 'statusNoData'

export function normalizeFreshnessKey(raw?: string | null): FreshnessTranslationKey | '' {
  const value = String(raw || '').toLowerCase().trim()

  if (!value || value.includes('checking') || value.includes('检查中')) return 'statusChecking'
  if (value.includes('no data') || value.includes('无数据')) return 'statusNoData'
  if (value.includes('实时') || value.includes('realtime') || value.includes('real-time')) return 'freshnessRealtime'
  if (value.includes('较新') || value.includes('recent')) return 'freshnessRecent'
  if (value.includes('延迟') || value.includes('delayed')) return 'freshnessDelayed'
  if (value.includes('陈旧') || value.includes('stale')) return 'freshnessStale'

  return ''
}

/**
 * Normalize exchange names to canonical display format.
 * Uses substring matching for robustness - handles lowercase, variants, etc.
 */
export function normalizeExchangeDisplay(exchange?: string | null): string {
  const v = String(exchange || '').toLowerCase()
  if (v.includes('okx') || v.includes('okex')) return 'OKX'
  if (v.includes('deribit')) return 'Deribit'
  if (v.includes('binance')) return 'Binance'
  if (v.includes('bybit')) return 'Bybit'
  if (v.includes('bitget')) return 'Bitget'
  return exchange || 'Unknown'
}

/**
 * Normalize exchange distribution keys from backend statistics.
 * Merges different casings of the same exchange into one entry.
 */
export function normalizeExchangeDistribution(
  dist: Record<string, number> | undefined | null
): Record<string, number> {
  if (!dist || Object.keys(dist).length === 0) return {}
  const result: Record<string, number> = {}
  Object.entries(dist).forEach(([key, val]) => {
    const normalized = normalizeExchangeDisplay(key)
    result[normalized] = (result[normalized] || 0) + (val as number)
  })
  return result
}
