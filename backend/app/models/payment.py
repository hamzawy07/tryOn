"""Payment transactions and subscription records."""
from app.extensions import db
from app.models.base import TimestampMixin


class TransactionStatus:
    REQUIRES_PAYMENT = "requires_payment"
    PROCESSING = "processing"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    REFUNDED = "refunded"


class Transaction(TimestampMixin, db.Model):
    __tablename__ = "transactions"

    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(
        db.Integer, db.ForeignKey("orders.id", ondelete="CASCADE"), nullable=True, index=True
    )
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    provider = db.Column(db.String(40), default="stripe", nullable=False)
    provider_ref = db.Column(db.String(255), nullable=True, index=True)  # PaymentIntent id
    amount_cents = db.Column(db.Integer, nullable=False, default=0)
    currency = db.Column(db.String(8), nullable=False, default="egp")
    status = db.Column(
        db.String(30), default=TransactionStatus.REQUIRES_PAYMENT, nullable=False
    )

    order = db.relationship("Order", back_populates="transactions")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "order_id": self.order_id,
            "provider": self.provider,
            "provider_ref": self.provider_ref,
            "amount": round(self.amount_cents / 100, 2),
            "currency": self.currency,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Subscription(TimestampMixin, db.Model):
    __tablename__ = "subscriptions"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    plan = db.Column(db.String(40), nullable=False, default="free")  # free|pro|studio
    status = db.Column(db.String(30), nullable=False, default="active")  # active|cancelled|past_due
    provider = db.Column(db.String(40), default="stripe", nullable=False)
    provider_ref = db.Column(db.String(255), nullable=True, index=True)  # subscription id
    current_period_end = db.Column(db.DateTime, nullable=True)

    user = db.relationship("User", back_populates="subscriptions")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "plan": self.plan,
            "status": self.status,
            "provider": self.provider,
            "current_period_end": (
                self.current_period_end.isoformat() if self.current_period_end else None
            ),
        }
