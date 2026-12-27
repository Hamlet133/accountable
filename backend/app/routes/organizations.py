from fastapi import APIRouter

from app.routes.common import Db
from app.routes.shapes import Organization
from app.store import organizations as store
from app.today import Today

router = APIRouter(prefix="/api/organizations")


@router.get("")
def table(db: Db, today: Today):
    with db.read() as conn:
        return store.table(conn)


@router.post("", status_code=201)
def add(fields: Organization, db: Db, today: Today):
    with db.change() as conn:
        return {"id": store.add(conn, fields.model_dump(), today), "message": f"Added {fields.name}."}


@router.get("/{id}")
def page(id: int, db: Db, today: Today):
    with db.read() as conn:
        return store.page(conn, id, today)


@router.put("/{id}")
def edit(id: int, fields: Organization, db: Db, today: Today):
    with db.change() as conn:
        store.edit(conn, id, fields.model_dump())
        return {"id": id, "message": "Saved."}


@router.get("/{id}/deletion")
def deletion(id: int, db: Db, today: Today):
    with db.read() as conn:
        return store.deletion(conn, id)


@router.delete("/{id}")
def remove(id: int, db: Db, today: Today):
    with db.change() as conn:
        store.remove(conn, id)
        return {"message": "Deleted."}
