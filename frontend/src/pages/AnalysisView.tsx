import { useEffect, useState } from 'react'
import { NavLink, Route, Routes, useParams } from 'react-router-dom'
import { api } from '../api'
import { ErrorBox, Loading } from '../components/ui'
import type { Analysis, Meta } from '../types'
import Dashboard from './analysis/Dashboard'
import Opportunities from './analysis/Opportunities'
import RoiView from './analysis/RoiView'
import Roadmap from './analysis/Roadmap'
import Governance from './analysis/Governance'
import Report from './analysis/Report'

const tabs = [
  ['', 'Executive dashboard'],
  ['opportunities', 'Opportunities'],
  ['roi', 'ROI scenarios'],
  ['roadmap', 'Roadmap'],
  ['governance', 'Governance & risk'],
  ['report', 'Report & actions'],
]

export default function AnalysisView({ meta }: { meta: Meta | null }) {
  const { id = '' } = useParams()
  const [data, setData] = useState<Analysis | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setData(null)
    api.analysis(id).then(setData).catch((e) => setError(e.message))
  }, [id])

  if (error) return <ErrorBox message={error} />
  if (!data) return <Loading text="Loading analysis…" />

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold" data-testid="company-name">{data.company_name}</h1>
            {data.is_demo && <span className="badge bg-amber-100 text-amber-800">Fictional demo data</span>}
          </div>
          <p className="text-sm text-slate-500">{data.industry} · analysed {new Date(data.created_at).toLocaleString()}</p>
        </div>
        <span className="badge bg-slate-100 px-3 py-1 text-slate-700" data-testid="engine-label">{data.engine_label}</span>
      </div>
      <nav className="flex flex-wrap gap-1 border-b border-slate-200">
        {tabs.map(([path, name]) => (
          <NavLink key={path} to={`/analyses/${id}${path ? '/' + path : ''}`} end
            className={({ isActive }) => `-mb-px border-b-2 px-4 py-2 text-sm ${isActive ? 'border-indigo-600 font-medium text-indigo-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}>
            {name}
          </NavLink>
        ))}
      </nav>
      <Routes>
        <Route index element={<Dashboard data={data} />} />
        <Route path="opportunities" element={<Opportunities data={data} />} />
        <Route path="roi" element={<RoiView data={data} />} />
        <Route path="roadmap" element={<Roadmap data={data} />} />
        <Route path="governance" element={<Governance data={data} />} />
        <Route path="report" element={<Report data={data} meta={meta} />} />
      </Routes>
      <p className="text-xs text-slate-500">{data.disclaimer}</p>
    </div>
  )
}
