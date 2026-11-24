from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "ytdlp_version" in data
    assert isinstance(data["ytdlp_version"], str)


def test_info_ssrf_blocked():
    response = client.post("/api/info", json={"url": "http://127.0.0.1:8000/internal"})
    assert response.status_code == 400
    assert "private" in response.json()["detail"].lower() or "blocked" in response.json()["detail"].lower()


def test_info_invalid_scheme():
    response = client.post("/api/info", json={"url": "ftp://files.example.com/movie.mp4"})
    assert response.status_code == 400
    assert "scheme" in response.json()["detail"].lower()


def test_download_ssrf_blocked():
    response = client.get("/api/download", params={"url": "http://169.254.169.254/latest/meta-data/"})
    assert response.status_code == 400
    assert "private" in response.json()["detail"].lower() or "blocked" in response.json()["detail"].lower()
