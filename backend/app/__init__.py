"""
VOSKI AI Try-On — Flask application factory.

Creates and configures the app, registers extensions, blueprints, error
handlers and security headers. Import `create_app` from wsgi.py / manage.py.
"""
import logging
import os

from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.exceptions import HTTPException, RequestEntityTooLarge

from app.config import get_config
from app.extensions import db, migrate, limiter


def create_app(config_object=None):
    app = Flask(__name__)
    app.config.from_object(config_object or get_config())

    _configure_logging(app)
    _ensure_dirs(app)
    _init_extensions(app)
    _register_blueprints(app)
    _register_error_handlers(app)
    _register_security_headers(app)
    _register_cli(app)

    app.logger.info("VOSKI API initialised (config=%s)", app.config["ENV"] if "ENV" in app.config else os.environ.get("FLASK_CONFIG", "development"))
    return app


def _configure_logging(app):
    level = logging.DEBUG if app.config.get("DEBUG") else logging.INFO
    logging.basicConfig(
        level=level, format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
    )


def _ensure_dirs(app):
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
    os.makedirs(app.config["RESULTS_FOLDER"], exist_ok=True)


def _init_extensions(app):
    db.init_app(app)
    migrate.init_app(app, db)
    limiter.init_app(app)
    limiter.storage_uri = app.config["RATELIMIT_STORAGE_URI"]

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]},
                   r"/health": {"origins": "*"}},
        supports_credentials=False,
        methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )


def _register_blueprints(app):
    from app.blueprints.health import bp as health_bp
    from app.blueprints.auth import bp as auth_bp
    from app.blueprints.tryon import bp as tryon_bp
    from app.blueprints.products import bp as products_bp
    from app.blueprints.orders import bp as orders_bp
    from app.blueprints.payments import bp as payments_bp

    for bp in (health_bp, auth_bp, tryon_bp, products_bp, orders_bp, payments_bp):
        app.register_blueprint(bp)


def _register_error_handlers(app):
    @app.errorhandler(RequestEntityTooLarge)
    def too_large(_):
        mb = app.config["MAX_CONTENT_LENGTH"] // (1024 * 1024)
        return jsonify({"success": False, "error": f"File too large. Max {mb}MB."}), 413

    @app.errorhandler(429)
    def ratelimited(e):
        return jsonify({
            "success": False,
            "error": "Too many requests. Please slow down.",
            "detail": str(e.description),
        }), 429

    @app.errorhandler(404)
    def not_found(_):
        return jsonify({"success": False, "error": "Resource not found."}), 404

    @app.errorhandler(HTTPException)
    def http_error(e):
        return jsonify({"success": False, "error": e.description}), e.code

    @app.errorhandler(Exception)
    def unhandled(e):
        # Never leak stack traces to clients; log full detail server-side.
        app.logger.exception("Unhandled exception on %s", request.path)
        db.session.rollback()
        return jsonify({"success": False, "error": "Internal server error."}), 500


def _register_security_headers(app):
    @app.after_request
    def set_headers(resp):
        resp.headers["X-Content-Type-Options"] = "nosniff"
        resp.headers["X-Frame-Options"] = "DENY"
        resp.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        resp.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
        if not app.config.get("DEBUG"):
            resp.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return resp


def _register_cli(app):
    @app.cli.command("seed")
    def seed():
        """Populate the database with demo products and an admin user."""
        from seed import run_seed
        run_seed(app)
        print("Seed complete.")

    @app.cli.command("init-db")
    def init_db():
        """Create all tables directly (use migrations in production)."""
        with app.app_context():
            db.create_all()
        print("Tables created.")
