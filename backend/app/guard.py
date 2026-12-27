"""Q4: the app answers only to pages it served itself, on this computer.

Other computers can't connect, because it listens on 127.0.0.1. This stops the other way in: a website open in
the same browser that sends requests to this address.
"""

from urllib.parse import urlsplit

from starlette.responses import JSONResponse

OWN_NAMES = {"localhost", "127.0.0.1"}


def problem(host: str, origin: str | None, fetch_site: str | None, path: str) -> str | None:
    if urlsplit(f"//{host}").hostname not in OWN_NAMES:
        return "Accountable only answers on this computer, at localhost or 127.0.0.1."
    if origin is not None and urlsplit(origin).netloc != host:
        return "Accountable doesn't take requests from other websites."
    if path.startswith("/api") and fetch_site in ("cross-site", "same-site"):
        return "Accountable doesn't take requests from other websites."
    return None


class Guard:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] == "websocket":
            await send({"type": "websocket.close", "code": 1008})
            return
        if scope["type"] == "http":
            headers = {name.decode("latin-1").lower(): value.decode("latin-1") for name, value in scope["headers"]}
            try:
                message = problem(headers.get("host", ""), headers.get("origin"), headers.get("sec-fetch-site"), scope["path"])
            except ValueError:
                message = "That address isn't one Accountable knows."
            if message:
                await JSONResponse({"message": message, "fields": {}}, status_code=403)(scope, receive, send)
                return
        await self.app(scope, receive, send)
