export interface ScenarioResult {
  scenario: string
  current_monthly_hours: number
  monthly_hours_saved: number
  annual_hours_released: number
  monthly_productivity_value: number
  annual_productivity_value: number
  annual_cash_savings: number
  implementation_cost: number
  monthly_operating_cost: number
  annual_operating_cost: number
  annual_net_benefit: number
  annual_net_cash_benefit: number
  first_year_net: number
  payback_months: number | null
  roi_pct: number | null
  three_year_roi_pct: number | null
}

export interface Opportunity {
  id: string
  process_name: string
  department: string
  department_label: string
  category: string
  problem_description: string
  recommended_solution: string
  recommended_tools: string[]
  implementation_complexity: number
  complexity_label: string
  estimated_implementation_cost: number
  estimated_monthly_operating_cost: number
  automation_rates: Record<string, number>
  hourly_cost_used: number
  estimated_time_savings_hours_per_month: number
  expected_annual_productivity_value: number
  expected_annual_cash_savings: number
  scenarios: Record<string, ScenarioResult>
  quality_note: string
  risks_and_limitations: string[]
  risk_level: 'Low' | 'Medium' | 'High'
  human_oversight: string
  implementation_weeks: number
  implementation_timeline: { phase: string; start_week: number; duration_weeks: number }[]
  financially_justified: boolean
  priority_score: number
  quadrant: string
  value_score: number
  effort_score: number
  ai_narrative?: { problem_description: string; recommended_solution: string; recommended_tools: string[]; risks: string[]; model: string; label: string }
  ai_suggested_estimates?: {
    implementation_cost: number | null; monthly_hours_saved: number | null; review_status: 'pending_review' | 'accepted' | 'rejected'
    note: string; simulated?: boolean; reviewed_by?: string; reviewed_at?: string
  }
}

export interface Portfolio {
  scenario: string
  annual_productivity_value: number
  annual_cash_savings: number
  implementation_cost: number
  annual_operating_cost: number
  annual_net_benefit: number
  annual_net_cash_benefit: number
  first_year_net: number
  payback_months: number | null
  roi_pct: number | null
  three_year_roi_pct: number | null
  annual_hours_released: number
  monthly_hours_saved: number
  current_monthly_hours: number
  fte_equivalent: number
}

export interface RoadmapItem {
  name: string
  opportunity_id: string | null
  department?: string
  priority_score?: number
  dependencies: string[]
  resources: string
  responsible_roles: string[]
  milestones: string[]
  success_metrics: string[]
  estimated_weeks: number
  estimated_cost?: number
}

export interface GovernanceDimension {
  dimension: string
  level: number
  level_label: string
  rationale: string
  mitigations: string[]
  owner: string
}

export interface Analysis {
  id: string
  assessment_id: string
  created_at: string
  engine: string
  engine_label: string
  company_name: string
  industry: string
  is_demo: boolean
  disclaimer: string
  readiness: { score: number; band: string; components: Record<string, number>; weights: Record<string, number> }
  opportunities: Opportunity[]
  portfolio: Record<string, Portfolio>
  roadmap: { phases: { key: string; title: string; items: RoadmapItem[] }[] }
  governance: { dimensions: GovernanceDimension[]; average_level: number; overall_level: string; required_controls: string[] }
  dashboard: {
    kpis: Record<string, number | string | null>
    department_potential: { department: string; label: string; current_hours: number; hours_saved: number; annual_productivity_value: number; automation_potential_pct: number; opportunities: number }[]
    risk_distribution: { level: string; count: number }[]
    priority_matrix: { id: string; name: string; value_score: number; effort_score: number; priority_score: number; quadrant: string; risk_level: string }[]
    before_after: { process: string; before_hours: number; after_hours: number }[]
    scenario_comparison: { scenario: string; annual_productivity_value: number; annual_cash_savings: number; implementation_cost: number; annual_net_benefit: number; payback_months: number | null }[]
  }
  ai_status?: { used: boolean; reason?: string; model?: string; simulated?: boolean }
  assessment_summary?: {
    company_name: string; industry: string; employees: number; revenue_range: string; departments: string[]; existing_systems: string[]
    bottlenecks: string[]; technology_readiness: number; data_availability: number; compliance_requirements: string[]
    handles_personal_data: boolean; default_hourly_cost: number; cash_realization_pct: number
    processes: { name: string; department: string; category: string; monthly_volume: number; avg_minutes_per_transaction: number; hourly_cost: number | null; error_rate_pct: number | null }[]
  }
  tech_stack?: { tool: string; category: string; count: number; departments: string[]; opportunities: string[] }[]
  assumptions?: string[]
}

export interface Meta {
  app_name: string
  mode: 'demo' | 'production'
  ai_enabled: boolean
  ai_model: string | null
  engine: string
  n8n_configured: boolean
  config?: {
    ai_provider: string; ai_base_url_host: string; ai_model_configured: string; ai_api_key_present: boolean; admin_api_key_present: boolean
    auth_required: boolean; simulated_ai_available: boolean; n8n_webhook_host: string | null; rate_limit_per_minute: number; max_request_bytes: number
  }
  departments: { value: string; label: string }[]
  process_categories: string[]
  revenue_ranges: string[]
  compliance_options: string[]
}

export interface ProcessForm {
  name: string
  department: string
  category: string
  description: string
  monthly_volume: number | ''
  avg_minutes_per_transaction: number | ''
  hourly_cost: number | ''
  error_rate_pct: number | ''
  systems_involved: string
}

export interface Approval {
  id: string
  analysis_id: string
  action: string
  status: string
  requested_by: string
  recipient?: string | null
  decided_by: string | null
  note: string | null
  outcome: Record<string, unknown> | null
  created_at: string
}
