import os
import sqlite3
from flask import Flask, g

DEFAULT_DB_PATH = os.path.join("instance", "marketmate.db")


def get_db_path(app: Flask | None = None) -> str:
    if app is not None and app.config.get("SQLITE_DB_PATH"):
        raw = str(app.config["SQLITE_DB_PATH"]).strip()
    else:
        raw = os.environ.get("SQLITE_DB_PATH", "").strip() or DEFAULT_DB_PATH
    if raw == ":memory:":
        return raw
    return raw if os.path.isabs(raw) else os.path.abspath(raw)


def get_db(app: Flask | None = None) -> sqlite3.Connection:
    if "db" not in g:
        db_path = get_db_path(app)
        if db_path != ":memory:":
            os.makedirs(os.path.dirname(db_path), exist_ok=True)
        conn = sqlite3.connect(db_path, detect_types=sqlite3.PARSE_DECLTYPES)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys = ON;")
        g.db = conn
    return g.db


def close_db(_exc: BaseException | None = None) -> None:
    db = g.pop("db", None)
    if db is not None:
        db.close()


def init_db(app: Flask | None = None) -> None:
    init_db_path(get_db_path(app))


def init_db_path(db_path: str) -> None:
    if db_path != ":memory:":
        os.makedirs(os.path.dirname(db_path), exist_ok=True)
    conn = sqlite3.connect(db_path)
    try:
        conn.execute("PRAGMA foreign_keys = ON;")
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS businesses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                business_type TEXT NOT NULL,
                city TEXT NOT NULL,
                target_audience TEXT NOT NULL,
                updated_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                price_inr INTEGER NOT NULL DEFAULT 0,
                description TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS segments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                description TEXT NOT NULL,
                preferred_channel TEXT NOT NULL DEFAULT 'WhatsApp',
                audience_size INTEGER NOT NULL DEFAULT 100,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS campaigns (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
                title TEXT NOT NULL,
                goal TEXT NOT NULL,
                channel TEXT NOT NULL DEFAULT 'WhatsApp',
                plan_json TEXT NOT NULL DEFAULT '[]',
                reach INTEGER NOT NULL DEFAULT 0,
                clicks INTEGER NOT NULL DEFAULT 0,
                conversions INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS captions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
                product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
                tone TEXT NOT NULL,
                language TEXT NOT NULL,
                caption_text TEXT NOT NULL,
                hashtags TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS offers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
                segment_id INTEGER REFERENCES segments(id) ON DELETE SET NULL,
                title TEXT NOT NULL,
                discount_text TEXT NOT NULL,
                promo_code TEXT NOT NULL,
                rationale TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );
            """
        )
        _ensure_column(conn, "segments", "audience_size", "INTEGER NOT NULL DEFAULT 100")
        _ensure_column(conn, "campaigns", "channel", "TEXT NOT NULL DEFAULT 'WhatsApp'")
        _ensure_column(conn, "campaigns", "reach", "INTEGER NOT NULL DEFAULT 0")
        _ensure_column(conn, "campaigns", "clicks", "INTEGER NOT NULL DEFAULT 0")
        _ensure_column(conn, "campaigns", "conversions", "INTEGER NOT NULL DEFAULT 0")
        conn.commit()
    finally:
        conn.close()


def _ensure_column(conn: sqlite3.Connection, table: str, column: str, definition: str) -> None:
    cols = {row[1] for row in conn.execute(f"PRAGMA table_info({table})").fetchall()}
    if column not in cols:
        conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")
