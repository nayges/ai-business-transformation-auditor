# n8n workflows

`roadmap-approval-notification.json` receives a roadmap from the auditor **only after a human
approved the dispatch** in the app's Approvals page (`POST /api/approvals/{id}/decision`).

## Use it

1. `docker compose --profile automation up` (n8n on http://localhost:5678).
2. In n8n: *Workflows → Import from file* → select this JSON (also mounted read-only at `/workflows`).
3. Activate the workflow and copy its production webhook URL, e.g.
   `http://n8n:5678/webhook/auditor-roadmap` (from inside the compose network).
4. Set `N8N_WEBHOOK_URL` in `.env` and restart the backend.
5. Replace the final *No-Op* node with your own action (create Jira/Asana tasks, post to Teams, …).

## Payload

```json
{
  "source": "ai-business-transformation-auditor",
  "analysis_id": "…",
  "company_name": "…",
  "is_demo": true,
  "kpis": { "annual_net_benefit": 0, "payback_months": 0, "...": "..." },
  "roadmap": [{ "phase": "Quick wins (weeks 1-4)", "items": ["…"] }]
}
```

Status: the workflow JSON was authored by hand against the n8n 1.x node schema. The backend's
dispatch path is covered by automated tests with a mocked webhook; importing into a live n8n
instance was **not** verified in this environment (no Docker available during development).
