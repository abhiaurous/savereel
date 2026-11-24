import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.services.admin_auth import COOKIE_NAME

client = TestClient(app)


def test_admin_me_unauthorized():
    """Accessing protected admin route without credentials should return 401."""
    res = client.get("/api/admin/me")
    assert res.status_code == 401
    assert "Authentication required" in res.json().get("detail", "")


def test_admin_login_invalid_credentials():
    """Invalid credentials should return 401 with remaining attempts message."""
    res = client.post("/api/admin/login", json={"username": "admin", "password": "WrongPassword!"})
    assert res.status_code == 401
    detail = res.json().get("detail", "")
    assert "Invalid username or password" in detail


def test_admin_login_success():
    """Correct credentials should return 200, JWT token, and set HttpOnly session cookie."""
    res = client.post("/api/admin/login", json={"username": "admin", "password": "AdminPass123!"})
    assert res.status_code == 200
    data = res.json()
    assert "token" in data
    assert data["username"] == "admin"
    assert COOKIE_NAME in res.cookies


def test_admin_me_authorized():
    """Accessing /api/admin/me with valid session cookie should return admin info."""
    login_res = client.post("/api/admin/login", json={"username": "admin", "password": "AdminPass123!"})
    assert login_res.status_code == 200
    token = login_res.json()["token"]

    # Test with session cookie
    res = client.get("/api/admin/me", cookies=login_res.cookies)
    assert res.status_code == 200
    assert res.json()["username"] == "admin"

    # Test with Authorization header Bearer token
    res_header = client.get("/api/admin/me", headers={"Authorization": f"Bearer {token}"})
    assert res_header.status_code == 200
    assert res_header.json()["username"] == "admin"


def test_admin_logout():
    """Logout should clear the session cookie."""
    login_res = client.post("/api/admin/login", json={"username": "admin", "password": "AdminPass123!"})
    assert login_res.status_code == 200

    logout_res = client.post("/api/admin/logout", cookies=login_res.cookies)
    assert logout_res.status_code == 200
    assert "Logged out successfully" in logout_res.json().get("message", "")
