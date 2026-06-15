"""Authentication / authorization decorators."""
from functools import wraps
import jwt
from flask import request, g
from app.models import User
from app.utils.security import decode_token, err


def _extract_user():
    """Return (user, error_response). error_response is None on success."""
    auth = request.headers.get("Authorization", "")
    if not auth.startswith("Bearer "):
        return None, err("Authorization header missing.", 401)
    token = auth.split(" ", 1)[1].strip()
    try:
        payload = decode_token(token)
    except jwt.ExpiredSignatureError:
        return None, err("Token expired. Please log in again.", 401)
    except jwt.InvalidTokenError:
        return None, err("Invalid token.", 401)
    if payload.get("type") != "access":
        return None, err("Wrong token type.", 401)
    user = User.query.get(int(payload["sub"]))
    if not user or not user.is_active:
        return None, err("Account not found or disabled.", 401)
    return user, None


def auth_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user, error = _extract_user()
        if error:
            return error
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def optional_auth(fn):
    """Attaches g.current_user if a valid token is present, else None."""
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user, _ = _extract_user()
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper


def admin_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        user, error = _extract_user()
        if error:
            return error
        if not user.is_admin:
            return err("Admin privileges required.", 403)
        g.current_user = user
        return fn(*args, **kwargs)

    return wrapper
