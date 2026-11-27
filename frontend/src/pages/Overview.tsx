import { Link } from 'react-router-dom'
import { PageHeader } from '../components/ui'
import { RequireAnalysis } from '../components/RequireAnalysis'
import { useApp } from '../state'
import Dashboard from '../views/Dashboard'
import ScenarioPicker from '../views/ScenarioPicker'
import { AnalysisHeader } from '../views/AnalysisHeader'

export default function Overview() {
  const { activeId } = useApp()
  return (
    <div className="space-y-8">
      {!activeId && (
        <section className="rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-700 p-6 text-white shadow sm:p-8">
          <h1 className="text-2xl font-bold sm:text-3xl">Find where AI and automation actually pay off</h1>
          <p className="mt-3 max-w-3xl text-indigo-100">
            Assess business processes, identify automation opportunities across nine departments, calculate ROI with
            transparent deterministic formulas, and plan a governed roadmap — with human approval for consequential actions.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/assessment" className="btn bg-white text-indigo-700 hover:bg-indigo-50">Start a business assessment</Link>
            <Link to="/roi" className="btn border border-indigo-300 text-white hover:bg-indigo-500">How the numbers work</Link>
          </div>
        </section>
      )}
      {activeId && (
        <RequireAnalysis>{(a) => (
          <div className="space-y-6">
            <PageHeader title="Executive overview" subtitle="Expected scenario unless noted. Switch company in the sidebar or load another demo below." />
            <AnalysisHeader data={a} />
            <Dashboard data={a} />
          </div>
        )}</RequireAnalysis>
      )}
      <section>
        <h2 className="mb-1 text-lg font-semibold text-slate-900">Demo scenarios</h2>
        <p className="mb-4 text-sm text-slate-500">Three <strong>fictional</strong> companies with synthetic 12-month datasets. Loading one runs the full analysis pipeline and makes it the active analysis.</p>
        <ScenarioPicker compact={!!activeId} />
      </section>
    </div>
  )
}
