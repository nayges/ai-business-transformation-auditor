import type { Analysis, Approval, Meta } from './types'

export class ApiError extends Error {
  status: number
  errors: { loc: string[]; msg: string }[]
  constructor(status: number, message: string, errors: { loc: string[]; msg: string }[] = []) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

const apiKey = () => sessionStorage.getItem('auditor_api_key') ?? ''

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (apiKey()) headers['X-API-Key'] = apiKey()
  let res: Response
  try {
    res = await fetch(path, { ...init, headers: { ...headers, ...(init.headers as Record<string, string>) } })
  } catch {
    throw new ApiError(0, 'Cannot reach the API server. Is the backend running?')
  }
  if (!res.ok) {
    let body: { detail?: string; errors?: { loc: string[]; msg: string }[] } = {}
    try { body = await res.json() } catch { /* non-JSON error */ }
    throw new ApiError(res.status, body.detail ?? `Request failed (${res.status})`, body.errors ?? [])
  }
  if (res.status === 204) return undefined as T
  const ct = res.headers.get('content-type') ?? ''
  return (ct.includes('application/json') ? res.json() : res.text()) as Promise<T>
}

export interface AssessmentSummary {
  id: string; company_name: string; industry: string; is_demo: boolean; demo_scenario: string | null
  created_at: string; latest_analysis_id: string | null; processes: number; annual_net_benefit: number | null; readiness: number | null
}

export interface Scenario {
  key: string; sector: string; company_name: string; industry: string; employees: number; processes: number; summary: string; dataset: string; fictional: boolean
}

const sim = (on?: boolean) => (on ? '?simulate_ai=true' : '')

/** Download a binary/text report through fetch (keeps the X-API-Key header in production mode). */
export async function downloadReport(id: string, ext: 'pdf' | 'csv' | 'md') {
  const headers: Record<string, string> = {}
  if (apiKey()) headers['X-API-Key'] = apiKey()
  let res: Response
  try { res = await fetch(`/api/analyses/${id}/report.${ext}`, { headers }) } catch { throw new ApiError(0, 'Cannot reach the API server.') }
  if (!res.ok) throw new ApiError(res.status, `Download failed (${res.status})`)
  const blob = await res.blob()
  const cd = res.headers.get('content-disposition') ?? ''
  const name = /filename="([^"]+)"/.exec(cd)?.[1] ?? `ai-audit-${id.slice(0, 8)}.${ext}`
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return { name, bytes: blob.size }
}

export const api = {
  meta: () => request<Meta>('/api/meta'),
  scenarios: () => request<Scenario[]>('/api/demo/scenarios'),
  loadScenario: (key: string, simulate?: boolean) => request<{ assessment_id: string; analysis_id: string }>(`/api/demo/scenarios/${key}/load${sim(simulate)}`, { method: 'POST' }),
  createAssessment: (body: unknown, simulate?: boolean) => request<{ assessment_id: string; analysis_id: string }>(`/api/assessments${sim(simulate)}`, { method: 'POST', body: JSON.stringify(body) }),
  reanalyze: (assessmentId: string, simulate?: boolean) => request<{ analysis_id: string }>(`/api/assessments/${assessmentId}/analyze${sim(simulate)}`, { method: 'POST' }),
  reviewEstimate: (analysisId: string, oppId: string, decision: 'accept' | 'reject', reviewer: string) =>
    request<{ status: string }>(`/api/analyses/${analysisId}/ai-estimates/${oppId}/review`, { method: 'POST', body: JSON.stringify({ decision, reviewer }) }),
  listAssessments: () => request<AssessmentSummary[]>('/api/assessments'),
  deleteAssessment: (id: string) => request<void>(`/api/assessments/${id}`, { method: 'DELETE' }),
  analysis: (id: string) => request<Analysis>(`/api/analyses/${id}`),
  report: (id: string) => request<string>(`/api/analyses/${id}/report.md`),
  requestAction: (id: string, body: { action: 'send_roadmap_to_n8n' | 'send_email_report'; requested_by: string; recipient?: string }) =>
    request<Approval>(`/api/analyses/${id}/actions`, { method: 'POST', body: JSON.stringify(body) }),
  approvals: () => request<Approval[]>('/api/approvals'),
  decide: (id: string, decision: 'approve' | 'reject', decided_by: string, note = '') => request<Approval>(`/api/approvals/${id}/decision`, { method: 'POST', body: JSON.stringify({ decision, decided_by, note }) }),
  roi: (body: unknown) => request<Record<string, Record<string, number | null>>>('/api/calculate/roi', { method: 'POST', body: JSON.stringify(body) }),
}
