# syntax=docker/dockerfile:1
# The API, relay, consumer, housekeeping and migrations: one image, five commands.
ARG PYTHON_VERSION=3.14
ARG MIRROR=docker.io

FROM ghcr.io/astral-sh/uv:0.12 AS uv

FROM ${MIRROR}/library/python:${PYTHON_VERSION}-slim AS build
COPY --from=uv /uv /uvx /bin/
ARG APP
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never \
    UV_PROJECT_ENVIRONMENT=/opt/venv
WORKDIR /src
# 1) third-party dependencies only: cached until uv.lock changes
RUN --mount=type=cache,target=/root/.cache/uv \
    --mount=type=bind,source=uv.lock,target=uv.lock \
    --mount=type=bind,source=pyproject.toml,target=pyproject.toml \
    --mount=type=bind,source=apps,target=apps \
    --mount=type=bind,source=packages,target=packages \
    uv sync --locked --no-dev --package "vitrin-${APP}" --no-install-workspace
# 2) the app and workspace packages, installed non-editable
COPY . .
RUN --mount=type=cache,target=/root/.cache/uv \
    uv sync --locked --no-dev --package "vitrin-${APP}" --no-editable

FROM ${MIRROR}/library/python:${PYTHON_VERSION}-slim AS runtime
ARG APP
LABEL org.opencontainers.image.source="https://github.com/resana-ai/vitrin" \
      org.opencontainers.image.vendor="Resana AI" \
      org.opencontainers.image.licenses="LicenseRef-Proprietary"
RUN groupadd --system --gid 10001 app \
 && useradd --system --uid 10001 --gid 10001 --home-dir /nonexistent --shell /usr/sbin/nologin app
COPY --from=build --chown=10001:10001 /opt/venv /opt/venv
COPY --chown=10001:10001 apps/api/alembic.ini /app/alembic.ini
COPY --chown=10001:10001 apps/api/alembic /app/alembic
# a forgotten setting is refused at the start; compose.yaml says "development"
ENV ENVIRONMENT=production PATH="/opt/venv/bin:${PATH}" PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
USER 10001:10001
EXPOSE 9320
ENTRYPOINT ["python", "-m"]
CMD ["vitrin_api"]
