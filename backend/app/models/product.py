"""Product catalogue. Prices are stored as integer minor units (e.g. piastres)."""
from app.extensions import db
from app.models.base import TimestampMixin


class Product(TimestampMixin, db.Model):
    __tablename__ = "products"

    id = db.Column(db.Integer, primary_key=True)
    slug = db.Column(db.String(140), unique=True, nullable=False, index=True)
    name = db.Column(db.String(160), nullable=False)
    description = db.Column(db.Text, nullable=True)
    price_cents = db.Column(db.Integer, nullable=False, default=0)
    currency = db.Column(db.String(8), nullable=False, default="egp")
    image_url = db.Column(db.String(512), nullable=True)
    category = db.Column(db.String(40), default="upper_body", nullable=False)
    stock = db.Column(db.Integer, default=0, nullable=False)
    is_active = db.Column(db.Boolean, default=True, nullable=False)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "slug": self.slug,
            "name": self.name,
            "description": self.description,
            "price_cents": self.price_cents,
            "price": round(self.price_cents / 100, 2),
            "currency": self.currency,
            "image_url": self.image_url,
            "category": self.category,
            "stock": self.stock,
            "is_active": self.is_active,
        }
