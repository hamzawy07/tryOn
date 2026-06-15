"""Checkout and order management."""
from flask import Blueprint, request, current_app, g
from app.extensions import db, limiter
from app.models import (
    Product, Order, OrderItem, OrderStatus, Transaction, TransactionStatus
)
from app.services.payment_service import create_payment_intent
from app.utils.security import ok, err
from app.utils.decorators import auth_required
from app.utils.validators import CheckoutSchema, ValidationError

bp = Blueprint("orders", __name__, url_prefix="/api")

# Safety cap for client-supplied custom-item prices (in minor units)
MAX_CUSTOM_PRICE_CENTS = 5_000_00  # 5,000.00


def _price_items(items):
    """
    Resolve authoritative prices server-side.
    Catalogue products are priced from the DB (client price is ignored).
    Custom items (e.g. saved try-on fits) use the client price, capped.
    Returns (line_items, subtotal_cents).
    """
    line_items, subtotal = [], 0
    for item in items:
        product = None
        if item.get("product_id"):
            product = Product.query.filter_by(id=item["product_id"], is_active=True).first()

        if product:
            unit_cents = product.price_cents
            name = product.name
            image = product.image_url
            product_id = product.id
        else:
            unit_cents = int(round(float(item["price"]) * 100))
            unit_cents = max(0, min(unit_cents, MAX_CUSTOM_PRICE_CENTS))
            name = item["name"][:200]
            image = item.get("image_url")
            product_id = None

        qty = int(item["quantity"])
        subtotal += unit_cents * qty
        line_items.append({
            "product_id": product_id,
            "name": name,
            "image_url": image,
            "unit_price_cents": unit_cents,
            "quantity": qty,
        })
    return line_items, subtotal


@bp.post("/checkout")
@limiter.limit("30 per hour")
@auth_required
def checkout():
    cfg = current_app.config
    try:
        data = CheckoutSchema().load(request.get_json(force=True, silent=True) or {})
    except ValidationError as e:
        return err("Validation failed.", 422, fields=e.messages)

    line_items, subtotal = _price_items(data["items"])
    if subtotal <= 0:
        return err("Cart total must be greater than zero.", 400)

    payment_method = data.get("payment_method") or "cod"
    shipping_cents = 0  # free shipping policy
    tax_cents = 0
    total_cents = subtotal + shipping_cents + tax_cents

    order = Order(
        user_id=g.current_user.id,
        status=OrderStatus.PENDING,
        subtotal_cents=subtotal,
        shipping_cents=shipping_cents,
        tax_cents=tax_cents,
        total_cents=total_cents,
        currency=cfg["CURRENCY"],
        payment_method=payment_method,
        shipping_name=data["shipping_name"],
        shipping_email=data["shipping_email"],
        shipping_phone=data.get("shipping_phone"),
        shipping_address=data["shipping_address"],
        shipping_city=data["shipping_city"],
        shipping_zip=data.get("shipping_zip"),
        shipping_country=data.get("shipping_country") or "EG",
    )
    for li in line_items:
        order.items.append(OrderItem(**li))
    db.session.add(order)
    db.session.flush()  # get order.id / order_number

    if payment_method == "cod":
        # Cash on delivery: confirm the order now, payment is collected on arrival.
        order.status = OrderStatus.PROCESSING
        txn = Transaction(
            order_id=order.id,
            user_id=g.current_user.id,
            provider="cod",
            provider_ref=order.order_number,
            amount_cents=total_cents,
            currency=cfg["CURRENCY"],
            status=TransactionStatus.PROCESSING,
        )
        db.session.add(txn)
        db.session.commit()
        return ok({
            "order": order.to_dict(),
            "client_secret": None,
            "provider": "cod",
        }, status=201)

    # Create the payment intent (no card data touches our server)
    pay = create_payment_intent(
        cfg, total_cents, cfg["CURRENCY"],
        metadata={"order_number": order.order_number, "user_id": str(g.current_user.id)},
    )
    if not pay.success:
        db.session.rollback()
        return err(f"Payment initialisation failed: {pay.error}", 502)

    txn = Transaction(
        order_id=order.id,
        user_id=g.current_user.id,
        provider=pay.provider,
        provider_ref=pay.provider_ref,
        amount_cents=total_cents,
        currency=cfg["CURRENCY"],
        status=TransactionStatus.REQUIRES_PAYMENT,
    )
    db.session.add(txn)
    db.session.commit()

    return ok({
        "order": order.to_dict(),
        "client_secret": pay.client_secret,
        "publishable_key": cfg["STRIPE_PUBLISHABLE_KEY"],
        "provider": pay.provider,
    }, status=201)


@bp.post("/orders/<order_number>/confirm")
@auth_required
def confirm_order(order_number):
    """
    Confirm payment. In live Stripe flow the webhook is the source of truth, but
    this endpoint lets the client finalise immediately in TEST mode and re-checks
    the PaymentIntent status with Stripe when a real key is configured.
    """
    cfg = current_app.config
    order = Order.query.filter_by(
        order_number=order_number, user_id=g.current_user.id
    ).first()
    if not order:
        return err("Order not found.", 404)
    if order.status in (OrderStatus.PAID, OrderStatus.PROCESSING):
        return ok({"order": order.to_dict()})

    txn = Transaction.query.filter_by(order_id=order.id).order_by(
        Transaction.id.desc()
    ).first()

    if txn and txn.provider == "cod":
        order.status = OrderStatus.PROCESSING
        db.session.commit()
        return ok({"order": order.to_dict()})

    if txn and txn.provider == "stripe" and cfg["STRIPE_SECRET_KEY"]:
        # Verify against Stripe rather than trusting the client.
        try:
            import stripe
            stripe.api_key = cfg["STRIPE_SECRET_KEY"]
            intent = stripe.PaymentIntent.retrieve(txn.provider_ref)
            if intent.status != "succeeded":
                return err("Payment not completed yet.", 402, payment_status=intent.status)
        except Exception as exc:  # noqa: BLE001
            return err(f"Could not verify payment: {exc}", 502)

    # Mark paid
    if txn:
        txn.status = TransactionStatus.SUCCEEDED
    order.status = OrderStatus.PAID
    db.session.commit()
    return ok({"order": order.to_dict()})


@bp.get("/orders")
@auth_required
def list_orders():
    orders = (
        Order.query.filter_by(user_id=g.current_user.id)
        .order_by(Order.created_at.desc())
        .limit(100)
        .all()
    )
    return ok({"orders": [o.to_dict(include_items=False) for o in orders]})


@bp.get("/orders/<order_number>")
@auth_required
def order_detail(order_number):
    order = Order.query.filter_by(
        order_number=order_number, user_id=g.current_user.id
    ).first()
    if not order:
        return err("Order not found.", 404)
    return ok({"order": order.to_dict()})
