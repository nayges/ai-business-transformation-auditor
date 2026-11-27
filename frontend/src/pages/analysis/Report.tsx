import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../api'
import { ErrorBox, Section } from '../../components/ui'
import type { Analysis, Approval, Meta } from '../../types'

export default function Report({ data, meta }: { data: Analysis; meta: Meta | null }) {
  const [md, setMd] = useState('')
  const [error, setError] = useState('')
  const [requester, setRequester] = useState('analyst@example.com')
  const [created, setCreated] = useState<Approval | null>(null)

  useEffect(() => { api.report(data.id).then(setMd).catch((e) => setError(e.message)) }, [data.id])

  const download = () => {
    const url = URL.createObjectURL(new Blob([md], { type: 'text/markdown' }))
    const a = document.createElement('a')
    a.href = url; a.download = `audit-${data.company_name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.md`; a.click()
    URL.revokeObjectURL(url)
  }

  const requestDispatch = async () => {
    setError('')
    try { setCreated(await api.requestDispatch(data.id, requester)) } catch (e) { setError((e as Error).message) }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <Section title="Executive report (Markdown)" actions={<div className="flex gap-2"><button className="btn-secondary" onClick={() => window.print()}>Print</button><button className="btn-primary" onClick={download} disabled={!md}>Download .md</button></div>}>
          <ErrorBox message={error} />
          <pre data-testid="report-md" className="max-h-[600px] overflow-auto whitespace-pre-wrap rounded-lg bg-slate-900 p-4 text-xs text-slate-100">{md || 'Generating…'}</pre>
        </Section>
      </div>
      <Section title="Send roadmap to n8n" subtitle="Consequential action — requires human approval">
        <p className="text-sm text-slate-600">Creates an approval request. A <em>different</em> person must approve it on the Approvals page before anything is sent. {meta?.n8n_configured ? 'An n8n webhook is configured.' : 'No n8n webhook is configured, so approval will be recorded without dispatch.'}</p>
        <label className="label mt-4" htmlFor="requester">Requested by</label>
        <input id="requester" className="input" value={requester} onChange={(e) => setRequester(e.target.value)} />
        <button className="btn-primary mt-3 w-full justify-center" onClick={requestDispatch}>Request approval</button>
        {created && <div data-testid="approval-created" className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Approval request created (status: {created.status}). <Link className="underline" to="/approvals">Review it</Link>.</div>}
      </Section>
    </div>
  )
}
