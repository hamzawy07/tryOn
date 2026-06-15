"""Backwards-compatible launcher.

The application has been refactored into the `app/` package (factory pattern).
This shim keeps `python app.py` working for local development.
Prefer `gunicorn -c gunicorn.conf.py wsgi:app` in production.
"""
import os
from app import create_app

application = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    debug = os.environ.get("FLASK_DEBUG", "True").lower() in ("true", "1", "yes")
    application.run(host="0.0.0.0", port=port, debug=debug)
