"""Security tests: response headers, JSON API errors and fail-fast config."""

import os
import subprocess
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent

SECURITY_HEADERS = (
    "X-Content-Type-Options",
    "X-Frame-Options",
    "Referrer-Policy",
    "Content-Security-Policy",
)


def assert_security_headers(response):
    assert response.headers["X-Content-Type-Options"] == "nosniff"
    assert response.headers["X-Frame-Options"] == "DENY"
    assert response.headers["Referrer-Policy"] == "same-origin"
    assert response.headers["Content-Security-Policy"] == "default-src 'self'; style-src 'self'"


def test_security_headers_on_an_html_page(client):
    response = client.get("/login")

    assert response.status_code == 200
    assert_security_headers(response)


def test_security_headers_on_a_json_response(client):
    response = client.get("/api/auth/me")

    assert response.status_code == 401
    assert response.is_json
    assert_security_headers(response)
    for header in SECURITY_HEADERS:
        assert response.headers[header]


def test_unknown_api_path_returns_json_404(client):
    response = client.get("/api/does-not-exist")

    assert response.status_code == 404
    assert response.is_json
    assert response.get_json() == {"error": "Not found."}


def test_wrong_method_on_login_returns_json_405(client):
    response = client.get("/api/auth/login")

    assert response.status_code == 405
    assert response.is_json
    assert response.get_json() == {"error": "Method not allowed."}


def test_missing_secret_key_raises_runtime_error(tmp_path):
    """config.py must refuse to import without a usable signing key.

    Run in a subprocess so this import (and its failure) cannot leak into the
    already-configured test process.
    """
    env = os.environ.copy()
    # An empty value also wins over any local .env file, which dotenv will not
    # override, so the key really is missing for this subprocess.
    env["SECRET_KEY"] = ""
    env.pop("APP_ENV", None)
    env["PYTHONPATH"] = os.pathsep.join(
        filter(None, [str(PROJECT_ROOT), env.get("PYTHONPATH", "")])
    )

    result = subprocess.run(
        [sys.executable, "-c", "import config"],
        cwd=str(tmp_path),  # no .env in sight
        env=env,
        capture_output=True,
        text=True,
        timeout=60,
    )

    assert result.returncode != 0
    assert "RuntimeError" in result.stderr
    assert "SECRET_KEY is missing" in result.stderr
