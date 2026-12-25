"""No route opens without a token that Core signed for this product, and nobody sees another person's rows."""

import re
import time
import uuid
from pathlib import Path
from typing import Any

import jwt
import pytest
from api_doubles import ALL, OPS, OTHER_KEY, agent_auth, auth, make_resume, token
from fastapi import FastAPI
from fastapi.routing import APIRoute
from httpx import AsyncClient

pytestmark = pytest.mark.integration
# /metrics is for Prometheus inside the cluster; the test below shows that no public address leads to it
PUBLIC = {"/livez", "/healthz", "/readyz", "/metrics"}
CHART = Path(__file__).resolve().parents[4] / "deploy/helm/vitrin/templates"


def _routes(app: FastAPI) -> list[tuple[str, str]]:
    found: list[tuple[str, str]] = []

    def walk(routes: list[Any]) -> None:
        for route in routes:
            if isinstance(route, APIRoute):
                found.extend((m, route.path) for m in route.methods or ())
            elif hasattr(route, "original_router"):
                walk(route.original_router.routes)

    walk(app.router.routes)
    return found


async def test_the_measures_name_nobody_and_no_public_address_leads_to_them(api: AsyncClient) -> None:
    lines = (await api.get("/metrics", headers={"Authorization": ""})).text.splitlines()
    assert all(re.fullmatch(r'(# TYPE )?vitrin_[a-z_]+({[a-z="_,]+})? (gauge|[0-9]+)', line) for line in lines)
    route = (CHART / "httproute.yaml").read_text()
    to_the_api = route.split("-api\n")[0].split("rules:")[1]
    assert re.findall(r"value: (\S+)", to_the_api) == ["/mcp", "/v1"]
    assert "-api\n" not in route.split("-api\n", 1)[1]


async def test_every_other_route_asks_for_a_token(app: FastAPI, api: AsyncClient) -> None:
    routes = [r for r in _routes(app) if r[1] not in PUBLIC and not r[1].startswith("/v1/public/")]
    assert len(routes) > 50
    for method, path in routes:
        url = path.replace("{", "").replace("}", "")
        for part in ("resume_id", "version_id", "fact_id", "term_id", "import_id", "task_id", "tailoring_id"):
            url = url.replace(part, str(uuid.uuid4()))
        response = await api.request(method, url, headers={"Authorization": ""})
        assert response.status_code == 401, (method, path, response.text)
        assert response.headers["www-authenticate"] == "Bearer"
        assert response.headers["content-type"].startswith("application/problem+json")


def _hs256() -> str:
    now = int(time.time())
    claims = {"sub": "usr_sara", "iss": "https://core.test", "aud": "resana", "iat": now, "exp": now + 60, "scope": ALL}
    return jwt.encode(claims, "x" * 32, algorithm="HS256")


@pytest.mark.parametrize(
    "bearer",
    [
        pytest.param(lambda: token(key=OTHER_KEY), id="forged"),
        pytest.param(lambda: token(exp=int(time.time()) - 5), id="expired"),
        pytest.param(lambda: token(aud="tik"), id="another product"),
        pytest.param(lambda: token(iss="https://evil.test"), id="another issuer"),
        pytest.param(lambda: token(exp=None), id="no expiry"),
        pytest.param(_hs256, id="shared secret"),
        pytest.param(lambda: jwt.encode({"sub": "usr_sara"}, "", algorithm="none"), id="unsigned"),
        pytest.param(lambda: "garbage", id="garbage"),
    ],
)
async def test_a_bad_token_is_refused(api: AsyncClient, bearer) -> None:
    response = await api.get("/v1/resumes", headers={"Authorization": f"Bearer {bearer()}"})
    assert response.status_code == 401


async def test_identity_headers_mean_nothing(api: AsyncClient) -> None:
    headers = {"Authorization": "", "X-User-ID": "usr_sara", "X-Tenant-ID": "t"}
    assert (await api.get("/v1/resumes", headers=headers)).status_code == 401
    await make_resume(api)
    other = {**auth("usr_reza"), "X-User-ID": "usr_sara"}
    assert (await api.get("/v1/resumes", headers=other)).json() == []


async def test_scopes_and_kinds(api: AsyncClient) -> None:
    body = {"title": "x"}
    read_only = auth(scope="vitrin.resumes:read")
    assert (await api.get("/v1/resumes", headers=read_only)).status_code == 200
    assert (await api.post("/v1/resumes", json=body, headers=read_only)).status_code == 403
    assert (await api.get("/v1/facts", headers=read_only)).status_code == 403
    # an agent reads, but only the person writes their own résumé, publishes and shares
    assert (await api.get("/v1/resumes", headers=agent_auth())).status_code == 200
    assert (await api.post("/v1/resumes", json=body, headers=agent_auth())).status_code == 403
    assert (await api.post("/v1/pages/publish", json={}, headers=agent_auth())).status_code == 403
    assert (await api.post("/v1/share-links", json={}, headers=agent_auth())).status_code == 403
    # a service has no résumés
    assert (await api.get("/v1/resumes", headers=auth(token_type="service"))).status_code == 403


async def test_operations_are_for_staff(api: AsyncClient) -> None:
    for path in ("/v1/ai/config", "/v1/ops/reports", "/v1/ops/tickets"):
        assert (await api.get(path)).status_code == 403
        assert (await api.get(path, headers=auth(scope=OPS))).status_code == 200
    config = (await api.get("/v1/ai/config", headers=auth(scope=OPS))).json()
    assert config["default_route"] == "smart"
    assert not any("key" in name or "secret" in name for name in config)
    assert (await api.post("/v1/ai/config", json={}, headers=auth(scope=OPS))).status_code == 405


async def test_another_person_gets_the_answer_for_something_missing(api: AsyncClient) -> None:
    resume = await make_resume(api)
    version = resume["current_version"]["id"]
    fact = (await api.post("/v1/facts", json={"type": "skill", "payload": {"name": "Go"}})).json()["id"]
    link = (await api.post("/v1/share-links", json={"resume_id": resume["id"]})).json()["id"]
    export = (await api.post("/v1/exports", json={"resume_id": resume["id"], "format": "txt"})).json()["id"]
    task = (await api.post("/v1/imports", data={"kind": "text", "text": "I know Python"})).json()["id"]
    page = {"username": "sara-a", "resume_id": resume["id"]}
    assert (await api.put("/v1/pages", json=page)).status_code == 200
    rid, stranger = resume["id"], auth("usr_reza")
    none = str(uuid.uuid4())
    cases: list[tuple[str, str, dict[str, Any]]] = [
        ("GET", "/v1/resumes/{}", {}),
        ("PATCH", "/v1/resumes/{}", {"json": [], "headers": {"If-Match": '"1"'}}),
        ("DELETE", "/v1/resumes/{}", {}),
        ("GET", "/v1/resumes/{}/versions", {}),
        ("POST", "/v1/resumes/{}/duplicate", {"json": {}}),
        ("POST", "/v1/ai/analyze", {"json": {"resume_id": "{}"}}),
        ("POST", "/v1/exports", {"json": {"resume_id": "{}"}}),
        ("POST", "/v1/exports", {"json": {"version_id": "{}"}, "real": version}),
        ("POST", "/v1/share-links", {"json": {"resume_id": "{}"}}),
        ("PUT", "/v1/pages", {"json": {"username": "reza-m", "resume_id": "{}"}}),
        ("PATCH", "/v1/facts/{}", {"json": {}, "real": fact}),
        ("DELETE", "/v1/facts/{}", {"real": fact}),
        ("POST", "/v1/facts/{}/confirm", {"real": fact}),
        ("GET", "/v1/exports/{}", {"real": export}),
        ("GET", "/v1/share-links/{}", {"real": link}),
        ("DELETE", "/v1/share-links/{}", {"real": link}),
        ("GET", "/v1/imports/{}", {"real": task}),
        ("DELETE", "/v1/imports/{}", {"real": task}),
        ("GET", "/v1/tasks/{}", {"real": task}),
        ("POST", "/v1/imports/{}/apply", {"json": {}, "real": task}),
    ]
    for method, path, kw in cases:
        answers = []
        for id_ in (kw.get("real", rid), none):
            body = {k: v.replace("{}", id_) if isinstance(v, str) else v for k, v in kw["json"].items()} if (
                isinstance(kw.get("json"), dict)
            ) else kw.get("json")
            headers = {**stranger, **kw.get("headers", {})}
            r = await api.request(method, path.replace("{}", id_), json=body, headers=headers)
            answers.append((r.status_code, {**r.json(), "instance": ""} | {"detail": r.json()["detail"].replace(id_, "")}))
        assert answers[0] == answers[1], (method, path)
        assert answers[0][0] == 404, (method, path, answers)
    assert (await api.get(f"/v1/resumes/{rid}")).json() == resume


