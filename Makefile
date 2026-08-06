.PHONY: dev prod test lint check migrate gen-api help

help: ## Show available commands
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'

dev: ## Start dev environment (Docker Compose)
	@./scripts/dev.sh

prod: ## Start production-like environment
	@./scripts/prod.sh

test: ## Run backend tests
	cd backend && uv run pytest

check: ## Run backend tests and frontend checks
	cd backend && uv run pytest
	cd frontend && npm exec pnpm -- run check
	cd frontend && npm exec pnpm -- run build

lint: ## Run linters
	cd backend && uv run ruff check .
	cd frontend && npm exec pnpm -- run lint

gen-api: ## Generate TypeScript types from OpenAPI
	@./scripts/generate-api-client.sh

migrate: ## Apply database migrations (docker)
	docker compose -f docker/docker-compose.yml run --rm --no-deps api \
		sh -c "uv sync --extra dev && uv run alembic upgrade head"
