import { Navigate, Route, Routes, useParams } from 'react-router-dom'
import { useEffect } from 'react'
import { Layout } from './components/Layout'
import { EmptyState } from './components/ui'
import { useApp } from './state'
import Overview from './pages/Overview'
import BusinessAssessment from './pages/BusinessAssessment'
import AutomationOpportunities from './pages/AutomationOpportunities'
import RoiCalculatorPage from './pages/RoiCalculatorPage'
import TransformationRoadmap from './pages/TransformationRoadmap'
import RiskAssessment from './pages/RiskAssessment'
import Reports from './pages/Reports'
import Settings from './pages/Settings'
import { Link } from 'react-router-dom'

/** Deep link /analyses/:id selects that analysis and opens the overview. */
function OpenAnalysis() {
  const { id } = useParams()
  const { setActiveId } = useApp()
  useEffect(() => { if (id) setActiveId(id) }, [id, setActiveId])
  return <Navigate to="/" replace />
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Overview />} />
        <Route path="/assessment" element={<BusinessAssessment />} />
        <Route path="/opportunities" element={<AutomationOpportunities />} />
        <Route path="/roi" element={<RoiCalculatorPage />} />
        <Route path="/roadmap" element={<TransformationRoadmap />} />
        <Route path="/risk" element={<RiskAssessment />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/analyses/:id/*" element={<OpenAnalysis />} />
        <Route path="*" element={<EmptyState title="Page not found" action={<Link className="btn-primary" to="/">Go to Overview</Link>} />} />
      </Routes>
    </Layout>
  )
}
