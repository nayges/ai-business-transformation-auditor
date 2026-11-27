#!/usr/bin/env bash
# Live check of the five workflows against a real n8n + the running Auditor backend (demo mode).
# Needs: n8n CLI (N8N_BIN), backend on 127.0.0.1:8000, jq, python with aiosmtpd (SMTP_PY).
# Uses a throw-away n8n folder and a local SMTP sink (no real email leaves the machine).
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$HERE/../.."
N8N_BIN="${N8N_BIN:-n8n}"; SMTP_PY="${SMTP_PY:-python3}"
export N8N_USER_FOLDER="${N8N_USER_FOLDER:-/tmp/n8n-live}" N8N_DIAGNOSTICS_ENABLED=false N8N_ENFORCE_SETTINGS_FILE_PERMISSIONS=false
API=http://127.0.0.1:8000; N=http://localhost:5678/webhook; F=http://localhost:5678/form/auditor-approval-form; MAIL=/tmp/smtp-out
rm -rf "$N8N_USER_FOLDER" "$MAIL"; mkdir -p "$MAIL"
"$N8N_BIN" --version
"$N8N_BIN" import:credentials --input="$HERE/test-credentials.json" 2>&1 | tail -1
"$N8N_BIN" import:workflow --separate --input="$ROOT/workflows/" 2>&1 | tail -1
"$N8N_BIN" update:workflow --all --active=true >/dev/null 2>&1
"$SMTP_PY" "$HERE/smtp_sink.py" > /tmp/smtp.log 2>&1 & SMTP_PID=$!
AUDITOR_API_URL=$API AUDITOR_EMAIL_FROM=audits@example.com N8N_BLOCK_ENV_ACCESS_IN_NODE=false N8N_RUNNERS_ENABLED=false \
  "$N8N_BIN" start > /tmp/n8n-live.log 2>&1 & N8N_PID=$!
trap 'kill $N8N_PID $SMTP_PID 2>/dev/null' EXIT
for _ in $(seq 1 90); do grep -q "Editor is now accessible" /tmp/n8n-live.log && break; sleep 1; done
echo "activated: $(grep -c 'Activated workflow' /tmp/n8n-live.log)/5"
pass=0; fail=0
check() { if [[ "$2" == "$3" ]]; then echo "PASS $1"; pass=$((pass+1)); else echo "FAIL $1 (got '$2', want '$3')"; fail=$((fail+1)); fi; }
emails() { ls "$MAIL" | wc -l | tr -d ' '; }
post() { curl -s -w '\n%{http_code}' -XPOST "$N/$1" -H 'Content-Type: application/json' -d "$2"; }

BODY=$(jq -c 'with_entries(select(.key|startswith("_")|not))' "$ROOT/sample-data/ecommerce_brightcart.json")
R=$(post auditor-assessment "$BODY"); check "1 valid assessment -> 201" "$(tail -1 <<<"$R")" 201
ASID=$(head -1 <<<"$R" | jq -r .assessment_id); AID=$(head -1 <<<"$R" | jq -r .analysis_id)
check "1 invalid assessment -> 422" "$(post auditor-assessment '{"company_name":""}' | tail -1)" 422
R=$(post auditor-analyze "{\"assessment_id\":\"$ASID\"}"); check "2 analysis request -> 200" "$(tail -1 <<<"$R")" 200
check "2 summary has readiness" "$(head -1 <<<"$R" | jq 'has("readiness_score")')" true
check "2 missing id -> 400" "$(post auditor-analyze '{}' | tail -1)" 400
R=$(post auditor-report "{\"source\":\"ai-business-transformation-auditor\",\"analysis_id\":\"$AID\",\"company_name\":\"x\",\"is_demo\":true}")
check "3 report from app -> 200" "$(tail -1 <<<"$R")" 200
check "3 unknown source -> 403" "$(post auditor-report '{"source":"evil","analysis_id":"x"}' | tail -1)" 403

req() { post auditor-email "{\"analysis_id\":\"$AID\",\"recipient\":\"cfo@example.com\",\"requested_by\":\"analyst@example.com\"}" | head -1; }
resume() { curl -s -o /dev/null -XPOST "$1" -H 'Content-Type: application/json' -d '{}'; sleep 5; }
form() { curl -s -o /dev/null -XPOST "$F" -F "field-0=$1" -F "field-1=$2" -F "field-2=$3" -F "field-3=live check" -F "field-4=$4"; sleep 6; }
R=$(req); check "4 request -> pending_human_approval" "$(jq -r .status <<<"$R")" pending_human_approval
resume "$(jq -r .resume_url <<<"$R")"; check "4 resume without approval sends nothing" "$(emails)" 0
R=$(req); A=$(jq -r .approval_id <<<"$R"); U=$(jq -r .resume_url <<<"$R")
form "$A" approve analyst@example.com "$U"; check "5 self-approval refused" "$(curl -s $API/api/approvals/$A | jq -r .status)" pending
check "5 self-approval sends nothing" "$(emails)" 0
form "$A" approve manager@example.com "$U"; check "5 second-person approval recorded" "$(curl -s $API/api/approvals/$A | jq -r .status)" approved
check "4 approved -> exactly one email" "$(emails)" 1
check "4 email has PDF attachment" "$(grep -c 'application/pdf' "$MAIL"/*)" 1
R=$(req); A=$(jq -r .approval_id <<<"$R"); U=$(jq -r .resume_url <<<"$R")
form "$A" reject manager@example.com "$U"; check "5 rejection recorded" "$(curl -s $API/api/approvals/$A | jq -r .status)" rejected
check "4 rejected -> no new email" "$(emails)" 1
echo "RESULT: $pass passed, $fail failed"
[[ $fail -eq 0 ]]
