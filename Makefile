.PHONY: dev prod test lint migrate help

help: ## Show available commands
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2}'

dev: ## Start dev environment (Docker Compose)
	@./scripts/dev.sh

prod: ## Start production-like environment
	@echo "Production compose will be added in iteration 9"
	@exit 1

test: ## Run all tests
	cd backend && uv run pytest

lint: ## Run linters
	cd backend && uv run ruff check .

migrate: ## Apply database migrations
	@echo "Migrations will be added in iteration 2"
	@exit 1
