"""A tool call that changes something acts once.

Core gives each call an ``Idempotency-Key`` and uses it again when nobody knows how the first attempt ended. The first
result is kept for a day and answers the second call. It is locked with the key itself, so the database alone does
not open it. What only waits for the person's yes, or was refused, did nothing: the same key may then act later.
"""

import asyncio
import hashlib
import json
from base64 import urlsafe_b64encode
from datetime import timedelta
from typing import Any

from cryptography.fernet import Fernet
from mcp.server.mcpserver import Context, MCPServer
from mcp.server.mcpserver.exceptions import ToolError, UnexpectedToolError
from mcp.types import CallToolResult, InputRequiredResult
from sqlalchemy import delete, update
from sqlalchemy.dialects.postgresql import insert

from vitrin_api.db import database
from vitrin_api.mcp.actions import FACT_READ, missing, permission_page
from vitrin_api.mcp.fit import asked, fitted
from vitrin_api.mcp_auth import caller
from vitrin_api.models import AgentCall

KEEP = timedelta(days=1)
WAITS = 20.0  # seconds; Core ends a tool call after 30
NOTHING_DONE = {"pending_approval", "needs_person", "working", "not_written"}
_running: set[asyncio.Task[Any]] = set()

# The underlying handlers inspect records or titles before acting. A cached
# response skips those handlers, so their additional grants still matter.
ALSO_REQUIRED = {
    **dict.fromkeys(
        (
            "edit_resume",
            "arrange_resume",
            "design_resume",
            "restore_resume_version",
            "improve_line",
            "hand_over_export",
            "update_share_link",
            "revoke_share_link",
            "send_resume",
        ),
        "vitrin.resumes:read",
    ),
    **dict.fromkeys(("set_up_page", "unpublish_page", "show_badges"), "vitrin.pages:read"),
    **dict.fromkeys(("edit_career_fact", "confirm_career_fact"), FACT_READ),
    "use_share_comment": "vitrin.resumes:write",
}


def _hash(*parts: str) -> bytes:
    return hashlib.sha256("\0".join(parts).encode()).digest()


class OnceServer(MCPServer[Any]):
    async def call_tool(
        self, name: str, arguments: dict[str, Any], context: Context[Any, Any] | None = None
    ) -> CallToolResult | InputRequiredResult:
        tool = self._tool_manager.get_tool(name)
        if tool is not None:
            reads = tool.annotations is not None and bool(tool.annotations.read_only_hint)
            arguments = asked(tool.parameters, arguments, reads=reads)
        answer: CallToolResult | InputRequiredResult = fitted(
            await self._once(name, arguments, context)
        )
        return answer

    async def _once(
        self, name: str, arguments: dict[str, Any], context: Context[Any, Any] | None = None
    ) -> CallToolResult | InputRequiredResult:
        tool = self._tool_manager.get_tool(name)
        request = context.request_context.request if context else None
        key = request.headers.get("idempotency-key") if request is not None else None
        reads = (
            tool is not None and tool.annotations is not None and tool.annotations.read_only_hint
        )
        if context is None or request is None or tool is None or reads:
            return await super().call_tool(name, arguments, context)
        # Check all grants before looking up a file, asking for a decision or
        # replaying a stored answer. An unkeyed call needs the same permissions.
        scope = (tool.meta or {}).get("ai.resana/scope")
        if not scope:
            raise ToolError("forbidden: this action has no declared permission")
        principal = await caller(context)
        required = [scope]
        if secondary := ALSO_REQUIRED.get(name):
            required.append(secondary)
        for field in required:
            if field not in principal.scopes:
                raise ToolError(missing(field, permission_page(name, arguments)))
        if not key:
            return await super().call_tool(name, arguments, context)
        person = principal.sub
        id_ = _hash(person, key).hex()
        same = _hash(name, json.dumps(arguments, sort_keys=True, ensure_ascii=False)).hex()
        async with database().session_factory() as session:
            mine = await session.scalar(
                insert(AgentCall)
                .values(id=id_, owner_id=person, call=same)
                .on_conflict_do_nothing()
                .returning(AgentCall.id)
            )
            await session.commit()
        lock = Fernet(urlsafe_b64encode(_hash("answer", person, key)))
        if mine is None:
            earlier = await self._earlier(id_, same, lock)
            return earlier or await self._once(name, arguments, context)
        # it ends, and its result is kept, also when Core stopped listening
        work = asyncio.create_task(self._act(id_, lock, name, arguments, context))
        _running.add(work)
        work.add_done_callback(_running.discard)
        return await asyncio.shield(work)

    async def _act(
        self,
        id_: str,
        lock: Fernet,
        name: str,
        arguments: dict[str, Any],
        context: Context[Any, Any] | None,
    ) -> CallToolResult | InputRequiredResult:
        try:
            result = await super().call_tool(name, arguments, context)
        except UnexpectedToolError:
            raise  # it may have done something: the key stays used
        except ToolError:
            await _forget(id_)
            raise
        if (
            not isinstance(result, CallToolResult)
            or result.is_error
            or _status(result) in NOTHING_DONE
        ):
            await _forget(id_)
            return result
        sealed = lock.encrypt(result.model_dump_json(by_alias=True).encode()).decode()
        async with database().session_factory() as session:
            await session.execute(
                update(AgentCall).where(AgentCall.id == id_).values(answer=sealed)
            )
            await session.commit()
        return result

    async def _earlier(self, id_: str, same: str, lock: Fernet) -> CallToolResult | None:
        """What the first call answered. ``None`` when it did nothing after all."""
        until = asyncio.get_running_loop().time() + WAITS
        while True:
            async with database().session_factory() as session:
                row = await session.get(AgentCall, id_)
            if row is None:
                return None
            if row.call != same:
                raise ToolError(
                    "key_used: this Idempotency-Key belongs to another call. Nothing was done"
                )
            if row.answer is not None:
                return CallToolResult.model_validate_json(lock.decrypt(row.answer.encode()))
            if asyncio.get_running_loop().time() >= until:
                raise ToolError(
                    "result_unknown: the same call was started before and has not said how it ended. Nothing was done "
                    "now. Look whether it is there with a tool that lists it, and tell the person what you found"
                )
            await asyncio.sleep(0.5)


def _status(result: CallToolResult) -> Any:
    try:
        said = json.loads(getattr(result.content[0], "text", ""))
    except (IndexError, ValueError):
        return None
    return said.get("status") if isinstance(said, dict) else None


async def _forget(id_: str) -> None:
    async with database().session_factory() as session:
        await session.execute(delete(AgentCall).where(AgentCall.id == id_))
        await session.commit()
