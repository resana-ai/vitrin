"""The HTTP application: REST under /v1, MCP under /mcp/."""

import contextlib
import os
from collections.abc import AsyncIterator

import structlog
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, PlainTextResponse
from py_common.errors import APIException, problem, problem_details_handler
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from vitrin_ai.llm import AIUnavailable, FactLockFailed
from vitrin_api import open_work, production
from vitrin_api.api.v1 import (
    ai,
    exports,
    facts,
    imports,
    jobs,
    me,
    next_steps,
    pages,
    partners,
    photos,
    resumes,
    sendings,
    support,
    tailor,
)
from vitrin_api.core_client import CoreError
from vitrin_api.db import database
from vitrin_api.http_guard import Guard
from vitrin_api.mcp.server import create_mcp

log = structlog.get_logger()


async def _http_error(request: Request, exc: HTTPException) -> JSONResponse:
    slug = {401: "unauthorized", 403: "forbidden", 404: "not-found", 405: "method-not-allowed"}.get(
        exc.status_code, "unavailable" if exc.status_code == 503 else "request-refused"
    )
    response = await problem_details_handler(
        request, problem(exc.status_code, slug, str(exc.detail))
    )
    response.headers.update(exc.headers or {})
    return response


async def _invalid(request: Request, exc: RequestValidationError) -> JSONResponse:
    # where and why, never the value: it may be personal
    wrong = [{"name": ".".join(str(p) for p in e["loc"]), "reason": e["msg"]} for e in exc.errors()]
    error = problem(422, "validation-failed", "The request is not valid")
    error.invalid_params = wrong
    return await problem_details_handler(request, error)


async def _core_error(request: Request, exc: CoreError) -> JSONResponse:
    # the route, not the address: a share link's token is in its address
    route = getattr(request.scope.get("route"), "path", None)
    log.warning("core_refused", status=exc.status, code=exc.code, route=route)
    if exc.status in (409, 413, 415, 422, 429):
        error = problem(exc.status, "core-refused", exc.detail)
    else:
        error = problem(503, "unavailable", "This is unavailable right now. Try again later.")
    return await problem_details_handler(request, error)


async def _no_ai(request: Request, _: AIUnavailable) -> JSONResponse:
    detail = "The AI service is unavailable right now. Nothing was counted against your plan."
    return await problem_details_handler(request, problem(503, "ai-unavailable", detail))


async def _fact_lock(request: Request, exc: FactLockFailed) -> JSONResponse:
    detail = "The text would have said things that are not in your facts, so it was not kept."
    error = problem(422, "fact-lock-failed", detail, unsupported=exc.unsupported[:20])
    return await problem_details_handler(request, error)


def create_app() -> FastAPI:
    production.prepare()
    server, mcp_app = create_mcp()

    @contextlib.asynccontextmanager
    async def lifespan(_: FastAPI) -> AsyncIterator[None]:
        async with server.session_manager.run():
            yield
        await database().close()

    app = FastAPI(
        title="Vitrin (ویترین) API",
        description="Résumés, tailoring and public pages",
        version="1.0.0",
        lifespan=lifespan,
    )
    origins = [o.strip() for o in os.environ.get("CORS_ORIGINS", "").split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_methods=["*"],
        allow_headers=["Authorization", "Content-Type", "If-Match", "X-Resana-Org"],
        expose_headers=["ETag"],
    )
    app.add_middleware(Guard)
    for error, handler in (
        (APIException, problem_details_handler),
        (HTTPException, _http_error),
        (RequestValidationError, _invalid),
        (CoreError, _core_error),
        (AIUnavailable, _no_ai),
        (FactLockFailed, _fact_lock),
    ):
        app.add_exception_handler(error, handler)  # type: ignore[arg-type]
    for module in (
        me,
        resumes,
        next_steps,
        facts,
        imports,
        ai,
        tailor,
        jobs,
        exports,
        pages,
        partners,
        photos,
        sendings,
        support,
    ):
        app.include_router(module.router)

    @app.get("/livez", tags=["Health"])
    @app.get("/healthz", tags=["Health"])
    async def livez() -> dict[str, str]:
        return {"status": "ok", "service": "vitrin-api"}

    @app.get("/readyz", tags=["Health"], response_model=None)
    async def readyz() -> dict[str, str] | JSONResponse:
        try:
            async with database().engine.connect() as connection:
                await connection.execute(text("SELECT 1"))
        except (SQLAlchemyError, OSError):
            return JSONResponse({"status": "unavailable", "service": "vitrin-api"}, status_code=503)
        return {"status": "ok", "service": "vitrin-api"}

    @app.get("/metrics", include_in_schema=False)
    async def metrics() -> PlainTextResponse:
        """For Prometheus, inside the cluster only: the gateway does not route it."""
        try:
            async with database().session_factory() as session:
                waiting = await open_work.measure(session)
        except (SQLAlchemyError, OSError):
            waiting = ""  # an alert fires when these are missing
        return PlainTextResponse(waiting, media_type="text/plain; version=0.0.4")

    mcp_app.state.api = app  # the tools call the routes above, inside this process
    app.mount("/mcp", mcp_app)
    return app


app = create_app()
