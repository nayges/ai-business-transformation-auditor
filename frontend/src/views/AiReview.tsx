import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { ErrorBox, Section, Spinner } from '../components/ui'
import { money, num } from '../format'
import { useApp } from '../state'
import type { Analysis } from '../types'

const STATUS: Record<string, string> = {
  pending_review: 'bg-amber-100 text-amber-800',
  accepted: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-slate-200 text-slate-700',
}
const STATUS_LABEL: Record<string, string> = { pending_review: 'Pending review', accepted: 'Approved', rejected: 'Rejected' }

const delta = (ai: number | null, base: number) => {
  if (ai === null || !base) return null
  return ((ai - base) / base) * 100
}

function Delta({ v }: { v: number | null }) {
  if (v === null) return <span className="text-slate-400">—</span>
  const cls = Math.abs(v) < 0.5 ? 'text-slate-500' : v > 0 ? 'text-rose-600' : 'text-emerald-600'
  return <span className={`text-xs ${cls}`}>{v > 0 ? '+' : ''}{v.toFixed(0)}%</span>
}

export default function AiReview({ data }: { data: Analysis }) {
  const { reviewer, setReviewer, reloadAnalysis, meta, setActiveId } = useApp()
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')
  const items = data.opportunities.filter((o) => o.ai_suggested_estimates)
  const pending = items.filter((o) => o.ai_suggested_estimates!.review_status === 'pending_review').length

  const decide = async (oppId: string, d: 'accept' | 'reject') => {
    if (reviewer.trim().length < 2) { setError('Enter your name as reviewer before approving or rejecting (stored in this browser; recorded in the audit log).'); return }
    setBusy(oppId + d); setError('')
    try { await api.reviewEstimate(data.id, oppId, d, reviewer.trim()); await reloadAnalysis() } catch (e) { setError((e as Error).message) } finally { setBusy(null) }
  }

  const rerunSimulated = async () => {
    setBusy('sim'); setError('')
    try { const r = await api.reanalyze(data.assessment_id, true); setActiveId(r.analysis_id) } catch (e) { setError((e as Error).message) } finally { setBusy(null) }
  }

  if (items.length === 0) {
    return (
      <Section title="AI-suggested financial estimates" subtitle="Human review queue">
        <div className="text-sm text-slate-600" data-testid="ai-review-empty">
          <p>This analysis has no AI-suggested estimates — {data.ai_status?.reason ?? 'figures come from the deterministic engine only.'}</p>
          {meta?.mode === 'demo' ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <button className="btn-secondary" data-testid="rerun-simulated" disabled={busy === 'sim'} onClick={rerunSimulated}>
                {busy === 'sim' ? <><Spinner /> Re-analysing…</> : 'Re-run with simulated AI suggestions'}
              </button>
              <span className="text-xs text-slate-500">Demo only: generates clearly labelled, simulated suggestions without calling any model. Or enable it for all new analyses in <Link className="text-indigo-700 underline" to="/settings">Settings</Link>.</span>
            </div>
          ) : <p className="mt-2 text-xs text-slate-500">Configure an OpenAI-compatible provider (see Settings) to receive AI suggestions.</p>}
          <ErrorBox message={error} />
        </div>
      </Section>
    )
  }

  return (
    <Section title="Review AI-suggested financial estimates"
      subtitle={`${pending} of ${items.length} pending. AI numbers are never used in totals; deterministic figures stay authoritative. Approved and rejected decisions are recorded with your name in the audit log and the reports.`}>
      <div className="space-y-3" data-testid="ai-review">
        {data.ai_status?.simulated && <p className="rounded-lg bg-violet-50 px-3 py-2 text-xs text-violet-800">These suggestions are <strong>SIMULATED</strong> (demo mode). No AI model was called.</p>}
        <div className="flex flex-wrap items-end gap-2">
          <div><label htmlFor="reviewer" className="label">Reviewer</label>
            <input id="reviewer" className="input w-64" placeholder="Your name or email" value={reviewer} onChange={(e) => setReviewer(e.target.value)} /></div>
        </div>
        <ErrorBox message={error} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="text-left text-slate-500">
              <tr><th className="py-2">Opportunity</th><th className="text-right">Implementation cost<br /><span className="font-normal">engine → AI</span></th><th className="text-right">Hours saved / month<br /><span className="font-normal">engine → AI</span></th><th>Status</th><th className="text-right">Decision</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((o) => {
                const est = o.ai_suggested_estimates!
                const baseHours = o.scenarios.expected.monthly_hours_saved
                return (
                  <tr key={o.id} data-testid="ai-review-row">
                    <td className="py-2 font-medium">{o.process_name}<div className="text-xs font-normal text-slate-500">{o.department_label}</div></td>
                    <td className="text-right">{money(o.estimated_implementation_cost)} → <strong>{money(est.implementation_cost)}</strong> <Delta v={delta(est.implementation_cost, o.estimated_implementation_cost)} /></td>
                    <td className="text-right">{num(baseHours, 1)} → <strong>{num(est.monthly_hours_saved, 1)}</strong> <Delta v={delta(est.monthly_hours_saved, baseHours)} /></td>
                    <td><span data-testid="ai-review-status" className={`badge ${STATUS[est.review_status]}`}>{STATUS_LABEL[est.review_status]}</span>
                      {est.reviewed_by && <div className="text-xs text-slate-500">by {est.reviewed_by}</div>}</td>
                    <td className="whitespace-nowrap text-right">
                      {est.review_status === 'pending_review' ? (
                        <div className="inline-flex gap-2">
                          <button className="btn-primary px-3 py-1" disabled={busy !== null} onClick={() => decide(o.id, 'accept')}>{busy === o.id + 'accept' ? <Spinner /> : 'Approve'}</button>
                          <button className="btn-secondary px-3 py-1" disabled={busy !== null} onClick={() => decide(o.id, 'reject')}>{busy === o.id + 'reject' ? <Spinner /> : 'Reject'}</button>
                        </div>
                      ) : <span className="text-xs text-slate-500">Decided</span>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </Section>
  )
}
