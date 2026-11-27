import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../state'
import type { Analysis } from '../types'
import { EmptyState, ErrorBox, Loading } from './ui'

/** Loading / error / empty states for pages that show the active analysis. */
export function RequireAnalysis({ children }: { children: (a: Analysis) => ReactNode }) {
  const { activeId, analysis, analysisLoading, analysisError, reloadAnalysis } = useApp()
  if (!activeId) {
    return (
      <EmptyState title="No analysis selected" action={
        <div className="flex flex-wrap justify-center gap-2">
          <Link to="/" className="btn-primary">Load a demo scenario</Link>
          <Link to="/assessment" className="btn-secondary">Start a business assessment</Link>
        </div>}>
        Run one of the three fictional demo scenarios on the Overview page or submit your own assessment.
        The selected analysis is then shown on every page.
      </EmptyState>
    )
  }
  if (analysisError) {
    return (
      <div className="space-y-3">
        <ErrorBox message={`Could not load the analysis: ${analysisError}`} />
        <button className="btn-secondary" onClick={() => reloadAnalysis()}>Retry</button>
      </div>
    )
  }
  if (analysisLoading || !analysis) return <Loading text="Loading analysis…" />
  return <>{children(analysis)}</>
}
