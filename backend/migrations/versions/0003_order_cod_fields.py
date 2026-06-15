"""add shipping_phone and payment_method to orders

Revision ID: 0003_order_cod_fields
Revises: b25f0f028870
Create Date: 2026-06-15
"""
from alembic import op
import sqlalchemy as sa

revision = "0003_order_cod_fields"
down_revision = "b25f0f028870"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("orders", sa.Column("shipping_phone", sa.String(40), nullable=True))
    op.add_column(
        "orders",
        sa.Column("payment_method", sa.String(20), nullable=False, server_default="cod"),
    )


def downgrade():
    op.drop_column("orders", "payment_method")
    op.drop_column("orders", "shipping_phone")
