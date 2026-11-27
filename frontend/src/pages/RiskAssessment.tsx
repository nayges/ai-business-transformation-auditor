import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { RequireAnalysis } from '../components/RequireAnalysis'
import { PageHeader, Section } from '../components/ui'
import { riskColor } from '../format'
import { AnalysisHeader } from '../views/AnalysisHeader'
import Governance from '../views/Governance'

const RISK_COLORS: Record<string, string> = { Low: '#10b981', Medium: '#f59e0b', High: '#f43f5e' }

export default function RiskAssessment() {
  return (
    <div className="space-y-6">
      <PageHeader title="Risk Assessment" subtitle="Nine governance dimensions (privacy, security, compliance, bias, hallucination, vendor, change, operational, reputational) plus risk per opportunity." />
      <RequireAnalysis>{(a) => {
        const dist = a.dashboard.risk_distribution.filter((r) => r.count > 0)
        return (
          <div className="space-y-6">
            <AnalysisHeader data={a} />
            <Governance data={a} />
            <div className="grid gap-6 lg:grid-cols-3">
              <Section title="Opportunity risk distribution">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie isAnimationActive={false} data={dist} dataKey="count" nameKey="level" outerRadius={80} label={({ level, count }) => `${level}: ${count}`}>
                      {dist.map((r) => <Cell key={r.level} fill={RISK_COLORS[r.level]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </Section>
              <div className="min-w-0 lg:col-span-2">
                <Section title="Risk per opportunity" subtitle="Risks, limitations and the human oversight each automation requires">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px] text-sm" data-testid="opportunity-risks">
                      <thead className="text-left text-slate-500"><tr><th className="py-2">Opportunity</th><th>Risk</th><th>Main risks</th><th>Human oversight</th></tr></thead>
                      <tbody className="divide-y divide-slate-100 align-top">
                        {a.opportunities.map((o) => (
                          <tr key={o.id}><td className="py-2 font-medium">{o.process_name}</td><td><span className={`badge ${riskColor[o.risk_level]}`}>{o.risk_level}</span></td>
                            <td className="text-slate-600">{o.risks_and_limitations.slice(0, 2).join('; ')}</td><td className="text-slate-600">{o.human_oversight}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Section>
              </div>
            </div>
          </div>
        )
      }}</RequireAnalysis>
    </div>
  )
}
