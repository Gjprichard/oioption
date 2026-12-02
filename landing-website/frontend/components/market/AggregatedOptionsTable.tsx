'use client'

import { Fragment } from 'react'
import { useI18n } from '@/lib/i18n'
import type { AggregatedOptionQuote } from '@/lib/types/market'

function fmt(value: number | null | undefined, digits = 4) {
  if (value == null) return '--'
  return value.toFixed(digits)
}

function fmtPrice(value: number | null | undefined) {
  if (value == null) return '--'
  const abs = Math.abs(value)
  if (abs >= 1000) return value.toFixed(0)
  if (abs >= 1) return value.toFixed(2)
  if (abs >= 0.01) return value.toFixed(4)
  return value.toFixed(5)
}

function fmtPercent(value: number | null | undefined, digits = 1) {
  if (value == null) return '--'
  const normalized = Math.abs(value) <= 3 ? value * 100 : value
  return `${normalized.toFixed(digits)}%`
}

function fmtCompact(value: number | null | undefined) {
  if (value == null) return '--'
  return new Intl.NumberFormat('en-US', {
    notation: Math.abs(value) >= 10000 ? 'compact' : 'standard',
    maximumFractionDigits: Math.abs(value) >= 10000 ? 1 : 0,
  }).format(value)
}

const metricColumns = [
  { key: 'bid', labelKey: 'markets.options.columns.bid', format: 'price' },
  { key: 'ask', labelKey: 'markets.options.columns.ask', format: 'price' },
  { key: 'spreadPct', labelKey: 'markets.options.columns.spread', format: 'percent' },
  { key: 'mark', labelKey: 'markets.options.columns.mark', format: 'price' },
  { key: 'iv', labelKey: 'markets.options.columns.iv', format: 'percent' },
  { key: 'delta', labelKey: 'markets.options.columns.delta', format: 'decimal' },
  { key: 'openInterest', labelKey: 'markets.options.columns.openInterest', format: 'compact' },
  { key: 'volume24h', labelKey: 'markets.options.columns.volume24h', format: 'compact' },
] as const
const mirroredCallColumns = [...metricColumns].reverse()

type ChainSide = {
  bid: number | null
  ask: number | null
  mark: number | null
  iv: number | null
  delta: number | null
  openInterest: number | null
  volume24h: number | null
  spreadPct: number | null
}

type ChainRow = {
  key: string
  expiry: string
  strike: number
  stale: boolean
  call: ChainSide | null
  put: ChainSide | null
}

function toSide(row: AggregatedOptionQuote): ChainSide {
  return {
    bid: row.bid,
    ask: row.ask,
    mark: row.mark,
    iv: row.iv,
    delta: row.delta,
    openInterest: row.openInterest,
    volume24h: row.volume24h,
    spreadPct: row.spreadPct,
  }
}

function toChainRows(rows: AggregatedOptionQuote[]): ChainRow[] {
  const grouped = new Map<string, ChainRow>()

  for (const row of rows) {
    const pairKey = `${row.expiry}|${row.strike}`
    const existing = grouped.get(pairKey) ?? {
      key: pairKey,
      expiry: row.expiry,
      strike: row.strike,
      stale: row.stale,
      call: null,
      put: null,
    }

    existing.stale = existing.stale && row.stale

    if (row.type === 'C') {
      existing.call = toSide(row)
    } else {
      existing.put = toSide(row)
    }

    grouped.set(pairKey, existing)
  }

  return Array.from(grouped.values()).sort((a, b) => {
    return a.strike - b.strike
  })
}

function getShanghaiToday() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Shanghai',
  }).format(new Date())
}

function compareExpiries(a: string, b: string, today: string) {
  if (a === b) return 0
  if (a === today) return -1
  if (b === today) return 1
  return a.localeCompare(b)
}

function renderMetricValue(value: number | null | undefined, format: (typeof metricColumns)[number]['format']) {
  if (format === 'price') return fmtPrice(value)
  if (format === 'percent') return fmtPercent(value)
  if (format === 'compact') return fmtCompact(value)
  return fmt(value, 4)
}

function renderCell(
  value: number | null | undefined,
  format: (typeof metricColumns)[number]['format'] = 'decimal',
  className = 'text-white'
) {
  const empty = value == null

  return (
    <td
      className={`px-1.5 py-1.5 text-right font-mono text-[11px] font-semibold tabular-nums xl:px-2 xl:text-[12px] ${empty ? 'text-white/20' : className}`}
    >
      {renderMetricValue(value, format)}
    </td>
  )
}

export default function AggregatedOptionsTable({
  rows,
  isLoading,
  referencePrice,
  sortMode = 'strike',
  highlightNearest = true,
  showExpiryGroups = false,
  activeExpiry,
  underlying,
}: {
  rows: AggregatedOptionQuote[]
  isLoading: boolean
  referencePrice?: number | null
  sortMode?: 'strike' | 'expiry'
  highlightNearest?: boolean
  showExpiryGroups?: boolean
  activeExpiry?: string | null
  underlying?: string
}) {
  const { t } = useI18n()
  const today = getShanghaiToday()
  const chainRows = toChainRows(rows)
  const orderedChainRows = [...chainRows].sort((a, b) => {
    if (sortMode === 'expiry') {
      const expiryOrder = compareExpiries(a.expiry, b.expiry, today)
      if (expiryOrder !== 0) return expiryOrder
      return a.strike - b.strike
    }
    if (a.strike !== b.strike) return a.strike - b.strike
    return compareExpiries(a.expiry, b.expiry, today)
  })
  const nearestRow =
    highlightNearest && referencePrice != null && chainRows.length > 0
      ? chainRows.reduce((best, row) => {
          if (!best) return row
          return Math.abs(row.strike - referencePrice) < Math.abs(best.strike - referencePrice) ? row : best
        }, null as ChainRow | null)
      : null
  const nearestRowKey = nearestRow?.key ?? null
  const nearestReferenceGap =
    nearestRow && referencePrice != null ? (nearestRow.strike - referencePrice) / referencePrice : null
  const expiryCounts = chainRows.reduce<Record<string, number>>((acc, row) => {
    acc[row.expiry] = (acc[row.expiry] ?? 0) + 1
    return acc
  }, {})
  const visibleCallCount = rows.filter((row) => row.type === 'C').length
  const visiblePutCount = rows.filter((row) => row.type === 'P').length

  if (isLoading && chainRows.length === 0) {
    return (
      <div className="rounded-[28px] border border-white/10 bg-black px-6 py-10 text-sm text-white/60">
        {t('markets.options.loading')}
      </div>
    )
  }

  if (chainRows.length === 0) {
    return (
      <div className="rounded-[28px] border border-white/10 bg-black px-6 py-10 text-sm text-white/60">
        {t('markets.options.empty')}
      </div>
    )
  }

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#040706] shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.02)_0,rgba(255,255,255,0.02)_1px,transparent_1px,transparent_24px)] opacity-30" />
      <div className="border-b border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.07),rgba(255,255,255,0.025))] px-4 py-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="text-[11px] uppercase tracking-[0.24em] text-white/35">{t('markets.options.chain.eyebrow')}</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <h2 className="text-xl font-bold tracking-[-0.03em] text-white md:text-2xl">
                {underlying || '--'} {activeExpiry || orderedChainRows[0]?.expiry || '--'}
              </h2>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-white/55">
                {t('markets.options.chain.weighted')}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/10 bg-black/35 px-3 py-2.5">
              <div className="text-[10px] uppercase tracking-[0.18em] text-white/35">{t('markets.options.heroStats.referencePrice')}</div>
              <div className="mt-1 font-mono text-lg font-bold text-accent">{referencePrice == null ? '--' : `$${fmtCompact(referencePrice)}`}</div>
              {nearestRow ? (
                <div className="mt-2 space-y-1.5">
                  <div className="inline-flex rounded-full border border-accent/25 bg-accent/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-accent">
                    {t('markets.options.tableSection.hotZone')}
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/40">
                    {t('markets.options.tableSection.nearestStrike')} {fmtPrice(nearestRow.strike)}
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/32">
                    {t('markets.options.tableSection.referenceGap')} {fmtPercent(nearestReferenceGap, 1)}
                  </div>
                </div>
              ) : null}
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/35 px-3 py-2.5">
              <div className="text-[10px] uppercase tracking-[0.18em] text-white/35">{t('markets.options.filters.call')}</div>
              <div className="mt-1 font-mono text-lg font-bold text-call">{fmtCompact(visibleCallCount)}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/35 px-3 py-2.5">
              <div className="text-[10px] uppercase tracking-[0.18em] text-white/35">{t('markets.options.filters.put')}</div>
              <div className="mt-1 font-mono text-lg font-bold text-error">{fmtCompact(visiblePutCount)}</div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/35 px-3 py-2.5">
              <div className="text-[10px] uppercase tracking-[0.18em] text-white/35">{t('markets.options.filters.rows')}</div>
              <div className="mt-1 font-mono text-lg font-bold text-white">{fmtCompact(chainRows.length)}</div>
            </div>
          </div>
        </div>
      </div>
      <div className="overflow-x-auto bg-[linear-gradient(180deg,rgba(0,0,0,0),rgba(255,255,255,0.015))]">
        <table className="w-full min-w-[1120px] table-fixed border-collapse whitespace-nowrap font-mono">
          <colgroup>
            {mirroredCallColumns.map((column) => (
              <col key={`call-${column.key}`} style={{ width: 'clamp(58px, 4.8vw, 88px)' }} />
            ))}
            <col style={{ width: 'clamp(76px, 5.8vw, 108px)' }} />
            {metricColumns.map((column) => (
              <col key={`put-${column.key}`} style={{ width: 'clamp(58px, 4.8vw, 88px)' }} />
            ))}
          </colgroup>
          <thead className="sticky top-0 z-20 bg-black">
            <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.24em] text-white/35">
                <th colSpan={8} className="bg-call/[0.06] px-2 py-3 text-center text-call">
                  {t('markets.options.filters.call')}
                </th>
                <th className="border-x border-white/10 bg-white/[0.04] px-2 py-3 text-center text-white/65">
                  {t('markets.options.columns.strike')}
                </th>
                <th colSpan={8} className="bg-error/[0.06] px-2 py-3 text-center text-error">
                  {t('markets.options.filters.put')}
                </th>
            </tr>
            <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.2em] text-white/35">
              {mirroredCallColumns.map((column) => (
                <th key={`call-head-${column.key}`} className="px-1.5 py-2.5 text-right xl:px-2">
                  {t(column.labelKey)}
                </th>
              ))}
              <th className="border-x border-white/10 bg-white/[0.04] px-2 py-2.5 text-center">
                {t('markets.options.columns.strike')}
              </th>
              {metricColumns.map((column) => (
                <th key={`put-head-${column.key}`} className="px-1.5 py-2.5 text-right xl:px-2">
                  {t(column.labelKey)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {orderedChainRows.map((row, index) => {
              const isNearest = row.key === nearestRowKey
              const showExpiryLabel = showExpiryGroups && row.expiry !== orderedChainRows[index - 1]?.expiry
              return (
                <Fragment key={row.key}>
                  {showExpiryLabel ? (
                    <tr className="border-y border-white/10 bg-white/[0.03]">
                      <td colSpan={17} className="px-3 py-2.5">
                        <div className="flex items-center justify-between gap-4">
                          <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-white/58">
                            {row.expiry}
                          </div>
                          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/32">
                            {expiryCounts[row.expiry]} {t('markets.options.filters.rows')}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : null}
                  <tr
                    className={`border-b border-white/[0.06] transition-colors hover:bg-white/[0.03] ${
                      row.stale ? 'opacity-45' : ''
                    } ${isNearest ? 'bg-accent/[0.10]' : ''}`}
                  >
                    {mirroredCallColumns.map((column) => (
                      <Fragment key={`call-${row.key}-${column.key}`}>
                        {renderCell(row.call?.[column.key], column.format, column.key === 'bid' || column.key === 'ask' || column.key === 'mark' ? 'text-call' : column.key === 'spreadPct' ? 'text-white/55' : 'text-call/75')}
                      </Fragment>
                    ))}
                    <td
                      className={`border-x px-2.5 py-1.5 text-center font-mono text-[11px] font-bold tracking-[0.06em] text-white tabular-nums xl:text-[12px] ${
                        isNearest ? 'border-accent/40 bg-transparent text-accent' : 'border-white/10 bg-white/[0.03]'
                      }`}
                    >
                      <div>{fmt(row.strike, 0)}</div>
                      {referencePrice != null ? (
                        <div className="mt-1 text-[9px] font-semibold uppercase tracking-[0.16em] text-white/32">
                          {fmtPercent((row.strike - referencePrice) / referencePrice, 1)}
                        </div>
                      ) : null}
                      {isNearest ? (
                        <div className="mt-1 text-[9px] uppercase tracking-[0.18em] text-accent">{t('markets.options.atmTag')}</div>
                      ) : null}
                    </td>
                    {metricColumns.map((column) => (
                      <Fragment key={`put-${row.key}-${column.key}`}>
                        {renderCell(row.put?.[column.key], column.format, column.key === 'bid' || column.key === 'ask' || column.key === 'mark' ? 'text-error' : column.key === 'spreadPct' ? 'text-white/55' : 'text-error/75')}
                      </Fragment>
                    ))}
                  </tr>
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
