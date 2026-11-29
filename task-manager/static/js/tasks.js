/* Dashboard behaviour: load, create, filter, edit, change status and delete tasks.
 *
 * All user-supplied text goes into the page with textContent / createElement,
 * never innerHTML, so a task title like <img onerror=...> is shown as text.
 */

(function () {
  "use strict";

  const STATUS_LABELS = {
    pending: "Pending",
    in_progress: "In Progress",
    done: "Done",
  };
  const STATUS_ORDER = ["pending", "in_progress", "done"];
  const EMPTY_TEXT = "No tasks yet. Add one above.";
  const FILTER_EMPTY_TEXT = "No tasks match this filter.";
  const NETWORK_ERROR = "Could not reach the server. Please try again.";

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    // Every hook below lives in templates/dashboard.html; bail out quietly if
    // that markup changes rather than fail on a null element later.
    const listEl = document.querySelector("[data-task-list]");
    const form = document.querySelector("[data-task-form]");
    const formErrorEl = form && form.querySelector("[data-form-error]");
    const emptyEl = document.querySelector("[data-empty]");
    const errorEl = document.querySelector("[data-error]");
    const filterBar = document.querySelector("[data-filters]");
    if (!listEl || !formErrorEl || !emptyEl || !errorEl || !filterBar) return;

    const titleInput = form.querySelector('[name="title"]');
    const descriptionInput = form.querySelector('[name="description"]');
    const formStatusSelect = form.querySelector('[name="status"]');
    const submitButton = form.querySelector('button[type="submit"]');

    // Filtering is done in the browser: `filter` only toggles visibility.
    const state = { tasks: [], filter: "all" };

    // ---------------------------------------------------------------- utils

    function element(tag, className, text) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined && text !== null) node.textContent = text;
      return node;
    }

    /** Show a message in an element, or hide the element when text is empty. */
    function setMessage(node, text) {
      node.textContent = text || "";
      node.hidden = !text;
    }

    function showError(text) {
      setMessage(errorEl, text);
    }

    /** "2026-11-27 09:15:00" -> "Nov 27, 2026, 09:15". */
    function formatDate(value) {
      if (!value) return "";
      // Parsed by hand because "YYYY-MM-DD HH:MM:SS" is not valid for Date#parse.
      const parts = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(String(value));
      if (!parts) return String(value);
      const date = new Date(
        Number(parts[1]),
        Number(parts[2]) - 1,
        Number(parts[3]),
        Number(parts[4]),
        Number(parts[5])
      );
      return date.toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    }

    function badgeKey(status) {
      return String(status).replace(/_/g, "-");
    }

    /**
     * Send a request and normalise the result to {ok, status, body}.
     * HTTP errors resolve instead of throwing; only network failures throw.
     * A 401 means the session expired: the browser is sent to the login page
     * and null is returned, which every caller treats as "stop here".
     */
    async function requestJson(url, options) {
      const requestOptions = Object.assign({ method: "GET" }, options || {});
      if (requestOptions.body !== undefined) {
        requestOptions.headers = Object.assign(
          { "Content-Type": "application/json" },
          requestOptions.headers || {}
        );
      }

      const response = await fetch(url, requestOptions);

      if (response.status === 401) {
        window.location.href = "/login";
        return null;
      }

      let body = {};
      try {
        body = (await response.json()) || {};
      } catch (error) {
        body = {};
      }

      return { ok: response.ok, status: response.status, body: body };
    }

    function taskUrl(id) {
      return "/api/tasks/" + encodeURIComponent(id);
    }

    // ----------------------------------------------------------- card parts

    function createStatusSelect(current, onChange) {
      const select = element("select", "status-select");
      STATUS_ORDER.forEach(function (status) {
        const option = element("option", "", STATUS_LABELS[status]);
        option.value = status;
        select.appendChild(option);
      });
      select.value = current;
      if (onChange) {
        select.addEventListener("change", function () {
          onChange(select.value);
        });
      }
      return select;
    }

    function applyTaskToCard(entry) {
      const task = entry.data;
      entry.el.dataset.status = task.status;
      entry.titleEl.textContent = task.title;
      entry.descEl.textContent = task.description || "";
      entry.descEl.hidden = !task.description;
      entry.dateEl.textContent = "Created " + formatDate(task.created_at);
      entry.badge.className = "badge badge-" + badgeKey(task.status);
      entry.badge.textContent = STATUS_LABELS[task.status] || task.status;
      entry.statusSelect.value = task.status;
    }

    // ----------------------------------------------------------- edit form

    function createEditForm(entry) {
      const editForm = element("form", "task-edit");
      editForm.hidden = true;

      const titleId = "edit-title-" + entry.data.id;
      const descId = "edit-description-" + entry.data.id;
      const statusId = "edit-status-" + entry.data.id;

      const titleField = element("div", "field");
      const titleLabel = element("label", "", "Title");
      titleLabel.setAttribute("for", titleId);
      const titleInput = element("input");
      titleInput.type = "text";
      titleInput.id = titleId;
      titleInput.maxLength = 200;
      titleInput.required = true;
      titleField.appendChild(titleLabel);
      titleField.appendChild(titleInput);

      const descField = element("div", "field");
      const descLabel = element("label", "", "Description");
      descLabel.setAttribute("for", descId);
      const descInput = element("textarea");
      descInput.id = descId;
      descInput.rows = 2;
      descField.appendChild(descLabel);
      descField.appendChild(descInput);

      const statusField = element("div", "field");
      const statusLabel = element("label", "", "Status");
      statusLabel.setAttribute("for", statusId);
      // Read on submit, so this select needs no change handler.
      const statusSelect = createStatusSelect(entry.data.status);
      statusSelect.id = statusId;
      statusField.appendChild(statusLabel);
      statusField.appendChild(statusSelect);

      const editError = element("p", "form-error");
      editError.hidden = true;

      const actions = element("div", "task-edit-actions");
      const saveButton = element("button", "btn btn-small", "Save");
      saveButton.type = "submit";
      const cancelButton = element("button", "btn btn-small btn-ghost", "Cancel");
      cancelButton.type = "button";
      cancelButton.addEventListener("click", function () {
        closeEdit(entry);
      });
      actions.appendChild(saveButton);
      actions.appendChild(cancelButton);

      editForm.appendChild(titleField);
      editForm.appendChild(descField);
      editForm.appendChild(statusField);
      editForm.appendChild(editError);
      editForm.appendChild(actions);

      editForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        setMessage(editError, "");

        const newTitle = titleInput.value.trim();
        if (!newTitle) {
          setMessage(editError, "Title is required.");
          titleInput.focus();
          return;
        }

        // Only send the fields that actually changed.
        const changes = {};
        const newDescription = descInput.value.trim();
        if (newTitle !== entry.data.title) changes.title = newTitle;
        if (newDescription !== (entry.data.description || "")) {
          changes.description = newDescription;
        }
        if (statusSelect.value !== entry.data.status) changes.status = statusSelect.value;

        if (Object.keys(changes).length === 0) {
          closeEdit(entry);
          return;
        }

        saveButton.disabled = true;
        try {
          const result = await requestJson(taskUrl(entry.data.id), {
            method: "PUT",
            body: JSON.stringify(changes),
          });
          if (!result) return; // 401: the browser is going to the login page.

          if (!result.ok) {
            setMessage(editError, result.body.error || "Could not save the task.");
            return;
          }

          entry.data = result.body;
          applyTaskToCard(entry);
          applyFilter();
          closeEdit(entry);
        } catch (error) {
          setMessage(editError, NETWORK_ERROR);
        } finally {
          saveButton.disabled = false;
        }
      });

      return {
        form: editForm,
        titleInput: titleInput,
        descInput: descInput,
        statusSelect: statusSelect,
        errorEl: editError,
      };
    }

    function openEdit(entry) {
      entry.edit.titleInput.value = entry.data.title;
      entry.edit.descInput.value = entry.data.description || "";
      entry.edit.statusSelect.value = entry.data.status;
      setMessage(entry.edit.errorEl, "");
      entry.edit.form.hidden = false;
      entry.actionsEl.hidden = true;
      entry.edit.titleInput.focus();
    }

    function closeEdit(entry) {
      entry.edit.form.hidden = true;
      entry.actionsEl.hidden = false;
      setMessage(entry.edit.errorEl, "");
    }

    // --------------------------------------------------------------- cards

    function createTaskCard(task) {
      const entry = { data: task, el: null };

      const card = element("article", "task-card");

      const head = element("div", "task-card-head");
      const titleEl = element("h3", "task-title", task.title);
      const badge = element("span", "badge");
      head.appendChild(titleEl);
      head.appendChild(badge);

      const descEl = element("p", "task-desc");
      const dateEl = element("p", "task-date");

      const actions = element("div", "task-actions");
      const statusPicker = element("label", "status-picker");
      statusPicker.appendChild(element("span", "", "Status"));
      const statusSelect = createStatusSelect(task.status, function (value) {
        changeStatus(entry, value);
      });
      statusPicker.appendChild(statusSelect);

      const editButton = element("button", "btn btn-small btn-ghost", "Edit");
      editButton.type = "button";
      editButton.addEventListener("click", function () {
        openEdit(entry);
      });

      const deleteButton = element("button", "btn btn-small btn-danger", "Delete");
      deleteButton.type = "button";
      deleteButton.addEventListener("click", function () {
        removeTask(entry);
      });

      actions.appendChild(statusPicker);
      actions.appendChild(editButton);
      actions.appendChild(deleteButton);

      const edit = createEditForm(entry);

      card.appendChild(head);
      card.appendChild(descEl);
      card.appendChild(dateEl);
      card.appendChild(actions);
      card.appendChild(edit.form);

      entry.el = card;
      entry.titleEl = titleEl;
      entry.badge = badge;
      entry.descEl = descEl;
      entry.dateEl = dateEl;
      entry.actionsEl = actions;
      entry.statusSelect = statusSelect;
      entry.edit = edit;

      applyTaskToCard(entry);
      return entry;
    }

    function addEntry(task, position) {
      const entry = createTaskCard(task);
      if (position === "prepend") {
        state.tasks.unshift(entry);
        listEl.prepend(entry.el);
      } else {
        state.tasks.push(entry);
        listEl.appendChild(entry.el);
      }
      return entry;
    }

    // ------------------------------------------------------------ filtering

    function applyFilter() {
      let visible = 0;
      state.tasks.forEach(function (entry) {
        const matches = state.filter === "all" || entry.data.status === state.filter;
        entry.el.hidden = !matches;
        if (matches) visible += 1;
      });

      if (state.tasks.length === 0) {
        emptyEl.textContent = EMPTY_TEXT;
        emptyEl.hidden = false;
      } else if (visible === 0) {
        emptyEl.textContent = FILTER_EMPTY_TEXT;
        emptyEl.hidden = false;
      } else {
        emptyEl.hidden = true;
      }
    }

    function setFilter(filter) {
      state.filter = filter;
      filterBar.querySelectorAll("[data-filter]").forEach(function (button) {
        const active = button.dataset.filter === filter;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", active ? "true" : "false");
      });
      applyFilter();
    }

    // -------------------------------------------------------------- actions

    async function loadTasks() {
      showError("");
      try {
        const result = await requestJson("/api/tasks");
        if (!result) return; // 401: the browser is going to the login page.

        if (!result.ok) {
          showError(result.body.error || "Could not load your tasks.");
          return;
        }

        state.tasks = [];
        listEl.textContent = "";
        const tasks = Array.isArray(result.body) ? result.body : [];
        tasks.forEach(function (task) {
          addEntry(task, "append");
        });
        applyFilter();
      } catch (error) {
        showError(NETWORK_ERROR);
      }
    }

    async function changeStatus(entry, value) {
      showError("");
      entry.statusSelect.disabled = true;
      try {
        const result = await requestJson(taskUrl(entry.data.id), {
          method: "PUT",
          body: JSON.stringify({ status: value }),
        });
        if (!result) return; // 401: the browser is going to the login page.

        if (!result.ok) {
          showError(result.body.error || "Could not update the status.");
          entry.statusSelect.value = entry.data.status; // put the old value back
          return;
        }

        entry.data = result.body;
        applyTaskToCard(entry);
        applyFilter();
      } catch (error) {
        showError(NETWORK_ERROR);
        entry.statusSelect.value = entry.data.status;
      } finally {
        entry.statusSelect.disabled = false;
      }
    }

    async function removeTask(entry) {
      if (!window.confirm('Delete "' + entry.data.title + '"? This cannot be undone.')) {
        return;
      }

      showError("");
      try {
        const result = await requestJson(taskUrl(entry.data.id), { method: "DELETE" });
        if (!result) return; // 401: the browser is going to the login page.

        if (!result.ok) {
          showError(result.body.error || "Could not delete the task.");
          return;
        }

        entry.el.remove();
        const index = state.tasks.indexOf(entry);
        if (index !== -1) state.tasks.splice(index, 1);
        applyFilter();
      } catch (error) {
        showError(NETWORK_ERROR);
      }
    }

    // ----------------------------------------------------------------- wire

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      setMessage(formErrorEl, "");
      showError("");

      const title = titleInput.value.trim();
      if (!title) {
        setMessage(formErrorEl, "Title is required.");
        titleInput.focus();
        return;
      }

      submitButton.disabled = true;
      try {
        const result = await requestJson("/api/tasks", {
          method: "POST",
          body: JSON.stringify({
            title: title,
            description: descriptionInput.value.trim(),
            status: formStatusSelect.value,
          }),
        });
        if (!result) return; // 401: the browser is going to the login page.

        if (!result.ok) {
          setMessage(formErrorEl, result.body.error || "Could not add the task.");
          return;
        }

        // No reload: the new task is added at the top of the list.
        addEntry(result.body, "prepend");
        form.reset(); // Clears the fields and restores the default "pending" status.
        applyFilter();
        titleInput.focus();
      } catch (error) {
        setMessage(formErrorEl, NETWORK_ERROR);
      } finally {
        submitButton.disabled = false;
      }
    });

    filterBar.addEventListener("click", function (event) {
      const button = event.target.closest("[data-filter]");
      if (button) setFilter(button.dataset.filter);
    });

    setFilter("all");
    loadTasks();
  }
})();
