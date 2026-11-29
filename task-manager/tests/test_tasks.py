"""Task CRUD API tests: validation, ordering, ownership and authentication."""

import pytest

TASKS_URL = "/api/tasks"


def create_task(client, **overrides):
    """POST a task with sensible defaults and return the created body."""
    payload = {"title": "Write the report"}
    payload.update(overrides)
    response = client.post(TASKS_URL, json=payload)
    assert response.status_code == 201, response.get_json()
    return response.get_json()


@pytest.fixture
def author(client, make_user, login):
    """A registered and logged-in user, ready to create tasks."""
    make_user()
    login()
    return client


# --------------------------------------------------------------------- create


def test_create_defaults_to_pending(author):
    task = create_task(author, title="Only a title")

    assert task["status"] == "pending"
    assert task["description"] == ""
    assert task["title"] == "Only a title"
    assert task["id"]
    assert task["created_at"]


@pytest.mark.parametrize("title", ["", "   ", "x" * 201])
def test_create_rejects_missing_or_oversized_titles(author, title):
    response = author.post(TASKS_URL, json={"title": title})

    assert response.status_code == 400
    assert response.get_json()["error"]


def test_create_rejects_invalid_status(author):
    response = author.post(TASKS_URL, json={"title": "Task", "status": "archived"})

    assert response.status_code == 400
    assert response.get_json()["error"] == (
        "Status must be one of: pending, in_progress, done."
    )


def test_create_stores_description_and_status(author):
    task = create_task(author, title="Ship it", description="Friday", status="done")

    assert task["title"] == "Ship it"
    assert task["description"] == "Friday"
    assert task["status"] == "done"


# ----------------------------------------------------------------------- read


def test_list_returns_newest_first(author):
    first = create_task(author, title="First")
    second = create_task(author, title="Second")
    third = create_task(author, title="Third")

    response = author.get(TASKS_URL)

    assert response.status_code == 200
    tasks = response.get_json()
    assert [task["title"] for task in tasks] == ["Third", "Second", "First"]
    assert [task["id"] for task in tasks] == [third["id"], second["id"], first["id"]]


def test_list_only_returns_the_users_own_tasks(author, other_client, make_user):
    create_task(author, title="Ada's task")
    make_user(email="bob@example.com", name="Bob")
    other_client.post(
        "/api/auth/login", json={"email": "bob@example.com", "password": "secret123"}
    )

    response = other_client.get(TASKS_URL)

    assert response.status_code == 200
    assert response.get_json() == []


# --------------------------------------------------------------------- update


def test_update_changes_only_the_sent_fields(author):
    task = create_task(author, title="Original", description="Keep me")

    response = author.put(f"{TASKS_URL}/{task['id']}", json={"status": "done"})

    assert response.status_code == 200
    updated = response.get_json()
    assert updated["status"] == "done"
    assert updated["title"] == "Original"
    assert updated["description"] == "Keep me"


def test_update_rejects_invalid_status_and_leaves_the_task_alone(author):
    task = create_task(author, title="Original")

    response = author.put(f"{TASKS_URL}/{task['id']}", json={"status": "archived"})

    assert response.status_code == 400
    assert author.get(f"{TASKS_URL}/{task['id']}").get_json()["status"] == "pending"


def test_update_missing_task_returns_404(author):
    response = author.put(f"{TASKS_URL}/999999", json={"title": "Nope"})

    assert response.status_code == 404


# --------------------------------------------------------------------- delete


def test_delete_then_get_returns_404(author):
    task = create_task(author, title="Temporary")

    response = author.delete(f"{TASKS_URL}/{task['id']}")

    assert response.status_code == 200
    assert response.get_json() == {"message": "Task deleted."}
    assert author.get(f"{TASKS_URL}/{task['id']}").status_code == 404


def test_delete_missing_task_returns_404(author):
    assert author.delete(f"{TASKS_URL}/999999").status_code == 404


# ------------------------------------------------------------------- ownership


def test_another_user_gets_404_and_the_task_is_unchanged(
    author, other_client, make_user
):
    task = create_task(author, title="Ada's task", description="private")
    before = author.get(f"{TASKS_URL}/{task['id']}").get_json()

    make_user(email="bob@example.com", name="Bob")
    login_as_bob = other_client.post(
        "/api/auth/login", json={"email": "bob@example.com", "password": "secret123"}
    )
    assert login_as_bob.status_code == 200

    task_url = f"{TASKS_URL}/{task['id']}"
    assert other_client.get(task_url).status_code == 404
    assert (
        other_client.put(task_url, json={"title": "Hijacked"}).status_code == 404
    )
    assert other_client.delete(task_url).status_code == 404

    after = author.get(task_url)
    assert after.status_code == 200
    assert after.get_json() == before


# ---------------------------------------------------------------- authentication


@pytest.mark.parametrize(
    "method,url,payload",
    [
        ("get", TASKS_URL, None),
        ("post", TASKS_URL, {"title": "Task"}),
        ("get", f"{TASKS_URL}/1", None),
        ("put", f"{TASKS_URL}/1", {"title": "Task"}),
        ("delete", f"{TASKS_URL}/1", None),
    ],
)
def test_every_task_route_requires_a_session(client, method, url, payload):
    response = getattr(client, method)(url, json=payload) if payload else getattr(
        client, method
    )(url)

    assert response.status_code == 401
    assert response.is_json
    assert response.get_json()["error"] == "Authentication required."
