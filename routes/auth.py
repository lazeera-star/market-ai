from functools import wraps
import sqlite3
from flask import Blueprint, current_app, flash, g, redirect, render_template, request, session, url_for
from werkzeug.security import check_password_hash, generate_password_hash
from services.db import get_db
from services.security import clean_text, is_valid_email

auth_bp = Blueprint("auth", __name__)


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        user_id = session.get("user_id")
        if not user_id:
            flash("Please log in to access your business studio.", "error")
            return redirect(url_for("auth.login"))
        db = get_db(current_app)
        user = db.execute("SELECT id, email FROM users WHERE id = ?", (user_id,)).fetchone()
        if user is None:
            session.clear()
            return redirect(url_for("auth.login"))
        g.current_user = user
        return view(*args, **kwargs)

    return wrapped


@auth_bp.route("/register", methods=["GET", "POST"])
def register():
    if session.get("user_id"):
        return redirect(url_for("business.profile"))

    if request.method == "POST":
        email = clean_text(request.form.get("email"), 160).lower()
        password = request.form.get("password") or ""

        if not is_valid_email(email):
            flash("Please enter a valid email address.", "error")
            return render_template("auth/register.html", email=email), 400

        if len(password) < 8:
            flash("Password must be at least 8 characters long.", "error")
            return render_template("auth/register.html", email=email), 400

        db = get_db(current_app)
        try:
            password_hash = generate_password_hash(password)
            cursor = db.execute(
                "INSERT INTO users (email, password_hash) VALUES (?, ?)",
                (email, password_hash),
            )
            db.commit()
        except sqlite3.IntegrityError:
            flash("An account with this email already exists.", "error")
            return render_template("auth/register.html", email=email), 409

        csrf_token = session.get("_csrf_token")
        session.clear()
        if csrf_token:
            session["_csrf_token"] = csrf_token
        session["user_id"] = cursor.lastrowid
        flash("Account created. Complete your business profile below.", "success")
        return redirect(url_for("business.profile"))

    return render_template("auth/register.html", email="")


@auth_bp.route("/login", methods=["GET", "POST"])
def login():
    if session.get("user_id"):
        return redirect(url_for("business.profile"))

    if request.method == "POST":
        email = clean_text(request.form.get("email"), 160).lower()
        password = request.form.get("password") or ""

        if not email or not password:
            flash("Email and password are required.", "error")
            return render_template("auth/login.html", email=email), 400

        db = get_db(current_app)
        user = db.execute(
            "SELECT id, email, password_hash FROM users WHERE email = ?",
            (email,),
        ).fetchone()

        if user is None or not check_password_hash(user["password_hash"], password):
            flash("Invalid email or password.", "error")
            return render_template("auth/login.html", email=email), 401

        csrf_token = session.get("_csrf_token")
        session.clear()
        if csrf_token:
            session["_csrf_token"] = csrf_token
        session["user_id"] = user["id"]
        flash("Signed in successfully.", "success")
        return redirect(url_for("business.profile"))

    return render_template("auth/login.html", email="")


@auth_bp.route("/logout", methods=["POST"])
def logout():
    session.clear()
    flash("You have been logged out.", "success")
    return redirect(url_for("auth.login"))
