import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer } from 'recharts'
import { Section } from '../../components/ui'
import type { Analysis } from '../../types'

const LEVEL_COLOR = ['', 'bg-emerald-100 text-emerald-800', 'bg-lime-100 text-lime-800', 'bg-amber-100 text-amber-800', 'bg-orange-100 text-orange-800', 'bg-rose-100 text-rose-800']

export default function Governance({ data }: { data: Analysis }) {
  const g = data.governance
  return (
    <div className="space-y-6" data-testid="governance">
      <div className="grid gap-6 lg:grid-cols-3">
        <Section title="Risk profile" subtitle={`Overall: ${g.overall_level} (average ${g.average_level}/5)`}>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={g.dimensions} outerRadius="62%" margin={{ left: 30, right: 30 }}>
              <PolarGrid />
              <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 9 }} />
              <PolarRadiusAxis domain={[0, 5]} tick={{ fontSize: 9 }} />
              <Radar isAnimationActive={false} dataKey="level" stroke="#e11d48" fill="#fb7185" fillOpacity={0.4} />
            </RadarChart>
          </ResponsiveContainer>
        </Section>
        <div className="lg:col-span-2">
          <Section title="Required controls" subtitle="Built into this application">
            <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{g.required_controls.map((c) => <li key={c}>{c}</li>)}</ul>
            <p className="mt-4 text-xs text-slate-500">This assessment is a structured starting point, not legal or compliance advice.</p>
          </Section>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {g.dimensions.map((d) => (
          <div key={d.dimension} className="card text-sm">
            <div className="flex items-center justify-between"><h3 className="font-semibold">{d.dimension}</h3><span className={`badge ${LEVEL_COLOR[d.level]}`}>{d.level_label}</span></div>
            <p className="mt-2 text-slate-600">{d.rationale}</p>
            <h4 className="mt-3 text-xs font-semibold uppercase text-slate-500">Mitigations</h4>
            <ul className="list-disc pl-5 text-slate-700">{d.mitigations.map((m) => <li key={m}>{m}</li>)}</ul>
            <p className="mt-2 text-xs text-slate-500">Owner: {d.owner}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
