import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { api, type AssessmentSummary } from '../api'
import { useApp } from '../state'

const ICONS: Record<string, string> = {
  overview: 'M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z',
  assessment: 'M9 2h6a1 1 0 011 1v1h3v18H5V4h3V3a1 1 0 011-1zm0 2v2h6V4H9zm-1 7h8v2H8v-2zm0 4h8v2H8v-2z',
  opportunities: 'M12 2l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 16.8 6.1 20l1.3-6.6L2.5 8.9l6.6-.8L12 2z',
  roi: 'M4 20V10h3v10H4zm6 0V4h3v16h-3zm6 0v-7h3v7h-3z',
  roadmap: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6zm6-.8v12.6l6 3V8.2l-6-3z',
  risk: 'M12 2l9 4v6c0 5-3.8 9.4-9 10-5.2-.6-9-5-9-10V6l9-4zm-1 6v5h2V8h-2zm0 7v2h2v-2h-2z',
  reports: 'M6 2h9l5 5v15H6V2zm8 1.5V8h4.5L14 3.5zM8 12h8v2H8v-2zm0 4h8v2H8v-2z',
  settings: 'M19.4 13a7.5 7.5 0 000-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 00-1.7-1L15 3h-4l-.3 2.9a7.6 7.6 0 00-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 000 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1L11 21h4l.3-2.9c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5-2.1-1.6zM13 15.5a3.5 3.5 0 110-7 3.5 3.5 0 010 7z',
}

const NAV = [
  { to: '/', label: 'Overview', icon: 'overview', end: true },
  { to: '/assessment', label: 'Business Assessment', icon: 'assessment' },
  { to: '/opportunities', label: 'Automation Opportunities', icon: 'opportunities' },
  { to: '/roi', label: 'ROI Calculator', icon: 'roi' },
  { to: '/roadmap', label: 'Transformation Roadmap', icon: 'roadmap' },
  { to: '/risk', label: 'Risk Assessment', icon: 'risk' },
  { to: '/reports', label: 'Reports', icon: 'reports' },
  { to: '/settings', label: 'Settings', icon: 'settings' },
]

function Icon({ name, className = 'h-5 w-5' }: { name: string; className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden><path d={ICONS[name]} /></svg>
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useApp()
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button type="button" data-testid="theme-toggle" aria-label={`Switch to ${next} mode`} aria-pressed={theme === 'dark'}
      onClick={() => setTheme(next)}
      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50">
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
        {theme === 'dark'
          ? <><circle cx="12" cy="12" r="4" /><path d="M12 1.5v3M12 19.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M1.5 12h3M19.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></>
          : <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />}
      </svg>
      {!compact && <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>}
    </button>
  )
}

function ActiveAnalysisPicker() {
  const { activeId, setActiveId, analysis } = useApp()
  const [rows, setRows] = useState<AssessmentSummary[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => { api.listAssessments().then(setRows).catch((e) => setError(e.message)) }, [activeId, analysis?.id])
  const options = (rows ?? []).filter((r) => r.latest_analysis_id)
  return (
    <div className="px-3">
      <label htmlFor="active-analysis" className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-400">Active analysis</label>
      {error ? <p className="text-xs text-rose-400">{error}</p> : (
        <select id="active-analysis" data-testid="active-analysis" className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-sm text-slate-100"
          value={activeId ?? ''} onChange={(e) => setActiveId(e.target.value || null)}>
          <option value="">{rows === null ? 'Loading…' : options.length ? 'None selected' : 'No analyses yet'}</option>
          {options.map((r) => <option key={r.id} value={r.latest_analysis_id!}>{r.company_name}</option>)}
        </select>
      )}
    </div>
  )
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { meta } = useApp()
  return (
    <div className="flex h-full flex-col gap-5 bg-slate-900 py-5 text-slate-200">
      <div className="flex items-center gap-2 px-5 font-semibold text-white">
        <img src="/favicon.svg" alt="" className="h-7 w-7" />
        <span className="leading-tight">AI Business<br />Transformation Auditor</span>
      </div>
      <ActiveAnalysisPicker />
      <nav aria-label="Main" className="flex flex-1 flex-col gap-0.5 px-2">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end} onClick={onNavigate} data-testid={`nav-${n.icon}`}
            className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${isActive ? 'bg-indigo-600 font-medium text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}>
            <Icon name={n.icon} />{n.label}
          </NavLink>
        ))}
      </nav>
      <div className="space-y-1 px-5 text-xs text-slate-400">
        <div>Mode: <span data-testid="mode-label" className="font-medium text-slate-200">{meta?.mode ?? '…'}</span></div>
        <div>Engine: {meta?.engine ?? '…'}</div>
      </div>
    </div>
  )
}

function ApiKeyBar() {
  const [key, setKey] = useState(sessionStorage.getItem('auditor_api_key') ?? '')
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 border-b border-slate-200 bg-slate-100 px-4 py-2 text-sm">
      <label htmlFor="api-key">API key (production mode; kept for this browser session only)</label>
      <input id="api-key" type="password" autoComplete="off" className="input w-64" value={key} onChange={(e) => setKey(e.target.value)} />
      <button className="btn-secondary px-3 py-1" onClick={() => { sessionStorage.setItem('auditor_api_key', key); window.location.reload() }}>Save</button>
    </div>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const { meta, metaError, notice, clearNotice } = useApp()
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  useEffect(() => setOpen(false), [loc.pathname])
  return (
    <div className="flex min-h-screen text-slate-800">
      <aside className="hidden w-64 shrink-0 bg-slate-900 lg:block"><div className="sticky top-0 h-screen overflow-y-auto"><Sidebar /></div></aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button className="absolute inset-0 bg-slate-900/60" aria-label="Close menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 max-w-[85%] shadow-xl" data-testid="mobile-sidebar"><Sidebar onNavigate={() => setOpen(false)} /></div>
        </div>
      )}
      <div className="min-w-0 flex-1 overflow-x-clip">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-2.5 backdrop-blur sm:px-6">
          <button className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden" aria-label="Open menu" data-testid="menu-button" onClick={() => setOpen(true)}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden><path d="M3 6h18v2H3V6zm0 5h18v2H3v-2zm0 5h18v2H3v-2z" /></svg>
          </button>
          <span className="truncate font-semibold text-slate-900 lg:hidden">AI Transformation Auditor</span>
          <div className="ml-auto flex items-center gap-2">
            {meta && <span className={`badge hidden sm:inline-block ${meta.mode === 'demo' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{meta.mode === 'demo' ? 'Demo mode' : 'Production mode'}</span>}
            <ThemeToggle compact />
          </div>
        </header>
        {meta?.mode === 'demo' && (
          <div data-testid="demo-banner" className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900 sm:text-sm">
            <strong>Demonstration mode</strong> — figures come from a deterministic rule-based engine
            {meta.ai_enabled ? ` plus AI narrative (${meta.ai_model})` : ' (no AI model or API key used)'}. Demo companies are fictional; all figures are calculated estimates, not measured outcomes.
          </div>
        )}
        {meta?.mode === 'production' && <ApiKeyBar />}
        {metaError && <div role="alert" className="bg-rose-50 px-4 py-2 text-center text-sm text-rose-800">API unavailable: {metaError}</div>}
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
          {notice && (
            <div role="alert" data-testid="notice" className="mb-6 flex items-start justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              <span>{notice}</span><button className="text-xs font-medium underline" onClick={clearNotice}>Dismiss</button>
            </div>
          )}
          {children}
        </main>
        <footer className="border-t border-slate-200 px-4 py-6 text-center text-xs text-slate-500">
          Planning-grade estimates only · Deterministic calculations documented in ROI_METHODOLOGY.md · Engine: {meta?.engine ?? '…'}
        </footer>
      </div>
    </div>
  )
}
