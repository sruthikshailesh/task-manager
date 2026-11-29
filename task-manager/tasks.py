"""Task CRUD API.

Mounted at /api/tasks by app.py. Every route requires a session and passes
``session["user_id"]`` into the database helpers, which filter on it, so a user
can only ever see or change their own tasks.
"""

import mysql.connector
from flask import Blueprint, jsonify, request, session

from auth import login_required
from db_helpers import (
    create_task,
    delete_task,
    get_task_for_user,
    get_tasks_for_user,
    update_task,
)

tasks_bp = Blueprint("tasks", __name__, url_prefix="/api/tasks")

ALLOWED_STATUSES = ("pending", "in_progress", "done")
DEFAULT_STATUS = "pending"
TITLE_MAX_LENGTH = 200


def serialize_task(row):
    """Convert a task row into JSON-safe fields."""
    return {
        "id": row["id"],
        "title": row["title"],
        "description": row["description"] or "",
        "status": row["status"],
        "created_at": row["created_at"].isoformat(sep=" ") if row["created_at"] else None,
        "updated_at": row["updated_at"].isoformat(sep=" ") if row["updated_at"] else None,
    }


def json_body():
    """Return the request's JSON object, or None when the body is not one."""
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else None


def validate_title(value):
    """Return (clean_title, error_message)."""
    title = str(value or "").strip()
    if not title:
        return None, "Title is required."
    if len(title) > TITLE_MAX_LENGTH:
        return None, f"Title must be at most {TITLE_MAX_LENGTH} characters."
    return title, None


def validate_status(value):
    """Return (status, error_message)."""
    status = str(value or "").strip()
    if status not in ALLOWED_STATUSES:
        return None, "Status must be one of: pending, in_progress, done."
    return status, None


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------


@tasks_bp.get("")
@login_required
def list_tasks():
    """Return the current user's tasks, newest first."""
    try:
        rows = get_tasks_for_user(session["user_id"])
    except mysql.connector.Error:
        return jsonify(error="Database error."), 503

    return jsonify([serialize_task(row) for row in rows])


@tasks_bp.post("")
@login_required
def create_task_route():
    """Create a task from JSON {title, description?, status?}."""
    data = json_body()
    if data is None:
        return jsonify(error="Expected a JSON object."), 400

    title, error = validate_title(data.get("title"))
    if error:
        return jsonify(error=error), 400

    raw_status = data.get("status")
    if raw_status is None:
        status = DEFAULT_STATUS
    else:
        status, error = validate_status(raw_status)
        if error:
            return jsonify(error=error), 400

    description = data.get("description") or ""

    try:
        row = create_task(session["user_id"], title, description, status)
    except mysql.connector.Error:
        return jsonify(error="Database error."), 503

    return jsonify(serialize_task(row)), 201


@tasks_bp.get("/<int:task_id>")
@login_required
def get_task_route(task_id):
    """Return one task, or 404 if it is missing or owned by someone else."""
    try:
        row = get_task_for_user(session["user_id"], task_id)
    except mysql.connector.Error:
        return jsonify(error="Database error."), 503

    if row is None:
        return jsonify(error="Task not found."), 404

    return jsonify(serialize_task(row))


@tasks_bp.put("/<int:task_id>")
@login_required
def update_task_route(task_id):
    """Update title, description and/or status; only sent fields change."""
    data = json_body()
    if data is None:
        return jsonify(error="Expected a JSON object."), 400

    fields = {}

    if "title" in data:
        title, error = validate_title(data.get("title"))
        if error:
            return jsonify(error=error), 400
        fields["title"] = title

    if "description" in data:
        description = data.get("description")
        fields["description"] = "" if description is None else str(description)

    if "status" in data:
        status, error = validate_status(data.get("status"))
        if error:
            return jsonify(error=error), 400
        fields["status"] = status

    if not fields:
        return jsonify(error="No updatable fields were sent."), 400

    try:
        row = update_task(session["user_id"], task_id, fields)
    except mysql.connector.Error:
        return jsonify(error="Database error."), 503

    if row is None:
        return jsonify(error="Task not found."), 404

    return jsonify(serialize_task(row))


@tasks_bp.delete("/<int:task_id>")
@login_required
def delete_task_route(task_id):
    """Delete a task the current user owns."""
    try:
        deleted = delete_task(session["user_id"], task_id)
    except mysql.connector.Error:
        return jsonify(error="Database error."), 503

    if not deleted:
        return jsonify(error="Task not found."), 404

    return jsonify(message="Task deleted.")
