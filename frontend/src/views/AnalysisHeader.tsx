import type { Analysis } from '../types'

export function AnalysisHeader({ data }: { data: Analysis }) {
  return (
    <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold text-slate-900" data-testid="company-name">{data.company_name}</h2>
          {data.is_demo && <span className="badge bg-amber-100 text-amber-800">Fictional demo data</span>}
        </div>
        <p className="text-sm text-slate-500">{data.industry} · analysed {new Date(data.created_at).toLocaleString()}</p>
      </div>
      <span className={`badge px-3 py-1 ${data.ai_status?.simulated ? 'bg-violet-100 text-violet-800' : 'bg-slate-100 text-slate-700'}`} data-testid="engine-label">{data.engine_label}</span>
    </div>
  )
}
