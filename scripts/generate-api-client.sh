#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OPENAPI_FILE="${ROOT_DIR}/openapi.json"
SCHEMA_FILE="${ROOT_DIR}/frontend/src/lib/api/schema.d.ts"

cd "${ROOT_DIR}/backend"
uv run python -c "import json; from app.main import create_app; print(json.dumps(create_app().openapi()))" \
  > "${OPENAPI_FILE}"

cd "${ROOT_DIR}/frontend"
./node_modules/.bin/openapi-typescript "${OPENAPI_FILE}" -o "${SCHEMA_FILE}"

echo "Generated ${SCHEMA_FILE}"
