"""Management entrypoint. Use with the Flask CLI:

    export FLASK_APP=manage.py
    flask db upgrade        # run migrations
    flask seed              # load demo data
    flask init-db           # create tables without migrations (dev only)
"""
from app import create_app
from app.extensions import db  # noqa: F401  (exposed for `flask shell`)

app = create_app()
