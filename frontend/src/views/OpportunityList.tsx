import { useState } from 'react'
import { money, months, num, riskColor } from '../format'
import type { Analysis } from '../types'

export default function OpportunityList({ data }: { data: Analysis }) {
  const [open, setOpen] = useState<string | null>(data.opportunities[0]?.id ?? null)
  const [dept, setDept] = useState('all')
  const depts = Array.from(new Set(data.opportunities.map((o) => o.department_label)))
  const list = data.opportunities.filter((o) => dept === 'all' || o.department_label === dept)
  return (
    <div className="space-y-4" data-testid="opportunities">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <label htmlFor="dept-filter">Department</label>
        <select id="dept-filter" className="input w-56" value={dept} onChange={(e) => setDept(e.target.value)}>
          <option value="all">All departments</option>
          {depts.map((d) => <option key={d}>{d}</option>)}
        </select>
        <span className="text-slate-500">{list.length} opportunities, sorted by priority score</span>
      </div>
      {list.map((o, idx) => {
        const e = o.scenarios.expected
        const isOpen = open === o.id
        return (
          <div key={o.id} className="card" data-testid="opportunity-card">
            <button className="flex w-full flex-wrap items-center gap-3 text-left" onClick={() => setOpen(isOpen ? null : o.id)} aria-expanded={isOpen}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white">{idx + 1}</span>
              <div className="min-w-0 flex-1 basis-48">
                <div className="font-semibold">{o.process_name}</div>
                <div className="text-xs text-slate-500">{o.department_label} · {o.quadrant}</div>
              </div>
              <span className="badge bg-indigo-50 text-indigo-700">Priority {o.priority_score}</span>
              <span className={`badge ${riskColor[o.risk_level]}`}>{o.risk_level} risk</span>
              <span className="badge bg-slate-100 text-slate-700">{o.complexity_label} complexity</span>
              <span className="text-sm font-medium">{money(e.annual_productivity_value)}/yr</span>
            </button>
            {isOpen && (
              <div className="mt-4 grid gap-4 border-t border-slate-100 pt-4 text-sm md:grid-cols-2">
                <div className="space-y-3">
                  <div><h4 className="font-medium text-slate-900">Problem</h4><p className="text-slate-600">{o.problem_description}</p></div>
                  <div><h4 className="font-medium text-slate-900">Recommended automation</h4><p className="text-slate-600">{o.recommended_solution}</p></div>
                  <div><h4 className="font-medium text-slate-900">Recommended tools</h4><div className="mt-1 flex flex-wrap gap-1">{o.recommended_tools.map((t) => <span key={t} className="badge bg-slate-100 text-slate-700">{t}</span>)}</div></div>
                  <div><h4 className="font-medium text-slate-900">Risks & limitations</h4><ul className="list-disc pl-5 text-slate-600">{o.risks_and_limitations.map((r) => <li key={r}>{r}</li>)}</ul></div>
                  <div><h4 className="font-medium text-slate-900">Human oversight</h4><p className="text-slate-600">{o.human_oversight}</p></div>
                  {o.ai_narrative && <div className="rounded-lg border border-violet-200 bg-violet-50 p-3"><h4 className="font-medium text-violet-900">{o.ai_narrative.label} ({o.ai_narrative.model})</h4><p className="text-violet-900">{o.ai_narrative.recommended_solution}</p></div>}
                  {o.ai_suggested_estimates && <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">AI-suggested estimates — status <strong>{o.ai_suggested_estimates.review_status.replace('_', ' ')}</strong>: cost {money(o.ai_suggested_estimates.implementation_cost)}, hours saved {num(o.ai_suggested_estimates.monthly_hours_saved, 1)}/month. Review them in the panel above. {o.ai_suggested_estimates.note}</div>}
                </div>
                <div className="space-y-3">
                  <table className="w-full text-sm">
                    <tbody className="divide-y divide-slate-100">
                      <tr><td className="py-1 text-slate-500">Current effort</td><td className="text-right">{num(e.current_monthly_hours, 1)} h/month</td></tr>
                      <tr><td className="py-1 text-slate-500">Estimated time savings</td><td className="text-right">{num(e.monthly_hours_saved, 1)} h/month</td></tr>
                      <tr><td className="py-1 text-slate-500">Hourly cost used</td><td className="text-right">{money(o.hourly_cost_used)}</td></tr>
                      <tr><td className="py-1 text-slate-500">Implementation cost</td><td className="text-right">{money(o.estimated_implementation_cost)}</td></tr>
                      <tr><td className="py-1 text-slate-500">Operating cost</td><td className="text-right">{money(o.estimated_monthly_operating_cost)}/month</td></tr>
                      <tr><td className="py-1 text-slate-500">Productivity value (capacity)</td><td className="text-right">{money(e.annual_productivity_value)}/yr</td></tr>
                      <tr><td className="py-1 text-slate-500">Estimated cash savings</td><td className="text-right">{money(e.annual_cash_savings)}/yr</td></tr>
                      <tr><td className="py-1 text-slate-500">Payback</td><td className="text-right">{months(e.payback_months)}</td></tr>
                      <tr><td className="py-1 text-slate-500">Automation rate (low/mid/high)</td><td className="text-right">{Object.values(o.automation_rates).map((r) => `${Math.round(r * 100)}%`).join(' / ')}</td></tr>
                    </tbody>
                  </table>
                  <p className="text-xs text-slate-500">{o.quality_note}</p>
                  <div><h4 className="font-medium text-slate-900">Implementation timeline ({o.implementation_weeks} weeks)</h4>
                    <div className="mt-2 space-y-1">
                      {o.implementation_timeline.map((t) => (
                        <div key={t.phase} className="flex items-center gap-2 text-xs">
                          <span className="w-44 text-slate-600">{t.phase}</span>
                          <div className="relative h-3 flex-1 rounded bg-slate-100">
                            <div className="absolute h-3 rounded bg-indigo-400" style={{ left: `${((t.start_week - 1) / o.implementation_weeks) * 100}%`, width: `${(t.duration_weeks / o.implementation_weeks) * 100}%` }} />
                          </div>
                          <span className="w-16 text-right text-slate-500">wk {t.start_week}–{t.start_week + t.duration_weeks - 1}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {!o.financially_justified && <p className="rounded bg-rose-50 p-2 text-rose-800">Not financially justified on labour value alone in the expected scenario.</p>}
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
