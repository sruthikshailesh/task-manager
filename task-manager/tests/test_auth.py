"""Authentication API tests: registration, login, session and logout."""

from db_helpers import get_user_by_email

REGISTER_URL = "/api/auth/register"
LOGIN_URL = "/api/auth/login"


def register(client, **overrides):
    """POST a registration payload, overriding just the fields a test cares about."""
    payload = {"name": "Ada", "email": "ada@example.com", "password": "secret123"}
    payload.update(overrides)
    return client.post(REGISTER_URL, json=payload)


def test_register_returns_201_and_stores_a_hash_not_the_password(client):
    response = register(client)

    assert response.status_code == 201
    body = response.get_json()
    assert body["name"] == "Ada"
    assert body["email"] == "ada@example.com"
    assert body["id"]
    assert "password" not in body
    assert "password_hash" not in body

    row = get_user_by_email("ada@example.com")
    assert row is not None
    assert row["password_hash"] != "secret123"
    assert "secret123" not in row["password_hash"]
    assert row["password_hash"].startswith("pbkdf2:sha256")


def test_duplicate_email_returns_409(client):
    assert register(client).status_code == 201

    response = register(client, name="Ada Again")

    assert response.status_code == 409
    assert response.get_json()["error"] == "That email is already registered."


def test_duplicate_email_with_different_case_returns_409(client):
    assert register(client, email="ada@example.com").status_code == 201

    response = register(client, email="ADA@Example.COM")

    assert response.status_code == 409
    assert response.get_json()["error"] == "That email is already registered."


def test_invalid_email_returns_400(client):
    response = register(client, email="not-an-email")

    assert response.status_code == 400
    assert response.get_json()["error"] == "Please enter a valid email address."


def test_short_password_returns_400(client):
    response = register(client, password="short")

    assert response.status_code == 400
    assert response.get_json()["error"] == "Password must be at least 6 characters."


def test_missing_fields_return_400(client):
    response = client.post(REGISTER_URL, json={"email": "ada@example.com"})

    assert response.status_code == 400
    assert response.get_json()["error"] == "Name, email and password are required."


def test_login_success_sets_the_session(client, make_user):
    user = make_user()

    response = client.post(
        LOGIN_URL, json={"email": "ada@example.com", "password": "secret123"}
    )

    assert response.status_code == 200
    assert response.get_json()["email"] == "ada@example.com"
    with client.session_transaction() as session:
        assert session["user_id"] == user["id"]


def test_wrong_password_and_unknown_email_return_the_same_401(client, make_user):
    make_user()

    wrong_password = client.post(
        LOGIN_URL, json={"email": "ada@example.com", "password": "wrong-password"}
    )
    unknown_email = client.post(
        LOGIN_URL, json={"email": "nobody@example.com", "password": "secret123"}
    )

    assert wrong_password.status_code == 401
    assert unknown_email.status_code == 401
    # Identical wording, so the response cannot be used to discover which
    # emails have accounts.
    assert wrong_password.get_json() == unknown_email.get_json()
    assert wrong_password.get_json()["error"] == "Invalid email or password."


def test_me_returns_401_when_logged_out(client):
    response = client.get("/api/auth/me")

    assert response.status_code == 401
    assert response.get_json()["error"] == "Authentication required."


def test_logout_clears_the_session(client, make_user, login):
    make_user()
    login()
    assert client.get("/api/auth/me").status_code == 200

    response = client.post("/api/auth/logout")

    assert response.status_code == 200
    assert response.get_json() == {"message": "Logged out."}
    with client.session_transaction() as session:
        assert "user_id" not in session
    assert client.get("/api/auth/me").status_code == 401
