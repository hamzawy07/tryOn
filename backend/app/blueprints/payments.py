"""Stripe webhook receiver - the authoritative source for payment status."""
from flask import Blueprint, request, current_app
from app.extensions import db
from app.models import Order, OrderStatus, Transaction, TransactionStatus
from app.services.payment_service import verify_webhook
from app.utils.security import ok, err

bp = Blueprint("payments", __name__, url_prefix="/api/payments")


@bp.post("/webhook")
def stripe_webhook():
    cfg = current_app.config
    payload = request.get_data()
    sig = request.headers.get("Stripe-Signature", "")
    try:
        event = verify_webhook(cfg, payload, sig)
    except ValueError as e:
        return err(str(e), 400)

    etype = event.get("type")
    obj = event.get("data", {}).get("object", {})
    intent_id = obj.get("id")

    txn = Transaction.query.filter_by(provider_ref=intent_id).first() if intent_id else None
    if not txn:
        return ok({"ignored": True})

    if etype == "payment_intent.succeeded":
        txn.status = TransactionStatus.SUCCEEDED
        order = Order.query.get(txn.order_id)
        if order and order.status == OrderStatus.PENDING:
            order.status = OrderStatus.PAID
        db.session.commit()
    elif etype == "payment_intent.payment_failed":
        txn.status = TransactionStatus.FAILED
        db.session.commit()

    return ok({"received": True})
