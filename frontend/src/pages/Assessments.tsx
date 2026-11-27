import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type AssessmentSummary } from '../api'
import { ErrorBox, Loading } from '../components/ui'
import { money } from '../format'

export default function Assessments() {
  const [rows, setRows] = useState<AssessmentSummary[] | null>(null)
  const [error, setError] = useState('')
  const load = () => api.listAssessments().then(setRows).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])
  const remove = async (id: string) => {
    if (!confirm('Delete this assessment and its analyses?')) return
    try { await api.deleteAssessment(id); load() } catch (e) { setError((e as Error).message) }
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Assessments</h1><Link className="btn-primary" to="/assessment/new">New assessment</Link></div>
      <ErrorBox message={error} />
      {!rows ? <Loading /> : rows.length === 0 ? <p className="text-slate-500">No assessments yet. Run a demo scenario from the Overview page.</p> : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-sm" data-testid="assessments-table">
            <thead className="bg-slate-50 text-left text-slate-500"><tr><th className="px-4 py-2">Company</th><th>Industry</th><th className="text-right">Processes</th><th className="text-right">Readiness</th><th className="text-right">Net benefit/yr</th><th>Created</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-2 font-medium">{r.latest_analysis_id ? <Link className="text-indigo-700 hover:underline" to={`/analyses/${r.latest_analysis_id}`}>{r.company_name}</Link> : r.company_name} {r.is_demo && <span className="badge ml-1 bg-amber-100 text-amber-800">demo</span>}</td>
                  <td>{r.industry}</td><td className="text-right">{r.processes}</td><td className="text-right">{r.readiness ?? '—'}</td><td className="text-right">{money(r.annual_net_benefit)}</td>
                  <td>{new Date(r.created_at).toLocaleString()}</td>
                  <td className="pr-4 text-right"><button className="text-xs text-rose-600 hover:underline" onClick={() => remove(r.id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
