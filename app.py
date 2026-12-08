import os
import secrets
import sqlite3
from dotenv import load_dotenv
from flask import Flask, render_template
from routes.ai import ai_bp
from routes.analytics import analytics_bp
from routes.auth import auth_bp
from routes.business import business_bp
from services.db import close_db, get_db_path, init_db
from services.security import generate_csrf_token, verify_csrf

load_dotenv()


def create_app(test_config: dict | None = None) -> Flask:
    app = Flask(__name__, instance_relative_config=False)

    app.config.from_mapping(
        SECRET_KEY=os.environ.get("FLASK_SECRET_KEY") or secrets.token_hex(32),
        SQLITE_DB_PATH=os.environ.get("SQLITE_DB_PATH") or "instance/marketmate.db",
        SESSION_COOKIE_HTTPONLY=True,
        SESSION_COOKIE_SAMESITE="Lax",
    )

    if test_config:
        app.config.update(test_config)

    # Ensure consistent resolved path and auto-create instance directory + tables on startup.
    app.config["SQLITE_DB_PATH"] = get_db_path(app)
    init_db(app)

    app.jinja_env.globals["csrf_token"] = generate_csrf_token
    app.before_request(verify_csrf)
    app.teardown_appcontext(close_db)

    app.register_blueprint(auth_bp)
    app.register_blueprint(business_bp)
    app.register_blueprint(ai_bp)
    app.register_blueprint(analytics_bp)

    @app.errorhandler(sqlite3.Error)
    def handle_db_error(_err: sqlite3.Error):
        return render_template("auth/login.html", email="", db_error="A database error occurred. Please retry."), 500

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    app.run(host="0.0.0.0", port=port, debug=False)
