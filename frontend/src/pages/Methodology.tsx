import { Section } from '../components/ui'

const formulas = [
  ['Current monthly hours', 'monthly_volume × minutes_per_transaction ÷ 60'],
  ['Monthly hours saved', 'current_monthly_hours × automation_rate(scenario) × adoption_factor(scenario)'],
  ['Annual labour capacity released', 'monthly_hours_saved × 12'],
  ['Annual productivity value', 'monthly_hours_saved × hourly_cost × 12  (capacity, not cash)'],
  ['Annual cash savings', 'annual_productivity_value × cash_realization_pct'],
  ['Implementation cost', '(base_cost + per_system_cost × systems) × (1 + 0.15 × added complexity) × cost_multiplier(scenario)'],
  ['Monthly operating cost', '(opex_base + opex_per_1k × volume ÷ 1000) × cost_multiplier(scenario)'],
  ['Annual net benefit', 'annual_productivity_value − 12 × monthly_operating_cost'],
  ['Payback period (months)', 'implementation_cost ÷ (annual_net_benefit ÷ 12); "not reached" if net benefit ≤ 0'],
  ['First-year ROI', '(annual_net_benefit − implementation_cost) ÷ implementation_cost × 100; n/a if cost = 0'],
]

export default function Methodology() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Methodology</h1>
      <Section title="Deterministic financial formulas" subtitle="Every dashboard figure is produced by these formulas from stored assessment data.">
        <table className="w-full text-sm"><tbody className="divide-y divide-slate-100">
          {formulas.map(([k, f]) => <tr key={k}><td className="w-64 py-2 font-medium">{k}</td><td className="py-2 font-mono text-xs text-slate-700">{f}</td></tr>)}
        </tbody></table>
      </Section>
      <div className="grid gap-6 md:grid-cols-2">
        <Section title="Scenarios">
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
            <li><strong>Conservative</strong>: low automation rate, 60% adoption, costs × 1.25</li>
            <li><strong>Expected</strong>: mid automation rate, 80% adoption, costs × 1.0</li>
            <li><strong>Optimistic</strong>: high automation rate, 95% adoption, costs × 0.9</li>
          </ul>
        </Section>
        <Section title="Safety rules">
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
            <li>Missing, negative, NaN or infinite numbers are coerced to 0 inside the calculator and rejected at the API boundary.</li>
            <li>AI providers can add narrative text; AI-suggested numbers are stored separately as "pending review" and never replace these calculations.</li>
            <li>Automation rates and cost parameters are documented planning assumptions, not measured results.</li>
          </ul>
        </Section>
      </div>
    </div>
  )
}
