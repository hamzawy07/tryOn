"""
Payment service. Wraps Stripe PaymentIntents.

Security model: card data NEVER touches our backend. The frontend collects card
details with Stripe.js / Elements and confirms the PaymentIntent client-side using
the client_secret we return. We only ever see PaymentIntent ids and statuses.

If STRIPE_SECRET_KEY is not configured the service runs in 'test' mode and returns
a synthetic client secret so the full checkout flow can be exercised locally
without real charges. This is clearly flagged in the response (`provider: 'test'`).
"""
import logging

logger = logging.getLogger(__name__)


class PaymentResult:
    def __init__(self, success, client_secret=None, provider_ref=None,
                 provider="stripe", error=None, status="requires_payment"):
        self.success = success
        self.client_secret = client_secret
        self.provider_ref = provider_ref
        self.provider = provider
        self.error = error
        self.status = status


def create_payment_intent(config, amount_cents, currency, metadata=None):
    secret = config.get("STRIPE_SECRET_KEY", "")
    if not secret:
        # Local/dev test mode - no real charge.
        logger.warning("STRIPE_SECRET_KEY not set - issuing a TEST payment intent.")
        ref = "pi_test_" + (metadata or {}).get("order_number", "local")
        return PaymentResult(
            True,
            client_secret=ref + "_secret_test",
            provider_ref=ref,
            provider="test",
            status="requires_payment",
        )

    try:
        import stripe
        stripe.api_key = secret
        intent = stripe.PaymentIntent.create(
            amount=amount_cents,
            currency=currency,
            metadata=metadata or {},
            automatic_payment_methods={"enabled": True},
        )
        return PaymentResult(
            True,
            client_secret=intent.client_secret,
            provider_ref=intent.id,
            provider="stripe",
            status=intent.status,
        )
    except Exception as exc:  # noqa: BLE001
        logger.error("Stripe PaymentIntent creation failed: %s", exc)
        return PaymentResult(False, error=str(exc))


def verify_webhook(config, payload, sig_header):
    """Returns the verified Stripe event dict, or raises ValueError."""
    secret = config.get("STRIPE_WEBHOOK_SECRET", "")
    if not secret:
        raise ValueError("Webhook secret not configured.")
    import stripe
    try:
        return stripe.Webhook.construct_event(payload, sig_header, secret)
    except Exception as exc:  # noqa: BLE001
        raise ValueError(f"Invalid webhook signature: {exc}")
