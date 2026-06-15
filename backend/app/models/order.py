"""Orders and their line items."""
import secrets
from app.extensions import db
from app.models.base import TimestampMixin


class OrderStatus:
    PENDING = "pending"        # created, awaiting payment
    PAID = "paid"              # payment captured
    PROCESSING = "processing"  # being prepared
    SHIPPED = "shipped"
    DELIVERED = "delivered"
    CANCELLED = "cancelled"
    REFUNDED = "refunded"

    ALL = [PENDING, PAID, PROCESSING, SHIPPED, DELIVERED, CANCELLED, REFUNDED]


def generate_order_number() -> str:
    return "VOSKI-" + secrets.token_hex(4).upper()


class Order(TimestampMixin, db.Model):
    __tablename__ = "orders"

    id = db.Column(db.Integer, primary_key=True)
    order_number = db.Column(
        db.String(32), unique=True, nullable=False, default=generate_order_number, index=True
    )
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    status = db.Column(db.String(20), default=OrderStatus.PENDING, nullable=False, index=True)

    subtotal_cents = db.Column(db.Integer, nullable=False, default=0)
    shipping_cents = db.Column(db.Integer, nullable=False, default=0)
    tax_cents = db.Column(db.Integer, nullable=False, default=0)
    total_cents = db.Column(db.Integer, nullable=False, default=0)
    currency = db.Column(db.String(8), nullable=False, default="egp")

    # Shipping snapshot (denormalised on purpose so history is immutable)
    shipping_name = db.Column(db.String(160), nullable=True)
    shipping_email = db.Column(db.String(255), nullable=True)
    shipping_phone = db.Column(db.String(40), nullable=True)
    shipping_address = db.Column(db.String(255), nullable=True)
    shipping_city = db.Column(db.String(120), nullable=True)
    shipping_zip = db.Column(db.String(40), nullable=True)
    shipping_country = db.Column(db.String(80), nullable=True)
    payment_method = db.Column(db.String(20), nullable=False, default="cod")

    user = db.relationship("User", back_populates="orders")
    items = db.relationship(
        "OrderItem", back_populates="order", cascade="all, delete-orphan"
    )
    transactions = db.relationship(
        "Transaction", back_populates="order", cascade="all, delete-orphan"
    )

    def recalculate(self):
        self.subtotal_cents = sum(i.unit_price_cents * i.quantity for i in self.items)
        self.total_cents = self.subtotal_cents + self.shipping_cents + self.tax_cents

    def to_dict(self, include_items=True) -> dict:
        data = {
            "id": self.id,
            "order_number": self.order_number,
            "status": self.status,
            "subtotal": round(self.subtotal_cents / 100, 2),
            "shipping": round(self.shipping_cents / 100, 2),
            "tax": round(self.tax_cents / 100, 2),
            "total": round(self.total_cents / 100, 2),
            "currency": self.currency,
            "payment_method": self.payment_method,
            "shipping_name": self.shipping_name,
            "shipping_phone": self.shipping_phone,
            "shipping_address": self.shipping_address,
            "shipping_city": self.shipping_city,
            "shipping_zip": self.shipping_zip,
            "shipping_country": self.shipping_country,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_items:
            data["items"] = [i.to_dict() for i in self.items]
        return data


class OrderItem(db.Model):
    __tablename__ = "order_items"

    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(
        db.Integer, db.ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    product_id = db.Column(
        db.Integer, db.ForeignKey("products.id", ondelete="SET NULL"), nullable=True
    )
    name = db.Column(db.String(200), nullable=False)
    image_url = db.Column(db.String(512), nullable=True)
    unit_price_cents = db.Column(db.Integer, nullable=False, default=0)
    quantity = db.Column(db.Integer, nullable=False, default=1)

    order = db.relationship("Order", back_populates="items")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "product_id": self.product_id,
            "name": self.name,
            "image_url": self.image_url,
            "unit_price": round(self.unit_price_cents / 100, 2),
            "quantity": self.quantity,
            "line_total": round(self.unit_price_cents * self.quantity / 100, 2),
        }
