"""Who is calling an MCP tool, and whether an agent may act without asking a person first.

A tool never takes the person's id or a "the human agreed" flag as an argument: both come from Core.
"""

from typing import Any

from fastapi import HTTPException
from mcp.server.mcpserver import Context
from mcp.server.mcpserver.exceptions import ToolError

from vitrin_api.core_auth import Principal, check_scope, verify
from vitrin_api.core_client import CoreError, get_core_client


async def caller(ctx: Context, scope: str | None = None) -> Principal:
    """The same token and scope check as the REST route the tool mirrors. Without ``scope`` the route itself checks."""
    request = ctx.request_context.request
    header = request.headers.get("authorization", "") if request is not None else ""
    if not header.lower().startswith("bearer "):
        raise ToolError("unauthenticated: sign in with Resana first")
    try:
        principal = await verify(header[7:], request.headers.get("x-resana-org"))
        if scope:
            check_scope(principal, scope)
    except HTTPException as exc:
        raise ToolError(f"{'forbidden' if exc.status_code == 403 else 'unauthenticated'}: {exc.detail}") from exc
    if principal.kind == "service":
        raise ToolError("forbidden: a service cannot act as a person")
    return principal


def may(principal: Principal, scope: str) -> bool:
    try:
        check_scope(principal, scope)
    except HTTPException:
        return False
    return True


def sent(ctx: Context) -> dict[str, Any]:
    """The tool's arguments as they arrived, before any default. A person approves these and no others."""
    return dict((ctx.request_context.params or {}).get("arguments") or {})


async def outward_gate(
    principal: Principal, *, tool: str, summary: str, arguments: dict[str, Any]
) -> dict[str, Any] | None:
    """``None`` when the tool may act. Otherwise the answer to return instead of acting.

    A person using their own token acts for themselves. An agent asks Core, which allows the action, denies
    it or wants a person's approval; once approved, Core allows the same action with the same
    ``arguments`` one time. Words for the person belong in ``summary``.
    """
    if principal.agent is None:
        return None
    core = get_core_client()
    try:
        decision = await core.policy(
            agent=principal.agent,
            subject=principal.sub,
            action=tool,
            org_id=principal.org_id,
            arguments=arguments,
            run_id=principal.run_id,
        )
        if decision == "allow":
            return None
        if decision == "deny":
            raise ToolError("forbidden: the autonomy policy does not allow this")
        approval = await core.request_approval(
            agent=principal.agent,
            subject=principal.sub,
            action=tool,
            summary=summary,
            payload=arguments,
            org_id=principal.org_id,
        )
    except CoreError as exc:
        # never act when the policy cannot be read
        raise ToolError(f"unavailable: {exc.detail}") from exc
    return {"status": "pending_approval", "approval_id": approval}
