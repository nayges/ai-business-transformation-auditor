#!/usr/bin/env bash
# Regenerates demo/reports/: PDF, CSV and Markdown reports for the three fictional demo scenarios,
# produced by a running backend (deterministic engine, demo mode). Requires curl + jq.
set -euo pipefail
API="${API:-http://localhost:8000}"
OUT="$(cd "$(dirname "$0")" && pwd)/reports"
mkdir -p "$OUT"
for key in ecommerce professional-services manufacturing; do
  AID=$(curl -sf -X POST "$API/api/demo/scenarios/$key/load" | jq -r .analysis_id)
  for ext in pdf csv md; do curl -sf -o "$OUT/$key.$ext" "$API/api/analyses/$AID/report.$ext"; done
  echo "$key -> analysis $AID"
done
ls -l "$OUT"
