from fastapi import APIRouter

from app.routes.common import Db
from app.routes.shapes import ActivityFields, NewActivity, NewDate
from app.store import activities as store
from app.today import Today

router = APIRouter(prefix="/api/activities")


@router.post("", status_code=201)
def add(fields: NewActivity, db: Db, today: Today):
    with db.change() as conn:
        return {"id": store.add(conn, fields.model_dump(), today), "message": "Added." if fields.description else "Next step added."}


@router.put("/{id}")
def edit(id: int, fields: ActivityFields, db: Db, today: Today):
    with db.change() as conn:
        store.edit(conn, id, fields.model_dump(), today)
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


@router.post("/{id}/done")
def done(id: int, db: Db, today: Today):
    with db.change() as conn:
        return store.mark_done(conn, id, today)


@router.post("/{id}/not-done")
def not_done(id: int, db: Db, today: Today):
    with db.change() as conn:
        return store.mark_not_done(conn, id)


@router.post("/{id}/date")
def date(id: int, new: NewDate, db: Db, today: Today):
    with db.change() as conn:
        return store.change_date(conn, id, new.due_on, today)
