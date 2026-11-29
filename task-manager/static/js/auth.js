/* Form logic for the login and register pages, plus the dashboard log-out button. */

(function () {
  "use strict";

  /** Show a message inside an element, or hide it when the text is empty. */
  function setMessage(element, text) {
    if (!element) return;
    element.textContent = text || "";
    element.hidden = !text;
  }

  /**
   * Send JSON to the API and normalise the result.
   * Resolves with {ok, status, body}; never rejects on an HTTP error status.
   */
  async function postJson(url, payload) {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    let body = null;
    try {
      body = await response.json();
    } catch (error) {
      body = null;
    }

    return { ok: response.ok, status: response.status, body: body || {} };
  }

  function initAuthForm(form) {
    const endpoint = form.dataset.endpoint;
    const isRegister = endpoint.endsWith("/register");
    const errorBox = form.querySelector("[data-error]");
    const messageBox = document.querySelector("[data-message]");
    const submitButton = form.querySelector('button[type="submit"]');

    // After a successful registration the user lands here with ?registered=1.
    if (new URLSearchParams(window.location.search).get("registered")) {
      setMessage(messageBox, "Account created. You can log in now.");
    }

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      setMessage(errorBox, "");
      setMessage(messageBox, "");

      const formData = new FormData(form);
      const payload = {
        email: String(formData.get("email") || "").trim(),
        password: String(formData.get("password") || ""),
      };
      if (isRegister) {
        payload.name = String(formData.get("name") || "").trim();
      }

      // Cheap client-side check so obvious mistakes don't need a round trip.
      if (!payload.email || !payload.password || (isRegister && !payload.name)) {
        setMessage(errorBox, "Please fill in every field.");
        return;
      }

      submitButton.disabled = true;
      try {
        const result = await postJson(endpoint, payload);

        if (!result.ok) {
          setMessage(errorBox, result.body.error || "Something went wrong. Please try again.");
          return;
        }

        if (isRegister) {
          window.location.href = "/login?registered=1";
        } else {
          window.location.href = "/";
        }
      } catch (error) {
        setMessage(errorBox, "Could not reach the server. Please try again.");
      } finally {
        submitButton.disabled = false;
      }
    });
  }

  function initLogoutButton(button) {
    button.addEventListener("click", async function () {
      button.disabled = true;
      try {
        await postJson("/api/auth/logout", {});
      } finally {
        window.location.href = "/login";
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-auth-form]").forEach(initAuthForm);
    document.querySelectorAll("[data-logout]").forEach(initLogoutButton);
  });
})();
