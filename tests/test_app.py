from concurrent.futures import TimeoutError as FuturesTimeout
import os
import re
import sqlite3
import pytest
from app import create_app
from services import ai as ai_service


def _extract_csrf(html: str) -> str:
    match = re.search(r'name="csrf_token"\s+value="([^"]+)"', html)
    assert match is not None, "CSRF token missing from form"
    return match.group(1)


@pytest.fixture()
def client(tmp_path):
    ai_service.clear_ai_state()
    db_file = tmp_path / "instance" / "marketmate.db"
    app = create_app(
        {
            "TESTING": True,
            "SQLITE_DB_PATH": str(db_file),
            "SECRET_KEY": "test-secret-key",
        }
    )
    with app.test_client() as test_client:
        yield test_client, db_file


def test_sqlite_instance_dir_and_tables_created(client):
    _test_client, db_file = client
    assert os.path.exists(db_file)
    conn = sqlite3.connect(db_file)
    tables = {
        row[0]
        for row in conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table'"
        ).fetchall()
    }
    conn.close()
    assert {"users", "businesses", "products", "segments", "campaigns", "captions", "offers"}.issubset(tables)


def test_register_login_and_csrf_protection(client):
    test_client, _db_file = client

    # Reject POST without CSRF token
    no_csrf = test_client.post(
        "/register",
        data={"email": "cafe@example.in", "password": "password123"},
    )
    assert no_csrf.status_code == 403

    # Register with valid CSRF token
    page = test_client.get("/register")
    token = _extract_csrf(page.get_data(as_text=True))
    res = test_client.post(
        "/register",
        data={
            "csrf_token": token,
            "email": "cafe@example.in",
            "password": "password123",
        },
        follow_redirects=True,
    )
    assert res.status_code == 200
    assert "Business Profile" in res.get_data(as_text=True)

    # Logout and log back in
    page_after = res.get_data(as_text=True)
    logout_token = _extract_csrf(page_after)
    out = test_client.post("/logout", data={"csrf_token": logout_token}, follow_redirects=True)
    assert out.status_code == 200

    login_page = test_client.get("/login")
    login_token = _extract_csrf(login_page.get_data(as_text=True))
    login_res = test_client.post(
        "/login",
        data={
            "csrf_token": login_token,
            "email": "cafe@example.in",
            "password": "password123",
        },
        follow_redirects=True,
    )
    assert login_res.status_code == 200
    assert "Signed in successfully." in login_res.get_data(as_text=True)


def test_business_profile_and_products_flow(client):
    test_client, _db_file = client

    reg_page = test_client.get("/register")
    token = _extract_csrf(reg_page.get_data(as_text=True))
    test_client.post(
        "/register",
        data={
            "csrf_token": token,
            "email": "bakery@example.in",
            "password": "password123",
        },
    )

    prof_page = test_client.get("/profile")
    prof_token = _extract_csrf(prof_page.get_data(as_text=True))
    prof_res = test_client.post(
        "/profile",
        data={
            "csrf_token": prof_token,
            "name": "Chai & Crust",
            "business_type": "Café & Bakery",
            "city": "Bengaluru",
            "target_audience": "Morning regulars and college students",
        },
        follow_redirects=True,
    )
    assert prof_res.status_code == 200
    assert "Chai &amp; Crust" in prof_res.get_data(as_text=True)

    prod_token = _extract_csrf(prof_res.get_data(as_text=True))
    prod_res = test_client.post(
        "/products",
        data={
            "csrf_token": prod_token,
            "product_name": "Masala Chai & Bun Maska",
            "price_inr": "149",
            "description": "4 PM evening combo",
        },
        follow_redirects=True,
    )
    body = prod_res.get_data(as_text=True)
    assert prod_res.status_code == 200
    assert "Masala Chai &amp; Bun Maska" in body
    assert "₹149" in body


def test_ai_json_fence_stripping_caching_and_timeout(monkeypatch):
    ai_service.clear_ai_state()
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    calls = {"count": 0}

    def fake_call(_prompt: str, _key: str) -> str:
        calls["count"] += 1
        return '```json\n{"captions": ["Fresh chai!"], "hashtags": ["#Chai"]}\n```'

    monkeypatch.setattr(ai_service, "_call_model", fake_call)
    first = ai_service.generate_json("hello", cache_key="k1")
    second = ai_service.generate_json("hello", cache_key="k1")
    assert first == {"captions": ["Fresh chai!"], "hashtags": ["#Chai"]}
    assert second == first
    assert calls["count"] == 1

    class TimeoutFuture:
        def result(self, timeout=None):
            raise FuturesTimeout()

        def cancel(self):
            return True

    monkeypatch.setattr(ai_service._EXECUTOR, "submit", lambda *_a, **_kw: TimeoutFuture())
    with pytest.raises(ai_service.AIServiceError) as exc:
        ai_service.generate_json("timeout test")
    assert exc.value.status_code == 504


def test_ai_routes_and_rate_limit(client, monkeypatch):
    test_client, db_file = client

    reg_page = test_client.get("/register")
    reg_token = _extract_csrf(reg_page.get_data(as_text=True))
    test_client.post(
        "/register",
        data={"csrf_token": reg_token, "email": "shop@example.in", "password": "password123"},
    )

    prof_page = test_client.get("/profile")
    prof_token = _extract_csrf(prof_page.get_data(as_text=True))
    test_client.post(
        "/profile",
        data={
            "csrf_token": prof_token,
            "name": "Desi Bakes",
            "business_type": "Café & Bakery",
            "city": "Pune",
            "target_audience": "Students and families",
        },
    )
    prod_page = test_client.get("/profile")
    prod_token = _extract_csrf(prod_page.get_data(as_text=True))
    test_client.post(
        "/products",
        data={
            "csrf_token": prod_token,
            "product_name": "Kesar Chai",
            "price_inr": "80",
            "description": "Hot saffron tea",
        },
    )

    conn = sqlite3.connect(db_file)
    product_id = conn.execute("SELECT id FROM products LIMIT 1").fetchone()[0]
    conn.close()

    def fake_generate_json(prompt: str, cache_key=None, timeout_sec=20.0):
        if "social captions" in prompt:
            return {"captions": ["Garam chai time!"], "hashtags": ["#PuneChai"]}
        if "7-day" in prompt:
            return {"campaign_title": "Pune Tea Week", "days": [{"day": "Day 1", "channel": "WhatsApp", "action": "Send menu"}]}
        if "customer segments" in prompt:
            return {"segments": [{"name": "College Crowd", "description": "Evening chai lovers", "preferred_channel": "Instagram"}]}
        return {"offers": [{"segment_name": "College Crowd", "title": "Chai Duo", "discount_text": "₹129", "promo_code": "CHAI129", "rationale": "High margin"}]}

    monkeypatch.setattr("routes.ai.generate_json", fake_generate_json)

    for path in ("/captions", "/campaigns", "/segments", "/offers"):
        page = test_client.get(path)
        assert page.status_code == 200
        assert 'aria-live="polite"' in page.get_data(as_text=True)

    cap_token = _extract_csrf(test_client.get("/captions").get_data(as_text=True))
    cap_res = test_client.post(
        "/api/ai/captions",
        json={"product_id": product_id, "tone": "Warm & Friendly", "language": "Hindi"},
        headers={"X-CSRF-Token": cap_token},
    )
    assert cap_res.status_code == 200
    assert cap_res.get_json()["captions"] == ["Garam chai time!"]

    camp_res = test_client.post(
        "/api/ai/campaigns",
        json={"goal": "Grow evening walk-ins"},
        headers={"X-CSRF-Token": cap_token},
    )
    assert camp_res.status_code == 200
    assert camp_res.get_json()["campaign_title"] == "Pune Tea Week"

    seg_res = test_client.post(
        "/api/ai/segments",
        json={"focus": "Students"},
        headers={"X-CSRF-Token": cap_token},
    )
    assert seg_res.status_code == 200
    assert len(seg_res.get_json()["segments"]) == 1

    off_res = test_client.post(
        "/api/ai/offers",
        json={"margin_note": "Protect combos"},
        headers={"X-CSRF-Token": cap_token},
    )
    assert off_res.status_code == 200
    assert off_res.get_json()["offers"][0]["promo_code"] == "CHAI129"

    monkeypatch.setattr("routes.ai.check_rate_limit", lambda _uid: False)
    limited = test_client.post(
        "/api/ai/campaigns",
        json={"goal": "Another plan"},
        headers={"X-CSRF-Token": cap_token},
    )
    assert limited.status_code == 429


def test_dashboard_seed_and_improve_endpoint(client, monkeypatch):
    test_client, db_file = client
    from seed import seed_demo_data

    # Run seed script against test database
    seed_app = create_app(
        {
            "TESTING": True,
            "SQLITE_DB_PATH": str(db_file),
            "SECRET_KEY": "test-secret-key",
        }
    )
    seed_demo_data(seed_app)

    login_page = test_client.get("/login")
    login_token = _extract_csrf(login_page.get_data(as_text=True))
    res = test_client.post(
        "/login",
        data={"csrf_token": login_token, "email": "demo@marketmate.in", "password": "demo12345"},
        follow_redirects=True,
    )
    assert res.status_code == 200

    dash = test_client.get("/dashboard")
    html = dash.get_data(as_text=True)
    assert dash.status_code == 200
    assert 'id="segments-chart"' in html
    assert 'id="campaigns-chart"' in html
    assert "Text summary:" in html
    assert "Improve" in html

    conn = sqlite3.connect(db_file)
    campaign_id = conn.execute("SELECT id FROM campaigns LIMIT 1").fetchone()[0]
    conn.close()

    monkeypatch.setattr(
        "routes.analytics.generate_json",
        lambda _p, cache_key=None: {
            "suggestions": [
                "Send WhatsApp broadcast 30 mins earlier",
                "Add ₹299 buddy combo option",
                "Highlight limited evening batch",
            ]
        },
    )

    dash_token = _extract_csrf(html)
    imp_res = test_client.post(
        "/api/ai/improve",
        json={"campaign_id": campaign_id},
        headers={"X-CSRF-Token": dash_token},
    )
    assert imp_res.status_code == 200
    body = imp_res.get_json()
    assert len(body["suggestions"]) == 3
