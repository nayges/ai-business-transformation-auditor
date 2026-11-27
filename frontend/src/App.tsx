import { useEffect, useState } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import { api } from './api'
import type { Meta } from './types'
import Home from './pages/Home'
import AssessmentWizard from './pages/AssessmentWizard'
import Assessments from './pages/Assessments'
import AnalysisView from './pages/AnalysisView'
import RoiCalculator from './pages/RoiCalculator'
import Approvals from './pages/Approvals'
import Methodology from './pages/Methodology'

const nav = [
  { to: '/', label: 'Overview', end: true },
  { to: '/assessment/new', label: 'New assessment' },
  { to: '/assessments', label: 'Assessments' },
  { to: '/roi-calculator', label: 'ROI calculator' },
  { to: '/approvals', label: 'Approvals' },
  { to: '/methodology', label: 'Methodology' },
]

function ApiKeyBar() {
  const [key, setKey] = useState(sessionStorage.getItem('auditor_api_key') ?? '')
  return (
    <div className="flex items-center justify-center gap-2 border-b border-slate-200 bg-slate-100 px-6 py-2 text-sm">
      <label htmlFor="api-key">API key (production mode, stored for this browser session only)</label>
      <input id="api-key" type="password" className="input w-64" value={key} onChange={(e) => setKey(e.target.value)} />
      <button className="btn-secondary px-3 py-1" onClick={() => { sessionStorage.setItem('auditor_api_key', key); window.location.reload() }}>Save</button>
    </div>
  )
}

export default function App() {
  const [meta, setMeta] = useState<Meta | null>(null)
  const [metaError, setMetaError] = useState('')
  useEffect(() => {
    api.meta().then(setMeta).catch((e) => setMetaError(e.message))
  }, [])

  return (
    <div className="min-h-screen text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-6 px-6 py-3">
          <NavLink to="/" className="flex items-center gap-2 font-semibold text-slate-900">
            <img src="/favicon.svg" alt="" className="h-7 w-7" />
            AI Business Transformation Auditor
          </NavLink>
          <nav className="flex flex-wrap gap-1 text-sm">
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}
                className={({ isActive }) => `rounded-md px-3 py-1.5 ${isActive ? 'bg-indigo-50 font-medium text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`}>
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      {meta?.mode === 'demo' && (
        <div data-testid="demo-banner" className="border-b border-amber-200 bg-amber-50 px-6 py-2 text-center text-sm text-amber-900">
          <strong>Demonstration mode</strong> — recommendations come from a deterministic rule-based engine
          {meta.ai_enabled ? ` plus AI narrative (${meta.ai_model})` : ' (no AI model or API key used)'}. Demo companies are fictional; all figures are calculated estimates, not measured outcomes.
        </div>
      )}
      {meta?.mode === 'production' && <ApiKeyBar />}
      {metaError && <div className="bg-rose-50 px-6 py-2 text-center text-sm text-rose-800">API unavailable: {metaError}</div>}
      <main className="mx-auto max-w-7xl px-6 py-8">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/assessment/new" element={<AssessmentWizard meta={meta} />} />
          <Route path="/assessments" element={<Assessments />} />
          <Route path="/analyses/:id/*" element={<AnalysisView meta={meta} />} />
          <Route path="/roi-calculator" element={<RoiCalculator />} />
          <Route path="/approvals" element={<Approvals />} />
          <Route path="/methodology" element={<Methodology />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        Planning-grade estimates only · Deterministic calculations documented in ROI_METHODOLOGY.md · Engine: {meta?.engine ?? '…'}
      </footer>
    </div>
  )
}
