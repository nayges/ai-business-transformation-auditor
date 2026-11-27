"""Rule base for the deterministic recommendation engine.

Every number here is an *assumption* used for planning-grade estimates, documented in
ROI_METHODOLOGY.md. They are not measured outcomes from real deployments.
"""

# automation_rates: share of the process effort that can typically be automated (low/mid/high)
# complexity: 1 (low) .. 5 (very high)
# base_cost: fixed implementation cost (USD) before integration adjustments
# per_system_cost: added per integrated system
# opex_base / opex_per_1k: monthly operating cost (licences, model usage, maintenance)
# weeks: indicative implementation duration
CATALOG: dict[str, dict] = {
    "data_entry": {
        "problem": "Staff re-key data between systems, which is slow and error-prone.",
        "solution": "Intelligent document/data capture with validation rules feeding the system of record via API or RPA.",
        "tools": ["n8n", "OCR / document AI", "RPA (where no API exists)", "Validation rules engine"],
        "automation_rates": {"low": 0.45, "mid": 0.65, "high": 0.8},
        "complexity": 2, "base_cost": 8000, "per_system_cost": 2500, "opex_base": 150, "opex_per_1k": 20, "weeks": 4,
        "risks": ["Extraction errors on poor-quality inputs", "Upstream format changes break mappings"],
        "oversight": "Human review queue for low-confidence extractions; weekly sample audit.",
    },
    "document_processing": {
        "problem": "Invoices, contracts or forms are read and classified manually.",
        "solution": "LLM-assisted document classification and field extraction with confidence thresholds and human-in-the-loop review.",
        "tools": ["Document AI / OCR", "OpenAI-compatible LLM (structured output)", "n8n", "ERP/DMS connector"],
        "automation_rates": {"low": 0.4, "mid": 0.6, "high": 0.75},
        "complexity": 3, "base_cost": 15000, "per_system_cost": 3000, "opex_base": 300, "opex_per_1k": 45, "weeks": 6,
        "risks": ["Hallucinated or misread fields", "Sensitive document exposure to third-party models"],
        "oversight": "Mandatory review of documents below confidence threshold and all high-value items.",
    },
    "customer_inquiry": {
        "problem": "Repetitive customer questions consume agent time and slow response times.",
        "solution": "Retrieval-augmented AI assistant that drafts answers from an approved knowledge base, with escalation to agents.",
        "tools": ["Helpdesk integration", "RAG over approved knowledge base", "OpenAI-compatible LLM", "Intent classifier"],
        "automation_rates": {"low": 0.25, "mid": 0.4, "high": 0.55},
        "complexity": 3, "base_cost": 18000, "per_system_cost": 3000, "opex_base": 400, "opex_per_1k": 60, "weeks": 8,
        "risks": ["Incorrect answers presented to customers", "Brand and complaint risk", "Knowledge base drift"],
        "oversight": "Agent approval of AI drafts during pilot; clear handoff; monitoring of CSAT and escalation rates.",
    },
    "reporting": {
        "problem": "Recurring reports are assembled manually from spreadsheets and exports.",
        "solution": "Automated data pipelines and scheduled dashboards; AI-generated narrative summaries clearly labelled as drafts.",
        "tools": ["BI dashboard", "n8n scheduled workflows", "Data warehouse / SQL", "LLM summary (draft only)"],
        "automation_rates": {"low": 0.5, "mid": 0.7, "high": 0.85},
        "complexity": 2, "base_cost": 10000, "per_system_cost": 2000, "opex_base": 200, "opex_per_1k": 5, "weeks": 5,
        "risks": ["Data quality issues propagate faster", "Misleading AI narratives"],
        "oversight": "Report owner signs off narrative sections; data quality checks before publish.",
    },
    "approval_workflow": {
        "problem": "Approvals travel by email, causing delays and poor audit trails.",
        "solution": "Rules-based workflow automation with routing, SLAs, reminders and a full audit trail; humans keep the decision.",
        "tools": ["n8n", "Workflow / BPM tool", "E-signature", "Identity provider (SSO)"],
        "automation_rates": {"low": 0.35, "mid": 0.5, "high": 0.65},
        "complexity": 2, "base_cost": 9000, "per_system_cost": 2000, "opex_base": 150, "opex_per_1k": 10, "weeks": 4,
        "risks": ["Over-automation of decisions that need judgement", "Segregation-of-duties gaps"],
        "oversight": "Automation routes and reminds only; approvers remain accountable for every decision.",
    },
    "scheduling": {
        "problem": "Coordinators spend time matching calendars, resources and bookings.",
        "solution": "Automated scheduling with constraint rules and self-service booking.",
        "tools": ["Scheduling platform", "Calendar APIs", "n8n"],
        "automation_rates": {"low": 0.5, "mid": 0.65, "high": 0.8},
        "complexity": 1, "base_cost": 5000, "per_system_cost": 1500, "opex_base": 100, "opex_per_1k": 10, "weeks": 3,
        "risks": ["Edge cases (VIPs, exceptions) handled poorly"],
        "oversight": "Coordinator handles exceptions; monthly rule review.",
    },
    "reconciliation": {
        "problem": "Finance teams match transactions across bank, ERP and spreadsheets by hand.",
        "solution": "Rules-plus-ML matching engine with exception queues and auditable match logs.",
        "tools": ["Reconciliation module / scripts", "ERP & bank feed APIs", "n8n", "Anomaly detection"],
        "automation_rates": {"low": 0.5, "mid": 0.7, "high": 0.85},
        "complexity": 3, "base_cost": 16000, "per_system_cost": 3500, "opex_base": 250, "opex_per_1k": 15, "weeks": 7,
        "risks": ["Incorrect auto-matches affecting financial statements", "Audit/SOX control impact"],
        "oversight": "Controller approval of rule changes; exception review; auditor walkthrough of controls.",
    },
    "communication": {
        "problem": "Status updates, follow-ups and internal notifications are written and sent manually.",
        "solution": "Event-driven notifications and AI-drafted messages with templates; humans approve external messages.",
        "tools": ["n8n", "Email/Chat APIs", "Template engine", "LLM drafting"],
        "automation_rates": {"low": 0.4, "mid": 0.55, "high": 0.7},
        "complexity": 1, "base_cost": 4000, "per_system_cost": 1500, "opex_base": 80, "opex_per_1k": 15, "weeks": 2,
        "risks": ["Wrong recipient or tone", "Notification fatigue"],
        "oversight": "Approval required for external or sensitive messages.",
    },
    "lead_management": {
        "problem": "Sales reps qualify, enrich and route leads manually.",
        "solution": "Automated lead enrichment, scoring and routing into the CRM with transparent scoring rules.",
        "tools": ["CRM workflows", "Enrichment API", "n8n", "Scoring model"],
        "automation_rates": {"low": 0.35, "mid": 0.5, "high": 0.65},
        "complexity": 2, "base_cost": 9000, "per_system_cost": 2000, "opex_base": 250, "opex_per_1k": 40, "weeks": 4,
        "risks": ["Biased or opaque scoring", "Privacy rules on enrichment data"],
        "oversight": "Sales ops reviews scoring weights quarterly; reps can override.",
    },
    "content_creation": {
        "problem": "Marketing teams draft routine content (product copy, social posts, newsletters) from scratch.",
        "solution": "LLM-assisted content drafting with brand guidelines, plagiarism checks and editorial approval.",
        "tools": ["OpenAI-compatible LLM", "Brand style guide prompts", "CMS integration"],
        "automation_rates": {"low": 0.25, "mid": 0.4, "high": 0.55},
        "complexity": 1, "base_cost": 4000, "per_system_cost": 1000, "opex_base": 150, "opex_per_1k": 50, "weeks": 2,
        "risks": ["Factual errors", "IP/copyright concerns", "Off-brand tone"],
        "oversight": "Editor approves every published item.",
    },
    "it_support": {
        "problem": "IT staff handle repetitive tickets such as password resets and access requests.",
        "solution": "Self-service portal with automated fulfilment for standard requests and AI triage of tickets.",
        "tools": ["ITSM platform", "Identity provider APIs", "n8n", "LLM ticket triage"],
        "automation_rates": {"low": 0.3, "mid": 0.45, "high": 0.6},
        "complexity": 2, "base_cost": 10000, "per_system_cost": 2500, "opex_base": 200, "opex_per_1k": 20, "weeks": 5,
        "risks": ["Privilege escalation through automated access grants"],
        "oversight": "Access grants above baseline require manager approval.",
    },
    "onboarding": {
        "problem": "Employee or customer onboarding involves many manual, multi-system steps.",
        "solution": "Orchestrated onboarding workflow with checklists, account provisioning and document collection.",
        "tools": ["HRIS / CRM", "n8n orchestration", "E-signature", "Identity provider"],
        "automation_rates": {"low": 0.4, "mid": 0.55, "high": 0.7},
        "complexity": 3, "base_cost": 12000, "per_system_cost": 2500, "opex_base": 200, "opex_per_1k": 30, "weeks": 6,
        "risks": ["Incomplete provisioning", "Personal data handling"],
        "oversight": "HR/account owner verifies completion; personal data access logged.",
    },
}

COMPLEXITY_LABELS = {1: "Low", 2: "Low-Medium", 3: "Medium", 4: "High", 5: "Very High"}

DEPARTMENT_LABELS = {
    "sales": "Sales",
    "marketing": "Marketing",
    "customer_service": "Customer Service",
    "finance": "Finance",
    "human_resources": "Human Resources",
    "operations": "Operations",
    "it": "IT",
    "procurement": "Procurement",
    "executive": "Executive Management",
}

SENSITIVE_CATEGORIES = {"document_processing", "customer_inquiry", "onboarding", "reconciliation", "lead_management"}
