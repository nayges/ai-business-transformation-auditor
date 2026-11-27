import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis } from 'recharts'
import { Kpi, Section } from '../components/ui'
import { compactMoney, money, months, num, pct } from '../format'
import type { Analysis } from '../types'

const RISK_COLORS: Record<string, string> = { Low: '#10b981', Medium: '#f59e0b', High: '#f43f5e' }

export default function Dashboard({ data }: { data: Analysis }) {
  const k = data.dashboard.kpis as Record<string, number>
  const d = data.dashboard
  return (
    <div className="space-y-6" data-testid="dashboard">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-5">
        <Kpi testId="kpi-readiness" label="Automation readiness" value={`${k.automation_readiness_score}/100`} hint={`${data.readiness.band} readiness`} />
        <Kpi testId="kpi-processes" label="Processes analysed" value={k.total_processes_analyzed} hint={`${data.dashboard.department_potential.length} departments covered`} />
        <Kpi testId="kpi-opportunities" label="Automation opportunities" value={k.opportunities_identified} hint={`${k.financially_justified_opportunities} financially justified (expected scenario)`} />
        <Kpi testId="kpi-value" label="Annual productivity value" value={money(k.annual_productivity_value)} hint={`Capacity value · ${num(k.annual_hours_released)} h/yr (~${num(k.fte_equivalent, 1)} FTE)`} />
        <Kpi testId="kpi-cash" label="Estimated cash savings / yr" value={money(k.annual_cash_savings)} hint="Portion of capacity expected to become real savings" />
        <Kpi testId="kpi-impl" label="Implementation cost" value={money(k.implementation_cost)} hint="One-off, expected scenario" />
        <Kpi testId="kpi-net" label="Annual net benefit" value={money(k.annual_net_benefit)} hint="Productivity value − operating costs" />
        <Kpi testId="kpi-payback" label="Payback period" value={months(k.payback_months)} hint="Implementation cost ÷ monthly net benefit" />
        <Kpi testId="kpi-roi" label="First-year ROI" value={pct(k.roi_pct)} hint={`Three-year ROI ${pct(data.portfolio.expected?.three_year_roi_pct)}`} />
        <Kpi testId="kpi-gov" label="Governance risk" value={String(data.dashboard.kpis.overall_governance_risk)} hint="Across nine risk dimensions" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Department automation potential" subtitle="Monthly hours: current vs. saved (expected scenario)">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={d.department_potential}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={0} angle={-15} textAnchor="end" height={50} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: number) => `${num(v, 1)} h`} />
              <Legend />
              <Bar isAnimationActive={false} dataKey="current_hours" name="Current hours / month" fill="#c7d2fe" />
              <Bar isAnimationActive={false} dataKey="hours_saved" name="Hours saved / month" fill="#4f46e5" />
            </BarChart>
          </ResponsiveContainer>
        </Section>

        <Section title="Opportunity prioritisation matrix" subtitle="Value score vs. implementation effort; bubble size = priority score">
          <ResponsiveContainer width="100%" height={280}>
            <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" dataKey="effort_score" name="Effort" domain={[-5, 105]} ticks={[0, 25, 50, 75, 100]} label={{ value: 'Effort →', position: 'insideBottom', offset: -10, fontSize: 11 }} tick={{ fontSize: 11 }} />
              <YAxis type="number" dataKey="value_score" name="Value" domain={[-5, 108]} ticks={[0, 25, 50, 75, 100]} label={{ value: 'Value →', angle: -90, position: 'insideLeft', fontSize: 11 }} tick={{ fontSize: 11 }} />
              <ZAxis type="number" dataKey="priority_score" range={[60, 400]} name="Priority" />
              <ReferenceLine x={37.5} stroke="#94a3b8" strokeDasharray="4 4" />
              <ReferenceLine y={40} stroke="#94a3b8" strokeDasharray="4 4" />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} content={({ payload }) => {
                const p = payload?.[0]?.payload
                return p ? <div className="rounded border bg-white p-2 text-xs shadow"><strong>{p.name}</strong><br />{p.quadrant} · priority {p.priority_score}<br />risk {p.risk_level}</div> : null
              }} />
              <Scatter isAnimationActive={false} data={d.priority_matrix}>
                {d.priority_matrix.map((p) => <Cell key={p.id} fill={RISK_COLORS[p.risk_level]} />)}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
          <p className="text-xs text-slate-500">Top-left = quick wins. Colour = risk level (green low, amber medium, red high).</p>
        </Section>

        <Section title="Risk distribution" subtitle="Opportunities by risk level">
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie isAnimationActive={false} data={d.risk_distribution.filter((r) => r.count > 0)} dataKey="count" nameKey="level" outerRadius={90} label={({ level, count }) => `${level}: ${count}`}>
                {d.risk_distribution.filter((r) => r.count > 0).map((r) => <Cell key={r.level} fill={RISK_COLORS[r.level]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Section>

        <Section title="Before vs. after" subtitle="Monthly hours per process, expected scenario">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={d.before_after} layout="vertical" margin={{ left: 40 }}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="process" width={150} tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v: number) => `${num(v, 1)} h`} />
              <Legend />
              <Bar isAnimationActive={false} dataKey="before_hours" name="Before" fill="#cbd5e1" />
              <Bar isAnimationActive={false} dataKey="after_hours" name="After" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </Section>
      </div>

      <Section title="Scenario comparison" subtitle="Annual figures per scenario">
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={d.scenario_comparison}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="scenario" tick={{ fontSize: 12 }} />
            <YAxis tickFormatter={compactMoney} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v: number) => money(v)} />
            <Legend />
            <Bar isAnimationActive={false} dataKey="annual_productivity_value" name="Productivity value" fill="#818cf8" />
            <Bar isAnimationActive={false} dataKey="annual_cash_savings" name="Cash savings" fill="#10b981" />
            <Bar isAnimationActive={false} dataKey="implementation_cost" name="Implementation cost" fill="#f59e0b" />
          </BarChart>
        </ResponsiveContainer>
      </Section>
    </div>
  )
}
