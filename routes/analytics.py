import json
from flask import Blueprint, current_app, flash, g, jsonify, redirect, render_template, request, url_for
from routes.auth import login_required
from services.seed import seed_for_business
from services.ai import AIServiceError, check_rate_limit, generate_json
from services.db import get_db
from services.security import clean_text

analytics_bp = Blueprint("analytics", __name__)


def _get_business(db, user_id: int):
    return db.execute("SELECT * FROM businesses WHERE user_id = ?", (user_id,)).fetchone()


def _safe_int(val, default: int = 0) -> int:
    try:
        parsed = int(val)
        return max(0, parsed)
    except (TypeError, ValueError):
        return default


@analytics_bp.route("/dashboard", methods=["GET"])
@login_required
def dashboard():
    db = get_db(current_app)
    business = _get_business(db, g.current_user["id"])

    segments = []
    campaigns = []
    if business:
        segments = db.execute(
            "SELECT id, name, preferred_channel, audience_size FROM segments WHERE business_id = ? ORDER BY audience_size DESC",
            (business["id"],),
        ).fetchall()
        campaigns = db.execute(
            "SELECT id, title, goal, channel, reach, clicks, conversions FROM campaigns WHERE business_id = ? ORDER BY id DESC",
            (business["id"],),
        ).fetchall()

    total_reach = sum(c["reach"] for c in campaigns)
    total_clicks = sum(c["clicks"] for c in campaigns)
    total_conversions = sum(c["conversions"] for c in campaigns)
    ctr_pct = round((total_clicks / total_reach) * 100, 1) if total_reach > 0 else 0.0
    conv_pct = round((total_conversions / total_clicks) * 100, 1) if total_clicks > 0 else 0.0

    total_audience = sum(s["audience_size"] for s in segments)
    top_campaign = max(campaigns, key=lambda c: c["conversions"], default=None)

    segments_chart = {
        "labels": [s["name"] for s in segments],
        "values": [s["audience_size"] for s in segments],
    }
    campaigns_chart = {
        "labels": [c["title"] for c in campaigns],
        "reach": [c["reach"] for c in campaigns],
        "clicks": [c["clicks"] for c in campaigns],
        "conversions": [c["conversions"] for c in campaigns],
    }

    return render_template(
        "analytics/dashboard.html",
        business=business,
        segments=segments,
        campaigns=campaigns,
        totals={
            "reach": total_reach,
            "clicks": total_clicks,
            "conversions": total_conversions,
            "ctr_pct": ctr_pct,
            "conv_pct": conv_pct,
            "audience": total_audience,
        },
        top_campaign=top_campaign,
        segments_chart_json=json.dumps(segments_chart),
        campaigns_chart_json=json.dumps(campaigns_chart),
    )


@analytics_bp.route("/dashboard/seed", methods=["POST"])
@login_required
def load_sample_data():
    db = get_db(current_app)
    business = _get_business(db, g.current_user["id"])
    if business is None:
        flash("Save your business profile before loading sample metrics.", "error")
        return redirect(url_for("business.profile"))

    seed_for_business(db, business["id"])
    db.commit()
    flash("Sample segments and campaign metrics loaded.", "success")
    return redirect(url_for("analytics.dashboard"))


@analytics_bp.route("/campaigns/metrics", methods=["POST"])
@login_required
def add_campaign_metrics():
    db = get_db(current_app)
    business = _get_business(db, g.current_user["id"])
    if business is None:
        flash("Save your business profile first.", "error")
        return redirect(url_for("business.profile"))

    title = clean_text(request.form.get("title"), 120)
    channel = clean_text(request.form.get("channel"), 40) or "WhatsApp"
    goal = clean_text(request.form.get("goal"), 200) or "Grow local orders"
    reach = _safe_int(request.form.get("reach"))
    clicks = _safe_int(request.form.get("clicks"))
    conversions = _safe_int(request.form.get("conversions"))

    if not title:
        flash("Campaign title is required.", "error")
        return redirect(url_for("analytics.dashboard"))

    db.execute(
        "INSERT INTO campaigns (business_id, title, goal, channel, plan_json, reach, clicks, conversions) VALUES (?, ?, ?, ?, '[]', ?, ?, ?)",
        (business["id"], title, goal, channel, reach, clicks, conversions),
    )
    db.commit()
    flash("Campaign metrics saved.", "success")
    return redirect(url_for("analytics.dashboard"))


@analytics_bp.route("/api/ai/improve", methods=["POST"])
@login_required
def improve_campaign():
    db = get_db(current_app)
    user_id = g.current_user["id"]
    business = _get_business(db, user_id)
    if business is None:
        return jsonify({"error": "Save your business profile first."}), 400

    if not check_rate_limit(user_id):
        return jsonify({"error": "Rate limit reached. Please wait a minute and retry."}), 429

    data = request.get_json(silent=True) if request.is_json else request.form.to_dict()
    campaign_id = data.get("campaign_id")
    try:
        cid = int(campaign_id)
    except (TypeError, ValueError):
        return jsonify({"error": "Valid campaign_id is required."}), 400

    campaign = db.execute(
        "SELECT id, title, goal, channel, reach, clicks, conversions FROM campaigns WHERE id = ? AND business_id = ?",
        (cid, business["id"]),
    ).fetchone()
    if campaign is None:
        return jsonify({"error": "Campaign not found."}), 404

    ctr = round((campaign["clicks"] / campaign["reach"]) * 100, 1) if campaign["reach"] > 0 else 0.0
    conv_rate = round((campaign["conversions"] / campaign["clicks"]) * 100, 1) if campaign["clicks"] > 0 else 0.0

    prompt = (
        f"You are advising {business['name']} ({business['business_type']}) in {business['city']}. "
        f"Analyze these campaign results: Title '{campaign['title']}', Channel {campaign['channel']}, "
        f"Goal '{campaign['goal']}', Reach {campaign['reach']}, Clicks {campaign['clicks']} ({ctr}% CTR), "
        f"Conversions {campaign['conversions']} ({conv_rate}% click-to-conversion). "
        'Return JSON strictly as: {"suggestions": ["Action 1", "Action 2", "Action 3"]} with exactly 3 practical, concise improvements.'
    )
    cache_key = f"improve:{campaign['id']}:{campaign['reach']}:{campaign['clicks']}:{campaign['conversions']}"

    try:
        result = generate_json(prompt, cache_key=cache_key)
    except AIServiceError as err:
        return jsonify({"error": str(err)}), err.status_code

    suggestions = [str(s) for s in (result.get("suggestions") or [])[:3]]
    return jsonify({"campaign_title": campaign["title"], "suggestions": suggestions})
