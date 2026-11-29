"""Database helpers for the Task Manager app.

Every query here uses placeholders (``%s``) with values passed as a separate
argument list. Values are never formatted into the SQL string, which is what
keeps user input from being interpreted as SQL.

Task queries always filter with ``user_id = %s`` so one user can never read or
change another user's rows, even if a route forgets to check.
"""

import mysql.connector

from config import Config

# Columns returned for a task, in a stable order.
TASK_COLUMNS = "id, user_id, title, description, status, created_at, updated_at"


def get_db_connection():
    """Open a new MySQL connection using the settings from config.py."""
    return mysql.connector.connect(
        host=Config.DB_HOST,
        port=Config.DB_PORT,
        user=Config.DB_USER,
        password=Config.DB_PASSWORD,
        database=Config.DB_NAME,
        # The connector negotiates TLS unless it is explicitly disabled, so
        # DB_SSL=false is what turns encryption off for a plain local server.
        ssl_disabled=not Config.DB_SSL,
    )


# ---------------------------------------------------------------------------
# Users
# ---------------------------------------------------------------------------


def create_user(name, email, password_hash):
    """Insert a new user and return the new row's id."""
    connection = get_db_connection()
    try:
        cursor = connection.cursor()
        cursor.execute(
            "INSERT INTO users (name, email, password_hash) VALUES (%s, %s, %s)",
            (name, email, password_hash),
        )
        connection.commit()
        return cursor.lastrowid
    finally:
        connection.close()


def get_user_by_email(email):
    """Return the user row for an email (including password_hash) or None."""
    connection = get_db_connection()
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT id, name, email, password_hash FROM users WHERE email = %s",
            (email,),
        )
        return cursor.fetchone()
    finally:
        connection.close()


def get_user_by_id(user_id):
    """Return the user row for an id (without password_hash) or None."""
    connection = get_db_connection()
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT id, name, email FROM users WHERE id = %s",
            (user_id,),
        )
        return cursor.fetchone()
    finally:
        connection.close()


# ---------------------------------------------------------------------------
# Tasks
# ---------------------------------------------------------------------------


def create_task(user_id, title, description, status):
    """Insert a task for a user and return the created row."""
    connection = get_db_connection()
    try:
        cursor = connection.cursor()
        cursor.execute(
            "INSERT INTO tasks (user_id, title, description, status) "
            "VALUES (%s, %s, %s, %s)",
            (user_id, title, description, status),
        )
        connection.commit()
        task_id = cursor.lastrowid

        # Read the row back so the caller gets the DB-generated timestamps.
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT " + TASK_COLUMNS + " FROM tasks WHERE id = %s AND user_id = %s",
            (task_id, user_id),
        )
        return cursor.fetchone()
    finally:
        connection.close()


def get_tasks_for_user(user_id):
    """Return all of a user's tasks, newest first."""
    connection = get_db_connection()
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT " + TASK_COLUMNS + " FROM tasks WHERE user_id = %s "
            "ORDER BY created_at DESC, id DESC",
            (user_id,),
        )
        return cursor.fetchall()
    finally:
        connection.close()


def get_task_for_user(user_id, task_id):
    """Return one task owned by the user, or None."""
    connection = get_db_connection()
    try:
        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT " + TASK_COLUMNS + " FROM tasks WHERE id = %s AND user_id = %s",
            (task_id, user_id),
        )
        return cursor.fetchone()
    finally:
        connection.close()


def update_task(user_id, task_id, fields):
    """Update only the given fields of a task the user owns.

    ``fields`` may contain ``title``, ``description`` and/or ``status``. Returns
    the updated row, or None when the task does not exist for this user.
    """
    allowed_columns = ("title", "description", "status")
    updates = {key: value for key, value in fields.items() if key in allowed_columns}
    if not updates:
        return get_task_for_user(user_id, task_id)

    # Column names come from the fixed allowlist above, never from the request,
    # and every value is still passed as a bound parameter.
    set_clause = ", ".join(f"{column} = %s" for column in updates)
    parameters = list(updates.values()) + [task_id, user_id]

    connection = get_db_connection()
    try:
        cursor = connection.cursor()
        cursor.execute(
            f"UPDATE tasks SET {set_clause} WHERE id = %s AND user_id = %s",
            parameters,
        )
        connection.commit()

        cursor = connection.cursor(dictionary=True)
        cursor.execute(
            "SELECT " + TASK_COLUMNS + " FROM tasks WHERE id = %s AND user_id = %s",
            (task_id, user_id),
        )
        return cursor.fetchone()
    finally:
        connection.close()


def delete_task(user_id, task_id):
    """Delete a task owned by the user. Returns True if a row was removed."""
    connection = get_db_connection()
    try:
        cursor = connection.cursor()
        cursor.execute(
            "DELETE FROM tasks WHERE id = %s AND user_id = %s",
            (task_id, user_id),
        )
        connection.commit()
        return cursor.rowcount > 0
    finally:
        connection.close()
