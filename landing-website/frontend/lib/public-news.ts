import type { PublicBreakingNews } from './market-api'

export function currentBreakingNews(records: PublicBreakingNews[], now = Date.now()) {
  const cutoff = now - 24 * 60 * 60 * 1000
  return records
    .filter((record) => {
      const observedAt = Date.parse(record.observedAt)
      return Number.isFinite(observedAt) && observedAt >= cutoff && observedAt <= now
    })
    .sort((left, right) => Date.parse(right.observedAt) - Date.parse(left.observedAt))
}
