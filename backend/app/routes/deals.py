from fastapi import APIRouter

from app.routes.common import Db
from app.routes.shapes import Deal, Move, NewDeal, Undo
from app.rules import stages
from app.store import activities
from app.store import deals as store
from app.today import Today

router = APIRouter(prefix="/api")


@router.get("/stages")
def all_stages():
    """What a deal's form needs to know about each stage (D6)."""
    return [{"name": stage, "usual": stages.USUAL_PROBABILITY[stage], "open": stages.is_open(stage)} for stage in stages.STAGES]


@router.get("/pipeline")
def pipeline(db: Db, today: Today):
    with db.read() as conn:
        return store.board(conn, today)


@router.get("/deals")
def table(db: Db, today: Today):
    with db.read() as conn:
        return store.table(conn, today)


@router.get("/deals/won-by-month")
def won_by_month(db: Db, today: Today):
    with db.read() as conn:
        return store.won_by_month(conn, today)


@router.post("/deals", status_code=201)
def add(fields: NewDeal, db: Db, today: Today):
    with db.change() as conn:
        next_step = fields.next_step.model_dump() if fields.next_step else None
        return store.add(conn, fields.record(), today=today, next_step=next_step, **fields.rest())


@router.get("/deals/{id}")
def page(id: int, db: Db, today: Today):
    with db.read() as conn:
        return store.page(conn, id, today)


@router.put("/deals/{id}")
def edit(id: int, fields: Deal, db: Db, today: Today):
    with db.change() as conn:
        return store.edit(conn, id, fields.record(), today=today, **fields.rest())


@router.get("/deals/{id}/deletion")
def deletion(id: int, db: Db, today: Today):
    with db.read() as conn:
        return store.deletion(conn, id)


@router.delete("/deals/{id}")
def remove(id: int, db: Db, today: Today):
    with db.change() as conn:
        store.remove(conn, id)
        return {"message": "Deleted."}


@router.post("/deals/{id}/move")
def move(id: int, to: Move, db: Db, today: Today):
    """Answers with the board as well, so its figures change as the card lands (P4)."""
    place = store.Above(to.above) if "above" in to.model_fields_set else store.TOP
    with db.change() as conn:
        return {**store.move(conn, id, to.stage, place, today), "pipeline": store.board(conn, today)}


@router.post("/deals/{id}/undo")
def undo(id: int, which: Undo, db: Db, today: Today):
    with db.change() as conn:
        return store.undo(conn, id, which.entry_id, today)


@router.post("/deals/{id}/follow-ups/done")
def follow_ups_done(id: int, db: Db, today: Today):
    with db.change() as conn:
        return activities.mark_all_done(conn, id, today)
