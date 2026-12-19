.PHONY: all dev test e2e lint format chart-lint reference clean

all: test lint

dev:
	docker compose -f compose.yaml up --build

test:
	uv run pytest
	pnpm test

e2e:
	pnpm test:e2e

lint:
	uv run ruff check .
	pnpm lint

format:
	uv run ruff format .

chart-lint:
	helm lint deploy/helm/vitrin --strict --values deploy/helm/vitrin/values.yaml

reference:
	uv run --with pyyaml python scripts/build_reference.py

clean:
	docker compose -f compose.yaml down -v || true
