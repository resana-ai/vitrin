"""Vitrin's tools that need more than their route: reading and editing a résumé, links, e-mail and the pages to open."""

import copy
import secrets
import uuid
from typing import Annotated, Literal

from mcp.server.mcpserver import Context, MCPServer
from mcp.server.mcpserver.exceptions import ToolError
from pydantic import Field

from vitrin_api import urls
from vitrin_api.core_client import CoreError, get_core_client
from vitrin_api.mcp import editing
from vitrin_api.mcp.actions import (
    BY_HAND,
    HINTS,
    MANUAL_SCOPES,
    TITLE,
    Json,
    Routes,
    approved,
    missing,
    new_id,
    private,
    routes_of,
    titled,
)
from vitrin_api.mcp.address import address
from vitrin_api.mcp_auth import caller
from vitrin_api.render.design import Font, Paper, Template

type Language = Literal["fa", "en"]


def _resume(resume_id: uuid.UUID | str) -> str:
    return address("/resumes/{resume_id}", {"resume_id": resume_id})


def _version(resume_id: uuid.UUID, version_id: uuid.UUID) -> str:
    return address(
        "/resumes/{resume_id}/versions/{version_id}",
        {"resume_id": resume_id, "version_id": version_id},
    )


def new_password() -> str:
    """Made here, so that a password the person uses elsewhere never passes through a chat."""
    return secrets.token_urlsafe(9)


async def _start(ctx: Context, tool: str, page: str, scope: str) -> Routes:
    """Nobody is asked to approve something that is then refused for a missing permission."""
    if scope not in (await caller(ctx)).scopes:
        raise ToolError(missing(scope, page))
    return routes_of(ctx, tool, page)


async def get_resume(ctx: Context, resume_id: uuid.UUID, section: str | None = None) -> Json:
    """Read one résumé: its texts and design, each at the place that edit_resume and arrange_resume take.

    An entry or a line with hidden true is kept but not printed. Contact details are not shown, only whether they are
    saved. When a long résumé comes back shortened, read it with ``section``, such as experience, one at a time.
    """
    found = await routes_of(ctx, "get_resume", _resume(resume_id))("GET", _resume(resume_id))
    version = found["current_version"]
    content = editing.for_agent(version["content"])
    if section is not None:
        if section not in content:
            raise ToolError(f"not-found: this résumé has {', '.join(content)}")
        content = {section: content[section]}
    return {
        **{
            key: found[key]
            for key in ("id", "title", "kind", "parent_id", "target_job", "languages", "updated_at")
        },
        "version_id": version["id"],
        "content": content,
        "page": urls.web(_resume(resume_id)),
    }


async def get_resume_version(ctx: Context, resume_id: uuid.UUID, version_id: uuid.UUID) -> Json:
    """Read an earlier version of a résumé, to compare it or to bring it back with restore_resume_version."""
    page = _resume(resume_id) + "/versions"
    found = await routes_of(ctx, "get_resume_version", page)("GET", _version(resume_id, version_id))
    return {**found, "content": editing.for_agent(found["content"]), "page": urls.web(page)}


async def _save(routes: Routes, resume: Json, content: Json) -> Json:
    """Only when nobody changed the résumé since it was read. The version before stays, so this can be undone."""
    path = _resume(resume["id"])
    saved = await routes("PATCH", path, body={"content": content}, revision=resume["version"])
    return {
        "resume_id": resume["id"],
        "version_id": saved["current_version"]["id"],
        "page": urls.web(path),
        "undo": f"restore_resume_version with version_id {resume['current_version']['id']}",
    }


async def edit_resume(
    ctx: Context,
    resume_id: uuid.UUID,
    changes: Annotated[list[editing.Change], Field(min_length=1, max_length=20)],
) -> Json:
    """Write new words into a résumé: change a text, or add a line or an entry. Put all changes of one request together.

    Use only what the person told you or read and agreed to. Never add a skill, number, date, employer or result on
    your own; when something is missing, ask. It always waits for the person's yes to the old and the new text.
    """
    routes = await _start(ctx, "edit_resume", _resume(resume_id), "vitrin.resumes:write")
    resume = await routes("GET", _resume(resume_id))
    content = copy.deepcopy(resume["current_version"]["content"])
    try:
        said = [editing.put(content, change) for change in changes]
    except editing.EditError as exc:
        raise ToolError(f"{exc}. Nothing was changed") from exc
    if waiting := await approved(
        ctx, "edit_resume", "\n".join([f"Change your résumé «{resume['title']}»:", *said])
    ):
        return waiting
    return {"done": "edit_resume", "changed": said, **await _save(routes, resume, content)}


async def arrange_resume(
    ctx: Context,
    resume_id: uuid.UUID,
    steps: Annotated[list[editing.Step], Field(min_length=1, max_length=20)],
) -> Json:
    """Hide, show, move or remove lines and entries of a résumé. It brings no new words in.

    Steps are done in order, so a place counts after the steps before it. The order of whole sections, and hiding a
    section, belong to design_resume.
    """
    routes = await _start(ctx, "arrange_resume", _resume(resume_id), "vitrin.resumes:write")
    resume = await routes("GET", _resume(resume_id))
    content = copy.deepcopy(resume["current_version"]["content"])
    try:
        said = [editing.arrange(content, step) for step in steps]
    except editing.EditError as exc:
        raise ToolError(f"{exc}. Nothing was changed") from exc
    return {"done": "arrange_resume", "changed": said, **await _save(routes, resume, content)}


async def design_resume(
    ctx: Context,
    resume_id: uuid.UUID,
    template: Template | None = None,
    accent: Annotated[str | None, Field(description="A colour as #rrggbb")] = None,
    font: Font | None = None,
    text_size: Annotated[int | None, Field(ge=80, le=120, description="Percent")] = None,
    spacing: Annotated[int | None, Field(ge=60, le=140, description="Percent")] = None,
    margin: Annotated[int | None, Field(ge=8, le=28, description="Millimetres")] = None,
    paper: Paper | None = None,
    photo: Annotated[bool | None, Field(description="Whether the portrait is printed")] = None,
    photo_id: Annotated[uuid.UUID | None, Field(description="A portrait of list_photos")] = None,
    photo_shape: Literal["round", "square"] | None = None,
    qr: Annotated[bool | None, Field(description="A code that opens the person's page")] = None,
    icons: bool | None = None,
    levels: Annotated[
        Literal["words", "dots", "bars"] | None, Field(description="How skill levels are drawn")
    ] = None,
    page_numbers: bool | None = None,
    order: Annotated[list[str] | None, Field(description="Section names, first to last")] = None,
    hidden: Annotated[
        list[str] | None, Field(description="All sections that are not printed")
    ] = None,
) -> Json:
    """Change how a résumé looks: template, colour, font, sizes, portrait, and which sections stand where.

    Send only what changes. Sections: summary, experience, projects, education, skills, certificates, courses, awards,
    publications, volunteering, languages, references, and custom:<id> for the person's own.
    """
    given = {
        "template": template, "accent": accent, "font": font, "text_size": text_size, "spacing": spacing,
        "margin": margin, "paper": paper, "photo": photo, "photo_shape": photo_shape, "qr": qr, "icons": icons,
        "levels": levels, "page_numbers": page_numbers, "order": order, "hidden": hidden,
    }  # fmt: skip
    given = {key: value for key, value in given.items() if value is not None}
    if not given and photo_id is None:
        raise ToolError("empty: say what to change. Nothing was changed")
    routes = await _start(ctx, "design_resume", _resume(resume_id), "vitrin.resumes:write")
    resume = await routes("GET", _resume(resume_id))
    content = editing.restyle(resume["current_version"]["content"], given)
    if photo_id is not None:
        if str(photo_id) not in {row["id"] for row in await routes("GET", "/photos")}:
            raise ToolError(f"not-found: there is no portrait {photo_id}. Nothing was changed")
        content["basics"] = {**(content.get("basics") or {}), "photo": str(photo_id)}
    saved = await _save(routes, resume, content)
    return {"done": "design_resume", "design": content["design"], **saved}


async def restore_resume_version(ctx: Context, resume_id: uuid.UUID, version_id: uuid.UUID) -> Json:
    """Bring an earlier version of a résumé back. It becomes the newest version; none is lost."""
    routes = await _start(
        ctx, "restore_resume_version", _resume(resume_id) + "/versions", "vitrin.resumes:write"
    )
    old = await routes("GET", _version(resume_id, version_id))
    resume = await routes("GET", _resume(resume_id))
    saved = await _save(routes, resume, old["content"])
    return {"done": "restore_resume_version", "restored_version_no": old["version_no"], **saved}


async def improve_line(ctx: Context, resume_id: uuid.UUID, place: editing.Place) -> Json:
    """Suggest a better wording for one line of a résumé, from that line and the person's confirmed facts only.

    The résumé does not change. Show the suggestion; when the person wants it, put it in with edit_resume.
    """
    page = _resume(resume_id)
    routes = await _start(ctx, "improve_line", page, "vitrin.resumes:write")
    resume = await routes("GET", _resume(resume_id))
    try:
        line = editing.line_at(resume["current_version"]["content"], place)
    except editing.EditError as exc:
        raise ToolError(str(exc)) from exc
    found = await routes(
        "POST",
        "/ai/rewrite",
        body={"bullet_text": line, "resume_id": str(resume_id), "path": place},
    )
    if found["needs_user_clarification"]:
        return {
            "done": "improve_line",
            "now": line,
            "ask_the_person": found["clarification_question"],
        }
    return {
        "done": "improve_line",
        "place": place,
        "now": line,
        "suggestion": found["rewritten_text"],
        "suggestion_id": found["suggestion_id"],
        "in_the_resume": False,
        "page": urls.web(page),
    }


async def start_resume_from_story(
    ctx: Context,
    story: Annotated[
        str,
        Field(
            min_length=20,
            max_length=20_000,
            description="What the person told about their work, in their words",
        ),
    ],
    resume_id: uuid.UUID | None = None,
    language: Language = "fa",
) -> Json:
    """Draft a résumé from the person's own story, or add to one they have. Give their words, not a summary of yours.

    The draft is on its page after a minute or two. The person reads it there and keeps what is right; nothing is
    saved in a résumé before that.
    """
    work_id = new_id()
    routes = await _start(ctx, "start_resume_from_story", "/resumes/new", "vitrin.resumes:write")
    body = {
        "id": work_id,
        "user_story": story,
        "resume_id": str(resume_id) if resume_id else None,
        "language": language,
    }
    made = await routes("POST", "/ai/tasks/story", body=body)
    return {
        "done": "start_resume_from_story",
        "work_id": made["id"],
        "status": made["status"],
        "page": urls.web(address("/working/{id}", made)),
        "next": "get_running_work shows how far it is",
    }


async def use_share_comment(
    ctx: Context,
    comment_id: uuid.UUID,
    now: Annotated[
        str,
        Field(max_length=10_000, description="The line as it is, the quote of list_share_comments"),
    ],
    new: Annotated[
        str,
        Field(max_length=1000, description="The proposal of list_share_comments, word for word"),
    ],
) -> Json:
    """Put a reader's proposal into the résumé in place of the line it was written for.

    Somebody else wrote it, so ask whether it is true. It always waits for the person's yes to both texts.
    """
    routes = await _start(ctx, "use_share_comment", "/shares", "vitrin.shares:write")
    await _start(ctx, "use_share_comment", "/shares", "vitrin.resumes:write")
    found = next(
        (c for c in await routes("GET", "/share-comments") if c["id"] == str(comment_id)), None
    )
    if found is None:
        raise ToolError("not-found: there is no such comment")
    if (now, new) != (found["quote"], found["proposal"]):
        raise ToolError(
            "text_differs: send quote and proposal of list_share_comments word for word, or use the page"
        )
    said = f"Change your résumé as {found['author']} proposes: «{now}» → «{new}»"
    if waiting := await approved(ctx, "use_share_comment", said):
        return waiting
    done = await routes(
        "POST", address("/share-comments/{comment_id}/accept", {"comment_id": comment_id})
    )
    page = urls.web(_resume(done["resume_id"]))
    return {
        "done": "use_share_comment",
        "status": done["status"],
        "page": page,
        "undo": "restore_resume_version",
    }


async def update_share_link(
    ctx: Context,
    link_id: uuid.UUID,
    resume_title: TITLE,
    allow_download: bool | None = None,
    show_contacts: bool | None = None,
    allow_comments: bool | None = None,
    card: Annotated[
        bool | None, Field(description="Whether messengers show the name in a preview")
    ] = None,
    purpose: Annotated[str | None, Field(max_length=100)] = None,
    password: Annotated[
        Literal["new", "remove"] | None, Field(description="new makes one and returns it once")
    ] = None,
) -> Json:
    """Change what a share link lets its readers do, or its password. Send only what changes. Waits for a yes."""
    routes = await _start(ctx, "update_share_link", "/shares", "vitrin.shares:write")
    link = await routes("GET", address("/share-links/{link_id}", {"link_id": link_id}))
    title = await titled(routes, link["resume_id"], resume_title)
    given: Json = {
        "allow_download": allow_download, "show_contacts": show_contacts, "allow_comments": allow_comments,
        "card": card, "purpose": purpose,
    }  # fmt: skip
    given = {key: value for key, value in given.items() if value is not None}
    if not given and password is None:
        raise ToolError("empty: say what to change. Nothing was changed")
    words = {
        "allow_download": "download",
        "show_contacts": "contact details",
        "allow_comments": "comments",
    }
    told = [
        f"{words.get(key, 'name in previews')}: {'yes' if value else 'no'}"
        if key != "purpose"
        else f"for: {value}"
        for key, value in given.items()
    ]
    told += (
        [{"new": "a new password", "remove": "no password any more"}[password]] if password else []
    )
    if waiting := await approved(
        ctx, "update_share_link", f"Change the link to «{title}». " + "; ".join(told)
    ):
        return waiting
    made = new_password() if password == "new" else None  # noqa: S105
    body = given | ({"password": made} if password else {})
    found = await routes(
        "PATCH", address("/share-links/{link_id}", {"link_id": link_id}), body=body
    )
    return {
        "done": "update_share_link",
        **found,
        **({"password": made} if made else {}),
        "page": urls.web("/shares"),
    }


async def unpublish_page(ctx: Context) -> Json:
    """Take the person's public page offline at once. Waits for their yes; publish_page puts it back."""
    routes = await _start(ctx, "unpublish_page", "/page", "vitrin.pages:write")
    page = await routes("GET", "/pages")
    if page["status"] not in ("published", "unlisted"):
        raise ToolError("not-online: the page is not online, so nothing was done")
    if waiting := await approved(
        ctx, "unpublish_page", f"Take your public page {page['url']} offline"
    ):
        return waiting
    done = await routes("POST", "/pages/publish", body={"publish": False})
    return {
        "done": "unpublish_page",
        "status": done["status"],
        "page": urls.web("/page"),
        "undo": "publish_page",
    }


async def send_resume(
    ctx: Context,
    resume_id: uuid.UUID,
    resume_title: TITLE,
    version_id: Annotated[uuid.UUID, Field(description="The reviewed version_id from get_resume")],
    to: Annotated[
        str, Field(max_length=320, description="One e-mail address, as the person gave it")
    ],
    subject: Annotated[str, Field(min_length=1, max_length=200)],
    message: Annotated[str, Field(min_length=1, max_length=4000)],
    language: Language = "fa",
    allow_download: bool = True,
    with_password: Annotated[
        bool, Field(description="Protect the link; the password is returned once")
    ] = False,
) -> Json:
    """Send a résumé by e-mail, as a link that lasts 30 days and shows the person's contact details.

    Read get_resume first. Waits for the person's yes to the same version, address and whole text.
    """
    routes = await _start(ctx, "send_resume", "/shares", "vitrin.shares:write")
    resume = await routes("GET", _resume(resume_id))
    title = str(resume["title"])
    if " ".join(resume_title.split()) != " ".join(title.split()):
        raise ToolError(
            "wrong_title: Check which résumé the person wants to share. Nothing was sent."
        )
    version = resume["current_version"]
    if str(version_id) != str(version["id"]):
        raise ToolError(
            "version_changed: Review the current version and ask again. Nothing was sent."
        )
    made = new_password() if with_password else None
    shown = await routes(
        "POST", "/sendings/draft", body={"message": message, "language": language, "password": made}
    )
    download = "with" if allow_download else "without"
    said = (
        f"Send your résumé «{title}», version {version['version_no']}, to {to}, {download} download. "
        f"Your contact details will be visible for 30 days.\n{subject}\n\n{shown['body']}"
    )
    if waiting := await approved(ctx, "send_resume", said):
        return waiting
    body = {
        "id": new_id(), "version_id": str(version_id), "to": to, "subject": subject, "message": message,
        "language": language, "allow_download": allow_download, "password": made,
    }  # fmt: skip
    done = await routes("POST", "/sendings", body=body)
    return {
        "done": "send_resume",
        **done,
        **({"password": made} if made else {}),
        "page": urls.web("/shares"),
    }


async def ask_support(
    ctx: Context,
    category: Annotated[str, Field(min_length=1, max_length=50)],
    subject: Annotated[str, Field(min_length=1, max_length=255)],
    message: Annotated[str, Field(min_length=1, max_length=5000)],
) -> Json:
    """Send a request to Resana's support about Vitrin, with the person's own e-mail address. Waits for their yes."""
    who = await caller(ctx)
    routes = await _start(ctx, "ask_support", "/support", "vitrin.resumes:read")
    try:
        email = str((await get_core_client().user(who.sub)).get("email") or "")
    except CoreError as exc:
        raise ToolError(f"unavailable: {exc.detail}") from exc
    if waiting := await approved(
        ctx, "ask_support", f"Send to Resana's support: {subject}\n\n{message}"
    ):
        return waiting
    body = {"email": email, "category": category, "subject": subject, "message": message}
    done = await routes("POST", "/support/tickets", body=body)
    return {"done": "ask_support", "ticket_id": done["ticket_id"], "page": urls.web("/support")}


PAGES = {
    "resumes": ("/resumes", "all résumés, and the trash"),
    "new_resume": ("/resumes/new", "start a résumé, also from a JSON Resume or Vitrin file"),
    "resume": ("/resumes/{id}", "one résumé, to edit it and add a portrait"),
    "delete_resume": ("/resumes", "delete a résumé; it stays in the trash for 30 days"),
    "letter": ("/letters/{id}", "one letter, its PDF"),
    "delete_letter": ("/letters/{id}", "delete a letter for good"),
    "running_work": ("/working/{id}", "a draft to read and keep, or work to forget"),
    "exports": ("/exports", "files made from résumés"),
    "public_page": ("/page", "the public page"),
    "page_messages": ("/page/messages", "messages of visitors, with their addresses"),
    "shares": ("/shares", "share links, comments and e-mails"),
    "facts": ("/facts", "add, confirm or delete career facts"),
    "glossary": ("/facts/glossary", "the person's own terms for translation"),
    "import": ("/import", "read facts from an old résumé, LinkedIn or GitHub"),
    "support": ("/support", "requests to support"),
    "account": ("/account", "download or delete everything Vitrin keeps"),
}
type PageName = Literal[
    "resumes", "new_resume", "resume", "delete_resume", "letter", "delete_letter", "running_work", "exports",
    "public_page", "page_messages", "shares", "facts", "glossary", "import", "support", "account",
]  # fmt: skip


async def open_vitrin_page(
    ctx: Context,
    page: PageName,
    id: Annotated[
        uuid.UUID | None, Field(description="Of the résumé, letter or work the page is about")
    ] = None,
) -> Json:
    """Give the address of a page of Vitrin, for what only the person does: deleting, uploading a file or a portrait,
    confirming several facts, applying an import, or downloading all their data. Nothing is done by this tool."""
    await caller(ctx)
    path, there = PAGES[page]
    if "{id}" in path:
        path = address(path, {"id": id}) if id else path.split("/{", maxsplit=1)[0]
    return {
        "page": urls.web(path),
        "there": there,
        "done": "nothing; the person does it on the page",
    }


TOOLS = (
    (get_resume, "Read a résumé"),
    (get_resume_version, "Read an earlier version"),
    (edit_resume, "Write into a résumé"),
    (arrange_resume, "Arrange a résumé"),
    (design_resume, "Change the design of a résumé"),
    (restore_resume_version, "Bring an earlier version back"),
    (improve_line, "Suggest a better wording"),
    (start_resume_from_story, "Draft a résumé from a story"),
    (use_share_comment, "Use a reader's proposal"),
    (update_share_link, "Change a share link"),
    (unpublish_page, "Take the public page offline"),
    (send_resume, "Send a résumé by e-mail"),
    (ask_support, "Ask support"),
    (open_vitrin_page, "Open a page of Vitrin"),
)


def register(server: MCPServer) -> None:
    for function, title in TOOLS:
        kind = BY_HAND[function.__name__][0]
        server.tool(
            title=title,
            annotations=HINTS[kind],
            meta=private(kind, MANUAL_SCOPES.get(function.__name__)),
        )(function)
