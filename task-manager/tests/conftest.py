"""Shared pytest setup: test configuration, a Flask client and a clean database.

The environment is configured *before* the app is imported, because config.py
reads it at import time. These values win over a local .env file, so the suite
can never be pointed at a development or production database.
"""

import importlib.util
import os
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

TEST_DB_NAME = "task_manager_test"

# Must happen before `import app`: config.py validates these on import.
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only"
os.environ["APP_ENV"] = "development"
os.environ["DB_NAME"] = TEST_DB_NAME
os.environ.setdefault("DB_HOST", "127.0.0.1")
os.environ.setdefault("DB_USER", "root")
os.environ.setdefault("DB_PORT", "3306")

import mysql.connector  # noqa: E402  (import after the environment is set)
import pytest  # noqa: E402

from app import app as flask_app  # noqa: E402
from config import Config  # noqa: E402
from db_helpers import get_db_connection  # noqa: E402


def _load_init_db_module():
    """Load db/init_db.py without putting db/ on sys.path."""
    spec = importlib.util.spec_from_file_location(
        "db_init_module", PROJECT_ROOT / "db" / "init_db.py"
    )
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _table_statements():
    """The CREATE TABLE statements from db/schema.sql, minus database setup."""
    init_db = _load_init_db_module()
    return [
        statement
        for statement in init_db.load_statements(init_db.SCHEMA_PATH)
        if not init_db.is_database_statement(statement)
    ]


@pytest.fixture(scope="session", autouse=True)
def test_database():
    """Create the test database and its tables once per run.

    Guarded by the ``_test`` suffix so a misconfigured DB_NAME can never be
    created or touched here.
    """
    if not Config.DB_NAME.endswith("_test"):
        raise RuntimeError(
            f"Refusing to run tests against database {Config.DB_NAME!r}: the "
            "name must end with '_test'."
        )

    connection = mysql.connector.connect(
        host=Config.DB_HOST,
        port=Config.DB_PORT,
        user=Config.DB_USER,
        password=Config.DB_PASSWORD,
        ssl_disabled=not Config.DB_SSL,
    )
    try:
        cursor = connection.cursor()
        cursor.execute(
            f"CREATE DATABASE IF NOT EXISTS `{Config.DB_NAME}` "
            "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
        )
        cursor.execute(f"USE `{Config.DB_NAME}`")
        for statement in _table_statements():
            cursor.execute(statement)
        connection.commit()
    finally:
        connection.close()


@pytest.fixture(autouse=True)
def clean_database(test_database):
    """Empty both tables before every test, so tests cannot see each other."""
    connection = get_db_connection()
    try:
        cursor = connection.cursor()
        cursor.execute("SET FOREIGN_KEY_CHECKS = 0")
        cursor.execute("TRUNCATE TABLE tasks")
        cursor.execute("TRUNCATE TABLE users")
        cursor.execute("SET FOREIGN_KEY_CHECKS = 1")
        connection.commit()
    finally:
        connection.close()
    yield


@pytest.fixture
def app():
    """The real application, in testing mode."""
    flask_app.config.update(TESTING=True)
    return flask_app


@pytest.fixture
def client(app):
    """A test client with its own session cookie jar."""
    return app.test_client()


@pytest.fixture
def other_client(app):
    """A second client, used as a different logged-in user."""
    return app.test_client()


@pytest.fixture
def make_user(client):
    """Register a user and return the response body."""

    def _make_user(email="ada@example.com", password="secret123", name="Ada"):
        response = client.post(
            "/api/auth/register",
            json={"name": name, "email": email, "password": password},
        )
        assert response.status_code == 201, response.get_json()
        return response.get_json()

    return _make_user


@pytest.fixture
def login(client):
    """Log the client in and return the login response."""

    def _login(email="ada@example.com", password="secret123"):
        response = client.post(
            "/api/auth/login", json={"email": email, "password": password}
        )
        assert response.status_code == 200, response.get_json()
        return response

    return _login
