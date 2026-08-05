# Mindmap Backend

FastAPI application for the mindmap editor.

## Local Development

```bash
# Install dependencies
uv sync --extra dev

# Run dev server
uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Run tests
uv run pytest

# Lint
uv run ruff check .
```

## Endpoints

- `GET /api/v1/health` — health check
- `GET /docs` — Swagger UI
