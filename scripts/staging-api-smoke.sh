#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-https://api.easelmode.com}"

endpoints=(
  "/health"
  "/v1/health"
  "/v1/diagnostics"
  "/v1/organizations"
  "/v1/brands?organizationId=test-org"
  "/v1/assets?organizationId=test-org"
  "/v1/design-schools"
  "/v1/templates/families?organizationId=test-org"
  "/v1/specimens?organizationId=test-org"
)

for endpoint in "${endpoints[@]}"; do
  echo "\n=== ${BASE_URL}${endpoint} ==="
  curl -sS -i "${BASE_URL}${endpoint}"
done
