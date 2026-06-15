"""Public product catalogue endpoints."""
from flask import Blueprint, request
from app.models import Product
from app.utils.security import ok, err

bp = Blueprint("products", __name__, url_prefix="/api")


@bp.get("/products")
def list_products():
    q = Product.query.filter_by(is_active=True)
    category = request.args.get("category")
    if category:
        q = q.filter_by(category=category)
    products = q.order_by(Product.id.asc()).all()
    return ok({"products": [p.to_dict() for p in products]})


@bp.get("/products/<slug>")
def get_product(slug):
    product = Product.query.filter_by(slug=slug, is_active=True).first()
    if not product:
        return err("Product not found.", 404)
    return ok({"product": product.to_dict()})
