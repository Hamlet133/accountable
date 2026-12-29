"""The app: routes, error messages, and serving the built frontend when there is one."""

import logging
import sys
from contextlib import asynccontextmanager
from pathlib import Path

import uvicorn
from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse

from app import config, running
from app.db import Database
from app.guard import Guard
from app.refused import Refused
from app.routes import activities, contacts, dashboard, deals, organizations, sample
from app.sample.start import fill_if_new

log = logging.getLogger("accountable")


def _fields_of(error: RequestValidationError) -> dict[str, str]:
    """Which field each problem is about, in the words its check gives."""
    fields = {}
    for problem in error.errors():
        place = [str(part) for part in problem["loc"] if part != "body"]
        message = str(problem["ctx"]["error"]) if problem["type"] == "value_error" else "Check this. Accountable can't read it."
        if problem["type"] == "string_too_long":
            message = f"This is too long. Keep it under {problem['ctx']['max_length']:,} characters."
        fields[".".join(place)] = message
    return fields


def create_app(database: Path | None = None, frontend: Path | None = None) -> FastAPI:
    path = database or config.database_path()
    built = (frontend or config.BUILT_FRONTEND).resolve()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        # When a file changes, the copy being replaced needs a moment to let go.
        lock = running.hold(path, wait=10)
        try:
            app.state.database = Database(path)
            fill_if_new(app.state.database)
            yield
            app.state.database.close()
        finally:
            lock.release()

    app = FastAPI(title="Accountable", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)
    app.add_middleware(Guard)

    @app.exception_handler(Refused)
    def refused(request: Request, error: Refused):
        return JSONResponse(error.body(), status_code=error.status)

    @app.exception_handler(RequestValidationError)
    def not_valid(request: Request, error: RequestValidationError):
        fields = _fields_of(error)
        return JSONResponse({"message": next(iter(fields.values())), "fields": fields}, status_code=422)

    @app.exception_handler(Exception)
    def failed(request: Request, error: Exception):
        log.error("%s %s failed", request.method, request.url.path, exc_info=error)
        return JSONResponse({"message": "Something went wrong, so nothing was changed. Try again.", "fields": {}}, status_code=500)

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    for routes in (dashboard, organizations, contacts, deals, activities, sample):
        app.include_router(routes.router)

    @app.api_route("/api/{rest:path}", methods=["GET", "POST", "PUT", "DELETE"], include_in_schema=False)
    def unknown(rest: str):
        return JSONResponse({"message": "Accountable has nothing at that address.", "fields": {}}, status_code=404)

    @app.get("/{rest:path}", include_in_schema=False)
    def screens(rest: str):
        """R6: any page address that isn't a file opens the app, which then shows that page."""
        file = (built / rest).resolve()
        if file.is_relative_to(built) and file.is_file():
            return FileResponse(file)
        if (built / "index.html").is_file():
            return FileResponse(built / "index.html", headers={"Cache-Control": "no-cache"})
        return JSONResponse({"message": "The screens haven't been built. Use npm run dev.", "fields": {}}, status_code=404)

    return app


app = create_app()


def main() -> None:
    if running.is_running(config.database_path()):
        sys.exit("Accountable is already running with this data. Stop it first, then try again.")
    uvicorn.run(
        "app.main:app",
        host=config.HOST,
        port=config.port(),
        log_level="warning",
    )


if __name__ == "__main__":
    main()
