import hmac
import re
import secrets
from flask import abort, request, session

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def generate_csrf_token() -> str:
    token = session.get("_csrf_token")
    if not token:
        token = secrets.token_urlsafe(32)
        session["_csrf_token"] = token
    return token


def verify_csrf() -> None:
    if request.method in ("POST", "PUT", "PATCH", "DELETE"):
        expected = session.get("_csrf_token", "")
        submitted = request.form.get("csrf_token", "") or request.headers.get("X-CSRF-Token", "")
        if not expected or not submitted or not hmac.compare_digest(expected, submitted):
            abort(403, description="Invalid or missing CSRF token.")


def clean_text(value: str | None, max_len: int = 200) -> str:
    return (value or "").strip()[:max_len]


def is_valid_email(email: str) -> bool:
    return bool(EMAIL_RE.match(email)) and len(email) <= 160
