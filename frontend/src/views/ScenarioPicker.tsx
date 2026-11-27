import { useEffect, useState } from 'react'
import { api, type Scenario } from '../api'
import { ErrorBox, Loading, Spinner } from '../components/ui'
import { useApp } from '../state'

const SECTOR_ACCENT: Record<string, string> = {
  ecommerce: 'from-sky-500 to-indigo-600',
  'professional-services': 'from-violet-500 to-fuchsia-600',
  manufacturing: 'from-amber-500 to-orange-600',
}

export default function ScenarioPicker({ compact = false }: { compact?: boolean }) {
  const { setActiveId, simulateAi, meta } = useApp()
  const [scenarios, setScenarios] = useState<Scenario[] | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { api.scenarios().then(setScenarios).catch((e) => setError(e.message)) }, [])

  const run = async (key: string) => {
    setBusy(key); setError('')
    try {
      const r = await api.loadScenario(key, simulateAi && meta?.mode === 'demo')
      setActiveId(r.analysis_id)
      window.scrollTo({ top: 0 })
    } catch (e) { setError((e as Error).message) } finally { setBusy(null) }
  }

  if (error && !scenarios) return <ErrorBox message={`Could not load demo scenarios: ${error}`} />
  if (!scenarios) return <Loading text="Loading demo scenarios…" />
  return (
    <div className="space-y-3">
      <ErrorBox message={error} />
      <div className={`grid gap-4 ${compact ? 'md:grid-cols-3' : 'md:grid-cols-3'}`}>
        {scenarios.map((s) => (
          <div key={s.key} className="card flex flex-col overflow-hidden p-0" data-testid={`scenario-${s.key}`}>
            <div className={`bg-gradient-to-r ${SECTOR_ACCENT[s.key] ?? 'from-slate-500 to-slate-700'} px-5 py-3 text-white`}>
              <div className="text-xs font-semibold uppercase tracking-wide opacity-90">{s.sector}</div>
              <div className="font-semibold">{s.company_name}</div>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <p className="text-sm text-slate-500">{s.employees} employees · {s.processes} processes</p>
              {!compact && <p className="mt-2 flex-1 text-sm text-slate-600">{s.summary}</p>}
              <p className="mt-2 text-xs text-slate-400">Synthetic dataset: {s.dataset}</p>
              <button className="btn-primary mt-4 justify-center" disabled={busy !== null} onClick={() => run(s.key)}>
                {busy === s.key ? <><Spinner /> Analysing…</> : 'Run demo analysis'}
              </button>
            </div>
          </div>
        ))}
      </div>
      {simulateAi && meta?.mode === 'demo' && <p className="text-xs text-violet-700" data-testid="simulate-note">Simulated AI suggestions are ON (Settings): new demo analyses include clearly labelled, simulated AI estimates for review. No model is called.</p>}
    </div>
  )
}
