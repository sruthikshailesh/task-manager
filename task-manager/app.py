"""Flask entry point for the Task Manager application.

Phases 1-4 build the app: setup, session authentication, the task CRUD API and
the task dashboard. Phase 5 adds hardening only - security headers, JSON errors
for the API and configuration that refuses to start insecurely.

Importing this module creates the app and nothing else, so a WSGI server can
load ``app:app`` with ``gunicorn app:app``.
"""

import re

import mysql.connector
from flask import (
    Flask,
    jsonify,
    redirect,
    render_template,
    request,
    session,
    url_for,
)
from werkzeug.security import check_password_hash, generate_password_hash

from auth import login_required
from config import Config
from db_helpers import (
    create_user,
    get_db_connection,
    get_user_by_email,
    get_user_by_id,
)
from tasks import tasks_bp

# Deliberately permissive: something@something.tld with no spaces.
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

# No inline styles or scripts are used - the pages load style.css and their
# script files from /static - so the policy needs no 'unsafe-inline'.
CONTENT_SECURITY_POLICY = "default-src 'self'; style-src 'self'"


def is_api_path(path):
    """True for the JSON API, which must never answer with an HTML page."""
    return path.startswith("/api/")


def create_app():
    """Build the Flask app, load configuration and register the blueprint."""
    app = Flask(__name__)
    app.config.from_object(Config)

    # All task CRUD lives in its own blueprint under /api/tasks.
    app.register_blueprint(tasks_bp)

    @app.after_request
    def add_security_headers(response):
        """Send the same baseline headers with every response, HTML or JSON."""
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "same-origin"
        response.headers["Content-Security-Policy"] = CONTENT_SECURITY_POLICY
        return response

    @app.errorhandler(404)
    def not_found(error):
        """JSON for unknown API paths, the usual HTML page everywhere else."""
        if is_api_path(request.path):
            return jsonify(error="Not found."), 404
        return error

    @app.errorhandler(405)
    def method_not_allowed(error):
        """JSON for a wrong method on an API route, HTML page elsewhere."""
        if is_api_path(request.path):
            return jsonify(error="Method not allowed."), 405
        return error

    @app.errorhandler(500)
    def internal_server_error(error):
        """Log the exception; tell API clients something generic."""
        app.logger.error(
            "Unhandled error on %s %s",
            request.method,
            request.path,
            exc_info=error.original_exception,
        )
        if is_api_path(request.path):
            return jsonify(error="Internal server error."), 500
        return error

    return app


app = create_app()


# ---------------------------------------------------------------------------
# Pages
# ---------------------------------------------------------------------------


@app.route("/")
def index():
    """Dashboard; requires a logged-in session."""
    user_id = session.get("user_id")
    if user_id is None:
        return redirect(url_for("login_page"))

    user = get_user_by_id(user_id)
    if user is None:
        # The user row vanished (e.g. database reset) - drop the stale session.
        session.clear()
        return redirect(url_for("login_page"))

    return render_template("dashboard.html", user=user)


@app.route("/login")
def login_page():
    """Show the login form."""
    return render_template("login.html")


@app.route("/register")
def register_page():
    """Show the registration form."""
    return render_template("register.html")


@app.route("/health")
def health():
    """Report whether the database can actually be reached."""
    try:
        connection = get_db_connection()
        connection.close()
    except mysql.connector.Error as exc:
        return jsonify(status="error", database="unreachable", detail=str(exc)), 503

    return jsonify(status="ok", database="connected")


# ---------------------------------------------------------------------------
# Auth API
# ---------------------------------------------------------------------------


@app.post("/api/auth/register")
def register():
    """Create a user from JSON {name, email, password}."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="Expected a JSON object."), 400

    name = str(data.get("name") or "").strip()
    email = str(data.get("email") or "").strip().lower()
    password = str(data.get("password") or "")

    if not name or not email or not password:
        return jsonify(error="Name, email and password are required."), 400
    if not EMAIL_PATTERN.match(email):
        return jsonify(error="Please enter a valid email address."), 400
    if len(password) < 6:
        return jsonify(error="Password must be at least 6 characters."), 400

    try:
        if get_user_by_email(email) is not None:
            return jsonify(error="That email is already registered."), 409

        # pbkdf2 is spelled out because werkzeug's default (scrypt) needs
        # OpenSSL scrypt support, which some Python builds lack.
        password_hash = generate_password_hash(password, method="pbkdf2:sha256")
        user_id = create_user(name, email, password_hash)
    except mysql.connector.Error as exc:
        # Includes the unique-index race where two requests register at once.
        if exc.errno == 1062:
            return jsonify(error="That email is already registered."), 409
        return jsonify(error="Database error."), 503

    return jsonify(id=user_id, name=name, email=email), 201


@app.post("/api/auth/login")
def login():
    """Check credentials from JSON {email, password} and start a session."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(error="Expected a JSON object."), 400

    email = str(data.get("email") or "").strip().lower()
    password = str(data.get("password") or "")

    if not email or not password:
        return jsonify(error="Email and password are required."), 400

    try:
        user = get_user_by_email(email)
    except mysql.connector.Error:
        return jsonify(error="Database error."), 503

    if user is None or not check_password_hash(user["password_hash"], password):
        return jsonify(error="Invalid email or password."), 401

    session.clear()
    session["user_id"] = user["id"]

    return jsonify(id=user["id"], name=user["name"], email=user["email"])


@app.post("/api/auth/logout")
def logout():
    """Destroy the session."""
    session.clear()
    return jsonify(message="Logged out.")


@app.get("/api/auth/me")
@login_required
def me():
    """Return the logged-in user's public fields."""
    user = get_user_by_id(session["user_id"])
    if user is None:
        session.clear()
        return jsonify(error="Authentication required."), 401

    return jsonify(id=user["id"], name=user["name"], email=user["email"])


if __name__ == "__main__":
    # Local development server only. Deployed hosts run gunicorn instead:
    #     gunicorn app:app
    app.run(host="127.0.0.1", port=5000, debug=app.config["DEBUG"])
