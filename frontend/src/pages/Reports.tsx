import { useCallback, useEffect, useState } from 'react'
import { api, downloadReport } from '../api'
import { RequireAnalysis } from '../components/RequireAnalysis'
import { ErrorBox, Loading, PageHeader, Section, Spinner } from '../components/ui'
import { useApp } from '../state'
import type { Analysis, Approval } from '../types'
import { AnalysisHeader } from '../views/AnalysisHeader'

const SECTIONS = ['Executive summary', 'Business assessment', 'Automation opportunities', 'Financial projections', 'Risk assessment', 'Recommended technology stack', 'Transformation roadmap', 'Assumptions and limitations']
const STATUS: Record<string, string> = { pending: 'bg-amber-100 text-amber-800', approved: 'bg-emerald-100 text-emerald-800', dispatched: 'bg-emerald-100 text-emerald-800', rejected: 'bg-slate-200 text-slate-700', failed: 'bg-rose-100 text-rose-800' }
const ACTION_LABEL: Record<string, string> = { send_roadmap_to_n8n: 'Send roadmap & report to n8n', send_email_report: 'Email report' }

function Downloads({ a }: { a: Analysis }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [preview, setPreview] = useState<string | null>(null)
  const dl = async (ext: 'pdf' | 'csv' | 'md') => {
    setBusy(ext); setError(''); setMsg('')
    try { const r = await downloadReport(a.id, ext); setMsg(`Downloaded ${r.name} (${(r.bytes / 1024).toFixed(1)} KB)`) } catch (e) { setError((e as Error).message) } finally { setBusy(null) }
  }
  const togglePreview = async () => {
    if (preview !== null) { setPreview(null); return }
    setBusy('preview'); setError('')
    try { setPreview(await api.report(a.id)) } catch (e) { setError((e as Error).message) } finally { setBusy(null) }
  }
  const btn = (ext: 'pdf' | 'csv' | 'md', label: string, primary = false) => (
    <button data-testid={`download-${ext}`} className={primary ? 'btn-primary' : 'btn-secondary'} disabled={busy !== null} onClick={() => dl(ext)}>
      {busy === ext ? <Spinner /> : <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden><path d="M11 3h2v9.2l3.3-3.3 1.4 1.4L12 16l-5.7-5.7 1.4-1.4 3.3 3.3V3zM5 19h14v2H5v-2z" /></svg>}
      {label}
    </button>
  )
  return (
    <Section title="Executive report" subtitle="Generated on demand from the stored analysis — the same deterministic numbers as the dashboard.">
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {btn('pdf', 'Download PDF', true)}
            {btn('csv', 'Download CSV')}
            {btn('md', 'Markdown')}
          </div>
          {msg && <p role="status" data-testid="download-status" className="text-sm text-emerald-700">{msg}</p>}
          <ErrorBox message={error} />
          <p className="text-xs text-slate-500">PDF: formatted executive report with tables and a scenario chart. CSV: one row per value (section, subject, field, value) for spreadsheets/BI; text cells are protected against formula injection.</p>
          <button className="btn-secondary" data-testid="toggle-preview" disabled={busy === 'preview'} onClick={togglePreview}>{busy === 'preview' ? <Spinner /> : null}{preview === null ? 'Preview report text' : 'Hide preview'}</button>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Sections in every format</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700 sm:columns-2" data-testid="report-sections">{SECTIONS.map((s) => <li key={s}>{s}</li>)}</ol>
        </div>
      </div>
      {preview !== null && <pre data-testid="report-preview" className="mt-4 max-h-[480px] overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-xs text-slate-800">{preview}</pre>}
    </Section>
  )
}

function RequestActions({ a, onCreated }: { a: Analysis; onCreated: () => void }) {
  const { meta } = useApp()
  const [requester, setRequester] = useState('analyst@example.com')
  const [recipient, setRecipient] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [msg, setMsg] = useState('')
  const create = async (action: 'send_roadmap_to_n8n' | 'send_email_report') => {
    setBusy(action); setError(''); setMsg('')
    try {
      const r = await api.requestAction(a.id, { action, requested_by: requester, ...(action === 'send_email_report' ? { recipient } : {}) })
      setMsg(`Approval request created (${ACTION_LABEL[r.action]}). A different person must approve it below or in n8n workflow 5.`)
      onCreated()
    } catch (e) {
      const err = e as { message: string; errors?: { loc: string[]; msg: string }[] }
      setError(err.errors?.length ? err.errors.map((x) => `${x.loc[x.loc.length - 1]}: ${x.msg}`).join(' ') : err.message)
    } finally { setBusy(null) }
  }
  return (
    <Section title="Share & automate (human approval required)" subtitle="Nothing is sent when you click these buttons — each creates an approval request that a second person must approve.">
      <div className="grid gap-4 md:grid-cols-3">
        <div><label className="label" htmlFor="requester">Requested by</label><input id="requester" className="input" value={requester} onChange={(e) => setRequester(e.target.value)} /></div>
        <div className="space-y-2 md:col-span-2">
          <div className="flex flex-wrap items-end gap-2">
            <button className="btn-secondary" data-testid="request-n8n" disabled={busy !== null} onClick={() => create('send_roadmap_to_n8n')}>{busy === 'send_roadmap_to_n8n' && <Spinner />}Request: send roadmap & report to n8n</button>
            <span className="text-xs text-slate-500">{meta?.n8n_configured ? 'n8n webhook configured.' : 'N8N_WEBHOOK_URL not set: approval is recorded only.'}</span>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-0 flex-1"><label className="label" htmlFor="recipient">Email recipient</label><input id="recipient" type="email" className="input" placeholder="cfo@example.com" value={recipient} onChange={(e) => setRecipient(e.target.value)} /></div>
            <button className="btn-secondary" data-testid="request-email" disabled={busy !== null || !recipient} onClick={() => create('send_email_report')}>{busy === 'send_email_report' && <Spinner />}Request: email PDF report</button>
          </div>
          <p className="text-xs text-slate-500">The app never sends email itself. n8n workflow 4 waits for the approval, re-checks it via the API, then emails the PDF.</p>
        </div>
      </div>
      {msg && <p role="status" className="mt-3 text-sm text-emerald-700">{msg}</p>}
      <div className="mt-3"><ErrorBox message={error} /></div>
    </Section>
  )
}

function ApprovalQueue({ analysisId, refresh }: { analysisId: string; refresh: number }) {
  const [rows, setRows] = useState<Approval[] | null>(null)
  const [approver, setApprover] = useState('manager@example.com')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const load = useCallback(() => api.approvals().then((r) => setRows(r.filter((x) => x.analysis_id === analysisId))).catch((e) => setError(e.message)), [analysisId])
  useEffect(() => { load() }, [load, refresh])
  const decide = async (id: string, d: 'approve' | 'reject') => {
    setBusy(id + d); setError('')
    try { await api.decide(id, d, approver); await load() } catch (e) { setError((e as Error).message) } finally { setBusy(null) }
  }
  return (
    <Section title="Approval queue" subtitle="Segregation of duties: the approver must be a different person from the requester. Every decision is written to the audit log.">
      <div className="mb-3 flex flex-wrap items-end gap-2">
        <div><label className="label" htmlFor="approver">Approver</label><input id="approver" className="input w-64" value={approver} onChange={(e) => setApprover(e.target.value)} /></div>
      </div>
      <ErrorBox message={error} />
      {!rows ? <Loading text="Loading approvals…" /> : rows.length === 0 ? <p className="text-sm text-slate-500" data-testid="approvals-empty">No approval requests for this analysis yet.</p> : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm" data-testid="approvals-table">
            <thead className="text-left text-slate-500"><tr><th className="py-2">Action</th><th>Requested by</th><th>Status</th><th>Outcome</th><th className="text-right">Decision</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="py-2">{ACTION_LABEL[r.action] ?? r.action}{r.recipient && <div className="text-xs text-slate-500">to {r.recipient}</div>}</td>
                  <td>{r.requested_by}</td>
                  <td><span className={`badge ${STATUS[r.status] ?? ''}`}>{r.status}</span>{r.decided_by && <div className="text-xs text-slate-500">by {r.decided_by}</div>}</td>
                  <td className="max-w-xs text-xs text-slate-500">{r.outcome ? String((r.outcome as { reason?: string }).reason ?? JSON.stringify(r.outcome)) : '—'}</td>
                  <td className="whitespace-nowrap text-right">
                    {r.status === 'pending' ? (
                      <div className="inline-flex gap-2">
                        <button className="btn-primary px-3 py-1" disabled={busy !== null} onClick={() => decide(r.id, 'approve')}>{busy === r.id + 'approve' ? <Spinner /> : 'Approve'}</button>
                        <button className="btn-secondary px-3 py-1" disabled={busy !== null} onClick={() => decide(r.id, 'reject')}>{busy === r.id + 'reject' ? <Spinner /> : 'Reject'}</button>
                      </div>
                    ) : <span className="text-xs text-slate-500">Decided</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Section>
  )
}

export default function Reports() {
  const [refresh, setRefresh] = useState(0)
  return (
    <div className="space-y-6">
      <PageHeader title="Reports" subtitle="Download the executive report as PDF or CSV, and route it to n8n or email — only after human approval." />
      <RequireAnalysis>{(a) => (
        <div className="space-y-6">
          <AnalysisHeader data={a} />
          <Downloads a={a} />
          <RequestActions a={a} onCreated={() => setRefresh((x) => x + 1)} />
          <ApprovalQueue analysisId={a.id} refresh={refresh} />
        </div>
      )}</RequireAnalysis>
    </div>
  )
}
