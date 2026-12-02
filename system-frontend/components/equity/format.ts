export function formatAge(seconds: number | null | undefined): string {
  if (!Number.isFinite(seconds) || Number(seconds) < 0) return '-'
  const value = Number(seconds)
  if (value < 60) return `${Math.round(value)}s`
  if (value < 3600) return `${Math.round(value / 60)}m`
  if (value < 86400) return `${(value / 3600).toFixed(1)}h`
  return `${(value / 86400).toFixed(1)}d`
}
export function formatPercent(value: number | null | undefined, digits = 1): string {
  if (!Number.isFinite(value)) return '-'
  return `${(Number(value) * 100).toFixed(digits)}%`
}

export function formatNumber(value: number | null | undefined, digits = 2): string {
  if (!Number.isFinite(value)) return '-'
  return Number(value).toLocaleString(undefined, { maximumFractionDigits: digits })
}

export function formatTimestamp(value: string | null | undefined): string {
  if (!value) return '-'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleString()
}

export function asObject(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, any>
    : {}
}
