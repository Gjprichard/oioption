'use client'

import { useMemo, useState } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import { PageMetaStrip } from '@/components/layout/PageMetaStrip'
import MetricCard from '@/components/ui/MetricCard'
import PlotlyChart from '@/components/charts/PlotlyChart'
import { CHART_COLORS } from '@/components/charts/ChartTheme'
import { useDoomsdaySignals, useDoomsdayHistory, type DoomsdayResult, type DoomsdayHistoryItem } from '@/lib/hooks/useDoomsday'
import { LOCALE_TAGS, useTranslation } from '@/lib/i18n'
import { useMarketFilters } from '@/lib/market-filters'
import {
  Shield,
  TrendingUp,
  TrendingDown,
  Zap,
  BarChart3,
  AlertTriangle,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Activity,
  Globe,
  Database,
  Cpu,
  Bitcoin,
  Clock,
} from 'lucide-react'

function pctF(v: number) {
  return `${(v * 100).toFixed(1)}%`
}

function scoreColor(v: number) {
  if (v >= 0.75) return '#4CAF50'
  if (v >= 0.50) return '#FFC107'
  return '#EF5350'
}

function fmtSgt(utcIso: string, localeTag: string) {
  return new Date(utcIso).toLocaleString(localeTag, {
    timeZone: 'Asia/Singapore',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatDirection(direction: string | null | undefined, pageT: (key: string) => string) {
  if (direction === 'bullish') return pageT('bullish')
  if (direction === 'bearish') return pageT('bearish')
  return pageT('neutral')
}

function fallbackHistoryItem(result?: DoomsdayResult): DoomsdayHistoryItem | null {
  if (!result || result.error) {
    return null
  }

  return {
    id: -1,
    signal_time: new Date().toISOString(),
    underlying: result.underlying,
    allowed: result.allowed,
    confidence: result.confidence,
    direction: result.direction,
    reason: result.reason || result.fat_reason || null,
    s_macro: result.s_macro,
    s_data: result.s_data,
    s_tech: result.s_tech,
    s_crypto: result.s_crypto,
    fts: result.fts,
    skew_score: result.skew_score,
    skew_direction: result.skew_direction,
    funding_score: result.funding_score,
    funding_direction: result.funding_direction,
    option_mode: result.option_mode,
    fat_reason: result.fat_reason,
  }
}

function historyItemToResult(item?: DoomsdayHistoryItem | null): DoomsdayResult | null {
  if (!item) {
    return null
  }

  return {
    underlying: item.underlying,
    allowed: !!item.allowed,
    confidence: item.confidence ?? 0,
    direction: item.direction ?? 'neutral',
    reason: item.reason ?? item.fat_reason ?? '',
    s_macro: item.s_macro ?? 0,
    s_data: item.s_data ?? 0,
    s_tech: item.s_tech ?? 0,
    s_crypto: item.s_crypto ?? 0,
    fts: item.fts ?? null,
    position_multiplier: null,
    option_mode: item.option_mode ?? null,
    otm_band_pct: null,
    hedge_leverage: null,
    skew_score: item.skew_score ?? null,
    skew_direction: item.skew_direction ?? null,
    funding_score: item.funding_score ?? null,
    funding_direction: item.funding_direction ?? null,
    fat_reason: item.fat_reason ?? null,
  }
}

function LayerTrendChart({
  underlying,
  fallback,
  market,
}: {
  underlying: string
  fallback?: DoomsdayHistoryItem | null
  market: 'crypto' | 'us_equity'
}) {
  const { t, locale } = useTranslation()
  const pageT = (key: string, params?: Record<string, string | number>) => t(`signals.doomsdayPage.${key}`, params)
  const { data, isLoading } = useDoomsdayHistory(underlying, 50, market)
  const items: DoomsdayHistoryItem[] = useMemo(
    () => {
      const rows = (data?.data ?? []).slice()
      if (rows.length > 0) {
        return rows.reverse()
      }
      return fallback ? [fallback] : []
    },
    [data, fallback],
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-48 text-gray-500 text-sm">{pageT('loadingHistory')}</div>
    )
  }

  if (!items.length) {
    return (
      <div className="flex items-center justify-center h-48 text-gray-500 text-sm">
        {pageT('noHistoryData')}
      </div>
    )
  }

  const times = items.map((r) => fmtSgt(r.signal_time, LOCALE_TAGS[locale]))
  const traces = [
    { name: pageT('macro'), key: 's_macro' as const, color: CHART_COLORS.series[0] },
    { name: pageT('data'), key: 's_data' as const, color: CHART_COLORS.series[1] },
    { name: pageT('technical'), key: 's_tech' as const, color: CHART_COLORS.series[2] },
    { name: pageT('crypto'), key: 's_crypto' as const, color: CHART_COLORS.series[3] },
    { name: pageT('compositeConfidence'), key: 'confidence' as const, color: '#ffffff' },
  ].map(({ name, key, color }) => ({
    x: times,
    y: items.map((r) => (r[key] != null ? +(r[key]! * 100).toFixed(1) : null)),
    type: 'scatter' as const,
    mode: 'lines+markers' as const,
    name,
    line: { color, width: key === 'confidence' ? 2 : 1.5 },
    marker: { size: 4 },
    connectgaps: false,
  }))

  return (
    <PlotlyChart
      data={traces}
      layout={{
        height: 260,
        margin: { t: 10, b: 60, l: 40, r: 10 },
        yaxis: { range: [0, 100], ticksuffix: '%', gridcolor: '#2a2a2a' },
        xaxis: { tickangle: -30, gridcolor: '#2a2a2a' },
        legend: { orientation: 'h', y: -0.35 },
        paper_bgcolor: 'transparent',
        plot_bgcolor: 'transparent',
        font: { color: '#ccc', size: 11 },
      }}
      config={{ displayModeBar: false }}
    />
  )
}

function SignalRecordTable({
  underlying,
  fallback,
  market,
}: {
  underlying: string
  fallback?: DoomsdayHistoryItem | null
  market: 'crypto' | 'us_equity'
}) {
  const { t, locale } = useTranslation()
  const pageT = (key: string, params?: Record<string, string | number>) => t(`signals.doomsdayPage.${key}`, params)
  const { data, isLoading } = useDoomsdayHistory(underlying, 50, market)
  const items: DoomsdayHistoryItem[] = data?.data?.length ? data.data : fallback ? [fallback] : []

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-24 text-gray-500 text-sm">{pageT('loadingHistory')}</div>
    )
  }

  if (!items.length) {
    return (
      <div className="flex items-center justify-center h-24 text-gray-500 text-sm">{pageT('noRecords')}</div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs text-gray-300 border-collapse">
        <thead>
          <tr className="border-b border-gray-700 text-gray-500">
            <th className="py-2 px-3 text-left whitespace-nowrap">{pageT('timeSgt')}</th>
            <th className="py-2 px-3 text-center">{pageT('state')}</th>
            <th className="py-2 px-3 text-center">{pageT('direction')}</th>
            <th className="py-2 px-3 text-center">{pageT('confidence')}</th>
            <th className="py-2 px-3 text-center">{pageT('macro')}</th>
            <th className="py-2 px-3 text-center">{pageT('data')}</th>
            <th className="py-2 px-3 text-center">{pageT('technical')}</th>
            <th className="py-2 px-3 text-center">{pageT('crypto')}</th>
            <th className="py-2 px-3 text-center">{pageT('fts')}</th>
            <th className="py-2 px-3 text-left">{pageT('reason')}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((row) => (
            <tr key={row.id} className="border-b border-gray-800 hover:bg-gray-800/30">
              <td className="py-1.5 px-3 whitespace-nowrap font-mono">{fmtSgt(row.signal_time, LOCALE_TAGS[locale])}</td>
              <td className="py-1.5 px-3 text-center">
                <span className={`px-1.5 py-0.5 rounded text-xs font-bold ${row.allowed ? 'bg-green-900/60 text-green-400' : 'bg-red-900/60 text-red-400'}`}>
                  {row.allowed ? pageT('pass') : pageT('fail')}
                </span>
              </td>
              <td className="py-1.5 px-3 text-center">{formatDirection(row.direction, pageT)}</td>
              <td className="py-1.5 px-3 text-center" style={{ color: row.confidence != null ? scoreColor(row.confidence) : '#666' }}>
                {row.confidence != null ? pctF(row.confidence) : '—'}
              </td>
              <td className="py-1.5 px-3 text-center" style={{ color: row.s_macro != null ? scoreColor(row.s_macro) : '#666' }}>
                {row.s_macro != null ? pctF(row.s_macro) : '—'}
              </td>
              <td className="py-1.5 px-3 text-center" style={{ color: row.s_data != null ? scoreColor(row.s_data) : '#666' }}>
                {row.s_data != null ? pctF(row.s_data) : '—'}
              </td>
              <td className="py-1.5 px-3 text-center" style={{ color: row.s_tech != null ? scoreColor(row.s_tech) : '#666' }}>
                {row.s_tech != null ? pctF(row.s_tech) : '—'}
              </td>
              <td className="py-1.5 px-3 text-center" style={{ color: row.s_crypto != null ? scoreColor(row.s_crypto) : '#666' }}>
                {row.s_crypto != null ? pctF(row.s_crypto) : '—'}
              </td>
              <td className="py-1.5 px-3 text-center">{row.fts != null ? row.fts.toFixed(2) : '—'}</td>
              <td className="py-1.5 px-3 text-gray-500 max-w-xs truncate">{row.reason ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ScoreBar({ value, label }: { value: number; label: string }) {
  const p = Math.round(value * 100)
  const color = scoreColor(value)
  return (
    <div className="mb-3">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-text-secondary">{label}</span>
        <span className="font-semibold tabular-nums" style={{ color }}>{p}%</span>
      </div>
      <div className="h-1.5 rounded-full bg-[rgba(255,255,255,0.07)] overflow-hidden">
        <div
          className="h-1.5 rounded-full transition-all duration-500"
          style={{ width: `${p}%`, backgroundColor: color }}
        />
      </div>
    </div>
  )
}

interface LayerCardProps {
  index: number
  name: string
  nameEn: string
  weight: string
  score: number
  icon: React.ReactNode
  children?: React.ReactNode
}

function LayerCard({ index, name, nameEn, weight, score, icon, children }: LayerCardProps) {
  const { t } = useTranslation()
  const pageT = (key: string, params?: Record<string, string | number>) => t(`signals.doomsdayPage.${key}`, params)
  const [open, setOpen] = useState(false)
  const color = scoreColor(score)
  const p = Math.round(score * 100)
  const tier = score >= 0.75 ? 'pass' : score >= 0.50 ? 'warn' : 'fail'
  const tierLabel = tier === 'pass' ? pageT('tierPass') : tier === 'warn' ? pageT('tierWarn') : pageT('tierFail')
  const tierStyle =
    tier === 'pass' ? 'bg-[rgba(76,175,80,0.12)] text-call border border-call/20' :
    tier === 'warn' ? 'bg-[rgba(255,193,7,0.12)] text-warning border border-warning/20' :
    'bg-[rgba(239,83,80,0.12)] text-put border border-put/20'

  return (
    <div className="professional-card p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-[rgba(255,255,255,0.05)] text-accent">
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-muted font-mono">L{index}</span>
            <span className="text-sm font-semibold text-white">{name}</span>
            <span className="text-xs text-text-muted hidden sm:inline">{nameEn}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs px-2 py-0.5 rounded font-mono font-bold ${tierStyle}`}>{tierLabel}</span>
          <span className="text-lg font-bold tabular-nums" style={{ color }}>{p}%</span>
          <span className="text-xs text-text-muted">w={weight}</span>
        </div>
      </div>

      <div className="h-2 rounded-full bg-[rgba(255,255,255,0.07)] overflow-hidden mb-3">
        <div
          className="h-2 rounded-full transition-all duration-700"
          style={{ width: `${p}%`, backgroundColor: color }}
        />
      </div>

      {children && (
        <>
          <button
            onClick={() => setOpen(!open)}
            className="flex items-center gap-1 text-xs text-text-muted hover:text-white transition-colors"
          >
            {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            {open ? pageT('collapseDetails') : pageT('expandDetails')}
          </button>
          {open && <div className="mt-3 pt-3 border-t border-[rgba(255,255,255,0.06)]">{children}</div>}
        </>
      )}
    </div>
  )
}

function DirectionBadge({ direction }: { direction: string }) {
  const { t } = useTranslation()
  const pageT = (key: string, params?: Record<string, string | number>) => t(`signals.doomsdayPage.${key}`, params)
  if (direction === 'bullish') {
    return <span className="text-xs px-2 py-0.5 rounded bg-[rgba(76,175,80,0.15)] text-call border border-call/20">▲ {pageT('bullish')}</span>
  }
  if (direction === 'bearish') {
    return <span className="text-xs px-2 py-0.5 rounded bg-[rgba(239,83,80,0.15)] text-put border border-put/20">▼ {pageT('bearish')}</span>
  }
  return <span className="text-xs px-2 py-0.5 rounded bg-[rgba(158,158,158,0.12)] text-text-muted border border-[rgba(255,255,255,0.08)]">— {pageT('neutral')}</span>
}

function FtsTier({ fts }: { fts: number | null }) {
  const { t } = useTranslation()
  const pageT = (key: string, params?: Record<string, string | number>) => t(`signals.doomsdayPage.${key}`, params)
  if (fts === null) return <span className="text-text-muted">—</span>
  if (fts >= 0.85) return <span className="font-bold text-call">{pageT('ftsTier5x')}</span>
  if (fts >= 0.70) return <span className="font-bold text-call">{pageT('ftsTier3x')}</span>
  if (fts >= 0.50) return <span className="font-bold text-warning">{pageT('ftsTier2x')}</span>
  return <span className="text-text-muted">{pageT('ftsTier1x')}</span>
}

function GateBanner({ allowed, confidence }: { allowed: boolean; confidence: number }) {
  const { t } = useTranslation()
  const pageT = (key: string, params?: Record<string, string | number>) => t(`signals.doomsdayPage.${key}`, params)
  return (
    <div className={`flex items-center gap-3 px-4 py-3 rounded-lg border ${
      allowed
        ? 'bg-[rgba(76,175,80,0.08)] border-call/25 text-call'
        : 'bg-[rgba(239,83,80,0.08)] border-put/25 text-put'
    }`}>
      <Shield size={16} />
      <div className="flex-1">
        <span className="text-sm font-semibold">
          {allowed ? pageT('gatePassTitle') : pageT('gateFailTitle')}
        </span>
        <span className="text-xs ml-2 opacity-70">{pageT('gateConfidence', { confidence: pctF(confidence) })}</span>
      </div>
    </div>
  )
}

function DoomsdayPanel({ result }: { result: DoomsdayResult }) {
  const { t } = useTranslation()
  const pageT = (key: string, params?: Record<string, string | number>) => t(`signals.doomsdayPage.${key}`, params)
  const borderColor = result.allowed ? 'border-call/20' : 'border-[rgba(255,255,255,0.06)]'

  return (
    <div className={`professional-card p-5 border ${borderColor} space-y-4`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl font-bold text-white tracking-tight">{result.underlying}</span>
          <DirectionBadge direction={result.direction} />
        </div>
        <div className="text-right">
          <div className={`text-3xl font-bold tabular-nums ${result.allowed ? 'text-call' : 'text-text-muted'}`}>
            {pctF(result.confidence)}
          </div>
          <div className="text-xs text-text-muted">{pageT('compositeConfidence')}</div>
        </div>
      </div>

      <GateBanner allowed={result.allowed} confidence={result.confidence} />

      <div>
        <div className="text-xs text-text-muted font-semibold uppercase tracking-wider mb-3">
          {pageT('fourLayerGate')}
        </div>
        <div className="space-y-2">
          <LayerCard
            index={1}
            name={pageT('macroLayer')}
            nameEn="Macro"
            weight="0.20"
            score={result.s_macro}
            icon={<Globe size={14} />}
          >
            <div className="text-xs text-text-muted space-y-1">
              <p>{pageT('macroDescription')}</p>
              <p className="text-white/60">
                {pageT('contributionText', { score: pctF(result.s_macro), weight: '0.20', value: pctF(result.s_macro * 0.20) })}
              </p>
            </div>
          </LayerCard>

          <LayerCard
            index={2}
            name={pageT('dataLayer')}
            nameEn="Data"
            weight="0.35"
            score={result.s_data}
            icon={<Database size={14} />}
          >
            <div className="text-xs text-text-muted space-y-1">
              <p>{pageT('dataDescription')}</p>
              <p className="text-white/60">
                {pageT('contributionText', { score: pctF(result.s_data), weight: '0.35', value: pctF(result.s_data * 0.35) })}
              </p>
            </div>
          </LayerCard>

          <LayerCard
            index={3}
            name={pageT('technicalLayer')}
            nameEn="Technical"
            weight="0.28"
            score={result.s_tech}
            icon={<Cpu size={14} />}
          >
            <div className="text-xs text-text-muted space-y-1">
              <p>{pageT('technicalDescription')}</p>
              <p className="text-white/60">
                {pageT('contributionText', { score: pctF(result.s_tech), weight: '0.28', value: pctF(result.s_tech * 0.28) })}
              </p>
            </div>
          </LayerCard>

          <LayerCard
            index={4}
            name={pageT('cryptoLayer')}
            nameEn="Crypto Native"
            weight="0.17"
            score={result.s_crypto}
            icon={<Bitcoin size={14} />}
          >
            <div className="text-xs text-text-muted space-y-1">
              <p>{pageT('cryptoDescription')}</p>
              <p className="text-white/60">
                {pageT('contributionText', { score: pctF(result.s_crypto), weight: '0.17', value: pctF(result.s_crypto * 0.17) })}
              </p>
            </div>
          </LayerCard>
        </div>
      </div>

      {result.fts !== null && (
        <div className="border-t border-[rgba(255,255,255,0.06)] pt-4">
          <div className="text-xs text-text-muted font-semibold uppercase tracking-wider mb-3">
            {pageT('fatTailTitle')}
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs mb-4">
            <div className="text-text-muted">{pageT('ftsScore')}</div>
            <div className="font-semibold text-white tabular-nums">{pctF(result.fts)}</div>
            <div className="text-text-muted">{pageT('positionTier')}</div>
            <div><FtsTier fts={result.fts} /></div>
            <div className="text-text-muted">{pageT('optionMode')}</div>
            <div className="text-white uppercase font-mono">{result.option_mode ?? '—'}</div>
            <div className="text-text-muted">{pageT('hedgeLeverage')}</div>
            <div className="text-white">{result.hedge_leverage != null ? `${result.hedge_leverage}x` : '—'}</div>
            <div className="text-text-muted">{pageT('otmBand')}</div>
            <div className="text-white">{result.otm_band_pct != null ? `${(result.otm_band_pct * 100).toFixed(1)}%` : '—'}</div>
            <div className="text-text-muted">{pageT('positionMultiplier')}</div>
            <div className="text-white">{result.position_multiplier != null ? `${result.position_multiplier}x` : '—'}</div>
          </div>
          <ScoreBar value={result.skew_score ?? 0} label={`${pageT('ivSkew')} (${result.skew_direction ?? '—'})`} />
          <ScoreBar value={result.funding_score ?? 0} label={`${pageT('fundingRate')} (${result.funding_direction ?? '—'})`} />
          {result.fat_reason && (
            <p className="text-xs text-text-muted mt-2 leading-relaxed">{result.fat_reason}</p>
          )}
        </div>
      )}

      {result.error && (
        <div className="flex items-center gap-2 text-xs text-put bg-[rgba(239,83,80,0.08)] px-3 py-2 rounded border border-put/20">
          <AlertTriangle size={12} />
          {result.error}
        </div>
      )}
    </div>
  )
}

export default function DoomsdaySignalPage() {
  const { t } = useTranslation()
  const { market } = useMarketFilters()
  const pageT = (key: string, params?: Record<string, string | number>) => t(`signals.doomsdayPage.${key}`, params)
  const { data: result, isLoading, refetch, isFetching } = useDoomsdaySignals('BTC,ETH', true, market)
  const btcHistoryPreview = useDoomsdayHistory('BTC', 1, market)
  const ethHistoryPreview = useDoomsdayHistory('ETH', 1, market)
  const realtimeItems: DoomsdayResult[] = result?.data || []
  const fallbackHistoryByUnderlying = useMemo(
    () => ({
      BTC: btcHistoryPreview.data?.data?.[0] ?? null,
      ETH: ethHistoryPreview.data?.data?.[0] ?? null,
    }),
    [btcHistoryPreview.data, ethHistoryPreview.data],
  )
  const items: DoomsdayResult[] = useMemo(() => {
    const realtimeByUnderlying = new Map(
      realtimeItems.map((row) => [row.underlying.toUpperCase(), row] as const),
    )
    return (['BTC', 'ETH'] as const)
      .map((symbol) => realtimeByUnderlying.get(symbol) ?? historyItemToResult(fallbackHistoryByUnderlying[symbol]))
      .filter((row): row is DoomsdayResult => row !== null)
  }, [fallbackHistoryByUnderlying, realtimeItems])
  const [activeUnderlying, setActiveUnderlying] = useState<'BTC' | 'ETH'>('BTC')
  const activeRealtimeResult = items.find((row) => row.underlying === activeUnderlying)
  const activeFallbackHistory = useMemo(
    () => fallbackHistoryByUnderlying[activeUnderlying] ?? fallbackHistoryItem(activeRealtimeResult),
    [activeRealtimeResult, activeUnderlying, fallbackHistoryByUnderlying],
  )

  const allowedCount = items.filter((row) => row.allowed).length
  const avgConfidence = items.length
    ? items.reduce((sum, row) => sum + row.confidence, 0) / items.length
    : 0
  const avgFts = useMemo(() => {
    const withFts = items.filter((row) => row.fts !== null)
    if (!withFts.length) return null
    return withFts.reduce((sum, row) => sum + (row.fts ?? 0), 0) / withFts.length
  }, [items])

  const radarChart = useMemo(() => {
    if (!items.length) return []
    const categories = [
      pageT('radarMacro'),
      pageT('radarData'),
      pageT('radarTechnical'),
      pageT('radarCrypto'),
      pageT('radarSkew'),
      pageT('radarFunding'),
      pageT('radarMacro'),
    ]
    return items.map((row, index) => ({
      type: 'scatterpolar' as const,
      name: row.underlying,
      r: [row.s_macro, row.s_data, row.s_tech, row.s_crypto, row.skew_score ?? 0, row.funding_score ?? 0, row.s_macro],
      theta: categories,
      fill: 'toself',
      opacity: 0.55,
      line: { color: index === 0 ? CHART_COLORS.call : CHART_COLORS.info, width: 2 },
      fillcolor: index === 0 ? 'rgba(76,175,80,0.15)' : 'rgba(33,150,243,0.15)',
    }))
  }, [items, pageT])

  const layerBar = useMemo(() => {
    if (!items.length) return []
    const layers = [
      { key: 's_macro', label: pageT('layerMacroShort'), weight: 0.20, color: CHART_COLORS.warning },
      { key: 's_data', label: pageT('layerDataShort'), weight: 0.35, color: CHART_COLORS.info },
      { key: 's_tech', label: pageT('layerTechnicalShort'), weight: 0.28, color: CHART_COLORS.bullish },
      { key: 's_crypto', label: pageT('layerCryptoShort'), weight: 0.17, color: CHART_COLORS.accent },
    ]
    return layers.map((layer) => ({
      type: 'bar' as const,
      name: layer.label,
      x: items.map((row) => row.underlying),
      y: items.map((row) => (row[layer.key as keyof DoomsdayResult] as number) * layer.weight),
      marker: { color: layer.color },
      hovertemplate: `<b>%{x}</b><br>${layer.label}: %{y:.3f}<extra></extra>`,
    }))
  }, [items, pageT])

  const confidenceBar = useMemo(() => {
    if (!items.length) return []
    return [
      {
        type: 'bar' as const,
        name: pageT('compositeConfidence'),
        x: items.map((row) => row.underlying),
        y: items.map((row) => row.confidence),
        marker: { color: items.map((row) => row.allowed ? CHART_COLORS.call : CHART_COLORS.put) },
        hovertemplate: `<b>%{x}</b><br>${pageT('confidence')}: %{y:.2%}<extra></extra>`,
      },
      {
        type: 'scatter' as const,
        name: '75%',
        x: items.map((row) => row.underlying),
        y: items.map(() => 0.75),
        mode: 'lines',
        line: { color: CHART_COLORS.warning, dash: 'dash', width: 1.5 },
        hoverinfo: 'skip' as const,
      },
    ]
  }, [items, pageT])

  return (
    <AppLayout>
      <TopBar title={pageT('title')} subtitle={pageT('subtitle')} />
      <div className="p-6 space-y-6">
        <MarketScopeBar />
        <PageMetaStrip tag={pageT('tag')} />

        <div className="flex items-center justify-between">
          <div className="text-xs text-text-muted">
            {pageT('topNote')}
          </div>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded border border-[rgba(255,255,255,0.1)] text-text-secondary hover:text-white hover:border-accent/40 transition-all disabled:opacity-40"
          >
            <RefreshCw size={12} className={isFetching ? 'animate-spin' : ''} />
            {t('common.refresh')}
          </button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard
            label={pageT('metricsEvaluatedAssets')}
            value={items.length}
            icon={<BarChart3 size={18} />}
          />
          <MetricCard
            label={pageT('metricsGatesPassed')}
            value={`${allowedCount} / ${items.length}`}
            icon={<Shield size={18} />}
            deltaType={allowedCount > 0 ? 'positive' : 'neutral'}
          />
          <MetricCard
            label={pageT('metricsAvgConfidence')}
            value={items.length ? pctF(avgConfidence) : '—'}
            icon={avgConfidence >= 0.75 ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
            deltaType={avgConfidence >= 0.75 ? 'positive' : avgConfidence >= 0.5 ? 'neutral' : 'negative'}
            delta={avgConfidence >= 0.75 ? pageT('aboveThreshold') : pageT('belowThreshold')}
          />
          <MetricCard
            label={pageT('metricsAvgFts')}
            value={avgFts !== null ? pctF(avgFts) : '—'}
            icon={<Zap size={18} />}
            deltaType={avgFts !== null && avgFts >= 0.5 ? 'positive' : 'neutral'}
          />
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-2 border-primary border-t-accent rounded-full animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="professional-card p-10 text-center text-text-muted">
            <AlertTriangle size={32} className="mx-auto mb-3 opacity-40" />
            <p>{t('common.noData')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            {items.map((row) => (
              <DoomsdayPanel key={row.underlying} result={row} />
            ))}
          </div>
        )}

        {items.length > 0 && (
          <div className="space-y-4">
            <div className="text-xs text-text-muted font-semibold uppercase tracking-wider flex items-center gap-2">
              <Activity size={12} />
              {pageT('visualAnalysis')}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="professional-card p-4">
                <h3 className="text-sm font-semibold text-white mb-1">{pageT('radarTitle')}</h3>
                <p className="text-xs text-text-muted mb-3">{pageT('radarSubtitle')}</p>
                <PlotlyChart
                  data={radarChart}
                  layout={{
                    height: 280,
                    polar: {
                      radialaxis: { visible: true, range: [0, 1], tickfont: { size: 8 }, gridcolor: 'rgba(255,255,255,0.08)' },
                      angularaxis: { tickfont: { size: 9 } },
                      bgcolor: 'rgba(0,0,0,0)',
                    },
                    showlegend: true,
                    legend: { font: { size: 10 }, x: 0, y: -0.1, orientation: 'h' },
                  }}
                />
              </div>

              <div className="professional-card p-4">
                <h3 className="text-sm font-semibold text-white mb-1">{pageT('layerContributionTitle')}</h3>
                <p className="text-xs text-text-muted mb-3">{pageT('layerContributionSubtitle')}</p>
                <PlotlyChart
                  data={layerBar}
                  layout={{
                    height: 280,
                    barmode: 'stack',
                    yaxis: { range: [0, 1], tickformat: '.0%', title: { text: pageT('weightedContributionAxis') }, tickfont: { size: 9 } },
                    showlegend: true,
                    legend: { font: { size: 9 }, x: 0, y: -0.15, orientation: 'h' },
                  }}
                />
              </div>

              <div className="professional-card p-4">
                <h3 className="text-sm font-semibold text-white mb-1">{pageT('confidenceVsThresholdTitle')}</h3>
                <p className="text-xs text-text-muted mb-3">{pageT('confidenceVsThresholdSubtitle')}</p>
                <PlotlyChart
                  data={confidenceBar}
                  layout={{
                    height: 280,
                    yaxis: { range: [0, 1], tickformat: '.0%', title: { text: pageT('confidenceAxis') }, tickfont: { size: 9 } },
                    barmode: 'group',
                    showlegend: true,
                    legend: { font: { size: 10 }, x: 0, y: -0.15, orientation: 'h' },
                  }}
                />
              </div>
            </div>
          </div>
        )}

        <div className={market === 'crypto' ? 'professional-card p-4' : 'hidden'}>
          <div className="flex items-center justify-between mb-4">
            <div className="text-xs text-text-muted font-semibold uppercase tracking-wider flex items-center gap-2">
              <Clock size={12} />
              {pageT('historyTitle')}
            </div>
            <div className="flex gap-1">
              {(['BTC', 'ETH'] as const).map((symbol) => (
                <button
                  key={symbol}
                  onClick={() => setActiveUnderlying(symbol)}
                  className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
                    activeUnderlying === symbol
                      ? 'bg-accent text-white'
                      : 'bg-[rgba(255,255,255,0.05)] text-text-muted hover:text-text-primary'
                  }`}
                >
                  {symbol}
                </button>
              ))}
            </div>
          </div>
          <LayerTrendChart underlying={activeUnderlying} fallback={activeFallbackHistory} market={market} />
          <div className="mt-4">
            <SignalRecordTable underlying={activeUnderlying} fallback={activeFallbackHistory} market={market} />
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
