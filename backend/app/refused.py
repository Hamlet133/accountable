"""A change or question the app turns down, in words the screen can show as they are."""


class Refused(Exception):
    def __init__(self, message: str, field: str | None = None, status: int = 422):
        super().__init__(message)
        self.message = message
        self.field = field
        self.status = status

    def body(self) -> dict:
        return {"message": self.message, "fields": {self.field: self.message} if self.field else {}}


def gone(what: str) -> Refused:
    return Refused(f"That {what} isn't here any more. It may have been deleted.", status=404)
