import { money } from '../../format'
import type { Analysis } from '../../types'

const COLORS = ['border-emerald-400', 'border-sky-400', 'border-indigo-400', 'border-violet-400', 'border-slate-400']

export default function Roadmap({ data }: { data: Analysis }) {
  return (
    <div className="grid gap-4 lg:grid-cols-5" data-testid="roadmap">
      {data.roadmap.phases.map((ph, i) => (
        <div key={ph.key} className={`card border-t-4 ${COLORS[i]} p-4`}>
          <h3 className="text-sm font-semibold text-slate-900">{ph.title}</h3>
          <p className="mb-3 text-xs text-slate-500">{ph.items.length} item(s)</p>
          <div className="space-y-3">
            {ph.items.length === 0 && <p className="text-xs text-slate-400">No items in this phase.</p>}
            {ph.items.map((it) => (
              <div key={it.name} className="rounded-lg bg-slate-50 p-3 text-xs">
                <div className="font-medium text-slate-900">{it.name}</div>
                <div className="mt-1 text-slate-500">{it.estimated_weeks} weeks{it.estimated_cost ? ` · ${money(it.estimated_cost)}` : ''}{it.priority_score !== undefined ? ` · priority ${it.priority_score}` : ''}</div>
                <details className="mt-2">
                  <summary className="cursor-pointer text-indigo-700">Details</summary>
                  <div className="mt-2 space-y-1 text-slate-600">
                    <p><strong>Roles:</strong> {it.responsible_roles.join(', ')}</p>
                    <p><strong>Resources:</strong> {it.resources}</p>
                    <p><strong>Dependencies:</strong> {it.dependencies.join('; ') || 'none'}</p>
                    <p><strong>Milestones:</strong> {it.milestones.join(' → ')}</p>
                    <p><strong>Success metrics:</strong></p>
                    <ul className="list-disc pl-4">{it.success_metrics.map((m) => <li key={m}>{m}</li>)}</ul>
                  </div>
                </details>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
