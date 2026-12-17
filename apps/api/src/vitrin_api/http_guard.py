"""Limits the size of a request and sets the headers every answer needs."""

from starlette.datastructures import Headers, MutableHeaders
from starlette.responses import JSONResponse
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from vitrin_api.services import imports

UPLOAD = imports.MAX_ZIP_BYTES + 64 * 1024  # the largest file that is taken, and the form around it
BODY = 2 * 1024 * 1024


class _TooLarge(Exception):
    pass


class Guard:
    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        sent = Headers(scope=scope)
        limit = UPLOAD if sent.get("content-type", "").startswith("multipart/form-data") else BODY
        declared = sent.get("content-length", "0")
        read = 0
        over = declared.isdigit() and int(declared) > limit
        started = False

        async def counted() -> Message:
            nonlocal read, over
            message = await receive()
            read += len(message.get("body", b""))
            if read > limit:  # a body without a length, or one longer than it said
                over = True
                raise _TooLarge
            return message

        async def guarded(message: Message) -> None:
            nonlocal started
            if over and not started:  # the app may turn the error into an answer of its own; 413 below is the answer
                return
            if message["type"] == "http.response.start":
                started = True
                headers = MutableHeaders(scope=message)
                headers["X-Content-Type-Options"] = "nosniff"
                headers.setdefault("Cache-Control", "no-store")
            await send(message)

        if not over:
            try:
                await self.app(scope, counted, guarded)
            except _TooLarge:
                if started:
                    raise
        if over and not started:
            body = {"type": "about:blank", "title": "The request is too large", "status": 413, "code": "FILE_TOO_LARGE"}
            await JSONResponse(body, 413, media_type="application/problem+json")(scope, receive, send)
