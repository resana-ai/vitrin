"""One page of a list: ``?limit=&offset=``. Every list a person has is read this way, never whole."""

from dataclasses import dataclass
from typing import Annotated

from fastapi import Depends, Query, Request
from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession


@dataclass(frozen=True, slots=True)
class Window:
    limit: int
    offset: int

    def of[*Ts](self, stmt: Select[*Ts]) -> Select[*Ts]:
        return stmt.limit(self.limit).offset(self.offset)


def _window(
    limit: Annotated[int, Query(ge=1, le=200)] = 100,
    offset: Annotated[int, Query(ge=0, le=100_000)] = 0,
) -> Window:
    return Window(limit, offset)


Paging = Annotated[Window, Depends(_window)]


def _long(
    limit: Annotated[int, Query(ge=1, le=200)] = 200,
    offset: Annotated[int, Query(ge=0, le=100_000)] = 0,
) -> Window:
    return Window(limit, offset)


LongPaging = Annotated[Window, Depends(_long)]  # lists that a page shows whole


TOOL_WINDOW = "vitrin.tool_window"


@dataclass(slots=True)
class ToolPage:
    """An internal tool can request one slice and a count, never a caller-supplied SQL filter."""

    window: Window
    total: int | None = None


async def listed_page[*Ts](
    request: Request, session: AsyncSession, stmt: Select[*Ts], default: Window
) -> Select[*Ts]:
    page = request.scope.get(TOOL_WINDOW)
    if not isinstance(page, ToolPage):
        return default.of(stmt)
    page.total = await session.scalar(
        select(func.count()).select_from(stmt.order_by(None).subquery())
    )
    return page.window.of(stmt)
