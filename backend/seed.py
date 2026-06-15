"""Seed the database with the VOSKI product catalogue and an admin user.

Run with:  flask seed       (after `export FLASK_APP=manage.py`)
or:        python seed.py
"""
import os
from app.extensions import db
from app.models import Product, User

PRODUCTS = [
    {
        "slug": "voski-essential-tee-white",
        "name": "VOSKI Essential Tee - White",
        "price_cents": 75000,
        "image_url": "/product1.jpg",
        "category": "upper_body",
        "stock": 100,
        "description": "Premium heavyweight cotton essential tee.",
    },
    {
        "slug": "voski-boxy-tee-white",
        "name": "VOSKI Boxy Tee - White",
        "price_cents": 75000,
        "image_url": "/product2.jpg",
        "category": "upper_body",
        "stock": 100,
        "description": "Relaxed boxy-fit tee in optic white.",
    },
    {
        "slug": "vsk-varsity-tee-black",
        "name": "VSK Varsity Tee - Black",
        "price_cents": 75000,
        "image_url": "/product3.jpg",
        "category": "upper_body",
        "stock": 100,
        "description": "Varsity graphic tee in jet black.",
    },
    {
        "slug": "voski-chaos-backprint-tee-black",
        "name": "VOSKI Chaos Backprint Tee - Black",
        "price_cents": 75000,
        "image_url": "/product4.jpg",
        "category": "upper_body",
        "stock": 100,
        "description": "Statement backprint tee, limited run.",
    },
]


def run_seed(app=None):
    created = 0
    for data in PRODUCTS:
        if not Product.query.filter_by(slug=data["slug"]).first():
            db.session.add(Product(currency="egp", is_active=True, **data))
            created += 1

    # Optional admin user (only if env vars provided)
    admin_email = os.environ.get("ADMIN_EMAIL")
    admin_pw = os.environ.get("ADMIN_PASSWORD")
    if admin_email and admin_pw and not User.query.filter_by(email=admin_email.lower()).first():
        admin = User(email=admin_email.lower(), full_name="VOSKI Admin", role="admin")
        admin.set_password(admin_pw)
        db.session.add(admin)
        print(f"Created admin user: {admin_email}")

    db.session.commit()
    print(f"Seeded {created} new products.")


if __name__ == "__main__":
    from app import create_app
    application = create_app()
    with application.app_context():
        db.create_all()
        run_seed(application)
