'use client'

import { GitBranch, ShieldAlert } from 'lucide-react'
import {
  asRecord,
  asString,
  enumLabel,
  formatTime,
  pct,
  score,
  strategyLabel,
  usd,
  type TranslateFn,
} from '@/lib/macro-blueprint/formatters'
import type { MacroBlueprintViewModel } from '@/lib/macro-blueprint/types'
import { MetricTile, PanelTitle, Pill, SectionCard } from './shared'

function AuditRow({ row, t }: { row: Record<string, unknown>; t: TranslateFn }) {
  const pnl = Number(row.realizedPnlUsd ?? row.realized_pnl_usd ?? 0)
  return (
    <div className="grid min-w-[760px] grid-cols-[minmax(180px,1fr)_80px_82px_118px_96px] gap-3 border-b border-border-primary/40 px-3 py-3 text-sm last:border-b-0">
      <div className="min-w-0">
        <div className="truncate font-medium text-white">{strategyLabel(t, row.strategyName ?? row.strategy_name)}</div>
        <div className="mt-1 truncate text-xs text-text-muted">{asString(row.underlying)} · {enumLabel(t, 'directionLabels', row.direction)}</div>
      </div>
      <div className="font-mono text-text-secondary">{asString(row.roundTrips ?? row.round_trips ?? 0)}</div>
      <div className="font-mono text-text-secondary">{pct(Number(row.winRate ?? row.win_rate ?? 0) * 100)}</div>
      <div className={`font-mono ${pnl >= 0 ? 'text-emerald-300' : 'text-red-300'}`}>{usd(pnl)}</div>
      <div className="font-mono text-text-secondary">{pct(Number(row.avgPnlPct ?? row.avg_pnl_pct ?? 0) * 100, 2)}</div>
    </div>
  )
}

function LinkRow({ row, t }: { row: Record<string, unknown>; t: TranslateFn }) {
  return (
    <div className="grid min-w-[760px] grid-cols-[150px_minmax(220px,1fr)_132px_150px] gap-3 border-b border-border-primary/40 px-3 py-3 text-sm last:border-b-0">
      <div className="font-mono text-text-secondary">{enumLabel(t, 'linkReasonLabels', row.linkReason ?? row.link_reason)}</div>
      <div className="min-w-0 truncate text-white">{asString(row.orderId ?? row.order_id ?? row.strategySignalId ?? row.strategy_signal_id ?? row.strategyOrderPnlLedgerId ?? row.strategy_order_pnl_ledger_id)}</div>
      <div className="truncate text-xs text-text-muted">{asString(row.mandateId ?? row.mandate_id)}</div>
      <div className="text-xs text-text-secondary">{formatTime(asString(row.linkedAt ?? row.linked_at, ''))}</div>
    </div>
  )
}

export function ExecutionGovernanceBoard({
  vm,
  t,
}: {
  vm: MacroBlueprintViewModel
  t: TranslateFn
}) {
  const pnl = vm.pnlSummary.realizedPnlUsd
  const auditRows = (vm.pnlAudit?.rows ?? []).map(asRecord)
  const links = (vm.links?.links ?? []).map(asRecord)
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <SectionCard>
        <PanelTitle
          icon={<ShieldAlert size={16} />}
          title={t('quantTrading.executionGovernance')}
          subtitle={t('quantTrading.executionGovernanceDesc')}
          right={<Pill tone="amber">{t('quantTrading.hardRiskFirst')}</Pill>}
        />
        <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
          <MetricTile label={t('quantTrading.roundTrips')} value={String(vm.pnlSummary.roundTrips)} />
          <MetricTile label={t('quantTrading.macroWinRate')} value={pct(vm.pnlSummary.winRate * 100)} />
          <MetricTile label={t('quantTrading.realizedPnl')} value={usd(pnl)} tone={pnl >= 0 ? 'green' : 'red'} />
          <MetricTile label={t('quantTrading.avgPnl')} value={pct(vm.pnlSummary.avgPnlPct * 100, 2)} />
        </div>
        <div className="mt-4 overflow-x-auto rounded-lg border border-border-primary/60 bg-bg-secondary/20">
          <div className="grid min-w-[760px] grid-cols-[minmax(180px,1fr)_80px_82px_118px_96px] gap-3 border-b border-border-primary/50 px-3 py-2 text-[10px] uppercase tracking-wider text-text-muted">
            <div>{t('quantTrading.strategy')}</div>
            <div>{t('quantTrading.roundTrips')}</div>
            <div>{t('quantTrading.macroWinRate')}</div>
            <div>{t('quantTrading.realizedPnl')}</div>
            <div>{t('quantTrading.avgPnl')}</div>
          </div>
          {auditRows.slice(0, 8).map((row, index) => <AuditRow key={index} row={row} t={t} />)}
          {auditRows.length === 0 ? <div className="px-4 py-8 text-center text-sm text-text-muted">{t('common.noData')}</div> : null}
        </div>
      </SectionCard>

      <SectionCard>
        <PanelTitle
          icon={<GitBranch size={16} />}
          title={t('quantTrading.executionLinks')}
          subtitle={t('quantTrading.executionLinksDesc')}
          right={<Pill tone={links.length ? 'green' : 'default'}>{links.length} {t('quantTrading.links')}</Pill>}
        />
        <div className="mt-4 overflow-x-auto rounded-lg border border-border-primary/60 bg-bg-secondary/20">
          <div className="grid min-w-[760px] grid-cols-[150px_minmax(220px,1fr)_132px_150px] gap-3 border-b border-border-primary/50 px-3 py-2 text-[10px] uppercase tracking-wider text-text-muted">
            <div>{t('quantTrading.reason')}</div>
            <div>{t('quantTrading.orderOrLedger')}</div>
            <div>{t('quantTrading.mandate')}</div>
            <div>{t('common.time')}</div>
          </div>
          {links.slice(0, 10).map((row, index) => <LinkRow key={index} row={row} t={t} />)}
          {links.length === 0 ? <div className="px-4 py-8 text-center text-sm text-text-muted">{t('common.noData')}</div> : null}
        </div>
      </SectionCard>
    </div>
  )
}
