import { useState } from 'react'
import { api } from '../api'
import { ErrorBox, Section } from '../components/ui'
import { money, months, num, pct } from '../format'

const FIELDS: [string, string, number][] = [
  ['monthly_volume', 'Monthly transactions', 1000],
  ['minutes_per_transaction', 'Minutes per transaction', 6],
  ['hourly_cost', 'Hourly cost (USD)', 40],
  ['automation_rate', 'Automation rate (0–1)', 0.6],
  ['implementation_cost', 'Implementation cost (USD)', 15000],
  ['monthly_operating_cost', 'Monthly operating cost (USD)', 300],
  ['cash_realization_pct', 'Cash realisation (%)', 25],
]

export default function StandaloneRoi() {
  const [form, setForm] = useState<Record<string, string>>(Object.fromEntries(FIELDS.map(([k, , v]) => [k, String(v)])))
  const [result, setResult] = useState<Record<string, Record<string, number | null>> | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const calc = async () => {
    setError(''); setBusy(true)
    const body = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v === '' ? null : Number(v)]))
    try { setResult(await api.roi(body)) } catch (e) { const err = e as { message: string; errors?: { loc: string[]; msg: string }[] }; setError(err.errors?.length ? err.errors.map((x) => `${x.loc[x.loc.length - 1]}: ${x.msg}`).join(' ') : err.message) } finally { setBusy(false) }
  }
  return (
    <div className="grid gap-6 lg:grid-cols-3" data-testid="standalone-roi">
      <Section title="Single-process ROI calculator" subtitle="Empty fields are treated as 0. Negative values are rejected.">
        <div className="space-y-3">
          {FIELDS.map(([k, l]) => (
            <div key={k}><label className="label" htmlFor={`roi-${k}`}>{l}</label><input id={`roi-${k}`} type="number" className="input" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} /></div>
          ))}
          <button className="btn-primary w-full justify-center" onClick={calc} disabled={busy}>{busy ? 'Calculating…' : 'Calculate'}</button>
        </div>
      </Section>
      <div className="lg:col-span-2 space-y-4">
        <ErrorBox message={error} />
        {!result && !error && <div className="card text-sm text-slate-500" data-testid="roi-calc-empty">Enter one process's volume, handling time and costs, then press <strong>Calculate</strong> to see conservative, expected and optimistic results.</div>}
        {result && (
          <Section title="Results" subtitle="Deterministic calculation — see ROI_METHODOLOGY.md">
            <table className="w-full text-sm" data-testid="roi-calc-result">
              <thead><tr className="text-left text-slate-500"><th>Metric</th><th className="text-right">Conservative</th><th className="text-right">Expected</th><th className="text-right">Optimistic</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {([
                  ['monthly_hours_saved', 'Hours saved / month', (v: number | null) => num(v, 1)],
                  ['annual_productivity_value', 'Productivity value / yr', money],
                  ['annual_cash_savings', 'Cash savings / yr', money],
                  ['implementation_cost', 'Implementation cost', money],
                  ['annual_net_benefit', 'Net benefit / yr', money],
                  ['payback_months', 'Payback', months],
                  ['roi_pct', 'First-year ROI', pct],
                ] as [string, string, (v: number | null) => string][]).map(([k, l, f]) => (
                  <tr key={k}><td className="py-2">{l}</td>{['conservative', 'expected', 'optimistic'].map((s) => <td key={s} className="text-right">{f(result[s][k])}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </Section>
        )}
      </div>
    </div>
  )
}
