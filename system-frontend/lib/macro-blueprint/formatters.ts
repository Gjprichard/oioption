import type { Tone } from './types'

export type TranslateFn = (key: string, params?: Record<string, string | number>) => string

export function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && !Array.isArray(value) && typeof value === 'object'
}

export function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {}
}

export function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

export function asString(value: unknown, fallback = '-'): string {
  if (typeof value === 'string' && value.trim() !== '') return value
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return fallback
}

export function finiteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

export function numberOr(value: unknown, fallback = 0): number {
  return finiteNumber(value) ?? fallback
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

export function score(value?: number | null, decimals = 1): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '-'
  return value.toFixed(decimals)
}

export function signedScore(value?: number | null, decimals = 1): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '-'
  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toFixed(decimals)}`
}

export function pct(value?: number | null, decimals = 1): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '-'
  return `${value.toFixed(decimals)}%`
}

export function probability(value?: number | null, decimals = 0): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '-'
  return `${(value * 100).toFixed(decimals)}%`
}

export function signedProbability(value?: number | null, decimals = 1): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '-'
  const sign = value > 0 ? '+' : ''
  return `${sign}${(value * 100).toFixed(decimals)}%`
}

export function compact(value?: number | null, prefix = ''): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '-'
  const abs = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  if (abs >= 1_000_000_000) return `${sign}${prefix}${(abs / 1_000_000_000).toFixed(2)}B`
  if (abs >= 1_000_000) return `${sign}${prefix}${(abs / 1_000_000).toFixed(2)}M`
  if (abs >= 1_000) return `${sign}${prefix}${(abs / 1_000).toFixed(1)}K`
  return `${sign}${prefix}${abs.toFixed(0)}`
}

export function usd(value?: number | null): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '-'
  return compact(value, '$')
}

export function formatTime(value?: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString()
}

export function formatDateTimeShort(value?: string | null): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleString(undefined, {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function humanizeToken(value: unknown, fallback = '-'): string {
  const raw = asString(value, fallback)
  if (raw === fallback) return fallback
  return raw
    .replaceAll('_', ' ')
    .replaceAll('-', ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export function enumLabel(t: TranslateFn, group: string, value: unknown, fallback?: string): string {
  const raw = asString(value, fallback ?? '-')
  if (raw === '-') return raw
  const key = `quantTrading.${group}.${raw}`
  const translated = t(key)
  return translated === key ? humanizeToken(raw) : translated
}

export function driverLabel(t: TranslateFn, key: string): string {
  const i18nKey = `quantTrading.macroDrivers.${key}`
  const translated = t(i18nKey)
  return translated === i18nKey ? humanizeToken(key) : translated
}

export function ruleLabel(t: TranslateFn, value: unknown): string {
  const raw = asString(value)
  const key = `quantTrading.blueprintRules.${raw}`
  const translated = t(key)
  return translated === key ? humanizeToken(raw) : translated
}

export function strategyLabel(t: TranslateFn, value: unknown): string {
  const raw = asString(value)
  const key = `quantTrading.strategyLabels.${raw}`
  const translated = t(key)
  return translated === key ? humanizeToken(raw) : translated
}

export function toneForScore(value?: number | null): Tone {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'default'
  if (value >= 65) return 'green'
  if (value >= 45) return 'amber'
  return 'red'
}

export function toneForSigned(value?: number | null): Tone {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'default'
  if (value > 8) return 'green'
  if (value < -8) return 'red'
  return 'amber'
}

export function toneForRisk(value?: number | null): Tone {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'default'
  if (value >= 75) return 'red'
  if (value >= 55) return 'amber'
  return 'green'
}

export function permissionTone(permission: unknown): Tone {
  const key = String(permission ?? '').toLowerCase()
  if (key.includes('prefer') || key.includes('approved')) return 'green'
  if (key.includes('allow') || key.includes('candidate')) return 'blue'
  if (key.includes('protect') || key.includes('watch') || key.includes('scout')) return 'amber'
  if (key.includes('reduce') || key.includes('deprioritize') || key.includes('block')) return 'red'
  return 'default'
}

export function directionTone(direction: unknown): Tone {
  const key = String(direction ?? '').toLowerCase()
  if (key.includes('long') || key.includes('bull')) return 'green'
  if (key.includes('short') || key.includes('bear')) return 'red'
  if (key.includes('vol')) return 'blue'
  if (key.includes('protect')) return 'purple'
  if (key.includes('neutral') || key.includes('range') || key.includes('watch') || key.includes('observe')) return 'amber'
  return 'default'
}

export function liquiditySignal(liquidity?: number | null): 'institutional' | 'strong' | 'active' | 'thin' | 'unknown' {
  if (typeof liquidity !== 'number' || !Number.isFinite(liquidity)) return 'unknown'
  if (liquidity >= 10_000_000) return 'institutional'
  if (liquidity >= 1_000_000) return 'strong'
  if (liquidity >= 100_000) return 'active'
  return 'thin'
}

export function daysUntil(timestamp?: string | null): number | null {
  if (!timestamp) return null
  const time = new Date(timestamp).getTime()
  if (!Number.isFinite(time)) return null
  return (time - Date.now()) / 86_400_000
}
