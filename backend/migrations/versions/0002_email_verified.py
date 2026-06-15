"""add email_verified to users

Revision ID: 0002_email_verified
Revises: 0001_initial
Create Date: 2026-06-15
"""
from alembic import op
import sqlalchemy as sa

revision = "0002_email_verified"
down_revision = "0001_initial"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column(
        "users",
        sa.Column("email_verified", sa.Boolean, nullable=False, server_default=sa.false()),
    )


def downgrade():
    op.drop_column("users", "email_verified")
