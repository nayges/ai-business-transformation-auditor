import { RequireAnalysis } from '../components/RequireAnalysis'
import { PageHeader } from '../components/ui'
import AiReview from '../views/AiReview'
import { AnalysisHeader } from '../views/AnalysisHeader'
import OpportunityList from '../views/OpportunityList'

export default function AutomationOpportunities() {
  return (
    <div className="space-y-6">
      <PageHeader title="Automation Opportunities" subtitle="Rule-based recommendations per process, ranked by priority score (40% value, 25% ease, 20% payback, 15% inverse risk)." />
      <RequireAnalysis>{(a) => (
        <div className="space-y-6">
          <AnalysisHeader data={a} />
          <AiReview data={a} />
          <OpportunityList data={a} />
        </div>
      )}</RequireAnalysis>
    </div>
  )
}
