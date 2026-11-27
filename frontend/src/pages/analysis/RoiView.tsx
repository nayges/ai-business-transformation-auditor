import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Section } from '../../components/ui'
import { compactMoney, money, months, num, pct } from '../../format'
import type { Analysis } from '../../types'

const ROWS: [string, string, (v: number | null) => string][] = [
  ['current_monthly_hours', 'Current manual hours / month', (v) => num(v, 0)],
  ['monthly_hours_saved', 'Labour hours saved / month', (v) => num(v, 0)],
  ['annual_hours_released', 'Annual labour capacity released (h)', (v) => num(v, 0)],
  ['fte_equivalent', 'FTE equivalent (1,760 h/yr)', (v) => num(v, 1)],
  ['annual_productivity_value', 'Annual productivity value (capacity, not cash)', money],
  ['annual_cash_savings', 'Annual cash savings (estimated)', money],
  ['implementation_cost', 'Implementation cost (one-off)', money],
  ['annual_operating_cost', 'Annual operating cost', money],
  ['annual_net_benefit', 'Annual net benefit (productivity − opex)', money],
  ['annual_net_cash_benefit', 'Annual net cash benefit (cash − opex)', money],
  ['payback_months', 'Payback period', months],
  ['roi_pct', 'First-year ROI', pct],
  ['three_year_roi_pct', 'Three-year ROI', pct],
]

export default function RoiView({ data }: { data: Analysis }) {
  const names = ['conservative', 'expected', 'optimistic']
  const cumulative = Array.from({ length: 25 }, (_, m) => {
    const row: Record<string, number> = { month: m }
    for (const n of names) {
      const p = data.portfolio[n]
      row[n] = Math.round(-p.implementation_cost + (p.annual_net_benefit / 12) * m)
    }
    return row
  })
  return (
    <div className="space-y-6" data-testid="roi-view">
      <Section title="Deterministic ROI by scenario" subtitle="Calculated from your inputs with the formulas in ROI_METHODOLOGY.md. No AI-generated numbers are used here.">
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid="roi-table">
            <thead><tr className="border-b border-slate-200 text-left text-slate-500"><th className="py-2">Metric</th>{names.map((n) => <th key={n} className="py-2 text-right capitalize">{n}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {ROWS.map(([key, lbl, fmt]) => (
                <tr key={key}><td className="py-2 text-slate-600">{lbl}</td>{names.map((n) => <td key={n} className="py-2 text-right font-medium">{fmt((data.portfolio[n] as unknown as Record<string, number | null>)[key])}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 grid gap-3 text-xs text-slate-600 md:grid-cols-3">
          <p><strong>Conservative:</strong> low automation rate, 60% adoption, costs +25%.</p>
          <p><strong>Expected:</strong> mid automation rate, 80% adoption, base costs.</p>
          <p><strong>Optimistic:</strong> high automation rate, 95% adoption, costs −10%.</p>
        </div>
      </Section>
      <Section title="Cumulative net position" subtitle="Implementation cost recovered by monthly net productivity benefit (simplified, undiscounted)">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={cumulative}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" label={{ value: 'Month', position: 'insideBottom', offset: -4, fontSize: 11 }} tick={{ fontSize: 11 }} />
            <YAxis tickFormatter={compactMoney} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v: number) => money(v)} labelFormatter={(m) => `Month ${m}`} />
            <Legend />
            <Line isAnimationActive={false} dataKey="conservative" stroke="#f59e0b" dot={false} />
            <Line isAnimationActive={false} dataKey="expected" stroke="#4f46e5" dot={false} strokeWidth={2} />
            <Line isAnimationActive={false} dataKey="optimistic" stroke="#10b981" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </Section>
      <Section title="Per-opportunity ROI (expected scenario)">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-slate-200 text-left text-slate-500"><th className="py-2">Process</th><th className="text-right">Hours saved/mo</th><th className="text-right">Productivity value/yr</th><th className="text-right">Cash savings/yr</th><th className="text-right">Implementation</th><th className="text-right">Payback</th><th className="text-right">1-yr ROI</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.opportunities.map((o) => { const e = o.scenarios.expected; return (
                <tr key={o.id}><td className="py-2">{o.process_name}</td><td className="text-right">{num(e.monthly_hours_saved, 1)}</td><td className="text-right">{money(e.annual_productivity_value)}</td><td className="text-right">{money(e.annual_cash_savings)}</td><td className="text-right">{money(e.implementation_cost)}</td><td className="text-right">{months(e.payback_months)}</td><td className="text-right">{pct(e.roi_pct)}</td></tr>
              ) })}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  )
}
