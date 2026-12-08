import os
import re
import sqlite3
import pytest
from app import create_app


def _extract_csrf(html: str) -> str:
    match = re.search(r'name="csrf_token"\s+value="([^"]+)"', html)
    assert match is not None, "CSRF token missing from form"
    return match.group(1)


@pytest.fixture()
def client(tmp_path):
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
    assert {"users", "businesses", "products"}.issubset(tables)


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
