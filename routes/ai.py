import json
from flask import Blueprint, current_app, g, jsonify, redirect, render_template, request, url_for
from routes.auth import login_required
from services.ai import AIServiceError, check_rate_limit, generate_json
from services.db import get_db
from services.security import clean_text

ai_bp = Blueprint("ai", __name__)

TONES = ["Warm & Friendly", "Festive & Urgent", "Witty & Casual", "Premium & Crisp"]
LANGUAGES = ["English", "Hindi"]


def _get_user_business(db, user_id: int):
    return db.execute("SELECT * FROM businesses WHERE user_id = ?", (user_id,)).fetchone()


def _payload() -> dict:
    if request.is_json:
        return request.get_json(silent=True) or {}
    return request.form.to_dict()


@ai_bp.route("/captions", methods=["GET"])
@login_required
def captions_page():
    db = get_db(current_app)
    business = _get_user_business(db, g.current_user["id"])
    products = (
        db.execute(
            "SELECT id, name, price_inr, description FROM products WHERE business_id = ? ORDER BY id DESC",
            (business["id"],),
        ).fetchall()
        if business
        else []
    )
    saved = (
        db.execute(
            "SELECT c.id, c.tone, c.language, c.caption_text, c.hashtags, p.name AS product_name "
            "FROM captions c LEFT JOIN products p ON c.product_id = p.id "
            "WHERE c.business_id = ? ORDER BY c.id DESC LIMIT 10",
            (business["id"],),
        ).fetchall()
        if business
        else []
    )
    return render_template(
        "ai/captions.html",
        business=business,
        products=products,
        tones=TONES,
        languages=LANGUAGES,
        saved_captions=saved,
    )


@ai_bp.route("/api/ai/captions", methods=["POST"])
@login_required
def generate_captions():
    db = get_db(current_app)
    user_id = g.current_user["id"]
    business = _get_user_business(db, user_id)
    if business is None:
        return jsonify({"error": "Save your business profile before generating captions."}), 400

    if not check_rate_limit(user_id):
        return jsonify({"error": "Rate limit reached. Please wait a minute and retry."}), 429

    data = _payload()
    product_id = data.get("product_id")
    tone = clean_text(str(data.get("tone", "")), 50) or "Warm & Friendly"
    language = clean_text(str(data.get("language", "")), 20) or "English"
    if language not in LANGUAGES:
        language = "English"

    try:
        pid = int(product_id)
    except (TypeError, ValueError):
        return jsonify({"error": "Please choose a valid product."}), 400

    product = db.execute(
        "SELECT id, name, price_inr, description FROM products WHERE id = ? AND business_id = ?",
        (pid, business["id"]),
    ).fetchone()
    if product is None:
        return jsonify({"error": "Selected product was not found."}), 404

    prompt = (
        f"You are a marketing copywriter for {business['name']} ({business['business_type']}) "
        f"in {business['city']}, targeting {business['target_audience']}. "
        f"Write 3 short social captions and 5 hashtags in {language} with a '{tone}' tone "
        f"for the product '{product['name']}' priced at ₹{product['price_inr']} ({product['description']}). "
        'Return JSON strictly as: {"captions": ["..."], "hashtags": ["#tag1"]}.'
    )
    cache_key = f"captions:{business['id']}:{product['id']}:{tone}:{language}"

    try:
        result = generate_json(prompt, cache_key=cache_key)
    except AIServiceError as err:
        return jsonify({"error": str(err)}), err.status_code

    captions = [str(c) for c in (result.get("captions") or [])[:3]]
    hashtags = [str(h) for h in (result.get("hashtags") or [])[:8]]
    hashtags_str = " ".join(hashtags)

    for cap in captions:
        db.execute(
            "INSERT INTO captions (business_id, product_id, tone, language, caption_text, hashtags) VALUES (?, ?, ?, ?, ?, ?)",
            (business["id"], product["id"], tone, language, cap, hashtags_str),
        )
    db.commit()

    return jsonify({"captions": captions, "hashtags": hashtags, "product_name": product["name"]})


@ai_bp.route("/campaigns", methods=["GET"])
@login_required
def campaigns_page():
    db = get_db(current_app)
    business = _get_user_business(db, g.current_user["id"])
    rows = (
        db.execute(
            "SELECT id, title, goal, plan_json, created_at FROM campaigns WHERE business_id = ? ORDER BY id DESC LIMIT 5",
            (business["id"],),
        ).fetchall()
        if business
        else []
    )
    saved_plans = []
    for row in rows:
        try:
            days = json.loads(row["plan_json"])
        except json.JSONDecodeError:
            days = []
        saved_plans.append({"id": row["id"], "title": row["title"], "goal": row["goal"], "days": days})
    return render_template("ai/campaigns.html", business=business, saved_plans=saved_plans)


@ai_bp.route("/api/ai/campaigns", methods=["POST"])
@login_required
def generate_campaign():
    db = get_db(current_app)
    user_id = g.current_user["id"]
    business = _get_user_business(db, user_id)
    if business is None:
        return jsonify({"error": "Save your business profile before generating a campaign plan."}), 400

    if not check_rate_limit(user_id):
        return jsonify({"error": "Rate limit reached. Please wait a minute and retry."}), 429

    data = _payload()
    goal = clean_text(str(data.get("goal", "")), 200)
    if not goal:
        return jsonify({"error": "Please enter a campaign goal or occasion."}), 400

    prompt = (
        f"Create a practical 7-day marketing campaign plan for {business['name']} ({business['business_type']}) "
        f"in {business['city']} targeting {business['target_audience']}. Goal: {goal}. "
        'Return JSON strictly as: {"campaign_title": "...", "days": [{"day": "Day 1", "channel": "WhatsApp|Instagram|In-Store", "action": "...", "message_idea": "..."}]}.'
    )
    cache_key = f"campaign:{business['id']}:{goal.lower()}"

    try:
        result = generate_json(prompt, cache_key=cache_key)
    except AIServiceError as err:
        return jsonify({"error": str(err)}), err.status_code

    title = clean_text(str(result.get("campaign_title") or goal), 140)
    days = (result.get("days") or [])[:7]
    db.execute(
        "INSERT INTO campaigns (business_id, title, goal, plan_json) VALUES (?, ?, ?, ?)",
        (business["id"], title, goal, json.dumps(days)),
    )
    db.commit()

    return jsonify({"campaign_title": title, "days": days})


@ai_bp.route("/segments", methods=["GET"])
@login_required
def segments_page():
    db = get_db(current_app)
    business = _get_user_business(db, g.current_user["id"])
    segments = (
        db.execute(
            "SELECT id, name, description, preferred_channel FROM segments WHERE business_id = ? ORDER BY id DESC",
            (business["id"],),
        ).fetchall()
        if business
        else []
    )
    return render_template("ai/segments.html", business=business, segments=segments)


@ai_bp.route("/api/ai/segments", methods=["POST"])
@login_required
def generate_segments():
    db = get_db(current_app)
    user_id = g.current_user["id"]
    business = _get_user_business(db, user_id)
    if business is None:
        return jsonify({"error": "Save your business profile before generating customer segments."}), 400

    if not check_rate_limit(user_id):
        return jsonify({"error": "Rate limit reached. Please wait a minute and retry."}), 429

    data = _payload()
    focus = clean_text(str(data.get("focus", "")), 160) or business["target_audience"]

    prompt = (
        f"Identify 3 to 4 realistic customer segments in {business['city']} for {business['name']} "
        f"({business['business_type']}). Focus: {focus}. "
        'Return JSON strictly as: {"segments": [{"name": "...", "description": "...", "preferred_channel": "WhatsApp|Instagram|In-Store"}]}.'
    )
    cache_key = f"segments:{business['id']}:{focus.lower()}"

    try:
        result = generate_json(prompt, cache_key=cache_key)
    except AIServiceError as err:
        return jsonify({"error": str(err)}), err.status_code

    segments = (result.get("segments") or [])[:4]
    db.execute("DELETE FROM segments WHERE business_id = ?", (business["id"],))
    for seg in segments:
        db.execute(
            "INSERT INTO segments (business_id, name, description, preferred_channel) VALUES (?, ?, ?, ?)",
            (
                business["id"],
                clean_text(str(seg.get("name", "Local Segment")), 100),
                clean_text(str(seg.get("description", "")), 250),
                clean_text(str(seg.get("preferred_channel", "WhatsApp")), 40),
            ),
        )
    db.commit()

    return jsonify({"segments": segments})


@ai_bp.route("/offers", methods=["GET"])
@login_required
def offers_page():
    db = get_db(current_app)
    business = _get_user_business(db, g.current_user["id"])
    segments = (
        db.execute(
            "SELECT id, name, description, preferred_channel FROM segments WHERE business_id = ? ORDER BY id DESC",
            (business["id"],),
        ).fetchall()
        if business
        else []
    )
    saved_offers = (
        db.execute(
            "SELECT o.id, o.title, o.discount_text, o.promo_code, o.rationale, s.name AS segment_name "
            "FROM offers o LEFT JOIN segments s ON o.segment_id = s.id "
            "WHERE o.business_id = ? ORDER BY o.id DESC LIMIT 12",
            (business["id"],),
        ).fetchall()
        if business
        else []
    )
    return render_template("ai/offers.html", business=business, segments=segments, saved_offers=saved_offers)


@ai_bp.route("/api/ai/offers", methods=["POST"])
@login_required
def generate_offers():
    db = get_db(current_app)
    user_id = g.current_user["id"]
    business = _get_user_business(db, user_id)
    if business is None:
        return jsonify({"error": "Save your business profile before generating offers."}), 400

    if not check_rate_limit(user_id):
        return jsonify({"error": "Rate limit reached. Please wait a minute and retry."}), 429

    data = _payload()
    seg_id = data.get("segment_id")
    segment = None
    if seg_id:
        try:
            segment = db.execute(
                "SELECT id, name, description FROM segments WHERE id = ? AND business_id = ?",
                (int(seg_id), business["id"]),
            ).fetchone()
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid customer segment selected."}), 400

    if segment is None:
        segments = db.execute(
            "SELECT id, name, description FROM segments WHERE business_id = ? ORDER BY id DESC",
            (business["id"],),
        ).fetchall()
    else:
        segments = [segment]

    seg_text = (
        "; ".join(f"{s['name']}: {s['description']}" for s in segments)
        if segments
        else business["target_audience"]
    )
    margin_note = clean_text(str(data.get("margin_note", "")), 160) or "Protect unit margin using combos"

    prompt = (
        f"Recommend 1 margin-safe offer per customer segment for {business['name']} ({business['business_type']}) "
        f"in {business['city']}. Segments: {seg_text}. Constraint: {margin_note}. "
        'Return JSON strictly as: {"offers": [{"segment_name": "...", "title": "...", "discount_text": "...", "promo_code": "...", "rationale": "..."}]}.'
    )
    cache_key = f"offers:{business['id']}:{seg_id or 'all'}:{margin_note.lower()}"

    try:
        result = generate_json(prompt, cache_key=cache_key)
    except AIServiceError as err:
        return jsonify({"error": str(err)}), err.status_code

    offers = (result.get("offers") or [])[:4]
    seg_lookup = {s["name"].lower(): s["id"] for s in segments}

    for off in offers:
        seg_name = str(off.get("segment_name", "")).strip()
        matched_seg_id = segment["id"] if segment else seg_lookup.get(seg_name.lower())
        db.execute(
            "INSERT INTO offers (business_id, segment_id, title, discount_text, promo_code, rationale) VALUES (?, ?, ?, ?, ?, ?)",
            (
                business["id"],
                matched_seg_id,
                clean_text(str(off.get("title", "Special Offer")), 120),
                clean_text(str(off.get("discount_text", "")), 80),
                clean_text(str(off.get("promo_code", "SAVE10")).upper(), 30),
                clean_text(str(off.get("rationale", "")), 260),
            ),
        )
    db.commit()

    return jsonify({"offers": offers})
