from concurrent.futures import TimeoutError as FuturesTimeout
import os
import re
import sqlite3
import pytest
from app import create_app
from services.seed import seed_demo_data
from services import ai as ai_service


def _extract_csrf(html: str) -> str:
    match = re.search(r'name="csrf_token"\s+value="([^"]+)"', html)
    assert match is not None, "CSRF token missing from form"
    return match.group(1)


def _register_and_login(test_client, email="shop@example.in", password="password123"):
    reg_page = test_client.get("/register")
    token = _extract_csrf(reg_page.get_data(as_text=True))
    res = test_client.post(
        "/register",
        data={"csrf_token": token, "email": email, "password": password},
        follow_redirects=True,
    )
    return res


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
        for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
    }
    conn.close()
    assert {"users", "businesses", "products", "segments", "campaigns", "captions", "offers"}.issubset(tables)


def test_auth_register_login_logout_and_csrf(client):
    test_client, _db_file = client

    # Unauthenticated access redirects to login
    anon = test_client.get("/profile")
    assert anon.status_code == 302

    # Missing CSRF token is rejected
    no_csrf = test_client.post("/register", data={"email": "cafe@example.in", "password": "password123"})
    assert no_csrf.status_code == 403

    # Register succeeds
    res = _register_and_login(test_client, email="cafe@example.in")
    assert res.status_code == 200
    assert "Business Profile" in res.get_data(as_text=True)

    # Logout
    logout_token = _extract_csrf(res.get_data(as_text=True))
    out = test_client.post("/logout", data={"csrf_token": logout_token}, follow_redirects=True)
    assert out.status_code == 200

    # Wrong password fails with 401
    login_token = _extract_csrf(test_client.get("/login").get_data(as_text=True))
    bad_login = test_client.post(
        "/login",
        data={"csrf_token": login_token, "email": "cafe@example.in", "password": "wrongpass"},
    )
    assert bad_login.status_code == 401

    # Valid login succeeds
    valid_token = _extract_csrf(bad_login.get_data(as_text=True))
    good_login = test_client.post(
        "/login",
        data={"csrf_token": valid_token, "email": "cafe@example.in", "password": "password123"},
        follow_redirects=True,
    )
    assert good_login.status_code == 200
    assert "Signed in successfully." in good_login.get_data(as_text=True)


def test_profile_validation_failures(client):
    test_client, db_file = client
    _register_and_login(test_client, email="val@example.in")

    prof_token = _extract_csrf(test_client.get("/profile").get_data(as_text=True))
    bad_prof = test_client.post(
        "/profile",
        data={
            "csrf_token": prof_token,
            "name": "   ",
            "business_type": "Café & Bakery",
            "city": "",
            "target_audience": "",
        },
    )
    assert bad_prof.status_code == 400
    assert "All business profile fields are required." in bad_prof.get_data(as_text=True)

    # Save valid profile, then attempt invalid negative product price
    valid_token = _extract_csrf(bad_prof.get_data(as_text=True))
    test_client.post(
        "/profile",
        data={
            "csrf_token": valid_token,
            "name": "Chai Corner",
            "business_type": "Café & Bakery",
            "city": "Jaipur",
            "target_audience": "Tourists and students",
        },
    )
    prod_token = _extract_csrf(test_client.get("/profile").get_data(as_text=True))
    bad_prod = test_client.post(
        "/products",
        data={
            "csrf_token": prod_token,
            "product_name": "Kullad Chai",
            "price_inr": "-50",
            "description": "Hot tea",
        },
        follow_redirects=True,
    )
    assert "valid non-negative price" in bad_prod.get_data(as_text=True)

    conn = sqlite3.connect(db_file)
    count = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
    conn.close()
    assert count == 0


def test_business_profile_and_product_creation(client):
    test_client, _db_file = client
    _register_and_login(test_client, email="bakery@example.in")

    prof_token = _extract_csrf(test_client.get("/profile").get_data(as_text=True))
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


def test_ai_service_mocked_gemini_cache_and_timeout(monkeypatch):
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


def test_ai_endpoints_with_mocked_gemini(client, monkeypatch):
    test_client, db_file = client
    _register_and_login(test_client, email="ai@example.in")

    prof_token = _extract_csrf(test_client.get("/profile").get_data(as_text=True))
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
    prod_token = _extract_csrf(test_client.get("/profile").get_data(as_text=True))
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

    csrf_token = _extract_csrf(test_client.get("/captions").get_data(as_text=True))
    cap_res = test_client.post(
        "/api/ai/captions",
        json={"product_id": product_id, "tone": "Warm & Friendly", "language": "Hindi"},
        headers={"X-CSRF-Token": csrf_token},
    )
    assert cap_res.status_code == 200
    assert cap_res.get_json()["captions"] == ["Garam chai time!"]

    camp_res = test_client.post(
        "/api/ai/campaigns",
        json={"goal": "Grow evening walk-ins"},
        headers={"X-CSRF-Token": csrf_token},
    )
    assert camp_res.status_code == 200
    assert camp_res.get_json()["campaign_title"] == "Pune Tea Week"

    seg_res = test_client.post(
        "/api/ai/segments",
        json={"focus": "Students"},
        headers={"X-CSRF-Token": csrf_token},
    )
    assert seg_res.status_code == 200
    assert len(seg_res.get_json()["segments"]) == 1

    off_res = test_client.post(
        "/api/ai/offers",
        json={"margin_note": "Protect combos"},
        headers={"X-CSRF-Token": csrf_token},
    )
    assert off_res.status_code == 200
    assert off_res.get_json()["offers"][0]["promo_code"] == "CHAI129"


def test_analytics_dashboard_route_and_improve(client, monkeypatch):
    test_client, db_file = client

    seed_app = create_app(
        {
            "TESTING": True,
            "SQLITE_DB_PATH": str(db_file),
            "SECRET_KEY": "test-secret-key",
        }
    )
    seed_demo_data(seed_app)

    login_token = _extract_csrf(test_client.get("/login").get_data(as_text=True))
    test_client.post(
        "/login",
        data={"csrf_token": login_token, "email": "demo@marketmate.in", "password": "demo12345"},
    )

    dash = test_client.get("/dashboard")
    html = dash.get_data(as_text=True)
    assert dash.status_code == 200
    assert 'id="segments-chart"' in html
    assert 'id="campaigns-chart"' in html
    assert "Text summary:" in html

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
    assert len(imp_res.get_json()["suggestions"]) == 3


def test_ai_rate_limiting(client, monkeypatch):
    test_client, _db_file = client
    _register_and_login(test_client, email="limit@example.in")

    prof_token = _extract_csrf(test_client.get("/profile").get_data(as_text=True))
    test_client.post(
        "/profile",
        data={
            "csrf_token": prof_token,
            "name": "Limit Cafe",
            "business_type": "Café & Bakery",
            "city": "Mumbai",
            "target_audience": "Commuters",
        },
    )

    monkeypatch.setattr(
        "routes.ai.generate_json",
        lambda _p, cache_key=None: {"campaign_title": "Test", "days": []},
    )
    csrf_token = _extract_csrf(test_client.get("/campaigns").get_data(as_text=True))

    # Default limit is 12 requests per window; 13th request returns 429
    for _ in range(12):
        ok = test_client.post(
            "/api/ai/campaigns",
            json={"goal": "Test rush"},
            headers={"X-CSRF-Token": csrf_token},
        )
        assert ok.status_code == 200

    blocked = test_client.post(
        "/api/ai/campaigns",
        json={"goal": "Over limit"},
        headers={"X-CSRF-Token": csrf_token},
    )
    assert blocked.status_code == 429
