"""What the route files share: the database of the app that's answering."""

from typing import Annotated

from fastapi import Depends, Request

from app.db import Database


def _database(request: Request) -> Database:
    return request.app.state.database


Db = Annotated[Database, Depends(_database)]
