"""Health check and public client config."""
from flask import Blueprint, current_app, jsonify

bp = Blueprint("health", __name__)


@bp.get("/health")
def health():
    return jsonify({"status": "healthy", "service": "VOSKI AI Try-On API"})


@bp.get("/api/config")
def public_config():
    """Non-secret values the SPA needs at runtime."""
    cfg = current_app.config
    return jsonify({
        "currency": cfg["CURRENCY"],
        "stripe_publishable_key": cfg["STRIPE_PUBLISHABLE_KEY"],
        "payments_enabled": bool(cfg["STRIPE_SECRET_KEY"]),
        "ai_live": bool(cfg["FASHN_API_KEY"]),
    })
