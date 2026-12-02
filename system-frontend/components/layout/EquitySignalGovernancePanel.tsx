'use client'

import type { ReactNode } from 'react'

type SignalRow = Record<string, any>

function metadata(row: SignalRow) {
  return row?.metadata && typeof row.metadata === 'object' ? row.metadata : {}
}

function statusFor(row: SignalRow) {
  const meta = metadata(row)
  const reason = String(row.reason || '')
  const mapping = String(meta.mapping_status || '')
  const snapshotAge = Number(meta.reference_source_age_seconds)
  const stale = meta.stale === true
    || meta.snapshot_state === 'last_available_snapshot'
    || (Number.isFinite(snapshotAge) && snapshotAge > 900)

  if (mapping !== 'verified_live_exact') return { label: 'mapping invalid', tone: 'error' }
  if (stale) return { label: 'stale', tone: 'warning' }
  if (['risk_rejected', 'failed', 'blocked', 'rejected'].includes(String(row.status))) return { label: 'blocked', tone: 'error' }
  if (reason.includes('shadow_execution_disabled') || meta.execution_mode === 'shadow') return { label: 'shadow', tone: 'warning' }
  if (['executed', 'passed', 'approved'].includes(String(row.status))) return { label: 'passed', tone: 'success' }
  return { label: String(row.status || 'observe'), tone: 'neutral' }
}

const toneClasses: Record<string, string> = {
  success: 'border-success/30 bg-success/10 text-success',
  warning: 'border-warning/30 bg-warning/10 text-warning',
  error: 'border-error/30 bg-error/10 text-error',
  neutral: 'border-border-primary bg-bg-secondary/40 text-text-secondary',
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-[9px] font-bold uppercase tracking-[0.14em] text-text-muted">{label}</div>
      <div className="mt-0.5 truncate font-mono text-[10px] text-text-primary">{value || '—'}</div>
    </div>
  )
}

export default function EquitySignalGovernancePanel({ rows }: { rows: SignalRow[] }) {
  const latest = rows[0]
  const latestMeta = latest ? metadata(latest) : {}
  const latestStatus = latest ? statusFor(latest) : null

  return (
    <div className="space-y-3">
      <section className="border border-border-primary bg-bg-card/75 p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-text-muted">US equity signal governance</div>
            <div className="mt-1 text-sm font-semibold text-text-primary">Reference signal to execution gate</div>
          </div>
          {latestStatus && (
            <span className={`shrink-0 rounded border px-2 py-1 text-[10px] font-black uppercase ${toneClasses[latestStatus.tone]}`}>
              {latestStatus.label}
            </span>
          )}
        </div>
        {latest ? (
          <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-3">
            <Field label="Strategy" value={latest.strategy_name || latest.strategy} />
            <Field label="Signal time" value={latest.execution_time || latest.created_at} />
            <Field label="Direction" value={latest.direction} />
            <Field label="Confidence" value={latest.confidence == null ? '—' : `${(Number(latest.confidence) * 100).toFixed(1)}%`} />
            <Field label="Reference" value={latestMeta.reference_instrument} />
            <Field label="Execution" value={latestMeta.execution_instrument} />
            <Field label="Mapping" value={`${latestMeta.mapping_status || '—'}${latestMeta.mapping_version ? ` · ${latestMeta.mapping_version}` : ''}`} />
            <Field label="Universe" value={`${latestMeta.universe_version || '—'}${latestMeta.universe_complete === false ? ' · incomplete' : ''}`} />
            <Field label="Reference age" value={latestMeta.reference_source_age_seconds == null ? '—' : `${latestMeta.reference_source_age_seconds}s`} />
            <Field label="Live execution" value={latestMeta.live_execution_enabled === true ? 'enabled' : 'disabled'} />
          </div>
        ) : (
          <div className="mt-4 border border-dashed border-border-primary px-3 py-5 text-center text-xs text-text-muted">
            No equity signal or shadow evaluation available
          </div>
        )}
        {latest && (
          <div className="mt-3 border-t border-border-primary pt-3 text-[10px] leading-relaxed text-text-muted">
            <span className="font-bold text-text-secondary">Gate reason: </span>{latest.reason || '—'}
          </div>
        )}
      </section>

      <section className="border border-border-primary bg-bg-card/75 p-4">
        <div className="mb-3 text-[10px] font-bold uppercase tracking-[0.22em] text-text-muted">Signal audit trail</div>
        {rows.length === 0 ? (
          <div className="text-xs text-text-muted">No equity signal history</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-xs">
              <thead className="border-b border-border-primary text-left text-[10px] text-text-muted">
                <tr>
                  <th className="px-2 py-2">Time</th><th className="px-2 py-2">Strategy</th><th className="px-2 py-2">Direction</th>
                  <th className="px-2 py-2">Status</th><th className="px-2 py-2">Mode</th><th className="px-2 py-2">Mapping</th>
                  <th className="px-2 py-2">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-primary/25">
                {rows.map((row, index) => {
                  const meta = metadata(row)
                  const status = statusFor(row)
                  return (
                    <tr key={row.id || row.idempotency_key || index} className="align-top hover:bg-bg-hover/20">
                      <td className="whitespace-nowrap px-2 py-2 font-mono text-[10px] text-text-muted">{(row.execution_time || row.created_at || '—').slice(0, 19)}</td>
                      <td className="px-2 py-2 font-mono text-text-primary">{row.strategy_name || row.strategy || '—'}</td>
                      <td className="px-2 py-2 font-mono">{row.direction || '—'}</td>
                      <td className="px-2 py-2"><span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${toneClasses[status.tone]}`}>{status.label}</span></td>
                      <td className="px-2 py-2 font-mono text-text-secondary">{meta.execution_mode || '—'}</td>
                      <td className="px-2 py-2 font-mono text-[10px] text-text-secondary">{meta.mapping_status || '—'}</td>
                      <td className="max-w-[280px] px-2 py-2 text-text-muted"><div className="truncate">{row.reason || '—'}</div></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
