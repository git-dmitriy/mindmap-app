# Mindmap App

Mindmap editor with a FastAPI backend and SvelteKit + Svelte Flow frontend.

## Requirements

- [Docker](https://docs.docker.com/get-docker/) and Docker Compose
- [Make](https://www.gnu.org/software/make/) (optional, for convenience)

For local development without Docker (later iterations):

- [uv](https://docs.astral.sh/uv/) (Python package manager)
- [pnpm](https://pnpm.io/) (Node package manager)

## Quick Start

```bash
# Copy environment variables
cp .env.example .env

# Start dev environment (services will be added in later iterations)
make dev
```

## Project Structure

```
mindmap-app/
├── backend/          # FastAPI application
│   ├── app/          # Application code
│   └── tests/        # Backend tests
├── frontend/         # SvelteKit application
├── docker/           # Docker Compose files
├── scripts/          # Helper scripts
├── Makefile          # Common commands
└── .env.example      # Environment template
```

## API

Once the backend is running (iteration 1+):

- Swagger UI: http://localhost:8000/docs
- Health check: http://localhost:8000/api/v1/health

## Frontend

Once the frontend is running (iteration 5+):

- App: http://localhost:5173

## Backend (local)

```bash
cd backend
uv sync --extra dev
uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```


