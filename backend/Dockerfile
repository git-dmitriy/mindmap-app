FROM python:3.12-slim AS base

WORKDIR /app

ENV UV_COMPILE_BYTECODE=1
ENV UV_LINK_MODE=copy

RUN pip install --no-cache-dir uv

COPY pyproject.toml uv.lock ./
RUN uv sync --no-dev --no-install-project

FROM base AS dev

RUN uv sync --extra dev --no-install-project
COPY . .
RUN uv sync --extra dev

EXPOSE 8000

FROM base AS prod

COPY . .
RUN uv sync --no-dev

EXPOSE 8000
