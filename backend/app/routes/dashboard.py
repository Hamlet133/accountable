from fastapi import APIRouter

from app.routes.common import Db
from app.store import dashboard
from app.today import Today

router = APIRouter(prefix="/api")


@router.get("/dashboard")
def show(db: Db, today: Today):
    with db.read() as conn:
        return dashboard.dashboard(conn, today)
