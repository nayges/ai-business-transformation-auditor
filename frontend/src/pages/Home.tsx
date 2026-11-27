import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../api'
import { ErrorBox } from '../components/ui'

type Scenario = { key: string; company_name: string; industry: string; employees: number; processes: number; summary: string }

export default function Home() {
  const [scenarios, setScenarios] = useState<Scenario[]>([])
  const [loading, setLoading] = useState<string | null>(null)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => { api.scenarios().then(setScenarios).catch((e) => setError(e.message)) }, [])

  const run = async (key: string) => {
    setLoading(key); setError('')
    try {
      const r = await api.loadScenario(key)
      navigate(`/analyses/${r.analysis_id}`)
    } catch (e) { setError((e as Error).message) } finally { setLoading(null) }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-700 p-8 text-white shadow">
        <h1 className="text-3xl font-bold">Find where AI and automation actually pay off</h1>
        <p className="mt-3 max-w-3xl text-indigo-100">
          Assess business processes, identify automation opportunities across nine departments, calculate ROI with
          transparent deterministic formulas, and plan a governed roadmap — with human approval for consequential actions.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/assessment/new" className="btn bg-white text-indigo-700 hover:bg-indigo-50">Start an assessment</Link>
          <Link to="/methodology" className="btn border border-indigo-300 text-white hover:bg-indigo-500">How the numbers work</Link>
        </div>
      </section>

      <ErrorBox message={error} />

      <section>
        <h2 className="mb-1 text-lg font-semibold">Demo scenarios</h2>
        <p className="mb-4 text-sm text-slate-500">Three <strong>fictional</strong> companies with invented data. Loading one runs the full analysis pipeline.</p>
        <div className="grid gap-4 md:grid-cols-3">
          {scenarios.map((s) => (
            <div key={s.key} className="card flex flex-col" data-testid={`scenario-${s.key}`}>
              <span className="badge mb-2 w-fit bg-amber-100 text-amber-800">Fictional</span>
              <h3 className="font-semibold text-slate-900">{s.company_name}</h3>
              <p className="text-sm text-slate-500">{s.industry} · {s.employees} employees · {s.processes} processes</p>
              <p className="mt-2 flex-1 text-sm text-slate-600">{s.summary}</p>
              <button className="btn-primary mt-4" disabled={loading !== null} onClick={() => run(s.key)}>
                {loading === s.key ? 'Analysing…' : 'Run demo analysis'}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-4">
        {[
          ['Assessment', 'Multi-step intake of company profile, processes, volumes, costs, readiness and compliance.'],
          ['Opportunity engine', 'Rule-based recommendations per process with complexity, cost, savings, risks and oversight.'],
          ['Deterministic ROI', 'Conservative / expected / optimistic scenarios; capacity value separated from cash savings.'],
          ['Governance', 'Nine risk dimensions with mitigations, plus approval gates before workflow dispatch.'],
        ].map(([t, d]) => (
          <div key={t} className="card"><h3 className="font-semibold">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></div>
        ))}
      </section>
    </div>
  )
}
