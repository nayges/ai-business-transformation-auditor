import { useEffect, useState } from 'react'
import { api, type AssessmentSummary } from '../api'
import { RequireAnalysis } from '../components/RequireAnalysis'
import { EmptyState, ErrorBox, Kpi, Loading, PageHeader, Section } from '../components/ui'
import { label, money, num } from '../format'
import { useApp } from '../state'
import type { Analysis } from '../types'
import AssessmentWizard from '../views/AssessmentWizard'

const REV_LABEL: Record<string, string> = { under_1m: '< $1M', '1m_10m': '$1M–10M', '10m_50m': '$10M–50M', '50m_250m': '$50M–250M', '250m_1b': '$250M–1B', over_1b: '> $1B' }

const TABS = [['current', 'Current assessment'], ['new', 'New assessment'], ['all', 'All assessments']] as const
type Tab = (typeof TABS)[number][0]

function Current({ a }: { a: Analysis }) {
  const s = a.assessment_summary
  if (!s) return <EmptyState title="Assessment details not stored">This analysis was created by an older version. Re-run it from <em>All assessments</em>.</EmptyState>
  const totalHours = a.portfolio.expected.current_monthly_hours
  return (
    <div className="space-y-6" data-testid="assessment-details">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Kpi label="Employees" value={num(s.employees)} hint={`Revenue ${REV_LABEL[s.revenue_range] ?? label(s.revenue_range)}`} />
        <Kpi label="Processes assessed" value={s.processes.length} hint={`${num(totalHours)} staff hours / month today`} />
        <Kpi label="Technology readiness" value={`${s.technology_readiness}/5`} hint={`Data availability ${s.data_availability}/5`} />
        <Kpi label="Readiness score" value={`${a.readiness.score}/100`} hint={`${a.readiness.band} automation readiness`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Company profile">
          <dl className="grid grid-cols-1 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
            <dt className="text-slate-500">Industry</dt><dd className="sm:col-span-2">{s.industry}</dd>
            <dt className="text-slate-500">Departments</dt><dd className="sm:col-span-2">{s.departments.join(', ')}</dd>
            <dt className="text-slate-500">Existing systems</dt><dd className="sm:col-span-2">{s.existing_systems.join(', ') || '—'}</dd>
            <dt className="text-slate-500">Compliance</dt><dd className="sm:col-span-2">{s.compliance_requirements.join(', ') || 'None declared'}</dd>
            <dt className="text-slate-500">Personal data</dt><dd className="sm:col-span-2">{s.handles_personal_data ? 'Yes' : 'No'}</dd>
            <dt className="text-slate-500">Default hourly cost</dt><dd className="sm:col-span-2">{money(s.default_hourly_cost)}</dd>
            <dt className="text-slate-500">Cash realisation</dt><dd className="sm:col-span-2">{s.cash_realization_pct}% of released capacity</dd>
          </dl>
        </Section>
        <Section title="Bottlenecks reported">
          {s.bottlenecks.length ? <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{s.bottlenecks.map((b) => <li key={b}>{b}</li>)}</ul> : <p className="text-sm text-slate-500">None reported.</p>}
          <h3 className="mt-4 text-sm font-semibold text-slate-900">Readiness components</h3>
          <div className="mt-2 space-y-2">
            {Object.entries(a.readiness.components).map(([k, v]) => (
              <div key={k} className="flex items-center gap-2 text-xs">
                <span className="w-40 text-slate-600">{label(k)}</span>
                <div className="h-2 flex-1 rounded bg-slate-100"><div className="h-2 rounded bg-indigo-500" style={{ width: `${Math.min(100, v)}%` }} /></div>
                <span className="w-10 text-right text-slate-500">{Math.round(v)}</span>
              </div>
            ))}
          </div>
        </Section>
      </div>
      <Section title="Process inventory" subtitle="As submitted (demo: 12-month averages from the synthetic dataset)">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm" data-testid="process-table">
            <thead className="text-left text-slate-500"><tr><th className="py-2">Process</th><th>Department</th><th>Category</th><th className="text-right">Volume / mo</th><th className="text-right">Min / item</th><th className="text-right">Hours / mo</th><th className="text-right">$/h</th><th className="text-right">Error %</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {s.processes.map((p) => (
                <tr key={p.name}><td className="py-2 font-medium">{p.name}</td><td>{p.department}</td><td>{label(p.category)}</td>
                  <td className="text-right">{num(p.monthly_volume)}</td><td className="text-right">{num(p.avg_minutes_per_transaction, 1)}</td>
                  <td className="text-right">{num((p.monthly_volume * p.avg_minutes_per_transaction) / 60, 1)}</td>
                  <td className="text-right">{money(p.hourly_cost)}</td><td className="text-right">{p.error_rate_pct ?? 0}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  )
}

function AllAssessments() {
  const { activeId, setActiveId, simulateAi, meta } = useApp()
  const [rows, setRows] = useState<AssessmentSummary[] | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const load = () => api.listAssessments().then(setRows).catch((e) => setError(e.message))
  useEffect(() => { load() }, [])
  const remove = async (r: AssessmentSummary) => {
    if (!confirm(`Delete "${r.company_name}" and its analyses?`)) return
    setBusy(r.id)
    try { await api.deleteAssessment(r.id); if (r.latest_analysis_id === activeId) setActiveId(null); await load() } catch (e) { setError((e as Error).message) } finally { setBusy(null) }
  }
  const rerun = async (r: AssessmentSummary) => {
    setBusy(r.id); setError('')
    try { const x = await api.reanalyze(r.id, simulateAi && meta?.mode === 'demo'); setActiveId(x.analysis_id); await load() } catch (e) { setError((e as Error).message) } finally { setBusy(null) }
  }
  if (!rows && !error) return <Loading />
  return (
    <div className="space-y-3">
      <ErrorBox message={error} />
      {rows && rows.length === 0 ? <EmptyState title="No assessments yet">Run a demo scenario on the Overview page or use <em>New assessment</em>.</EmptyState> : rows && (
        <div className="card overflow-x-auto p-0">
          <table className="w-full min-w-[720px] text-sm" data-testid="assessments-table">
            <thead className="text-left text-slate-500"><tr><th className="px-4 py-2">Company</th><th>Industry</th><th className="text-right">Processes</th><th className="text-right">Readiness</th><th className="text-right">Net benefit/yr</th><th>Created</th><th className="pr-4 text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.id} className={r.latest_analysis_id === activeId ? 'bg-indigo-50' : ''}>
                  <td className="px-4 py-2 font-medium">{r.company_name} {r.is_demo && <span className="badge ml-1 bg-amber-100 text-amber-800">demo</span>}</td>
                  <td>{r.industry}</td><td className="text-right">{r.processes}</td><td className="text-right">{r.readiness ?? '—'}</td><td className="text-right">{money(r.annual_net_benefit)}</td>
                  <td>{new Date(r.created_at).toLocaleString()}</td>
                  <td className="space-x-3 whitespace-nowrap pr-4 text-right text-xs">
                    {r.latest_analysis_id && r.latest_analysis_id !== activeId && <button className="text-indigo-700 hover:underline" onClick={() => setActiveId(r.latest_analysis_id)}>Open</button>}
                    {r.latest_analysis_id === activeId && <span className="text-slate-500">Active</span>}
                    <button className="text-indigo-700 hover:underline disabled:opacity-50" disabled={busy === r.id} onClick={() => rerun(r)}>Re-analyse</button>
                    <button className="text-rose-600 hover:underline disabled:opacity-50" disabled={busy === r.id} onClick={() => remove(r)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default function BusinessAssessment() {
  const { activeId } = useApp()
  const [tab, setTab] = useState<Tab>(activeId ? 'current' : 'new')
  return (
    <div className="space-y-6">
      <PageHeader title="Business Assessment" subtitle="Company profile, process inventory, volumes, costs, readiness and compliance." />
      <div role="tablist" className="flex flex-wrap gap-1 border-b border-slate-200">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === k ? 'border-indigo-600 font-medium text-indigo-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}>{l}</button>
        ))}
      </div>
      {tab === 'current' && <RequireAnalysis>{(a) => <Current a={a} />}</RequireAnalysis>}
      {tab === 'new' && <AssessmentWizard />}
      {tab === 'all' && <AllAssessments />}
    </div>
  )
}
