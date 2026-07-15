# Mindmap App

Mindmap editor with a FastAPI backend and SvelteKit + Svelte Flow frontend.

## Requirements

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- [Make](https://www.gnu.org/software/make/) (optional)

For local development without Docker:

- [uv](https://docs.astral.sh/uv/)
- [pnpm](https://pnpm.io/)

## Quick Start

```bash
cp .env.example .env
make dev
```

- App: http://localhost:5173
- API docs: http://localhost:8000/docs
- Postgres on host port `5433` (avoids conflict with a local PostgreSQL on `5432`)

## Production-like

```bash
make prod
```

- App: http://localhost (nginx serves frontend and proxies `/api` to the backend)

## Commands

```bash
make dev      # db + api + web with hot reload
make prod     # production compose on port 80
make migrate  # run alembic in the api container
make test     # backend tests
make check    # backend tests + frontend typecheck
make lint
make gen-api  # regenerate frontend/src/lib/api/schema.d.ts
```

## Project Structure

```
mindmap-app/
├── backend/
├── frontend/
├── docker/
├── scripts/
└── Makefile
```

## Local run (without Docker)

```bash
# backend
cd backend && uv sync --extra dev
uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# frontend
cd frontend && pnpm install && pnpm dev
```
