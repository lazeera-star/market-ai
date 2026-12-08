import json
import sqlite3
from werkzeug.security import generate_password_hash
from app import create_app
from services.db import get_db_path


def seed_for_business(conn: sqlite3.Connection, business_id: int) -> None:
    seg_count = conn.execute(
        "SELECT COUNT(*) FROM segments WHERE business_id = ?", (business_id,)
    ).fetchone()[0]
    if seg_count == 0:
        conn.executemany(
            "INSERT INTO segments (business_id, name, description, preferred_channel, audience_size) VALUES (?, ?, ?, ?, ?)",
            [
                (business_id, "Morning Chai Regulars", "Walk-ins stopping by 8–11 AM for filter kaapi and bun maska.", "WhatsApp", 420),
                (business_id, "College & Creators", "Students looking for cold brews and reel-worthy desserts.", "Instagram", 890),
                (business_id, "Weekend Families", "Families ordering celebration cakes and tea-time snack boxes.", "WhatsApp", 310),
                (business_id, "Nearby Office Teams", "Co-working teams ordering Friday evening snack platters.", "In-Store", 165),
            ],
        )

    camp_count = conn.execute(
        "SELECT COUNT(*) FROM campaigns WHERE business_id = ?", (business_id,)
    ).fetchone()[0]
    if camp_count == 0:
        sample_plan = json.dumps([{"day": "Day 1", "channel": "WhatsApp", "action": "Send 4 PM combo broadcast"}])
        conn.executemany(
            "INSERT INTO campaigns (business_id, title, goal, channel, plan_json, reach, clicks, conversions) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            [
                (business_id, "Monsoon Evening Chai Push", "Increase 4–7 PM weekday footfall", "WhatsApp", sample_plan, 410, 148, 64),
                (business_id, "Cheesecake Reel & Cold Brew Drop", "Attract college walk-ins", "Instagram", sample_plan, 3450, 195, 29),
                (business_id, "Friday Studio Snack Boxes", "Win repeat office team orders", "WhatsApp", sample_plan, 160, 54, 18),
                (business_id, "Weekend Family Cake Pre-Order", "Boost weekend celebration cake bookings", "In-Store", sample_plan, 280, 42, 11),
            ],
        )


def seed_demo_data(app=None) -> None:
    target_app = app or create_app()
    db_path = get_db_path(target_app)
    conn = sqlite3.connect(db_path)
    conn.execute("PRAGMA foreign_keys = ON;")
    try:
        user = conn.execute("SELECT id FROM users WHERE email = ?", ("demo@marketmate.in",)).fetchone()
        if user is None:
            cur = conn.execute(
                "INSERT INTO users (email, password_hash) VALUES (?, ?)",
                ("demo@marketmate.in", generate_password_hash("demo12345")),
            )
            user_id = cur.lastrowid
        else:
            user_id = user[0]

        biz = conn.execute("SELECT id FROM businesses WHERE user_id = ?", (user_id,)).fetchone()
        if biz is None:
            cur = conn.execute(
                "INSERT INTO businesses (user_id, name, business_type, city, target_audience) VALUES (?, ?, ?, ?, ?)",
                (
                    user_id,
                    "Chai & Crust Bakehouse",
                    "Café & Bakery",
                    "Bengaluru",
                    "Morning regulars, college students, and weekend families",
                ),
            )
            business_id = cur.lastrowid
        else:
            business_id = biz[0]

        prod_count = conn.execute("SELECT COUNT(*) FROM products WHERE business_id = ?", (business_id,)).fetchone()[0]
        if prod_count == 0:
            conn.executemany(
                "INSERT INTO products (business_id, name, price_inr, description) VALUES (?, ?, ?, ?)",
                [
                    (business_id, "Masala Chai & Bun Maska", 149, "Hot cardamom chai paired with warm buttered bun"),
                    (business_id, "Burnt Basque Cheesecake", 260, "Creamy caramelized cheesecake slice"),
                    (business_id, "Filter Kaapi Loaf", 320, "Weekend take-home coffee tea cake"),
                ],
            )

        seed_for_business(conn, business_id)
        conn.commit()
    finally:
        conn.close()


if __name__ == "__main__":
    seed_demo_data()
    print("Seeded sample MarketMate AI data (demo@marketmate.in / demo12345).")
