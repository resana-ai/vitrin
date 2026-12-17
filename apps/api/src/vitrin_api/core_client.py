"""Resana Core's platform API as Vitrin calls it, with its own client credentials.

There is no pretend mode. Without ``CORE_API_URL`` and ``CORE_CLIENT_SECRET`` every call raises
``CoreError(503)``, and the caller tells the person the service is unavailable.
"""

import os
import time
from typing import Any

import anyio
import httpx

from vitrin_api.route_values import route_value

PRODUCT = "vitrin"
_RETRYABLE = {502, 503, 504}


class CoreError(Exception):
    """Core refused or could not be reached. ``code`` is the machine name from Core's problem body."""

    def __init__(self, status: int, detail: str, code: str = "") -> None:
        super().__init__(detail)
        self.status, self.detail, self.code = status, detail, code


def core_id(field: str, value: object) -> str:
    """Map invalid path data to a non-retryable client error, before authentication."""
    try:
        return route_value(field, value)
    except ValueError as exc:
        raise CoreError(422, str(exc), "invalid_identifier") from exc


def privacy_user_id(value: object) -> str:
    """An account erasure must never coerce a number, boolean or missing ID into a user name."""
    if not isinstance(value, str):
        raise CoreError(422, "invalid: user_id: expected a string", "invalid_identifier")
    core_id("user_id", value)
    return value


def privacy_request_id(data: dict[str, Any]) -> str | None:
    """Check the recipient and raw receipt ID before reading, exporting or erasing user data.

    Legacy broadcasts omit products. An explicit recipient list, even an empty
    one, never authorizes an unlisted product. Do not encode the ID here. The
    result client encodes it once when constructing its URL.
    """
    if data.get("product", PRODUCT) != PRODUCT:
        return None
    if "products" in data:
        recipients = data["products"]
        if not isinstance(recipients, list) or PRODUCT not in recipients:
            return None
        if not all(isinstance(item, str) and item for item in recipients):
            return None
    receipt = data.get("dsr_id")
    if not isinstance(receipt, str):
        raise CoreError(422, "invalid: dsr_id: expected a string", "invalid_identifier")
    core_id("dsr_id", receipt)
    if data.get("kind") not in ("access", "delete"):
        raise CoreError(422, "unsupported request kind", "invalid_request")
    subject = data.get("subject")
    if not isinstance(subject, dict):
        raise CoreError(422, "invalid request subject", "invalid_request")
    if subject.get("user_id") is not None:
        privacy_user_id(subject["user_id"])
    return receipt


def _unavailable() -> CoreError:
    return CoreError(503, "Resana Core is unavailable", "upstream_unavailable")


class CoreClient:
    def __init__(self, transport: httpx.AsyncBaseTransport | None = None) -> None:
        self._base = os.environ.get("CORE_API_URL", "").rstrip("/")
        self._client_id = os.environ.get("CORE_CLIENT_ID", f"{PRODUCT}-api")
        self._secret = os.environ.get("CORE_CLIENT_SECRET", "")
        self._http = httpx.AsyncClient(
            transport=transport, timeout=10, headers={"User-Agent": f"{PRODUCT}-api"}
        )
        self._token, self._expires = "", 0.0
        self._lock = anyio.Lock()

    async def aclose(self) -> None:
        await self._http.aclose()

    async def staff_permitted(self, token: str, subject: str, scope: str) -> bool:
        """Recheck the grant against current Core staff status before privileged access."""
        if not self._base or not self._secret or not token:
            raise _unavailable()
        try:
            reply = await self._http.post(
                f"{self._base}/oauth/introspect",
                auth=(self._client_id, self._secret),
                data={"token": token, "token_type_hint": "access_token"},
                follow_redirects=False,
                timeout=5,
            )
            if reply.status_code != 200:
                raise _unavailable()
            grant = reply.json()
        except (httpx.TransportError, ValueError) as exc:
            raise _unavailable() from exc
        return bool(
            isinstance(grant, dict)
            and grant.get("active") is True
            and grant.get("sub") == subject
            and isinstance(grant.get("scope"), str)
            and scope in grant["scope"].split()
        )

    async def _bearer(self) -> str:
        async with self._lock:
            if self._token and time.monotonic() < self._expires - 60:
                return self._token
            response = await self._http.post(
                f"{self._base}/oauth/token",
                data={"grant_type": "client_credentials", "scope": "platform"},
                auth=(self._client_id, self._secret),
            )
            if response.is_error:
                raise _unavailable()
            body = response.json()
            self._token = str(body["access_token"])
            self._expires = time.monotonic() + float(body.get("expires_in", 300))
            return self._token

    async def call(
        self,
        method: str,
        path: str,
        *,
        org_id: str | None = None,
        key: str | None = None,
        retry: bool | None = None,
        timeout: float | None = None,
        headers: dict[str, str] | None = None,
        **kwargs: Any,
    ) -> Any:
        """One request; a PDF comes back as bytes. ``key`` is the Idempotency-Key, which also makes a write safe to repeat."""
        if not path.startswith("/"):
            raise CoreError(422, "invalid: expected a platform route", "invalid_identifier")
        # Dynamic identifiers are checked before interpolation. Recheck each component
        # here too, preserving the encoded colon returned by core_id.
        path = "/" + "/".join(core_id("path", part.replace("%3A", ":")) for part in path[1:].split("/"))
        if not self._base or not self._secret:
            raise _unavailable()
        safe = retry if retry is not None else method in {"GET", "PUT", "DELETE"} or key is not None
        attempts = 3 if safe else 1
        for attempt in range(1, attempts + 1):
            try:
                sent = {**(headers or {}), "Authorization": f"Bearer {await self._bearer()}"}
                if org_id:
                    sent["X-Resana-Org"] = org_id
                if key:
                    sent["Idempotency-Key"] = key
                extra = {"timeout": timeout} if timeout else {}
                response = await self._http.request(
                    method, f"{self._base}/platform/v1{path}", headers=sent, **extra, **kwargs
                )
            except httpx.TransportError as exc:
                if attempt == attempts:
                    raise _unavailable() from exc
                await anyio.sleep(0.2 * 2**attempt)
                continue
            if response.status_code in _RETRYABLE and attempt < attempts:
                await anyio.sleep(0.2 * 2**attempt)
                continue
            if response.is_error:
                try:
                    problem = response.json()
                except ValueError:
                    problem = {}
                if not isinstance(problem, dict):
                    problem = {}
                # Core writes CORE_ORG_NOT_INSTALLED; the services compare org_not_installed
                code = str(problem.get("code") or problem.get("type") or "")
                raise CoreError(
                    response.status_code,
                    str(
                        problem.get("detail")
                        or problem.get("title")
                        or "Resana Core refused the request"
                    ),
                    code.removeprefix("CORE_").lower(),
                )
            if response.headers.get("content-type", "").startswith("application/pdf"):
                return response.content
            return response.json() if response.content else None
        raise _unavailable()

    # people and organisations
    async def user(self, user_id: str) -> dict[str, Any]:
        return dict(await self.call("GET", f"/users/{core_id('user_id', user_id)}"))

    async def entitlements(self, org_id: str) -> dict[str, Any]:
        return dict(await self.call("GET", "/entitlements", params={"org_id": org_id}))

    async def report_usage(self, *, org_id: str, unit: str, quantity: int, key: str) -> None:
        await self.call(
            "POST", "/usage", key=key, json={"org_id": org_id, "unit": unit, "quantity": quantity}
        )

    # messages
    async def notify(
        self,
        *,
        user_id: str,
        kind: str,
        title: dict[str, str],
        body: dict[str, str],
        link: str,
        key: str,
    ) -> None:
        """In Core's inbox. ``title`` and ``body`` are ``{"fa": …, "en": …}``."""
        await self.call(
            "POST",
            "/notifications",
            key=key,
            json={"user_ids": [user_id], "kind": kind, "title": title, "body": body, "link": link},
        )

    async def send_email(
        self, *, to: str, subject: str, body: str, key: str, locale: str = "fa"
    ) -> dict[str, Any]:
        body_ = await self.call(
            "POST",
            "/messages",
            key=key,
            json={
                "channel": "email",
                "to": to,
                "subject": subject,
                "body": body,
                "locale": locale,
                "transactional": True,
                "retain_recipient": False,
            },
        )
        return dict(body_ or {})

    # files
    async def store_file(
        self, *, name: str, content_type: str, data: bytes, purpose: str, org_id: str | None = None
    ) -> dict[str, Any]:
        """``{file_id, scan, …}``. Do not hand a file on until its scan is clean or skipped."""
        form = {"purpose": purpose, **({"org_id": org_id} if org_id else {})}
        return dict(
            await self.call(
                "POST",
                "/files/direct",
                org_id=org_id,
                data=form,
                files={"file": (name, data, content_type)},
            )
        )

    async def file_url(self, file_id: str, *, ttl: int = 300, download: bool = False) -> str:
        body = await self.call(
            "GET", f"/files/{core_id('file_id', file_id)}/url", params={"ttl": ttl, "download": download}
        )
        return str(body["url"])

    async def delete_file(self, file_id: str) -> None:
        try:
            await self.call("DELETE", f"/files/{core_id('file_id', file_id)}")
        except CoreError as exc:
            if exc.status != 404:  # already gone is the goal
                raise

    async def parse_document(
        self, *, file_id: str, kind: str, locale: str = "fa"
    ) -> dict[str, Any]:
        return dict(
            await self.call(
                "POST",
                "/documents/parse",
                retry=True,
                timeout=60,
                json={"file_id": file_id, "kind": kind, "retain": True, "locale": locale},
            )
        )

    async def transcribe(self, *, file_id: str, language: str = "fa") -> str:
        body = await self.call(
            "POST",
            "/ai/audio/transcriptions",
            timeout=60,
            json={"file_id": file_id, "language": language},
        )
        return str(body["text"])

    # payments: always an organisation's (the person's chosen workspace), always in rials
    async def checkout(
        self, *, org_id: str, item: str, amount_irr: int, return_url: str, key: str
    ) -> dict[str, Any]:
        """``{id, url, status}``. Core announces the payment with ``core.invoice.paid`` (``payment_id``)."""
        return dict(
            await self.call(
                "POST",
                "/checkout-sessions",
                org_id=org_id,
                key=key,
                json={
                    "item": item,
                    "amount": amount_irr,
                    "org_id": org_id,
                    "return_url": return_url,
                },
            )
        )

    # agents
    async def policy(
        self,
        *,
        agent: str,
        subject: str,
        action: str,
        org_id: str | None,
        arguments: dict[str, Any],
        run_id: str | None = None,
    ) -> str:
        """``allow``, ``approval`` or ``deny``. An approved action is allowed exactly once, with the approved arguments."""
        body = await self.call(
            "POST",
            "/policies/check",
            org_id=org_id,
            json={
                "agent": agent,
                "subject": subject,
                "action": action,
                "org_id": org_id,
                "arguments": arguments,
                **({"run_id": run_id} if run_id else {}),
            },
        )
        return str(body["decision"])

    async def request_approval(
        self,
        *,
        agent: str,
        subject: str,
        action: str,
        summary: str,
        payload: dict[str, Any],
        org_id: str | None,
    ) -> str:
        body = await self.call(
            "POST",
            "/approvals",
            org_id=org_id,
            json={
                "agent": agent,
                "subject": subject,
                "action": action,
                "summary": summary,
                "payload": payload,
                "org_id": org_id,
                "subject_only": True,  # a résumé is nobody else's business: no owner of the workspace sees or answers it
            },
        )
        return str(body.get("approval_id") or body["id"])

    # privacy and audit
    async def dsr_result(
        self, *, dsr_id: str, summary: dict[str, Any], export_file_id: str | None = None
    ) -> None:
        await self.call(
            "POST",
            f"/dsr/{core_id('dsr_id', dsr_id)}/result",
            retry=True,
            json={"status": "completed", "summary": summary, "export_file_id": export_file_id},
        )

    async def audit(self, events: list[dict[str, Any]]) -> None:
        await self.call("POST", "/audit", json={"events": events})


_client: CoreClient | None = None


def get_core_client() -> CoreClient:
    global _client
    if _client is None:
        _client = CoreClient()
    return _client
