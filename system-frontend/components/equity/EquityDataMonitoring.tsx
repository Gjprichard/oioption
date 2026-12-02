'use client'

import { AlertTriangle, Clock3, Database, ShieldAlert, ShieldCheck } from 'lucide-react'
import { useMemo } from 'react'
import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import MarketCapabilityStrip from '@/components/layout/MarketCapabilityStrip'
import MetricCard from '@/components/ui/MetricCard'
import { EmptyState, LoadingState } from '@/components/ui/LoadingEmpty'
import { useEquityMonitoring } from '@/lib/market-data-api'
import { useTranslation } from '@/lib/i18n'
import { formatAge, formatNumber, formatTimestamp } from './format'
import PlotlyChart from '@/components/charts/PlotlyChart'

function coverage(valid: number, total: number): string {
  if (!Number.isFinite(total) || total <= 0) return '-'
  return `${Math.max(0, Math.min(100, valid / total * 100)).toFixed(1)}%`
}
export default function EquityDataMonitoring() {
  const { t } = useTranslation()
  const monitoring = useEquityMonitoring(true)
  const data = monitoring.data
  const summary = data?.summary
  const chartData = useMemo(() => {
    const symbols = data?.symbols || []
    const labels = symbols.map((row) => row.underlying)
    const contracts = symbols.map((row) => row.fact_count)
    const quoteCoverage = symbols.map((row) => row.fact_count > 0 ? row.two_sided_quote_count / row.fact_count * 100 : 0)
    const ivCoverage = symbols.map((row) => row.fact_count > 0 ? row.valid_iv_count / row.fact_count * 100 : 0)
    return {
      labels,
      contracts,
      quoteCoverage,
      ivCoverage,
      contractChart: {
        data: [{
          type: 'bar', x: labels, y: contracts, marker: { color: '#38bdf8' },
          hovertemplate: '%{x}<br>Contracts: %{y:,}<extra></extra>',
        }],
        layout: { height: 300, margin: { l: 50, r: 20, t: 10, b: 80 }, paper_bgcolor: 'transparent', plot_bgcolor: 'transparent', font: { color: '#94a3b8' }, xaxis: { tickangle: -45 }, yaxis: { title: { text: 'Contracts' } }, autosize: true },
      },
      coverageChart: {
        data: [
          { type: 'bar', name: 'Two-sided quote', x: labels, y: quoteCoverage, marker: { color: '#22c55e' }, hovertemplate: '%{x}<br>Quote coverage: %{y:.1f}%<extra></extra>' },
          { type: 'bar', name: 'IV', x: labels, y: ivCoverage, marker: { color: '#f59e0b' }, hovertemplate: '%{x}<br>IV coverage: %{y:.1f}%<extra></extra>' },
        ],
        layout: { height: 300, barmode: 'group' as const, margin: { l: 50, r: 20, t: 10, b: 80 }, paper_bgcolor: 'transparent', plot_bgcolor: 'transparent', font: { color: '#94a3b8' }, xaxis: { tickangle: -45 }, yaxis: { title: { text: 'Coverage %' }, range: [0, 100] }, legend: { orientation: 'h' as const, y: 1.12 }, autosize: true },
      },
    }
  }, [data?.symbols])

  return (
    <AppLayout>
      <TopBar title={t('usEquity.monitoringTitle')} subtitle={t('usEquity.monitoringSubtitle')} />
      <div className="space-y-5 p-4 md:p-6 animate-fade-in">
        <MarketScopeBar capability="research" showUnderlying={false} />
        <MarketCapabilityStrip />

        {monitoring.isLoading ? <LoadingState /> : monitoring.isError ? (
          <EmptyState title={t('usEquity.monitoringUnavailable')} message={monitoring.error instanceof Error ? monitoring.error.message : undefined} />
        ) : !data || data.symbols.length === 0 ? <EmptyState title={t('usEquity.noSnapshots')} /> : <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
            <MetricCard label={t('usEquity.snapshotCoverage')} value={summary?.snapshot_symbol_count ?? '-'} icon={<Database size={18} />} />
            <MetricCard label={t('usEquity.persistedContracts')} value={formatNumber(summary?.total_persisted_contracts, 0)} icon={<Database size={18} />} />
            <MetricCard label={t('usEquity.degradedSymbols')} value={summary?.degraded_symbol_count ?? '-'} deltaType={summary?.degraded_symbol_count ? 'negative' : 'positive'} icon={<ShieldAlert size={18} />} />
            <MetricCard label={t('usEquity.critical')} value={summary?.critical_incident_count ?? '-'} deltaType={summary?.critical_incident_count ? 'negative' : 'neutral'} icon={<AlertTriangle size={18} />} />
            <MetricCard label={t('usEquity.staleSymbols')} value={summary?.stale_symbol_count ?? '-'} icon={<Clock3 size={18} />} />
            <MetricCard label={t('usEquity.delayedSymbols')} value={summary?.delayed_symbol_count ?? '-'} icon={<Clock3 size={18} />} />
          </div>

          <section className="border border-border-primary bg-bg-secondary/45 px-4 py-3 text-xs text-text-muted">
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              <span>{t('usEquity.generatedAt')}: <strong className="text-text-primary">{formatTimestamp(data.generated_at)}</strong></span>
              <span>{t('usEquity.latestSnapshot')}: <strong className="text-text-primary">{formatTimestamp(summary?.latest_snapshot_at)}</strong></span>
              <span>stale_after: <strong className="font-mono text-text-primary">{formatAge(data.stale_after_seconds)}</strong></span>
              <span>schema: <strong className="font-mono text-text-primary">{data.schema_version}</strong></span>
            </div>
          </section>

          <section className="professional-card min-w-0 p-4">
            <div className="mb-3 flex items-center gap-2"><AlertTriangle size={16} className="text-warning" /><h2 className="text-sm font-semibold text-white">{t('usEquity.incidents')}</h2></div>
            {data.incidents.length === 0 ? <div className="flex items-center justify-center gap-2 py-8 text-sm font-semibold text-success"><ShieldCheck size={18} />{t('usEquity.healthy')}</div> : (
              <div className="overflow-x-auto"><table className="w-full min-w-[980px] text-xs">
                <thead><tr className="border-b border-border-primary text-left text-text-muted"><th className="px-2 py-2">{t('common.status')}</th><th className="px-2 py-2">{t('usEquity.underlying')}</th><th className="px-2 py-2">{t('usEquity.reasonCode')}</th><th className="px-2 py-2">{t('usEquity.observed')}</th><th className="px-2 py-2">{t('usEquity.threshold')}</th><th className="px-2 py-2">{t('usEquity.age')}</th><th className="px-2 py-2">{t('usEquity.referenceSnapshot')}</th></tr></thead>
                <tbody>{data.incidents.map((incident) => <tr key={incident.incident_id} className="border-b border-border-secondary align-top"><td className={`px-2 py-2 font-semibold ${incident.severity === 'critical' ? 'text-error' : 'text-warning'}`}>{incident.severity}</td><td className="px-2 py-2 font-semibold text-white">{incident.underlying}</td><td className="px-2 py-2 font-mono">{incident.reason_code}</td><td className="max-w-[260px] break-words px-2 py-2 font-mono text-[10px]">{JSON.stringify(incident.observed_value)}</td><td className="max-w-[220px] break-words px-2 py-2 font-mono text-[10px]">{JSON.stringify(incident.threshold)}</td><td className="px-2 py-2">{formatAge(incident.age_seconds)}</td><td className="px-2 py-2">{formatTimestamp(incident.snapshot_written_at)}</td></tr>)}</tbody>
              </table></div>
            )}
          </section>

          <section className="grid min-w-0 gap-4 xl:grid-cols-2">
            <div className="professional-card min-w-0 p-4">
              <h2 className="mb-1 text-sm font-semibold text-white">{t('usEquity.contracts')} / {t('usEquity.underlying')}</h2>
              <p className="mb-2 text-xs text-text-muted">{t('usEquity.factCoverage')}</p>
              <PlotlyChart data={chartData.contractChart.data} layout={chartData.contractChart.layout} />
            </div>
            <div className="professional-card min-w-0 p-4">
              <h2 className="mb-1 text-sm font-semibold text-white">{t('usEquity.factCoverage')} / {t('usEquity.underlying')}</h2>
              <p className="mb-2 text-xs text-text-muted">{t('usEquity.quoteCoverage')} · {t('usEquity.ivCoverage')}</p>
              <PlotlyChart data={chartData.coverageChart.data} layout={chartData.coverageChart.layout} />
            </div>
          </section>

          <section className="professional-card min-w-0 p-4">
            <h2 className="mb-3 text-sm font-semibold text-white">{t('usEquity.factCoverage')}</h2>
            <div className="overflow-x-auto"><table className="w-full min-w-[980px] text-xs">
              <thead><tr className="border-b border-border-primary text-left text-text-muted"><th className="px-2 py-2">{t('usEquity.underlying')}</th><th className="px-2 py-2">{t('usEquity.snapshotState')}</th><th className="px-2 py-2">{t('usEquity.age')}</th><th className="px-2 py-2">{t('usEquity.contracts')}</th><th className="px-2 py-2">{t('usEquity.quoteCoverage')}</th><th className="px-2 py-2">{t('usEquity.ivCoverage')}</th><th className="px-2 py-2">{t('usEquity.spotCoverage')}</th><th className="px-2 py-2">{t('usEquity.analysisQuality')}</th><th className="px-2 py-2">{t('usEquity.source')}</th></tr></thead>
              <tbody>{data.symbols.map((row) => <tr key={row.snapshot_id} className="border-b border-border-secondary"><td className="px-2 py-2 font-semibold text-white">{row.underlying}</td><td className={row.snapshot_state === 'current_session' ? 'px-2 py-2 text-success' : 'px-2 py-2 text-warning'}>{row.snapshot_state}</td><td className="px-2 py-2">{formatAge(row.age_seconds)}</td><td className={row.fact_count === row.header_record_count ? 'px-2 py-2' : 'px-2 py-2 font-semibold text-error'}>{row.fact_count}/{row.header_record_count}</td><td className="px-2 py-2">{coverage(row.two_sided_quote_count, row.fact_count)}</td><td className="px-2 py-2">{coverage(row.valid_iv_count, row.fact_count)}</td><td className="px-2 py-2">{coverage(row.valid_underlying_price_count, row.fact_count)}</td><td className="px-2 py-2">{row.analysis_quality}</td><td className="px-2 py-2">{row.source}</td></tr>)}</tbody>
            </table></div>
          </section>
        </>}
      </div>
    </AppLayout>
  )
}
