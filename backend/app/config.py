"""
Application configuration.

All sensitive values are read from environment variables (never hard-coded).
Three configurations are provided: Development, Production and Testing.
The active one is chosen via the FLASK_CONFIG env var (default: development).
"""
import os
from datetime import timedelta

from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(BASE_DIR)

# Load backend/.env so configuration works under any launcher. gunicorn/wsgi do
# NOT auto-load .env the way `flask run` / `app.run()` do, so without this a plain
# VPS deploy would boot with no config. Real platform-injected env vars (Render,
# Railway, docker env_file) still win because load_dotenv does not override them.
load_dotenv(os.path.join(BACKEND_DIR, ".env"))


def _bool(value: str, default: bool = False) -> bool:
    if value is None:
        return default
    return str(value).strip().lower() in ("1", "true", "yes", "on")


class BaseConfig:
    # --- Core ---
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-only-insecure-change-me")
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY", SECRET_KEY)
    JWT_ACCESS_TTL = timedelta(minutes=int(os.environ.get("JWT_ACCESS_MINUTES", "30")))
    JWT_REFRESH_TTL = timedelta(days=int(os.environ.get("JWT_REFRESH_DAYS", "14")))

    # --- Database ---
    # Default to a local SQLite file for zero-config dev; override with DATABASE_URL
    # (e.g. postgresql+psycopg2://user:pass@host:5432/dbname) in production.
    # Treat an empty DATABASE_URL the same as unset so production validation still
    # rejects it (rather than passing an empty URI that fails cryptically at connect).
    SQLALCHEMY_DATABASE_URI = (
        os.environ.get("DATABASE_URL", "").strip()
        or f"sqlite:///{os.path.join(BACKEND_DIR, 'voski.db')}"
    )
    # Render/Heroku style "postgres://" -> SQLAlchemy needs "postgresql+psycopg2://"
    if SQLALCHEMY_DATABASE_URI.startswith("postgres://"):
        SQLALCHEMY_DATABASE_URI = SQLALCHEMY_DATABASE_URI.replace(
            "postgres://", "postgresql+psycopg2://", 1
        )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True, "pool_recycle": 280}

    # --- Uploads ---
    UPLOAD_FOLDER = os.environ.get("UPLOAD_FOLDER", os.path.join(BACKEND_DIR, "uploads"))
    RESULTS_FOLDER = os.environ.get("RESULTS_FOLDER", os.path.join(BACKEND_DIR, "results"))
    MAX_CONTENT_LENGTH = int(os.environ.get("MAX_UPLOAD_MB", "10")) * 1024 * 1024
    ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}

    # --- CORS ---
    # Comma-separated list of allowed origins. Never "*" in production.
    CORS_ORIGINS = [
        o.strip()
        for o in os.environ.get(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if o.strip()
    ]

    # --- Rate limiting ---
    RATELIMIT_STORAGE_URI = os.environ.get("RATELIMIT_STORAGE_URI", "memory://")
    RATELIMIT_DEFAULT = os.environ.get("RATELIMIT_DEFAULT", "200 per hour")

    # --- AI inference (FASHN virtual try-on API) ---
    FASHN_API_KEY = os.environ.get("FASHN_API_KEY", "").strip()
    # tryon-max is FASHN's highest-fidelity model (sharper garment detail, up to 4K).
    # tryon-v1.6 is the cheaper/faster fallback (fixed 864x1296, uses mode + category).
    FASHN_MODEL_NAME = os.environ.get("FASHN_MODEL_NAME", "tryon-max")
    FASHN_RESOLUTION = os.environ.get("FASHN_RESOLUTION", "4k").lower()      # tryon-max: 1k|2k|4k
    FASHN_MODE = os.environ.get("FASHN_MODE", "quality").lower()             # tryon-v1.6: performance|balanced|quality
    FASHN_OUTPUT_FORMAT = os.environ.get("FASHN_OUTPUT_FORMAT", "png").lower()  # png|jpeg
    AI_ALLOW_SIMULATION = _bool(os.environ.get("AI_ALLOW_SIMULATION"), True)

    # --- Payments (Stripe) ---
    STRIPE_SECRET_KEY = os.environ.get("STRIPE_SECRET_KEY", "").strip()
    STRIPE_PUBLISHABLE_KEY = os.environ.get("STRIPE_PUBLISHABLE_KEY", "").strip()
    STRIPE_WEBHOOK_SECRET = os.environ.get("STRIPE_WEBHOOK_SECRET", "").strip()
    CURRENCY = os.environ.get("CURRENCY", "egp").lower()

    # --- Frontend base URL (for building email links) ---
    FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:5173").rstrip("/")

    PROPAGATE_EXCEPTIONS = True
    DEBUG = False
    TESTING = False


class DevelopmentConfig(BaseConfig):
    DEBUG = _bool(os.environ.get("FLASK_DEBUG"), True)


class TestingConfig(BaseConfig):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    RATELIMIT_DEFAULT = "10000 per hour"
    AI_ALLOW_SIMULATION = True


class ProductionConfig(BaseConfig):
    DEBUG = False

    @classmethod
    def validate(cls):
        """Fail fast on misconfiguration when booting in production."""
        problems = []
        if cls.SECRET_KEY in ("", "dev-only-insecure-change-me"):
            problems.append("SECRET_KEY must be set to a strong random value.")
        if cls.SQLALCHEMY_DATABASE_URI.startswith("sqlite"):
            problems.append("DATABASE_URL should point at PostgreSQL in production.")
        if "*" in cls.CORS_ORIGINS:
            problems.append("CORS_ORIGINS must not contain '*' in production.")
        if problems:
            raise RuntimeError("Invalid production config: " + " ".join(problems))


CONFIG_MAP = {
    "development": DevelopmentConfig,
    "testing": TestingConfig,
    "production": ProductionConfig,
}


def get_config():
    name = os.environ.get("FLASK_CONFIG", "development").lower()
    cfg = CONFIG_MAP.get(name, DevelopmentConfig)
    if cfg is ProductionConfig:
        cfg.validate()
    return cfg
