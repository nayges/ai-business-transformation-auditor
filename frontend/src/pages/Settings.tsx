import { useState } from 'react'
import { EmptyState, Loading, PageHeader, Section } from '../components/ui'
import { useApp, type Theme } from '../state'

function Row({ k, v, testId }: { k: string; v: React.ReactNode; testId?: string }) {
  return <div className="flex flex-wrap justify-between gap-2 py-2"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-slate-900" data-testid={testId}>{v}</dd></div>
}

const Yes = ({ on, yes = 'Present', no = 'Not set' }: { on: boolean; yes?: string; no?: string }) =>
  <span className={`badge ${on ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>{on ? yes : no}</span>

export default function Settings() {
  const { meta, metaError, theme, setTheme, simulateAi, setSimulateAi, reviewer, setReviewer, setActiveId } = useApp()
  const [sessionKey, setSessionKey] = useState(sessionStorage.getItem('auditor_api_key') ?? '')
  const [saved, setSaved] = useState('')
  const flash = (m: string) => { setSaved(m); setTimeout(() => setSaved(''), 2500) }
  const c = meta?.config

  if (metaError) return <EmptyState title="Settings unavailable">Could not reach the API: {metaError}. Start the backend and reload.</EmptyState>
  if (!meta) return <Loading text="Loading configuration…" />

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Preferences are stored in this browser. Server configuration is read-only here and comes from environment variables." />
      {saved && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{saved}</p>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Appearance">
          <fieldset className="flex flex-wrap gap-3" data-testid="theme-setting">
            <legend className="sr-only">Theme</legend>
            {(['light', 'dark'] as Theme[]).map((t) => (
              <label key={t} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm ${theme === t ? 'border-indigo-500 bg-indigo-50 text-indigo-800' : 'border-slate-300 text-slate-700'}`}>
                <input type="radio" name="theme" value={t} checked={theme === t} onChange={() => setTheme(t)} />
                {t === 'light' ? 'Light' : 'Dark'}
              </label>
            ))}
          </fieldset>
          <p className="mt-2 text-xs text-slate-500">Saved in this browser (localStorage) and applied before the page renders.</p>
        </Section>

        <Section title="Mode">
          <dl className="divide-y divide-slate-100 text-sm">
            <Row k="Application mode" testId="settings-mode" v={<span className={`badge ${meta.mode === 'demo' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>{meta.mode}</span>} />
            <Row k="Authentication" v={c?.auth_required ? 'X-API-Key required for API calls' : 'Not required (demo)'} />
            <Row k="Engine" v={meta.engine} />
          </dl>
          <p className="mt-2 text-xs text-slate-500">
            {meta.mode === 'demo'
              ? 'Demo mode: no login, fictional sample scenarios, deterministic engine. Do not enter real confidential data. Set APP_MODE=production and ADMIN_API_KEY on the server for real use.'
              : 'Production mode: write and admin endpoints require the API key; simulated AI is disabled.'}
          </p>
        </Section>

        <Section title="AI provider" subtitle="Status only — keys are never sent to the browser">
          <dl className="divide-y divide-slate-100 text-sm" data-testid="ai-config">
            <Row k="Provider" v={c?.ai_provider ?? '—'} />
            <Row k="AI enrichment active" v={<Yes on={meta.ai_enabled} yes="Yes" no="No" />} />
            <Row k="Model" v={c?.ai_model_configured ?? '—'} />
            <Row k="Endpoint host" v={c?.ai_base_url_host || '—'} />
            <Row k="AI API key" testId="ai-key-status" v={<Yes on={!!c?.ai_api_key_present} />} />
          </dl>
          <p className="mt-2 text-xs text-slate-500">To enable: set AI_PROVIDER=openai-compatible, AI_BASE_URL, AI_MODEL and AI_API_KEY on the server, then restart. AI output is limited to narrative and review-gated estimates; financial totals stay deterministic.</p>
        </Section>

        <Section title="Security & integrations">
          <dl className="divide-y divide-slate-100 text-sm">
            <Row k="Admin API key (server)" testId="admin-key-status" v={<Yes on={!!c?.admin_api_key_present} />} />
            <Row k="API key in this browser session" v={<Yes on={!!sessionStorage.getItem('auditor_api_key')} yes="Stored" no="None" />} />
            <Row k="n8n webhook" v={c?.n8n_webhook_host ? <span>configured ({c.n8n_webhook_host})</span> : <Yes on={false} />} />
            <Row k="Rate limit" v={`${c?.rate_limit_per_minute ?? '—'} requests / minute / client`} />
            <Row k="Max request body" v={c ? `${Math.round(c.max_request_bytes / 1024)} KB` : '—'} />
          </dl>
          {meta.mode === 'production' && (
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <div className="flex-1"><label htmlFor="settings-api-key" className="label">API key for this browser session</label>
                <input id="settings-api-key" type="password" autoComplete="off" className="input" value={sessionKey} onChange={(e) => setSessionKey(e.target.value)} /></div>
              <button className="btn-primary" onClick={() => { sessionStorage.setItem('auditor_api_key', sessionKey); flash('API key stored for this session.') }}>Save</button>
              <button className="btn-secondary" onClick={() => { sessionStorage.removeItem('auditor_api_key'); setSessionKey(''); flash('API key cleared.') }}>Clear</button>
            </div>
          )}
        </Section>

        <Section title="AI estimate review">
          <label htmlFor="settings-reviewer" className="label">Reviewer name (used when approving or rejecting AI estimates)</label>
          <input id="settings-reviewer" className="input" placeholder="Your name or email" value={reviewer} onChange={(e) => setReviewer(e.target.value)} />
          <div className="mt-4">
            <label className={`flex items-start gap-3 text-sm ${c?.simulated_ai_available ? '' : 'opacity-50'}`}>
              <input type="checkbox" data-testid="simulate-ai-toggle" className="mt-1" disabled={!c?.simulated_ai_available} checked={simulateAi && !!c?.simulated_ai_available}
                onChange={(e) => { setSimulateAi(e.target.checked); flash(e.target.checked ? 'Simulated AI suggestions enabled for new demo analyses.' : 'Simulated AI suggestions disabled.') }} />
              <span><strong>Simulated AI suggestions (demo only)</strong><br />
                <span className="text-slate-500">New demo analyses include labelled, simulated AI estimates so the review workflow can be tried without an API key. No model is called. Unavailable in production mode.</span></span>
            </label>
          </div>
        </Section>

        <Section title="Local data">
          <p className="text-sm text-slate-600">Clears the theme, active analysis, reviewer name and simulated-AI preference stored in this browser. Server data is not affected.</p>
          <button className="btn-secondary mt-3" data-testid="reset-preferences" onClick={() => { setTheme('light'); setSimulateAi(false); setReviewer(''); setActiveId(null); flash('Local preferences reset.') }}>Reset local preferences</button>
        </Section>
      </div>
    </div>
  )
}
