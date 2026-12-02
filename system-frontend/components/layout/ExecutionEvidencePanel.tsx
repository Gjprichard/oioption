'use client'

type ExecutionEvidencePanelProps = {
  market: string
  underlying: string
  intents: any[]
  orders: any[]
  fills: any[]
  positions: any[]
  events: any[]
  factsStatus?: any
  reconciliation?: any
}

function statusTone(value: string) {
  if (['matched', 'attributed', 'reconciled', 'filled'].includes(value)) return 'text-success'
  if (['partial_attribution', 'multiple_position_lifecycles', 'local_above_exchange', 'fact_sequence_invalid', 'unlinked', 'unattributed', 'needs_review'].includes(value)) return 'text-warning'
  if (['blocked', 'failed', 'error'].includes(value)) return 'text-error'
  return 'text-text-secondary'
}

function readValue(row: any, ...keys: string[]) {
  for (const key of keys) {
    const value = key.split('.').reduce((current, part) => current?.[part], row)
    if (value !== undefined && value !== null && value !== '') return value
  }
  return null
}

export default function ExecutionEvidencePanel({ market, underlying, intents, orders, fills, positions, events, factsStatus, reconciliation }: ExecutionEvidencePanelProps) {
  const attributed = fills.filter((fill) => fill.attribution_status === 'attributed').length
  const unresolvedFills = fills.filter((fill) => fill.attribution_status !== 'attributed').length
  const reconciledPositions = positions.filter((position) => ['matched', 'reconciled'].includes(String(readValue(position, 'reconciliation.status', 'reconciliation.ownership_status', 'reconciliation_status')))).length
  const positionIssues = positions.filter((position) => {
    const status = String(readValue(position, 'reconciliation.status', 'reconciliation.ownership_status', 'reconciliation_status') || '')
    return !status || !['matched', 'reconciled'].includes(status)
  }).length
  const latestOrder = orders[0]
  const latestIntent = intents[0]
  const latestEvent = events[0]
  const unattributedPosition = positions.reduce((sum, position) => sum + Number(readValue(position, 'reconciliation.unattributed_exchange_position', 'unattributed_exchange_position') || 0), 0)
  const fillCoverage = fills.length === 0 ? 'no facts' : `${attributed}/${fills.length}`
  const positionCoverage = positions.length === 0 ? 'no positions' : `${reconciledPositions}/${positions.length}`
  const reconciliationSnapshots = reconciliation?.snapshots || []
  const scopedReconciliation = reconciliationSnapshots[0]
  const reconciliationUnavailable = reconciliation?.stale === true
    || !scopedReconciliation
    || ['unavailable', 'stale'].includes(String(scopedReconciliation?.status || ''))

  return (
    <section className="border border-border-primary bg-bg-card/75 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-text-muted">Execution evidence</div>
          <div className="mt-1 text-sm font-semibold text-text-primary">Intent, exchange facts and reconciliation</div>
        </div>
        <div className="text-right text-[10px] text-text-muted"><div className="font-mono">{market} · {underlying || '*'}</div><div>Exchange facts are authoritative</div></div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-5">
        {[
          ['Intents', intents.length, 'neutral'],
          ['Exchange fills', fills.length, 'neutral'],
          ['Attributed', fillCoverage, fills.length === 0 ? 'neutral' : attributed === fills.length ? 'success' : 'warning'],
          ['Unresolved fills', unresolvedFills, fills.length === 0 ? 'neutral' : unresolvedFills > 0 ? 'warning' : 'success'],
          ['Positions reconciled', positionCoverage, positions.length === 0 ? 'neutral' : positionIssues > 0 ? 'warning' : 'success'],
        ].map(([label, value, kind]) => <div key={String(label)} className="border border-border-primary bg-bg-secondary/35 px-3 py-2"><div className="text-[9px] font-bold uppercase tracking-[0.12em] text-text-muted">{label}</div><div className={`mt-1 font-mono text-lg font-black ${kind === 'success' ? 'text-success' : kind === 'warning' ? 'text-warning' : 'text-text-primary'}`}>{value}</div></div>)}
      </div>
      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        <div className="border border-border-primary bg-bg-secondary/20 p-3 text-[10px]">
          <div className="font-bold uppercase tracking-[0.16em] text-text-muted">Order intent / order</div>
          <div className="mt-2 space-y-1"><div><span className="text-text-muted">Instrument: </span><span className="font-mono">{readValue(latestIntent, 'execution_instrument', 'instrument_id') || readValue(latestOrder, 'execution_instrument', 'instId', 'symbol') || '—'}</span></div><div><span className="text-text-muted">Intent ID: </span><span className="font-mono">{readValue(latestIntent, 'intent_id') || 'not exposed'}</span></div><div><span className="text-text-muted">Intent state: </span><span className={statusTone(String(readValue(latestIntent, 'state') || 'unknown'))}>{readValue(latestIntent, 'state') || 'no intent facts'}</span></div><div><span className="text-text-muted">Idempotency: </span><span className="break-all font-mono">{readValue(latestIntent, 'idempotency_key') || 'not exposed'}</span></div><div><span className="text-text-muted">Latest event: </span><span className="font-mono">{readValue(latestEvent, 'event_type', 'type') || 'no event'}</span></div></div>
        </div>
        <div className="border border-border-primary bg-bg-secondary/20 p-3 text-[10px]">
          <div className="font-bold uppercase tracking-[0.16em] text-text-muted">Immutable fill facts</div>
          <div className="mt-2 space-y-1"><div><span className="text-text-muted">Source: </span><span className="font-mono">okx_exchange_execution_facts</span></div><div><span className="text-text-muted">Last fill: </span><span className="font-mono">{readValue(fills[0], 'fill_time', 'timestamp') || 'no fill facts'}</span></div><div><span className="text-text-muted">Trade ID: </span><span className="font-mono">{readValue(fills[0], 'trade_id', 'id') || 'no fill facts'}</span></div><div><span className="text-text-muted">Attribution: </span><span className={statusTone(String(readValue(fills[0], 'attribution_status') || 'unknown'))}>{readValue(fills[0], 'attribution_status') || 'not available'}</span></div></div>
        </div>
        <div className="border border-border-primary bg-bg-secondary/20 p-3 text-[10px]">
          <div className="font-bold uppercase tracking-[0.16em] text-text-muted">Reconciliation gate</div>
          <div className="mt-2 space-y-1"><div><span className="text-text-muted">Live / local / usable: </span><span className="font-mono">{scopedReconciliation ? `${readValue(scopedReconciliation, 'live_exchange_quantity') ?? '—'} / ${readValue(scopedReconciliation, 'local_attributed_quantity') ?? '—'} / ${readValue(scopedReconciliation, 'usable_quantity') ?? '0'}` : 'not available'}</span></div><div><span className="text-text-muted">Unattributed position: </span><span className="font-mono">{scopedReconciliation ? readValue(scopedReconciliation, 'unattributed_exchange_position') ?? '—' : positions.length === 0 ? 'not available' : unattributedPosition || '0'}</span></div><div><span className="text-text-muted">Scoped status: </span><span className={statusTone(String(readValue(scopedReconciliation, 'status') || 'unknown'))}>{readValue(scopedReconciliation, 'status') || 'not available'}</span></div><div><span className="text-text-muted">Account facts: </span><span className={statusTone(String(factsStatus?.accounting_quality || factsStatus?.reconciliation_quality || 'unknown'))}>{factsStatus?.accounting_quality || factsStatus?.reconciliation_quality || 'account scope only'}</span></div><div><span className="text-text-muted">Risk-exit evidence: </span><span className={scopedReconciliation?.risk_exit_quantity_available === true && !reconciliationUnavailable ? 'text-success' : 'text-warning'}>{scopedReconciliation?.risk_exit_quantity_available === true && !reconciliationUnavailable ? 'quantity bounded' : 'fail closed'}</span></div></div>
        </div>
      </div>
    </section>
  )
}
