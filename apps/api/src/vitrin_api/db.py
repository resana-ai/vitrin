"""The database, named by ``DATABASE_URL``. There is no default: a server without one does not start."""

import os
from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from functools import lru_cache
from typing import Annotated

from fastapi import Depends
from py_common.db.session import DatabaseManager
from sqlalchemy.ext.asyncio import AsyncSession


@lru_cache(maxsize=1)
def database() -> DatabaseManager:
    """One pool for each process. Processes x (DB_POOL_SIZE + DB_MAX_OVERFLOW) must stay below what the server allows."""
    return DatabaseManager(
        os.environ["DATABASE_URL"],
        pool_size=int(os.environ.get("DB_POOL_SIZE") or 4),
        max_overflow=int(os.environ.get("DB_MAX_OVERFLOW") or 3),
        pool_timeout=float(os.environ.get("DB_POOL_TIMEOUT") or 10),
    )


async def get_db_session() -> AsyncGenerator[AsyncSession, None]:
    # not "async for": that leaves the inner generator, its connection and its locks open when the request fails
    async with asynccontextmanager(database().get_session)() as session:
        yield session


# function scope: the commit happens before the answer is sent, so a client never sees a write that failed
Session = Annotated[AsyncSession, Depends(get_db_session, scope="function")]
