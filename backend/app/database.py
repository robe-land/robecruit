import os
from collections.abc import Iterator
from functools import lru_cache

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session


class Base(DeclarativeBase):
    pass


def database_url() -> str:
    url = os.environ.get("DATABASE_URL", "").strip()
    if not url:
        raise RuntimeError("DATABASE_URL must be set")
    return url


@lru_cache
def get_engine() -> Engine:
    return create_engine(database_url())


def get_session() -> Iterator[Session]:
    with Session(get_engine()) as session:
        yield session
