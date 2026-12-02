'use client'

import { Activity, BarChart3, Clock3, Target, TrendingDown, TrendingUp } from 'lucide-react'
import AppLayout from '@/components/layout/AppLayout'
import TopBar from '@/components/layout/TopBar'
import MarketScopeBar from '@/components/layout/MarketScopeBar'
import MarketCapabilityStrip from '@/components/layout/MarketCapabilityStrip'
import MetricCard from '@/components/ui/MetricCard'
import { EmptyState, LoadingState } from '@/components/ui/LoadingEmpty'
import { useStrategySignals } from '@/lib/market-data-api'
import { useTranslation } from '@/lib/i18n'
import { asObject, formatAge, formatNumber, formatPercent, formatTimestamp } from './format'

export default function EquitySignalWorkspace() {
  const { t } = useTranslation()
  const query = useStrategySignals(100, true, 'us_equity')
  const signals = query.data?.signals || []
  const longCount = signals.filter((item) => item.direction === 'long').length
  const shortCount = signals.filter((item) => item.direction === 'short').length
  const activeSymbols = new Set(signals.map((item) => item.underlying).filter(Boolean)).size
  const confidenceValues = signals.map((item) => item.confidence).filter((value): value is number => Number.isFinite(value))
  const avgConfidence = confidenceValues.length ? confidenceValues.reduce((sum, value) => sum + value, 0) / confidenceValues.length : null

  return (
    <AppLayout>
      <TopBar title={t('usEquity.signalsTitle')} subtitle={t('usEquity.signalsSubtitle')} />
      <div className="space-y-5 p-4 md:p-6 animate-fade-in">
        <MarketScopeBar capability="both" />
        <MarketCapabilityStrip />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <MetricCard label={t('usEquity.signalCount')} value={signals.length} icon={<Activity size={18} />} />
          <MetricCard label={t('usEquity.activeSymbols')} value={activeSymbols} icon={<BarChart3 size={18} />} />
          <MetricCard label={t('usEquity.avgConfidence')} value={avgConfidence == null ? '-' : formatPercent(avgConfidence)} icon={<Target size={18} />} />
          <MetricCard label={t('usEquity.bullish')} value={longCount} icon={<TrendingUp size={18} />} />
          <MetricCard label={t('usEquity.bearish')} value={shortCount} icon={<TrendingDown size={18} />} />
        </div>

        <section className="border border-border-primary bg-bg-secondary/45 px-4 py-3 text-xs text-text-muted">
          <span>backend: <strong className="font-mono text-text-primary">{query.data?.backend || '-'}</strong></span>
          <span className="ml-5">schema: <strong className="font-mono text-text-primary">strategy_signal.us_equity_option_residual.v2</strong></span>
        </section>

        {query.isLoading ? <LoadingState /> : query.isError ? <EmptyState title={t('usEquity.signalsUnavailable')} message={query.error instanceof Error ? query.error.message : undefined} /> : signals.length === 0 ? <EmptyState title={t('usEquity.noSignals')} /> : (
          <div className="space-y-3">
            {signals.map((signal, index) => {
              const metadata = asObject(signal.metadata)
              const strategyData = asObject(signal.strategy_data)
              const signalContract = asObject(metadata.signal_contract)
              const spatial = asObject(metadata.spatial_context || signalContract.spatial_context || strategyData.spatial_context)
              const factors = asObject(metadata.factors)
              const validUntil = metadata.valid_until || signalContract.valid_until || strategyData.valid_until
              const evidenceAvailable = Boolean(metadata.reference_snapshot_written_at || metadata.execution_instrument || factors.snapshot_written_at)
              return <article key={signal.id ?? `${signal.underlying}-${signal.created_at}-${index}`} className="professional-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-secondary pb-3">
                  <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h2 className="text-base font-semibold text-white">{signal.underlying || '-'}</h2><span className={`text-xs font-bold uppercase ${signal.direction === 'long' ? 'text-call' : signal.direction === 'short' ? 'text-put' : 'text-text-muted'}`}>{signal.direction || '-'}</span><span className="text-xs text-text-muted">{signal.status || '-'}</span></div><p className="mt-1 break-words text-xs text-text-muted">{signal.reason || t('usEquity.evidenceUnavailable')}</p></div>
                  <div className="text-right"><p className="text-lg font-bold text-white">{formatPercent(signal.confidence)}</p><p className="text-[10px] text-text-muted">{t('usEquity.confidence')}</p></div>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
                  <div><h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-accent"><Clock3 size={14} />{t('usEquity.referenceEvidence')}</h3><dl className="space-y-1.5 text-xs text-text-muted"><div className="flex justify-between gap-3"><dt>{t('usEquity.source')}</dt><dd className="text-right text-text-primary">{metadata.reference_source || factors.source || '-'}</dd></div><div className="flex justify-between gap-3"><dt>{t('usEquity.referenceSnapshot')}</dt><dd className="text-right text-text-primary">{formatTimestamp(metadata.reference_snapshot_written_at || factors.snapshot_written_at)}</dd></div><div className="flex justify-between gap-3"><dt>{t('usEquity.age')}</dt><dd className="text-right text-text-primary">{formatAge(metadata.reference_source_age_seconds ?? factors.source_age_seconds)}</dd></div><div className="flex justify-between gap-3"><dt>{t('usEquity.snapshotState')}</dt><dd className="text-right text-text-primary">{factors.snapshot_state || '-'}</dd></div></dl></div>
                  <div><h3 className="mb-2 text-xs font-semibold text-accent">{t('usEquity.executionEvidence')}</h3><dl className="space-y-1.5 text-xs text-text-muted"><div className="flex justify-between gap-3"><dt>{t('usEquity.executionInstrument')}</dt><dd className="font-mono text-right text-text-primary">{metadata.execution_instrument || '-'}</dd></div><div className="flex justify-between gap-3"><dt>{t('usEquity.executionMode')}</dt><dd className="text-right text-text-primary">{metadata.execution_mode || '-'}</dd></div><div className="flex justify-between gap-3"><dt>{t('usEquity.mappingStatus')}</dt><dd className="text-right text-text-primary">{metadata.mapping_status || '-'}</dd></div><div className="flex justify-between gap-3"><dt>mapping_version</dt><dd className="max-w-[180px] truncate font-mono text-right text-text-primary">{metadata.mapping_version || '-'}</dd></div></dl></div>
                  <div><h3 className="mb-2 text-xs font-semibold text-accent">{t('usEquity.strategy')}</h3><dl className="space-y-1.5 text-xs text-text-muted"><div className="flex justify-between gap-3"><dt>{t('usEquity.residualScore')}</dt><dd className="text-right text-text-primary">{formatNumber(spatial.option_residual_score)}</dd></div><div className="flex justify-between gap-3"><dt>{t('usEquity.return15m')}</dt><dd className="text-right text-text-primary">{formatPercent(spatial.return_15m)}</dd></div><div className="flex justify-between gap-3"><dt>{t('usEquity.return1h')}</dt><dd className="text-right text-text-primary">{formatPercent(spatial.return_1h)}</dd></div><div className="flex justify-between gap-3"><dt>{t('usEquity.stopLoss')} / {t('usEquity.takeProfit')}</dt><dd className="text-right text-text-primary">{formatNumber(signal.stop_loss)} / {formatNumber(signal.take_profit)}</dd></div></dl></div>
                </div>
                <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-border-secondary pt-3 text-[10px] text-text-muted"><span>{t('usEquity.createdAt')}: {formatTimestamp(signal.created_at)}</span><span>{t('usEquity.validUntil')}: {formatTimestamp(validUntil)}</span><span>{signal.strategy_name || signal.strategy || 'us_equity_option_residual'}</span>{!evidenceAvailable && <span className="font-semibold text-warning">{t('usEquity.evidenceUnavailable')}</span>}</div>
              </article>
            })}
          </div>
        )}
      </div>
    </AppLayout>
  )
}
