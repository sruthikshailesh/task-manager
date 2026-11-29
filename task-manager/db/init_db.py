"""Create the Task Manager tables by running db/schema.sql.

Uses exactly the same DB_* environment variables as the app, so it works the
same locally and on a host:

    python db/init_db.py

Safe to run more than once: schema.sql only creates tables that do not exist.
"""

import os
import sys

import mysql.connector

# Allow running this file directly from the repository root.
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from config import Config  # noqa: E402  (import after sys.path is set up)
from db_helpers import get_db_connection  # noqa: E402

SCHEMA_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "schema.sql")

# The connection already points at Config.DB_NAME, and a hosted database is
# created by the provider, so these statements from schema.sql are skipped.
DATABASE_STATEMENTS = ("create database", "use ")


def load_statements(path):
    """Return the individual SQL statements in a .sql file, minus comments."""
    with open(path, encoding="utf-8") as handle:
        contents = handle.read()

    without_comments = "\n".join(
        line for line in contents.splitlines() if not line.strip().startswith("--")
    )
    return [
        statement.strip()
        for statement in without_comments.split(";")
        if statement.strip()
    ]


def is_database_statement(statement):
    """True for statements that only make sense with the mysql CLI."""
    return statement.lstrip().lower().startswith(DATABASE_STATEMENTS)


def main():
    """Apply schema.sql and return a process exit code."""
    statements = [
        statement
        for statement in load_statements(SCHEMA_PATH)
        if not is_database_statement(statement)
    ]

    try:
        connection = get_db_connection()
    except mysql.connector.Error as exc:
        print(
            f"Could not connect to MySQL at {Config.DB_HOST}:{Config.DB_PORT} "
            f"as {Config.DB_USER}: {exc}",
            file=sys.stderr,
        )
        return 1

    try:
        cursor = connection.cursor()
        for statement in statements:
            cursor.execute(statement)
        connection.commit()
    except mysql.connector.Error as exc:
        print(f"Could not apply {SCHEMA_PATH}: {exc}", file=sys.stderr)
        return 1
    finally:
        connection.close()

    print(
        f"Applied {len(statements)} statement(s) from db/schema.sql "
        f"to database '{Config.DB_NAME}'."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
