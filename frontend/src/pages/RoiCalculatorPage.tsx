import { useState } from 'react'
import { PageHeader } from '../components/ui'
import { RequireAnalysis } from '../components/RequireAnalysis'
import { useApp } from '../state'
import Formulas from '../views/Formulas'
import RoiView from '../views/RoiView'
import StandaloneRoi from '../views/StandaloneRoi'

const TABS = [['portfolio', 'Portfolio ROI (active analysis)'], ['calculator', 'Single-process calculator'], ['formulas', 'Formulas & assumptions']] as const

export default function RoiCalculatorPage() {
  const { activeId } = useApp()
  const [tab, setTab] = useState<(typeof TABS)[number][0]>(activeId ? 'portfolio' : 'calculator')
  return (
    <div className="space-y-6">
      <PageHeader title="ROI Calculator" subtitle="Deterministic conservative / expected / optimistic scenarios. Capacity value is kept separate from cash savings." />
      <div role="tablist" className="flex flex-wrap gap-1 border-b border-slate-200">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${tab === k ? 'border-indigo-600 font-medium text-indigo-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}>{l}</button>
        ))}
      </div>
      {tab === 'portfolio' && <RequireAnalysis>{(a) => <RoiView data={a} />}</RequireAnalysis>}
      {tab === 'calculator' && <StandaloneRoi />}
      {tab === 'formulas' && <Formulas />}
    </div>
  )
}
