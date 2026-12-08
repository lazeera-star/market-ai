from flask import Blueprint, current_app, flash, g, redirect, render_template, request, url_for
from routes.auth import login_required
from services.db import get_db
from services.security import clean_text

business_bp = Blueprint("business", __name__)

BUSINESS_TYPES = [
    "Café & Bakery",
    "Kirana & Daily Needs",
    "Home Kitchen & Tiffin",
    "Boutique & Apparel",
    "Salon & Wellness",
    "Electronics & Local Shop",
]


@business_bp.route("/")
def index():
    return redirect(url_for("business.profile"))


@business_bp.route("/profile", methods=["GET", "POST"])
@login_required
def profile():
    db = get_db(current_app)
    user_id = g.current_user["id"]

    if request.method == "POST":
        name = clean_text(request.form.get("name"), 120)
        business_type = clean_text(request.form.get("business_type"), 80)
        city = clean_text(request.form.get("city"), 80)
        target_audience = clean_text(request.form.get("target_audience"), 250)

        if not name or not business_type or not city or not target_audience:
            flash("All business profile fields are required.", "error")
            business = db.execute("SELECT * FROM businesses WHERE user_id = ?", (user_id,)).fetchone()
            products = _get_products(db, business["id"]) if business else []
            return (
                render_template(
                    "business/profile.html",
                    business=business,
                    products=products,
                    business_types=BUSINESS_TYPES,
                ),
                400,
            )

        existing = db.execute("SELECT id FROM businesses WHERE user_id = ?", (user_id,)).fetchone()
        if existing:
            db.execute(
                """
                UPDATE businesses
                SET name = ?, business_type = ?, city = ?, target_audience = ?, updated_at = datetime('now')
                WHERE user_id = ?
                """,
                (name, business_type, city, target_audience, user_id),
            )
        else:
            db.execute(
                """
                INSERT INTO businesses (user_id, name, business_type, city, target_audience)
                VALUES (?, ?, ?, ?, ?)
                """,
                (user_id, name, business_type, city, target_audience),
            )
        db.commit()
        flash("Business profile saved.", "success")
        return redirect(url_for("business.profile"))

    business = db.execute("SELECT * FROM businesses WHERE user_id = ?", (user_id,)).fetchone()
    products = _get_products(db, business["id"]) if business else []
    return render_template(
        "business/profile.html",
        business=business,
        products=products,
        business_types=BUSINESS_TYPES,
    )


@business_bp.route("/products", methods=["POST"])
@login_required
def add_product():
    db = get_db(current_app)
    user_id = g.current_user["id"]
    business = db.execute("SELECT id FROM businesses WHERE user_id = ?", (user_id,)).fetchone()

    if business is None:
        flash("Save your business profile before adding products.", "error")
        return redirect(url_for("business.profile"))

    name = clean_text(request.form.get("product_name"), 120)
    raw_price = clean_text(request.form.get("price_inr"), 12)
    description = clean_text(request.form.get("description"), 300)

    try:
        price_inr = int(raw_price)
    except ValueError:
        price_inr = -1

    if not name or price_inr < 0:
        flash("Product name and a valid non-negative price in INR are required.", "error")
        return redirect(url_for("business.profile"))

    db.execute(
        "INSERT INTO products (business_id, name, price_inr, description) VALUES (?, ?, ?, ?)",
        (business["id"], name, price_inr, description),
    )
    db.commit()
    flash("Product added to catalog.", "success")
    return redirect(url_for("business.profile"))


def _get_products(db, business_id: int):
    return db.execute(
        "SELECT id, name, price_inr, description, created_at FROM products WHERE business_id = ? ORDER BY id DESC",
        (business_id,),
    ).fetchall()
