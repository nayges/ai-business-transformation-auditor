import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../api'
import { ErrorBox } from '../components/ui'
import { label } from '../format'
import { useApp } from '../state'
import type { ProcessForm } from '../types'

const STEPS = ['Company', 'Organisation', 'Processes', 'Readiness & compliance', 'Review']

const emptyProcess = (): ProcessForm => ({
  name: '', department: 'operations', category: 'data_entry', description: '',
  monthly_volume: '', avg_minutes_per_transaction: '', hourly_cost: '', error_rate_pct: '', systems_involved: '',
})

const FALLBACK_DEPTS = ['sales', 'marketing', 'customer_service', 'finance', 'human_resources', 'operations', 'it', 'procurement', 'executive']
const FALLBACK_CATS = ['data_entry', 'document_processing', 'customer_inquiry', 'reporting', 'approval_workflow', 'scheduling', 'reconciliation', 'communication', 'lead_management', 'content_creation', 'it_support', 'onboarding']
const FALLBACK_REV = ['under_1m', '1m_10m', '10m_50m', '50m_250m', '250m_1b', 'over_1b']
const FALLBACK_COMP = ['GDPR', 'PIPEDA', 'HIPAA', 'SOX', 'PCI-DSS', 'ISO 27001', 'SOC 2', 'EU AI Act', 'None']
const REV_LABEL: Record<string, string> = { under_1m: '< $1M', '1m_10m': '$1M–10M', '10m_50m': '$10M–50M', '50m_250m': '$50M–250M', '250m_1b': '$250M–1B', over_1b: '> $1B' }

const splitList = (s: string, sep = /[,\n]/) => s.split(sep).map((x) => x.trim()).filter(Boolean)

export default function AssessmentWizard() {
  const navigate = useNavigate()
  const { meta, setActiveId, simulateAi } = useApp()
  const depts = meta?.departments ?? FALLBACK_DEPTS.map((d) => ({ value: d, label: label(d) }))
  const cats = meta?.process_categories ?? FALLBACK_CATS
  const revs = meta?.revenue_ranges ?? FALLBACK_REV
  const comps = meta?.compliance_options ?? FALLBACK_COMP

  const [step, setStep] = useState(0)
  const [company, setCompany] = useState({ company_name: '', industry: '', employees: '' as number | '', revenue_range: '10m_50m' })
  const [org, setOrg] = useState({ departments: [] as string[], existing_systems: '', bottlenecks: '', default_hourly_cost: '' as number | '' })
  const [processes, setProcesses] = useState<ProcessForm[]>([emptyProcess()])
  const [ready, setReady] = useState({ technology_readiness: 3, data_availability: 3, compliance_requirements: [] as string[], handles_personal_data: false, cash_realization_pct: 25 })
  const [errors, setErrors] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)

  const validate = (s: number): string[] => {
    const e: string[] = []
    if (s === 0) {
      if (company.company_name.trim().length < 2) e.push('Company name must be at least 2 characters.')
      if (company.industry.trim().length < 2) e.push('Industry is required.')
      if (company.employees === '' || Number(company.employees) < 1) e.push('Number of employees must be at least 1.')
    }
    if (s === 1) {
      if (org.departments.length === 0) e.push('Select at least one department.')
      if (org.default_hourly_cost === '' || Number(org.default_hourly_cost) <= 0) e.push('Default hourly cost must be greater than 0.')
    }
    if (s === 2) {
      processes.forEach((p, i) => {
        const n = `Process ${i + 1}`
        if (p.name.trim().length < 2) e.push(`${n}: name is required.`)
        if (p.monthly_volume === '' || Number(p.monthly_volume) < 0) e.push(`${n}: monthly volume must be 0 or more.`)
        if (p.avg_minutes_per_transaction === '' || Number(p.avg_minutes_per_transaction) < 0) e.push(`${n}: processing time must be 0 or more.`)
        if (p.hourly_cost !== '' && Number(p.hourly_cost) < 0) e.push(`${n}: hourly cost cannot be negative.`)
        if (p.error_rate_pct !== '' && (Number(p.error_rate_pct) < 0 || Number(p.error_rate_pct) > 100)) e.push(`${n}: error rate must be between 0 and 100.`)
      })
    }
    return e
  }

  const next = () => {
    const e = validate(step)
    setErrors(e)
    if (e.length === 0) setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  const payload = () => ({
    company_name: company.company_name,
    industry: company.industry,
    employees: Number(company.employees),
    revenue_range: company.revenue_range,
    departments: org.departments,
    existing_systems: splitList(org.existing_systems),
    bottlenecks: splitList(org.bottlenecks, /\n/),
    default_hourly_cost: Number(org.default_hourly_cost),
    processes: processes.map((p) => ({
      name: p.name, department: p.department, category: p.category, description: p.description,
      monthly_volume: Number(p.monthly_volume), avg_minutes_per_transaction: Number(p.avg_minutes_per_transaction),
      hourly_cost: p.hourly_cost === '' ? null : Number(p.hourly_cost),
      error_rate_pct: p.error_rate_pct === '' ? 0 : Number(p.error_rate_pct),
      systems_involved: splitList(p.systems_involved),
    })),
    ...ready,
  })

  const submit = async () => {
    for (let s = 0; s < 3; s++) {
      const e = validate(s)
      if (e.length) { setErrors(e); setStep(s); return }
    }
    setSubmitting(true); setErrors([])
    try {
      const r = await api.createAssessment(payload(), simulateAi && meta?.mode === 'demo')
      setActiveId(r.analysis_id)
      navigate('/')
    } catch (err) {
      const e = err as ApiError
      setErrors(e.errors?.length ? e.errors.map((x) => `${x.loc.slice(1).join(' › ')}: ${x.msg}`) : [e.message])
    } finally { setSubmitting(false) }
  }

  const updateProcess = (i: number, patch: Partial<ProcessForm>) => setProcesses((ps) => ps.map((p, j) => (j === i ? { ...p, ...patch } : p)))
  const toggle = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

  return (
    <div className="mx-auto max-w-4xl space-y-6" data-testid="assessment-wizard">
      <p className="text-sm text-slate-500">Inputs are validated on the client and again on the server. Avoid entering confidential or personal data.</p>
      <ol className="flex flex-wrap gap-2" aria-label="Progress">
        {STEPS.map((s, i) => (
          <li key={s} className={`badge px-3 py-1 text-sm ${i === step ? 'bg-indigo-600 text-white' : i < step ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>{i + 1}. {s}</li>
        ))}
      </ol>
      {errors.length > 0 && <ErrorBox message={errors.join(' ')} />}

      <div className="card space-y-4">
        {step === 0 && (
          <div className="grid gap-4 md:grid-cols-2">
            <div><label className="label" htmlFor="company_name">Company name</label><input id="company_name" className="input" value={company.company_name} onChange={(e) => setCompany({ ...company, company_name: e.target.value })} /></div>
            <div><label className="label" htmlFor="industry">Industry</label><input id="industry" className="input" value={company.industry} onChange={(e) => setCompany({ ...company, industry: e.target.value })} /></div>
            <div><label className="label" htmlFor="employees">Number of employees</label><input id="employees" type="number" min={1} className="input" value={company.employees} onChange={(e) => setCompany({ ...company, employees: e.target.value === '' ? '' : Number(e.target.value) })} /></div>
            <div><label className="label" htmlFor="revenue_range">Annual revenue range</label>
              <select id="revenue_range" className="input" value={company.revenue_range} onChange={(e) => setCompany({ ...company, revenue_range: e.target.value })}>
                {revs.map((r) => <option key={r} value={r}>{REV_LABEL[r] ?? r}</option>)}
              </select></div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <fieldset><legend className="label">Departments in scope</legend>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                {depts.map((d) => (
                  <label key={d.value} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={org.departments.includes(d.value)} onChange={() => setOrg({ ...org, departments: toggle(org.departments, d.value) })} />{d.label}</label>
                ))}
              </div></fieldset>
            <div><label className="label" htmlFor="systems">Existing software systems (comma-separated)</label><input id="systems" className="input" placeholder="e.g. Salesforce, NetSuite, Zendesk" value={org.existing_systems} onChange={(e) => setOrg({ ...org, existing_systems: e.target.value })} /></div>
            <div><label className="label" htmlFor="bottlenecks">Operational bottlenecks (one per line)</label><textarea id="bottlenecks" rows={3} className="input" value={org.bottlenecks} onChange={(e) => setOrg({ ...org, bottlenecks: e.target.value })} /></div>
            <div className="max-w-xs"><label className="label" htmlFor="hourly">Default fully-loaded hourly employee cost (USD)</label><input id="hourly" type="number" min={0} className="input" value={org.default_hourly_cost} onChange={(e) => setOrg({ ...org, default_hourly_cost: e.target.value === '' ? '' : Number(e.target.value) })} /></div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            {processes.map((p, i) => (
              <div key={i} className="rounded-lg border border-slate-200 p-4" data-testid={`process-${i}`}>
                <div className="mb-3 flex items-center justify-between"><h3 className="font-medium">Manual process {i + 1}</h3>
                  {processes.length > 1 && <button type="button" className="text-sm text-rose-600" onClick={() => setProcesses(processes.filter((_, j) => j !== i))}>Remove</button>}</div>
                <div className="grid gap-3 md:grid-cols-3">
                  <div className="md:col-span-1"><label className="label" htmlFor={`p${i}-name`}>Process name</label><input id={`p${i}-name`} className="input" value={p.name} onChange={(e) => updateProcess(i, { name: e.target.value })} /></div>
                  <div><label className="label" htmlFor={`p${i}-dept`}>Department</label><select id={`p${i}-dept`} className="input" value={p.department} onChange={(e) => updateProcess(i, { department: e.target.value })}>{depts.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}</select></div>
                  <div><label className="label" htmlFor={`p${i}-cat`}>Process type</label><select id={`p${i}-cat`} className="input" value={p.category} onChange={(e) => updateProcess(i, { category: e.target.value })}>{cats.map((c) => <option key={c} value={c}>{label(c)}</option>)}</select></div>
                  <div><label className="label" htmlFor={`p${i}-vol`}>Monthly transactions</label><input id={`p${i}-vol`} type="number" min={0} className="input" value={p.monthly_volume} onChange={(e) => updateProcess(i, { monthly_volume: e.target.value === '' ? '' : Number(e.target.value) })} /></div>
                  <div><label className="label" htmlFor={`p${i}-min`}>Avg. minutes per transaction</label><input id={`p${i}-min`} type="number" min={0} className="input" value={p.avg_minutes_per_transaction} onChange={(e) => updateProcess(i, { avg_minutes_per_transaction: e.target.value === '' ? '' : Number(e.target.value) })} /></div>
                  <div><label className="label" htmlFor={`p${i}-cost`}>Hourly cost (optional)</label><input id={`p${i}-cost`} type="number" min={0} className="input" placeholder="uses default" value={p.hourly_cost} onChange={(e) => updateProcess(i, { hourly_cost: e.target.value === '' ? '' : Number(e.target.value) })} /></div>
                  <div><label className="label" htmlFor={`p${i}-err`}>Error rate % (optional)</label><input id={`p${i}-err`} type="number" min={0} max={100} className="input" value={p.error_rate_pct} onChange={(e) => updateProcess(i, { error_rate_pct: e.target.value === '' ? '' : Number(e.target.value) })} /></div>
                  <div className="md:col-span-2"><label className="label" htmlFor={`p${i}-sys`}>Systems involved (comma-separated)</label><input id={`p${i}-sys`} className="input" value={p.systems_involved} onChange={(e) => updateProcess(i, { systems_involved: e.target.value })} /></div>
                  <div className="md:col-span-3"><label className="label" htmlFor={`p${i}-desc`}>Description</label><textarea id={`p${i}-desc`} rows={2} className="input" value={p.description} onChange={(e) => updateProcess(i, { description: e.target.value })} /></div>
                </div>
              </div>
            ))}
            <button type="button" className="btn-secondary" onClick={() => setProcesses([...processes, emptyProcess()])} disabled={processes.length >= 50}>+ Add process</button>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div><label className="label" htmlFor="tech">Technology readiness: {ready.technology_readiness}/5</label><input id="tech" type="range" min={1} max={5} className="w-full" value={ready.technology_readiness} onChange={(e) => setReady({ ...ready, technology_readiness: Number(e.target.value) })} /><p className="text-xs text-slate-500">1 = paper/manual · 5 = cloud-native with APIs</p></div>
              <div><label className="label" htmlFor="data">Data availability: {ready.data_availability}/5</label><input id="data" type="range" min={1} max={5} className="w-full" value={ready.data_availability} onChange={(e) => setReady({ ...ready, data_availability: Number(e.target.value) })} /><p className="text-xs text-slate-500">1 = scattered/unstructured · 5 = clean and centralised</p></div>
            </div>
            <fieldset><legend className="label">Security & compliance requirements</legend>
              <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
                {comps.map((c) => <label key={c} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ready.compliance_requirements.includes(c)} onChange={() => setReady({ ...ready, compliance_requirements: toggle(ready.compliance_requirements, c) })} />{c}</label>)}
              </div></fieldset>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ready.handles_personal_data} onChange={(e) => setReady({ ...ready, handles_personal_data: e.target.checked })} />Processes handle personal or sensitive data</label>
            <div className="max-w-sm"><label className="label" htmlFor="cash">Cash realisation of released capacity: {ready.cash_realization_pct}%</label><input id="cash" type="range" min={0} max={100} step={5} className="w-full" value={ready.cash_realization_pct} onChange={(e) => setReady({ ...ready, cash_realization_pct: Number(e.target.value) })} /><p className="text-xs text-slate-500">Share of saved hours you expect to turn into real spend reduction (overtime, contractors, avoided hires).</p></div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-2 text-sm" data-testid="review">
            <p><strong>{company.company_name}</strong> · {company.industry} · {company.employees} employees · {REV_LABEL[company.revenue_range]}</p>
            <p>Departments: {org.departments.map(label).join(', ') || '—'}</p>
            <p>Default hourly cost: ${org.default_hourly_cost}</p>
            <p>Processes: {processes.map((p) => p.name).join(', ')}</p>
            <p>Readiness: technology {ready.technology_readiness}/5, data {ready.data_availability}/5 · Compliance: {ready.compliance_requirements.join(', ') || 'none'}</p>
            <p className="text-slate-500">Submitting runs the deterministic engine and stores the assessment in PostgreSQL.</p>
          </div>
        )}
      </div>

      <div className="flex justify-between">
        <button className="btn-secondary" disabled={step === 0} onClick={() => { setErrors([]); setStep(step - 1) }}>Back</button>
        {step < STEPS.length - 1
          ? <button className="btn-primary" onClick={next}>Next</button>
          : <button className="btn-primary" onClick={submit} disabled={submitting}>{submitting ? 'Analysing…' : 'Run analysis'}</button>}
      </div>
    </div>
  )
}
