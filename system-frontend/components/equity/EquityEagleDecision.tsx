'use client'

import { useMemo } from 'react'
import { Activity, AlertTriangle, Brain, Database, ShieldAlert, Target } from 'lucide-react'
import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import { PageMetaStrip, PageSectionHeader } from '@/components/layout/PageMetaStrip'
import PlotlyChart from '@/components/charts/PlotlyChart'
import { CHART_COLORS } from '@/components/charts/ChartTheme'
import MetricCard from '@/components/ui/MetricCard'
import { EmptyState, LoadingState } from '@/components/ui/LoadingEmpty'
import { useTranslation } from '@/lib/i18n'
import { useMarketFilters } from '@/lib/market-filters'
import { useEagleDecisionFusion } from '@/lib/hooks/useEagleDecision'
import { useEquityMonitoring } from '@/lib/market-data-api'
import type { EagleDecisionRecord } from '@/lib/types'
import { formatAge, formatNumber, formatPercent, formatTimestamp } from './format'

type Mode = 'fusion' | 'signals' | 'support'

const FACTORS: Array<{ key: keyof EagleDecisionRecord; availability: string; label: string }> = [
  { key: 'net_pos_factor', availability: 'net_position', label: 'Net position' },
  { key: 'pcr_oi', availability: 'put_call_open_interest', label: 'Put/Call OI' },
  { key: 'reflexivity_factor', availability: 'reflexivity', label: 'Reflexivity' },
  { key: 'magnetic_strength', availability: 'reflexivity', label: 'Magnetic strikes' },
  { key: 'anomaly_factor', availability: 'anomaly', label: 'Historical anomaly' },
]

export default function EquityEagleDecision({ mode }: { mode: Mode }) {
  const { t } = useTranslation()
  const { underlying } = useMarketFilters()
  const fusion = useEagleDecisionFusion(100, 'us_equity')
  const monitoring = useEquityMonitoring(true)
  const records = useMemo(
    () => (fusion.data?.data ?? []).filter((row) => !underlying || row.symbol.toUpperCase() === underlying.toUpperCase()),
    [fusion.data?.data, underlying],
  )
  const latest = records[0]
  const symbolIncidents = monitoring.data?.incidents.filter((item) => item.underlying === underlying) ?? []
  const titles = {
    fusion: [t('usEquity.eagleFusionTitle'), t('usEquity.eagleFusionSubtitle')],
    signals: [t('usEquity.eagleSignalsTitle'), t('usEquity.eagleSignalsSubtitle')],
    support: [t('usEquity.eagleSupportTitle'), t('usEquity.eagleSupportSubtitle')],
  }
  const trend = useMemo(() => {
    const sorted = records.slice().sort((left, right) => (left.analysis_time ?? '').localeCompare(right.analysis_time ?? ''))
    return [
      { type: 'scatter', mode: 'lines+markers', name: t('eagleDecision.fusionScore'), x: sorted.map((row) => row.analysis_time), y: sorted.map((row) => row.fusion_score), line: { color: CHART_COLORS.primary, width: 2 } },
      { type: 'scatter', mode: 'lines+markers', name: t('eagleDecision.confidence'), x: sorted.map((row) => row.analysis_time), y: sorted.map((row) => row.confidence_level), yaxis: 'y2', line: { color: CHART_COLORS.warning, width: 2, dash: 'dot' } },
    ]
  }, [records, t])
  const factorBars = latest ? [{
    type: 'bar',
    x: FACTORS.filter((factor) => latest.factor_availability?.[factor.availability]).map((factor) => factor.label),
    y: FACTORS.filter((factor) => latest.factor_availability?.[factor.availability]).map((factor) => Number(latest[factor.key])),
    marker: { color: CHART_COLORS.series },
  }] : []
  const oiBars = latest ? [{
    type: 'bar',
    x: ['Call OI', 'Put OI', 'Session volume'],
    y: [latest.call_oi, latest.put_oi, latest.total_volume],
    marker: { color: [CHART_COLORS.call, CHART_COLORS.put, CHART_COLORS.primary] },
  }] : []

  return (
    <AppLayout>
      <TopBar title={titles[mode][0]} subtitle={titles[mode][1]} />
      <div className="space-y-5 p-4 md:p-6 animate-fade-in">
        <PageMetaStrip tag="Eagle Decision · US Equity" />
        <MarketScopeBar capability="research" />
        <PageSectionHeader title={`${titles[mode][0]} · ${underlying || '-'}`} />

        {fusion.isLoading ? <LoadingState /> : fusion.isError || fusion.data?.read_status !== 'ok' ? (
          <EmptyState title={t('usEquity.eagleUnavailable')} message={fusion.error instanceof Error ? fusion.error.message : fusion.data?.error_code ?? undefined} />
        ) : records.length === 0 ? <EmptyState title={t('usEquity.eagleNoRecords')} /> : (
          <>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
              <MetricCard label={t('usEquity.eagleRecords')} value={records.length} icon={<Database size={18} />} />
              <MetricCard label={t('eagleDecision.fusionScore')} value={formatNumber(latest?.fusion_score)} icon={<Brain size={18} />} />
              <MetricCard label={t('eagleDecision.confidence')} value={formatPercent(latest?.confidence_level)} icon={<Target size={18} />} />
              <MetricCard label={t('usEquity.snapshotState')} value={latest?.stale ? t('usEquity.stale') : t('usEquity.current')} icon={<ShieldAlert size={18} />} />
              <MetricCard label={t('usEquity.incidents')} value={symbolIncidents.length} icon={<AlertTriangle size={18} />} />
              <MetricCard label={t('usEquity.modelVersion')} value={latest?.model_version?.split('.').at(-1) || '-'} icon={<Activity size={18} />} />
            </div>

            {latest?.stale ? (
              <div className="border border-warning/40 bg-warning/10 px-4 py-3 text-sm font-semibold text-warning">
                {t('usEquity.eagleStaleBlocked')}
              </div>
            ) : null}

            <section className="border border-border-primary bg-bg-secondary/45 px-4 py-3 text-xs text-text-muted">
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                <span>{t('usEquity.source')}: <strong className="text-text-primary">{latest?.source_name || '-'}</strong></span>
                <span>{t('usEquity.referenceSnapshot')}: <strong className="text-text-primary">{formatTimestamp(latest?.source_snapshot_at)}</strong></span>
                <span>Snapshot ID: <strong className="font-mono text-text-primary">{latest?.source_snapshot_id ?? '-'}</strong></span>
                <span>{t('usEquity.modelVersion')}: <strong className="font-mono text-text-primary">{latest?.model_version || '-'}</strong></span>
                <span>{t('eagleDecision.analysisTime')}: <strong className="text-text-primary">{formatTimestamp(latest?.analysis_time)}</strong></span>
              </div>
            </section>

            {mode === 'fusion' ? <FusionEvidence latest={latest} factorBars={factorBars} t={t} /> : null}
            {mode === 'signals' ? <SignalEvidence records={records} trend={trend} t={t} /> : null}
            {mode === 'support' ? <SupportEvidence latest={latest} oiBars={oiBars} incidents={symbolIncidents} t={t} /> : null}
          </>
        )}
      </div>
    </AppLayout>
  )
}

function FusionEvidence({ latest, factorBars, t }: { latest: EagleDecisionRecord; factorBars: any[]; t: (key: string) => string }) {
  return <div className="grid gap-4 xl:grid-cols-[1.1fr_1fr]">
    <Chart title={t('usEquity.availableFactors')} data={factorBars} layout={{ yaxis: { range: [0, 1] } }} />
    <section className="professional-card p-4">
      <h2 className="mb-3 text-sm font-semibold text-white">{t('usEquity.factorAvailability')}</h2>
      <div className="space-y-2 text-sm">{FACTORS.map((factor) => {
        const available = latest.factor_availability?.[factor.availability] === true
        const value = latest[factor.key]
        return <div key={String(factor.key)} className="flex items-center justify-between gap-3 border-b border-border-secondary py-2">
          <span className="text-text-secondary">{factor.label}</span>
          <span className={available ? 'font-semibold text-text-primary' : 'font-semibold text-warning'}>{available && typeof value === 'number' ? formatNumber(value) : t('usEquity.unavailable')}</span>
        </div>
      })}</div>
    </section>
  </div>
}

function SignalEvidence({ records, trend, t }: { records: EagleDecisionRecord[]; trend: any[]; t: (key: string) => string }) {
  return <div className="space-y-4">
    <Chart title={t('usEquity.eagleDecisionTrend')} data={trend} layout={{ yaxis: { title: { text: t('eagleDecision.fusionScore') }, range: [0, 1] }, yaxis2: { title: { text: t('eagleDecision.confidence') }, overlaying: 'y', side: 'right', range: [0, 1] } }} />
    <section className="professional-card overflow-x-auto p-4"><table className="w-full min-w-[820px] text-xs"><thead><tr className="border-b border-border-primary text-left text-text-muted">
      <th className="px-2 py-2">{t('eagleDecision.analysisTime')}</th><th className="px-2 py-2">{t('eagleDecision.investmentSignal')}</th><th className="px-2 py-2">{t('eagleDecision.fusionScore')}</th><th className="px-2 py-2">{t('eagleDecision.confidence')}</th><th className="px-2 py-2">{t('eagleDecision.riskLevel')}</th><th className="px-2 py-2">{t('usEquity.snapshotState')}</th>
    </tr></thead><tbody>{records.map((row, index) => <tr key={`${row.analysis_time}-${index}`} className="border-b border-border-secondary">
      <td className="px-2 py-2">{formatTimestamp(row.analysis_time)}</td><td className="px-2 py-2 font-semibold text-white">{row.investment_signal}</td><td className="px-2 py-2">{formatNumber(row.fusion_score)}</td><td className="px-2 py-2">{formatPercent(row.confidence_level)}</td><td className="px-2 py-2">{row.risk_level || '-'}</td><td className={`px-2 py-2 font-semibold ${row.stale ? 'text-warning' : 'text-success'}`}>{row.stale ? t('usEquity.stale') : t('usEquity.current')}</td>
    </tr>)}</tbody></table></section>
  </div>
}

function SupportEvidence({ latest, oiBars, incidents, t }: { latest: EagleDecisionRecord; oiBars: any[]; incidents: Array<{ incident_id: string; severity: string; reason_code: string; age_seconds: number }>; t: (key: string) => string }) {
  return <div className="grid gap-4 xl:grid-cols-2">
    <Chart title={t('usEquity.eagleObservedInputs')} data={oiBars} layout={{ yaxis: { title: { text: t('common.count') } } }} />
    <section className="professional-card p-4"><h2 className="mb-3 text-sm font-semibold text-white">{t('usEquity.incidents')}</h2>
      {incidents.length === 0 ? <p className="py-8 text-center text-sm text-success">{t('usEquity.healthy')}</p> : <div className="space-y-2">{incidents.slice(0, 12).map((incident) => <div key={incident.incident_id} className="flex items-center justify-between gap-3 border-b border-border-secondary py-2 text-xs"><span className={incident.severity === 'critical' ? 'font-semibold text-error' : 'font-semibold text-warning'}>{incident.reason_code}</span><span className="text-text-muted">{formatAge(incident.age_seconds)}</span></div>)}</div>}
      <div className="mt-4 border-t border-border-primary pt-3 text-xs text-text-muted">PCR OI: <strong className="text-text-primary">{formatNumber(latest.pcr_oi)}</strong></div>
    </section>
  </div>
}

function Chart({ title, data, layout }: { title: string; data: any[]; layout: Partial<Plotly.Layout> }) {
  return <section className="professional-card min-w-0 p-4"><h2 className="mb-3 text-sm font-semibold text-white">{title}</h2><PlotlyChart data={data} layout={{ ...layout, height: 340, margin: { l: 56, r: 56, t: 20, b: 58 } }} className="h-[340px]" /></section>
}
