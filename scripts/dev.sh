#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="${ROOT_DIR}/docker/docker-compose.yml"

if [[ ! -f "${ROOT_DIR}/.env" ]]; then
  echo "Warning: .env not found. Copy .env.example to .env:"
  echo "  cp .env.example .env"
fi

docker compose -f "${COMPOSE_FILE}" up --build "$@"
