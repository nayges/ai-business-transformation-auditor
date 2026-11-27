import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { ErrorBox, Loading } from '../components/ui'
import type { Approval } from '../types'

const STATUS: Record<string, string> = { pending: 'bg-amber-100 text-amber-800', approved: 'bg-emerald-100 text-emerald-800', dispatched: 'bg-emerald-100 text-emerald-800', rejected: 'bg-slate-200 text-slate-700', failed: 'bg-rose-100 text-rose-800' }

export default function Approvals() {
  const [rows, setRows] = useState<Approval[] | null>(null)
  const [approver, setApprover] = useState('manager@example.com')
  const [error, setError] = useState('')
  const load = () => api.approvals().then(setRows).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])
  const decide = async (id: string, d: 'approve' | 'reject') => {
    setError('')
    try { await api.decide(id, d, approver); load() } catch (e) { setError((e as Error).message) }
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Human approval queue</h1>
      <p className="text-sm text-slate-500">Consequential actions wait here. Requesters cannot approve their own requests (segregation of duties). Every decision is written to the audit log.</p>
      <div className="max-w-sm"><label className="label" htmlFor="approver">Acting approver</label><input id="approver" className="input" value={approver} onChange={(e) => setApprover(e.target.value)} /></div>
      <ErrorBox message={error} />
      {!rows ? <Loading /> : rows.length === 0 ? <p className="text-slate-500">No approval requests.</p> : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-sm" data-testid="approvals-table">
            <thead className="bg-slate-50 text-left text-slate-500"><tr><th className="px-4 py-2">Action</th><th>Analysis</th><th>Requested by</th><th>Status</th><th>Outcome</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2">{r.action}</td>
                  <td><Link className="text-indigo-700 hover:underline" to={`/analyses/${r.analysis_id}`}>{r.analysis_id.slice(0, 8)}</Link></td>
                  <td>{r.requested_by}</td>
                  <td><span className={`badge ${STATUS[r.status]}`} data-testid="approval-status">{r.status}</span>{r.decided_by && <div className="text-xs text-slate-500">by {r.decided_by}</div>}</td>
                  <td className="max-w-xs text-xs text-slate-600">{r.outcome ? String((r.outcome as Record<string, unknown>).reason ?? JSON.stringify(r.outcome)) : '—'}</td>
                  <td className="space-x-2 pr-4 text-right">{r.status === 'pending' && <><button className="btn-primary px-3 py-1" onClick={() => decide(r.id, 'approve')}>Approve</button><button className="btn-secondary px-3 py-1" onClick={() => decide(r.id, 'reject')}>Reject</button></>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
