# Mindmap App

Mindmap editor with a FastAPI backend and React + Vite + React Flow frontend.

## License

Copyright © 2026 Dmitriy Shalberkin. All rights reserved.

This project is **not open source**. It is licensed under the
[PolyForm Noncommercial License 1.0.0](./LICENSE). You may view and use the
code for noncommercial purposes (learning, portfolio review, personal projects).
**Commercial use is prohibited** without prior written permission.

For commercial licensing: [dmitriy.shalberkin@gmail.com](mailto:dmitriy.shalberkin@gmail.com)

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
make prod     # production-like compose on port 80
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

## Frontend stack

- React 19, Vite 6, React Router 7
- `@xyflow/react` for the canvas
- JWT auth, REST autosave, WebSocket graph sync
