"""Security helpers: JWT issuing/verification and uniform API responses."""
import datetime
import jwt
from flask import current_app, jsonify


def _now():
    return datetime.datetime.now(datetime.timezone.utc)


def create_token(user_id: int, token_type: str = "access") -> str:
    cfg = current_app.config
    ttl = cfg["JWT_ACCESS_TTL"] if token_type == "access" else cfg["JWT_REFRESH_TTL"]
    payload = {
        "sub": str(user_id),
        "type": token_type,
        "iat": _now(),
        "exp": _now() + ttl,
    }
    return jwt.encode(payload, cfg["JWT_SECRET_KEY"], algorithm="HS256")


def decode_token(token: str) -> dict:
    """Raises jwt exceptions on failure (expired/invalid)."""
    return jwt.decode(
        token, current_app.config["JWT_SECRET_KEY"], algorithms=["HS256"]
    )


def create_purpose_token(user_id: int, purpose: str, minutes: int = 60) -> str:
    """Short-lived single-purpose token (e.g. 'reset', 'verify')."""
    payload = {
        "sub": str(user_id),
        "type": purpose,
        "iat": _now(),
        "exp": _now() + datetime.timedelta(minutes=minutes),
    }
    return jwt.encode(payload, current_app.config["JWT_SECRET_KEY"], algorithm="HS256")


def decode_purpose_token(token: str, purpose: str) -> int:
    """Returns the user id if the token is valid and matches the purpose."""
    payload = jwt.decode(
        token, current_app.config["JWT_SECRET_KEY"], algorithms=["HS256"]
    )
    if payload.get("type") != purpose:
        raise jwt.InvalidTokenError("Wrong token purpose.")
    return int(payload["sub"])


def ok(data=None, status=200, **extra):
    payload = {"success": True}
    if data is not None:
        payload["data"] = data
    payload.update(extra)
    return jsonify(payload), status


def err(message, status=400, **extra):
    payload = {"success": False, "error": message}
    payload.update(extra)
    return jsonify(payload), status
