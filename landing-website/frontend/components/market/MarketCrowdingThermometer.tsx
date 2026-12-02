'use client'

import { useMemo } from 'react'
import { useI18n } from '@/lib/i18n'
import type { AggregatedOptionQuote, OptionsSummaryResponse } from '@/lib/types/market'

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function sum(values: Array<number | null | undefined>) {
  return values.reduce<number>((total, value) => total + (value ?? 0), 0)
}

function formatPercent(value: number) {
  return `${value.toFixed(1)}%`
}

function normalizedSpreadPct(value: number | null | undefined) {
  if (value == null) return null
  return Math.abs(value) <= 3 ? value * 100 : value
}

export default function MarketCrowdingThermometer({
  rows,
  summary,
  activeExpiry,
  underlying,
  referencePrice,
}: {
  rows: AggregatedOptionQuote[]
  summary: OptionsSummaryResponse | null
  activeExpiry: string | null
  underlying: string
  referencePrice?: number | null
}) {
  const { t } = useI18n()
  const hasRows = rows.length > 0
  const model = useMemo(() => {
    const liveRows = rows.filter((row) => !row.stale && row.sourceCount > 0)
    const usableRows = liveRows.length > 0 ? liveRows : rows
    const totalOpenInterest = sum(usableRows.map((row) => row.openInterest))
    const totalVolume = sum(usableRows.map((row) => row.volume24h))
    const callOpenInterest = sum(usableRows.filter((row) => row.type === 'C').map((row) => row.openInterest))
    const putOpenInterest = sum(usableRows.filter((row) => row.type === 'P').map((row) => row.openInterest))
    const referenceUnderlyingPrice = summary?.referenceUnderlyingPrice ?? referencePrice ?? null
    const atmRows =
      referenceUnderlyingPrice != null
        ? usableRows.filter((row) => Math.abs(row.strike - referenceUnderlyingPrice) / referenceUnderlyingPrice <= 0.025)
        : usableRows.slice(0, Math.min(16, usableRows.length))
    const atmOpenInterest = sum(atmRows.map((row) => row.openInterest))
    const spreadValues = usableRows
      .map((row) => normalizedSpreadPct(row.spreadPct))
      .filter((value): value is number => value != null)
    const avgSpread = spreadValues.length
      ? spreadValues.reduce((total, value) => total + value, 0) / spreadValues.length
      : null
    const staleShare = rows.length ? rows.filter((row) => row.stale).length / rows.length : 0
    const sourceScore = clamp((summary?.sourcesOnline ?? (usableRows.some((row) => row.sourceCount > 0) ? 1 : 0)) / 3, 0, 1)
    const atmConcentration = totalOpenInterest > 0 ? atmOpenInterest / totalOpenInterest : 0
    const turnover = totalOpenInterest > 0 ? totalVolume / totalOpenInterest : 0
    const callPutSkew = totalOpenInterest > 0 ? (callOpenInterest - putOpenInterest) / totalOpenInterest : 0
    const spreadQuality = avgSpread == null ? 0.5 : clamp(1 - avgSpread / 12, 0, 1)
    const liveQuality = clamp((1 - staleShare) * 0.7 + sourceScore * 0.3, 0, 1)
    const score = Math.round(
      clamp(
        atmConcentration * 42 +
          clamp(turnover * 75, 0, 24) +
          Math.abs(callPutSkew) * 18 +
          spreadQuality * 8 +
          liveQuality * 8,
        0,
        100
      )
    )
    const regime = score >= 78 ? 'overheated' : score >= 60 ? 'crowded' : score >= 35 ? 'balanced' : 'cold'
    const direction =
      Math.abs(callPutSkew) < 0.12 ? 'twoSided' : callPutSkew > 0 ? 'callHeavy' : 'putHeavy'

    return {
      score,
      regime,
      direction,
      atmConcentration,
      turnover,
      callPutSkew,
      liveQuality,
    }
  }, [rows, summary, referencePrice])

  return (
    <section className="relative overflow-hidden rounded-[30px] border border-white/10 bg-[#040706] px-5 py-5 shadow-[0_24px_80px_rgba(0,0,0,0.38)] md:px-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_0,rgba(46,204,113,0.14),transparent_34%),radial-gradient(circle_at_84%_20%,rgba(255,184,0,0.12),transparent_30%)]" />
      <div className="relative grid gap-5 xl:grid-cols-[minmax(0,0.92fr)_minmax(360px,0.58fr)] xl:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-white/38">
              {t('markets.options.crowding.eyebrow')}
            </p>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/42">
              {underlying} {activeExpiry ?? '--'}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <h2 className="text-2xl font-bold tracking-[-0.03em] text-white md:text-3xl">
              {t('markets.options.crowding.title')}
            </h2>
            <div className="rounded-full border border-white/10 bg-black/35 px-3 py-1 text-xs font-semibold text-white/65">
              {hasRows ? t(`markets.options.crowding.regimes.${model.regime}`) : t('markets.options.crowding.noData')}
            </div>
          </div>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-white/55">
            {t('markets.options.crowding.subtitle')}
          </p>
        </div>

        <div className="rounded-[24px] border border-white/10 bg-black/35 p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="text-[10px] uppercase tracking-[0.2em] text-white/35">
                {t('markets.options.crowding.scoreLabel')}
              </div>
              <div className="mt-1 font-mono text-4xl font-bold text-white tabular-nums">{hasRows ? model.score : '--'}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-[0.2em] text-white/35">
                {t('markets.options.crowding.directionLabel')}
              </div>
              <div className="mt-2 text-sm font-semibold text-accent">
                {hasRows ? t(`markets.options.crowding.directions.${model.direction}`) : t('markets.options.crowding.noData')}
              </div>
            </div>
          </div>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,#2DD4BF_0%,#22C55E_35%,#FACC15_66%,#EF4444_100%)] transition-[width]"
              style={{ width: hasRows ? `${model.score}%` : '0%' }}
            />
          </div>
          <div className="mt-2 flex justify-between font-mono text-[9px] uppercase tracking-[0.18em] text-white/28">
            <span>0</span>
            <span>35</span>
            <span>60</span>
            <span>78</span>
            <span>100</span>
          </div>
        </div>
      </div>

      <div className="relative mt-5 grid gap-3 md:grid-cols-4">
        {[
          ['atmConcentration', hasRows ? formatPercent(model.atmConcentration * 100) : '--'],
          ['turnover', hasRows ? formatPercent(model.turnover * 100) : '--'],
          ['callPutSkew', hasRows ? formatPercent(model.callPutSkew * 100) : '--'],
          ['liveQuality', hasRows ? formatPercent(model.liveQuality * 100) : '--'],
        ].map(([key, value]) => (
          <div key={key} className="rounded-2xl border border-white/10 bg-black/35 px-4 py-3">
            <div className="text-[10px] uppercase tracking-[0.18em] text-white/35">
              {t(`markets.options.crowding.metrics.${key}`)}
            </div>
            <div className="mt-2 font-mono text-lg font-bold text-white tabular-nums">{value}</div>
          </div>
        ))}
      </div>
    </section>
  )
}
