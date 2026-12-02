'use client'

import { Activity, AlertTriangle, BarChart3, Database, ShieldCheck, Zap } from 'lucide-react'
import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import MarketCapabilityStrip from '@/components/layout/MarketCapabilityStrip'
import MetricCard from '@/components/ui/MetricCard'
import { EmptyState, LoadingState } from '@/components/ui/LoadingEmpty'
import { useMarketFilters } from '@/lib/market-filters'
import {
  useEquityMarketUniverse,
  useEquityMonitoring,
  useEquityOptionFactors,
  useStrategySignals,
} from '@/lib/market-data-api'
import { useTranslation } from '@/lib/i18n'
import { asObject, formatAge, formatNumber, formatPercent, formatTimestamp } from './format'

export default function EquityDashboard() {
  const { t } = useTranslation()
  const { underlying } = useMarketFilters()
  const universe = useEquityMarketUniverse(true)
  const monitoring = useEquityMonitoring(true)
  const selected = universe.data?.instruments.find((item) => item.symbol === underlying)
  const factors = useEquityOptionFactors(underlying, Boolean(underlying && selected?.option_data_available))
  const strategySignals = useStrategySignals(20, true, 'us_equity')
  const signals = strategySignals.data?.signals || []
  const summary = monitoring.data?.summary
  const factor = factors.data?.factors
  const incidents = monitoring.data?.incidents.slice(0, 8) || []

  return (
    <AppLayout>
      <TopBar title={t('usEquity.dashboardTitle')} subtitle={t('usEquity.dashboardSubtitle')} />
      <div className="space-y-5 p-4 md:p-6 animate-fade-in">
        <MarketScopeBar capability="both" />
        <MarketCapabilityStrip />

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
          <MetricCard label={t('usEquity.universe')} value={universe.data ? `${universe.data.total}/${universe.data.expected_total}` : '-'} icon={<BarChart3 size={18} />} />
          <MetricCard label={t('usEquity.chainCoverage')} value={universe.data?.option_data_count ?? '-'} icon={<Database size={18} />} />
          <MetricCard label={t('usEquity.tradable')} value={universe.data?.tradable_count ?? '-'} icon={<ShieldCheck size={18} />} />
          <MetricCard label={t('usEquity.persistedContracts')} value={summary ? formatNumber(summary.total_persisted_contracts, 0) : '-'} icon={<Database size={18} />} />
          <MetricCard label={t('usEquity.incidents')} value={summary ? summary.critical_incident_count + summary.warning_incident_count : '-'} delta={summary ? `${summary.critical_incident_count} ${t('usEquity.critical')}` : undefined} deltaType={summary?.critical_incident_count ? 'negative' : 'neutral'} icon={<AlertTriangle size={18} />} />
          <MetricCard label={t('usEquity.signalCount')} value={signals.length} icon={<Zap size={18} />} />
        </div>

        <section className="border border-border-primary bg-bg-secondary/45 px-4 py-3">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
            <span className={universe.data?.execution_allowed ? 'font-semibold text-success' : 'font-semibold text-warning'}>
              {universe.data?.execution_allowed ? t('usEquity.executionOpen') : t('usEquity.executionClosed')}
            </span>
            <span className="text-text-muted">{t('usEquity.session')}: <strong className="text-text-primary">{universe.data?.market_session || '-'}</strong></span>
            <span className="text-text-muted">{t('usEquity.latestSnapshot')}: <strong className="text-text-primary">{formatTimestamp(summary?.latest_snapshot_at)}</strong></span>
            <span className="min-w-0 truncate text-text-muted">{t('usEquity.universeVersion')}: <strong className="font-mono text-text-primary">{universe.data?.universe_version || '-'}</strong></span>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.05fr_1.4fr]">
          <section className="professional-card p-4">
            <h2 className="mb-4 text-sm font-semibold text-white">{t('usEquity.selectedStructure')} · {underlying || '-'}</h2>
            {factors.isLoading ? <LoadingState /> : factors.isError || !factor ? (
              <EmptyState title={t('usEquity.unavailable')} message={selected?.option_data_available === false ? t('marketScope.noInstruments') : t('usEquity.noSnapshots')} />
            ) : (
              <div className="grid grid-cols-2 gap-x-5 gap-y-4 text-sm md:grid-cols-3">
                {[
                  [t('usEquity.contracts'), formatNumber(factor.contract_count, 0)],
                  [t('usEquity.expiries'), formatNumber(factor.expiry_count, 0)],
                  [t('usEquity.putCallOI'), formatNumber(factor.put_call_open_interest_ratio)],
                  [t('usEquity.putCallVolume'), formatNumber(factor.put_call_volume_ratio)],
                  [t('usEquity.weightedIV'), formatPercent(factor.weighted_implied_volatility)],
                  [t('usEquity.ivSkew'), formatPercent(factor.atm_put_call_iv_skew)],
                  [t('usEquity.source'), factor.source],
                  [t('usEquity.age'), formatAge(factor.source_age_seconds)],
                  [t('usEquity.snapshotState'), factor.snapshot_state],
                ].map(([label, value]) => (
                  <div key={label} className="min-w-0 border-b border-border-secondary pb-2">
                    <p className="text-[11px] text-text-muted">{label}</p>
                    <p className="mt-1 break-words font-semibold text-text-primary">{value}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="professional-card min-w-0 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-white">{t('usEquity.recentSignals')}</h2>
              <span className="text-[11px] text-text-muted">{strategySignals.data?.backend || '-'}</span>
            </div>
            {strategySignals.isError ? <EmptyState title={t('usEquity.signalsUnavailable')} /> : signals.length === 0 ? <EmptyState title={t('usEquity.noSignals')} /> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-xs">
                  <thead><tr className="border-b border-border-primary text-left text-text-muted">
                    <th className="px-2 py-2">{t('usEquity.underlying')}</th><th className="px-2 py-2">{t('usEquity.direction')}</th>
                    <th className="px-2 py-2">{t('usEquity.confidence')}</th><th className="px-2 py-2">{t('usEquity.signalStatus')}</th>
                    <th className="px-2 py-2">{t('usEquity.executionInstrument')}</th><th className="px-2 py-2">{t('usEquity.createdAt')}</th>
                  </tr></thead>
                  <tbody>{signals.slice(0, 10).map((signal, index) => {
                    const metadata = asObject(signal.metadata)
                    return <tr key={signal.id ?? `${signal.underlying}-${index}`} className="border-b border-border-secondary">
                      <td className="px-2 py-2 font-semibold text-white">{signal.underlying || '-'}</td>
                      <td className={`px-2 py-2 font-semibold ${signal.direction === 'long' ? 'text-call' : signal.direction === 'short' ? 'text-put' : 'text-text-muted'}`}>{signal.direction || '-'}</td>
                      <td className="px-2 py-2">{formatPercent(signal.confidence)}</td><td className="px-2 py-2">{signal.status || '-'}</td>
                      <td className="px-2 py-2 font-mono">{metadata.execution_instrument || '-'}</td><td className="px-2 py-2">{formatTimestamp(signal.created_at)}</td>
                    </tr>
                  })}</tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <section className="professional-card min-w-0 p-4">
          <div className="mb-3 flex items-center gap-2"><Activity size={16} className="text-accent" /><h2 className="text-sm font-semibold text-white">{t('usEquity.incidents')}</h2></div>
          {monitoring.isError ? <EmptyState title={t('usEquity.monitoringUnavailable')} /> : monitoring.isLoading ? <LoadingState /> : incidents.length === 0 ? (
            <div className="py-6 text-center text-sm font-medium text-success">{t('usEquity.healthy')}</div>
          ) : (
            <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-xs"><thead><tr className="border-b border-border-primary text-left text-text-muted">
              <th className="px-2 py-2">{t('common.status')}</th><th className="px-2 py-2">{t('usEquity.underlying')}</th><th className="px-2 py-2">{t('usEquity.reasonCode')}</th><th className="px-2 py-2">{t('usEquity.source')}</th><th className="px-2 py-2">{t('usEquity.age')}</th><th className="px-2 py-2">{t('usEquity.referenceSnapshot')}</th>
            </tr></thead><tbody>{incidents.map((incident) => <tr key={incident.incident_id} className="border-b border-border-secondary">
              <td className={`px-2 py-2 font-semibold ${incident.severity === 'critical' ? 'text-error' : 'text-warning'}`}>{incident.severity}</td><td className="px-2 py-2 font-semibold text-white">{incident.underlying}</td><td className="px-2 py-2 font-mono">{incident.reason_code}</td><td className="px-2 py-2">{incident.source}</td><td className="px-2 py-2">{formatAge(incident.age_seconds)}</td><td className="px-2 py-2">{formatTimestamp(incident.snapshot_written_at)}</td>
            </tr>)}</tbody></table></div>
          )}
        </section>
      </div>
    </AppLayout>
  )
}
