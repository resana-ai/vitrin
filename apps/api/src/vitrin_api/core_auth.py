"""Sign in with Resana for Vitrin: verify Core's access tokens and check scopes.

- RS256/ES256 signatures only, against Core's JWKS, with issuer, audience and expiry required.
- A person's token has the audience ``resana``; a service or delegated token has ``vitrin``.
- A delegated token carries an ``act`` claim and is valid only in the organisation it was minted for.
- There is no development bypass: tests sign their own tokens (see ``tests``).
"""

import os
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from functools import lru_cache
from typing import Annotated, Any

import anyio
import jwt
from fastapi import Depends, Header, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from vitrin_api.core_client import get_core_client

PRODUCT = "vitrin"
TOOL = "vitrin.tool"  # in the scope of a request that one of Vitrin's own MCP tools makes; see mcp/actions.py
bearer = HTTPBearer(auto_error=False, description="Access token from Sign in with Resana")


@dataclass(frozen=True, slots=True)
class Principal:
    sub: str
    scopes: frozenset[str] = frozenset()
    org_id: str | None = None
    name: str | None = None
    email: str | None = None
    kind: str = "user"  # user | service | agent
    agent: str | None = None
    run_id: str | None = None
    client_id: str | None = None
    token: str = field(default="", repr=False)

    @property
    def is_human(self) -> bool:
        return self.kind == "user"


def issuer() -> str:
    return os.environ.get("CORE_ISSUER", "http://localhost:8080").rstrip("/")


@lru_cache(maxsize=4)
def _jwks(url: str) -> jwt.PyJWKClient:
    return jwt.PyJWKClient(url, cache_keys=True, lifespan=300, timeout=5)


def signing_key(token: str) -> Any:
    url = os.environ.get("CORE_JWKS_URL") or f"{issuer()}/.well-known/jwks.json"
    return _jwks(url).get_signing_key_from_jwt(token).key


def _unauthenticated(detail: str) -> HTTPException:
    return HTTPException(401, detail, headers={"WWW-Authenticate": "Bearer"})


def _actor(act: Any) -> tuple[str | None, str | None]:
    """The outermost agent of an RFC 8693 chain and the first run id along it."""
    if not isinstance(act, dict) or not act.get("sub"):
        return None, None
    agent, link = str(act.get("agent") or act["sub"]), act
    while isinstance(link, dict):
        if run := link.get("run") or link.get("run_id"):
            return agent, str(run)[:120]
        link = link.get("act")
    return agent, None


def principal_from_claims(
    claims: dict[str, Any], token: str = "", org: str | None = None
) -> Principal:
    minted_for = claims.get("org_id")
    if claims.get("token_type") == "exchanged" and org is not None and org != minted_for:
        raise HTTPException(403, "Delegation is not valid for this organization")
    scope = claims.get("scope") or ""
    agent, run_id = _actor(claims.get("act"))
    service = claims.get("token_type") == "service" or claims.get("resana_actor") == "service"
    client = claims.get("azp") or claims.get("client_id")
    return Principal(
        sub=str(claims["sub"]),
        scopes=frozenset(scope.split() if isinstance(scope, str) else scope),
        org_id=org or (str(minted_for) if minted_for else None),
        name=claims.get("name"),
        email=claims.get("email"),
        kind="agent" if agent else "service" if service else "user",
        agent=agent,
        run_id=run_id,
        client_id=str(client) if client else None,
        token=token,
    )


async def verify(token: str, org: str | None = None) -> Principal:
    try:
        key = await anyio.to_thread.run_sync(signing_key, token)
        claims = jwt.decode(
            token,
            key,
            algorithms=["RS256", "ES256"],
            audience=[PRODUCT, "resana"],
            issuer=issuer(),
            options={"require": ["exp", "iat", "sub"]},
        )
    except jwt.PyJWKClientConnectionError as exc:
        raise HTTPException(503, "Resana sign-in is unavailable") from exc
    except jwt.PyJWTError as exc:
        raise _unauthenticated("Invalid or expired token") from exc
    return principal_from_claims(claims, token, org)


async def current_principal(
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    x_resana_org: Annotated[str | None, Header()] = None,
) -> Principal:
    if creds is None:
        raise _unauthenticated("Authentication required")
    return await verify(creds.credentials, x_resana_org)


CurrentPrincipal = Annotated[Principal, Depends(current_principal)]


def check_scope(principal: Principal, scope: str) -> None:
    if scope not in principal.scopes:
        raise HTTPException(403, f"Missing scope {scope}")


def require_person(scope: str, *, human_only: bool = False) -> Callable[..., Awaitable[Principal]]:
    """A signed-in person acting for themselves. ``human_only`` also refuses agents acting for them, except through a
    tool of Vitrin that lists the route: a request from outside cannot say that it is one."""

    async def dependency(request: Request, principal: CurrentPrincipal) -> Principal:
        check_scope(principal, scope)
        human_only_here = human_only and TOOL not in request.scope
        if principal.kind == "service" or (human_only_here and not principal.is_human):
            raise HTTPException(403, "Only a person can do this")
        if scope.startswith("vitrin.ops:") and (
            not principal.is_human
            or not await get_core_client().staff_permitted(principal.token, principal.sub, scope)
        ):
            raise HTTPException(403, "Current staff access required")
        return principal

    # Discovery can publish the exact same primary permission as the route.
    dependency.person_scope = scope  # type: ignore[attr-defined]
    return dependency


def require_service(scope: str) -> Callable[..., Awaitable[Principal]]:
    """Core or a sibling product calling with its own client credentials, never a person's token."""

    async def dependency(principal: CurrentPrincipal) -> Principal:
        check_scope(principal, scope)
        if principal.kind != "service":
            raise HTTPException(403, "Only a Resana service can do this")
        return principal

    return dependency
