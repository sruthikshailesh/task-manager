"""Session-based authentication helpers."""

from functools import wraps

from flask import jsonify, session


def login_required(view):
    """Reject the request with a 401 JSON response when nobody is logged in.

    Used by API routes that need a session. The wrapped view can then rely on
    ``session["user_id"]`` being present.
    """

    @wraps(view)
    def wrapped_view(*args, **kwargs):
        if "user_id" not in session:
            return jsonify(error="Authentication required."), 401
        return view(*args, **kwargs)

    return wrapped_view
