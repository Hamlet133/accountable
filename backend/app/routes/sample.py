from fastapi import APIRouter

from app import copies
from app.routes.common import Db
from app.sample import clear as store
from app.today import Today

router = APIRouter(prefix="/api/sample")


@router.get("")
def question(db: Db, today: Today):
    with db.read() as conn:
        return store.question(conn)


@router.post("/clear")
def clear(db: Db, today: Today):
    with db.turn:
        # The copy comes first. If it can't be made, nothing is cleared.
        copy = copies.keep_copy(db.path)
        with db.change() as conn:
            answer = store.clear(conn)
    return {"message": f"{answer['message']} A copy is in {copy.parent}.", "copy": str(copy)}
