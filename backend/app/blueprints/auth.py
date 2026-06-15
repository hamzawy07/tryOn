"""Authentication & profile endpoints."""
from flask import Blueprint, request, g, current_app
from app.extensions import db, limiter
from app.models import User
from app.utils.security import (
    create_token, decode_token, create_purpose_token, decode_purpose_token, ok, err
)
from app.utils.decorators import auth_required
from app.services.email_service import send_email
from app.utils.validators import (
    RegisterSchema, LoginSchema, ProfileUpdateSchema,
    ForgotPasswordSchema, ResetPasswordSchema, ValidationError
)
import jwt


def _send_verification_email(user):
    token = create_purpose_token(user.id, "verify", minutes=60 * 24)
    link = f"{current_app.config['FRONTEND_URL']}/verify-email?token={token}"
    send_email(
        user.email,
        "Verify your VOSKI account",
        f"Welcome to VOSKI!\n\nConfirm your email address:\n{link}\n\n"
        "This link expires in 24 hours.",
    )

bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@bp.post("/register")
@limiter.limit("10 per hour")
def register():
    try:
        data = RegisterSchema().load(request.get_json(force=True, silent=True) or {})
    except ValidationError as e:
        return err("Validation failed.", 422, fields=e.messages)

    email = data["email"].lower().strip()
    if User.query.filter_by(email=email).first():
        return err("An account with this email already exists.", 409)

    user = User(email=email, full_name=(data.get("full_name") or "").strip() or None)
    user.set_password(data["password"])
    db.session.add(user)
    db.session.commit()

    _send_verification_email(user)

    return ok(
        {
            "user": user.to_dict(),
            "access_token": create_token(user.id, "access"),
            "refresh_token": create_token(user.id, "refresh"),
        },
        status=201,
    )


@bp.post("/login")
@limiter.limit("20 per hour")
def login():
    try:
        data = LoginSchema().load(request.get_json(force=True, silent=True) or {})
    except ValidationError as e:
        return err("Validation failed.", 422, fields=e.messages)

    user = User.query.filter_by(email=data["email"].lower().strip()).first()
    # Constant-ish response to avoid user enumeration
    if not user or not user.check_password(data["password"]):
        return err("Invalid email or password.", 401)
    if not user.is_active:
        return err("This account is disabled.", 403)

    return ok({
        "user": user.to_dict(),
        "access_token": create_token(user.id, "access"),
        "refresh_token": create_token(user.id, "refresh"),
    })


@bp.post("/refresh")
@limiter.limit("60 per hour")
def refresh():
    body = request.get_json(force=True, silent=True) or {}
    token = body.get("refresh_token", "")
    try:
        payload = decode_token(token)
    except jwt.ExpiredSignatureError:
        return err("Refresh token expired. Please log in again.", 401)
    except jwt.InvalidTokenError:
        return err("Invalid refresh token.", 401)
    if payload.get("type") != "refresh":
        return err("Wrong token type.", 401)

    user = User.query.get(int(payload["sub"]))
    if not user or not user.is_active:
        return err("Account not found or disabled.", 401)
    return ok({"access_token": create_token(user.id, "access")})


@bp.get("/me")
@auth_required
def me():
    return ok({"user": g.current_user.to_dict()})


@bp.patch("/me")
@auth_required
def update_me():
    try:
        data = ProfileUpdateSchema().load(request.get_json(force=True, silent=True) or {})
    except ValidationError as e:
        return err("Validation failed.", 422, fields=e.messages)

    user = g.current_user
    if "full_name" in data:
        user.full_name = (data.get("full_name") or "").strip() or None
    if data.get("password"):
        user.set_password(data["password"])
    db.session.commit()
    return ok({"user": user.to_dict()})


@bp.post("/forgot-password")
@limiter.limit("5 per hour")
def forgot_password():
    try:
        data = ForgotPasswordSchema().load(request.get_json(force=True, silent=True) or {})
    except ValidationError as e:
        return err("Validation failed.", 422, fields=e.messages)

    user = User.query.filter_by(email=data["email"].lower().strip()).first()
    # Always return success to avoid leaking which emails are registered.
    if user and user.is_active:
        token = create_purpose_token(user.id, "reset", minutes=30)
        link = f"{current_app.config['FRONTEND_URL']}/reset-password?token={token}"
        send_email(
            user.email,
            "Reset your VOSKI password",
            f"We received a request to reset your password.\n\n{link}\n\n"
            "This link expires in 30 minutes. If you didn't request this, ignore this email.",
        )
    return ok({"message": "If that email exists, a reset link has been sent."})


@bp.post("/reset-password")
@limiter.limit("10 per hour")
def reset_password():
    try:
        data = ResetPasswordSchema().load(request.get_json(force=True, silent=True) or {})
    except ValidationError as e:
        return err("Validation failed.", 422, fields=e.messages)

    try:
        user_id = decode_purpose_token(data["token"], "reset")
    except jwt.ExpiredSignatureError:
        return err("This reset link has expired. Please request a new one.", 400)
    except jwt.InvalidTokenError:
        return err("Invalid or malformed reset link.", 400)

    user = User.query.get(user_id)
    if not user or not user.is_active:
        return err("Account not found.", 404)

    user.set_password(data["password"])
    db.session.commit()
    return ok({"message": "Password updated. You can now sign in."})


@bp.post("/verify-email")
@limiter.limit("20 per hour")
def verify_email():
    token = (request.get_json(force=True, silent=True) or {}).get("token", "")
    try:
        user_id = decode_purpose_token(token, "verify")
    except jwt.ExpiredSignatureError:
        return err("This verification link has expired.", 400)
    except jwt.InvalidTokenError:
        return err("Invalid verification link.", 400)

    user = User.query.get(user_id)
    if not user:
        return err("Account not found.", 404)
    if not user.email_verified:
        user.email_verified = True
        db.session.commit()
    return ok({"message": "Email verified.", "user": user.to_dict()})


@bp.post("/resend-verification")
@limiter.limit("5 per hour")
@auth_required
def resend_verification():
    user = g.current_user
    if user.email_verified:
        return ok({"message": "Email already verified."})
    _send_verification_email(user)
    return ok({"message": "Verification email sent."})
