"""How often one person, one workspace or one link may ask for something costly. Counted in the database, for all replicas."""

import hashlib
import time
from collections.abc import Awaitable, Callable
from datetime import UTC, datetime

from py_common.errors import problem
from sqlalchemy.dialects.postgresql import insert
from vitrin_api.core_auth import CurrentPrincipal
from vitrin_api.db import database
from vitrin_api.models import RateWindow

# name: (how many, in how many seconds)
RULES: dict[str, tuple[tuple[int, int], ...]] = {
    "ai": ((20, 60), (300, 86_400)),
    "ai-org": ((200, 3600),),
    "files": ((60, 60), (1000, 86_400)),  # previews, exports, photos and imports
    "link": ((120, 60),),  # pages and files drawn for the readers of one link
}


async def take(name: str, who: str) -> None:
    """Counts one use, also when the request fails later. Its own short transaction, so nothing waits on it."""
    now = time.time()
    async with database().session_factory.begin() as session:
        for limit, seconds in RULES[name]:
            number = int(now // seconds)
            row = insert(RateWindow).values(
                key=hashlib.sha256(f"{name}:{seconds}:{who}".encode()).hexdigest(),
                number=number,
                count=1,
                ends_at=datetime.fromtimestamp((number + 1) * seconds, UTC),
            )
            used = await session.scalar(
                row.on_conflict_do_update(
                    index_elements=[RateWindow.key, RateWindow.number], set_={"count": RateWindow.count + 1}
                ).returning(RateWindow.count)
            )
            if (used or 0) > limit:
                wait = int((number + 1) * seconds - now) + 1
                raise problem(429, "too-many-requests", "Too many requests. Try again later.", retry_after=wait)


def limited(name: str) -> Callable[..., Awaitable[None]]:
    async def dependency(principal: CurrentPrincipal) -> None:
        await take(name, principal.sub)

    return dependency
