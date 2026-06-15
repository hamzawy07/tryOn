"""Request validation schemas (marshmallow)."""
from marshmallow import Schema, fields, validate, ValidationError

# Re-export so callers can `from app.utils.validators import ValidationError`
__all__ = [
    "RegisterSchema",
    "LoginSchema",
    "ProfileUpdateSchema",
    "ForgotPasswordSchema",
    "ResetPasswordSchema",
    "CheckoutSchema",
    "ValidationError",
]


class RegisterSchema(Schema):
    email = fields.Email(required=True)
    password = fields.String(
        required=True, validate=validate.Length(min=8, max=128)
    )
    full_name = fields.String(
        required=False, allow_none=True, validate=validate.Length(max=120)
    )


class LoginSchema(Schema):
    email = fields.Email(required=True)
    password = fields.String(required=True, validate=validate.Length(min=1, max=128))


class ProfileUpdateSchema(Schema):
    full_name = fields.String(
        required=False, allow_none=True, validate=validate.Length(max=120)
    )
    password = fields.String(
        required=False, validate=validate.Length(min=8, max=128)
    )


class ForgotPasswordSchema(Schema):
    email = fields.Email(required=True)


class ResetPasswordSchema(Schema):
    token = fields.String(required=True, validate=validate.Length(min=10))
    password = fields.String(required=True, validate=validate.Length(min=8, max=128))


class CartItemSchema(Schema):
    product_id = fields.Integer(required=False, allow_none=True)
    name = fields.String(required=True, validate=validate.Length(min=1, max=200))
    image_url = fields.String(required=False, allow_none=True)
    # price in major currency units sent by client; server re-validates against catalogue
    price = fields.Float(required=True, validate=validate.Range(min=0))
    quantity = fields.Integer(required=True, validate=validate.Range(min=1, max=99))


class CheckoutSchema(Schema):
    items = fields.List(
        fields.Nested(CartItemSchema), required=True, validate=validate.Length(min=1, max=50)
    )
    shipping_name = fields.String(required=True, validate=validate.Length(min=1, max=160))
    shipping_email = fields.Email(required=True)
    shipping_phone = fields.String(required=False, allow_none=True, validate=validate.Length(max=40))
    shipping_address = fields.String(required=True, validate=validate.Length(min=1, max=255))
    shipping_city = fields.String(required=True, validate=validate.Length(min=1, max=120))
    shipping_zip = fields.String(required=False, allow_none=True, validate=validate.Length(max=40))
    shipping_country = fields.String(
        required=False, allow_none=True, validate=validate.Length(max=80)
    )
    payment_method = fields.String(
        required=False, allow_none=True, validate=validate.OneOf(["cod", "card"])
    )
