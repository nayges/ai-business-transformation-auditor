import { RequireAnalysis } from '../components/RequireAnalysis'
import { PageHeader, Section } from '../components/ui'
import { AnalysisHeader } from '../views/AnalysisHeader'
import Roadmap from '../views/Roadmap'

export default function TransformationRoadmap() {
  return (
    <div className="space-y-6">
      <PageHeader title="Transformation Roadmap" subtitle="Quick wins → 30 → 90 → 180 days → 12 months, with dependencies, roles, milestones and success metrics." />
      <RequireAnalysis>{(a) => (
        <div className="space-y-6">
          <AnalysisHeader data={a} />
          <Roadmap data={a} />
          {a.tech_stack && a.tech_stack.length > 0 && (
            <Section title="Recommended technology stack" subtitle="Tools referenced by the recommended automations, grouped by how many opportunities use them">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm" data-testid="tech-stack">
                  <thead className="text-left text-slate-500"><tr><th className="py-2">Tool</th><th>Category</th><th className="text-right">Opportunities</th><th>Departments</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">
                    {a.tech_stack.map((t) => (
                      <tr key={t.tool}><td className="py-2 font-medium">{t.tool}</td><td>{t.category}</td><td className="text-right" title={t.opportunities.join(', ')}>{t.count}</td><td className="text-slate-600">{t.departments.join(', ')}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}
        </div>
      )}</RequireAnalysis>
    </div>
  )
}
