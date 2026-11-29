"""Application configuration.

All values are read from environment variables so that secrets never live in
source control. python-dotenv loads them from a local .env file if one exists.

Values that would silently weaken the app (a missing signing key, no database
password in production) stop the process at import time rather than starting
with an insecure default.
"""

import os

from dotenv import load_dotenv

# Load variables from .env into the process environment (no-op if the file is absent).
load_dotenv()

# The value shipped in .env.example, which must never reach a real deployment.
PLACEHOLDER_SECRET_KEY = "replace_with_a_long_random_string"

TRUE_VALUES = ("1", "true", "yes", "on")


def env_flag(name, default=False):
    """Read a boolean environment variable ("true", "1", "yes", "on")."""
    value = os.getenv(name)
    if value is None or not value.strip():
        return default
    return value.strip().lower() in TRUE_VALUES


def env_int(name, default):
    """Read an integer environment variable, failing loudly on bad input."""
    value = os.getenv(name)
    if value is None or not value.strip():
        return default
    try:
        return int(value)
    except ValueError:
        raise RuntimeError(
            f"{name} must be a whole number, but it is set to {value!r}."
        ) from None


# Anything other than an explicit "production" is treated as development, so a
# local run never needs APP_ENV set. FLASK_ENV is read as a fallback because
# many hosts and older tutorials set that instead.
APP_ENV = (
    os.getenv("APP_ENV") or os.getenv("FLASK_ENV") or "development"
).strip().lower()
IS_PRODUCTION = APP_ENV == "production"


class Config:
    """Flask configuration object holding database, session and server settings."""

    APP_ENV = APP_ENV
    IS_PRODUCTION = IS_PRODUCTION

    DB_HOST = os.getenv("DB_HOST", "localhost")
    DB_PORT = env_int("DB_PORT", 3306)
    DB_USER = os.getenv("DB_USER", "root")
    DB_PASSWORD = os.getenv("DB_PASSWORD", "")
    DB_NAME = os.getenv("DB_NAME", "task_manager")

    # Managed MySQL providers usually require TLS; opt in with DB_SSL=true.
    DB_SSL = env_flag("DB_SSL")

    # Signs the session cookie. There is deliberately no fallback: a missing or
    # placeholder key would let anyone forge a session cookie.
    SECRET_KEY = os.getenv("SECRET_KEY", "").strip()

    # A secure cookie is only sent over HTTPS, so it is enabled in production
    # and left off locally where the dev server speaks plain HTTP.
    SESSION_COOKIE_SECURE = IS_PRODUCTION
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"

    # Debug is opt-in for local work and can never be turned on in production.
    DEBUG = env_flag("DEBUG") and not IS_PRODUCTION

    if not SECRET_KEY or SECRET_KEY == PLACEHOLDER_SECRET_KEY:
        raise RuntimeError(
            "SECRET_KEY is missing or still the placeholder value from "
            ".env.example, so the app will not start. Generate one with:\n"
            '  python -c "import secrets; print(secrets.token_hex(32))"\n'
            "Then set SECRET_KEY in .env for local development, or in the "
            "host's environment variables when deployed. Never commit the "
            "real key."
        )

    if IS_PRODUCTION and not DB_PASSWORD:
        raise RuntimeError(
            "APP_ENV is 'production' but DB_PASSWORD is empty, so the app "
            "will not start. Set DB_PASSWORD (and the other DB_* variables) "
            "in the host's environment variables."
        )
