#!/usr/bin/env bash
# Command-line demo of the API. Requires a running backend (default http://localhost:8000) and `jq`.
set -euo pipefail
API="${API:-http://localhost:8000}"
H=(-H "Content-Type: application/json")
[[ -n "${API_KEY:-}" ]] && H+=(-H "X-API-Key: ${API_KEY}")

echo "== Health";            curl -s "$API/api/health" | jq .
echo "== Demo scenarios";    curl -s "${H[@]}" "$API/api/demo/scenarios" | jq -r '.[] | "\(.key)\t\(.company_name)"'

SCENARIO="${SCENARIO:-manufacturing}"   # ecommerce | professional-services | manufacturing
echo "== Load fictional scenario: $SCENARIO"
IDS=$(curl -s -X POST "${H[@]}" "$API/api/demo/scenarios/$SCENARIO/load")
AID=$(echo "$IDS" | jq -r .analysis_id)
echo "analysis_id=$AID"

echo "== Executive KPIs (expected scenario)"
curl -s "${H[@]}" "$API/api/analyses/$AID" | jq '.dashboard.kpis'

echo "== Top 3 opportunities"
curl -s "${H[@]}" "$API/api/analyses/$AID" | jq -r '.opportunities[:3][] | "\(.priority_score)\t\(.process_name)\t\(.risk_level) risk\tpayback \(.scenarios.expected.payback_months) mo"'

echo "== Request approval to send roadmap to n8n (nothing is sent yet)"
APR=$(curl -s -X POST "${H[@]}" "$API/api/analyses/$AID/actions" -d '{"requested_by":"analyst@example.com"}')
APID=$(echo "$APR" | jq -r .id); echo "$APR" | jq '{id, status}'

echo "== Self-approval is blocked (expect 403)"
curl -s -o /dev/null -w "%{http_code}\n" -X POST "${H[@]}" "$API/api/approvals/$APID/decision" -d '{"decision":"approve","decided_by":"analyst@example.com"}'

echo "== Approval by a different person"
curl -s -X POST "${H[@]}" "$API/api/approvals/$APID/decision" -d '{"decision":"approve","decided_by":"manager@example.com"}' | jq '{status, outcome}'

echo "== Email request: approval required, the app itself never sends email"
EM=$(curl -s -X POST "${H[@]}" "$API/api/analyses/$AID/actions" -d '{"action":"send_email_report","requested_by":"analyst@example.com","recipient":"cfo@example.com"}')
echo "$EM" | jq '{id, action, status, recipient}'

echo "== Download reports"
OUT="${OUT:-./audit-reports}"; mkdir -p "$OUT"
for ext in pdf csv md; do
  curl -s "${H[@]}" -o "$OUT/report-$SCENARIO.$ext" "$API/api/analyses/$AID/report.$ext"
done
ls -l "$OUT"
echo "== First lines of the CSV report"
head -n 8 "$OUT/report-$SCENARIO.csv"
