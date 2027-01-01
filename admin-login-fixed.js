(() => {
  "use strict";
  const API = (window.SARAS_ACADEMY_API_BASE || "https://saraslabs-academy-api-sg.onrender.com").replace(/\/$/, "");
  const KEY = "saras_academy_admin_token";
  const form = document.querySelector("#adminLogin");
  const msg = document.querySelector("#adminMsg");
  const button = document.querySelector("#loginButton");
  if (!form || !msg || !button) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.disabled = true;
    button.textContent = "Signing in…";
    msg.textContent = "";
    msg.dataset.kind = "";
    try {
      const data = Object.fromEntries(new FormData(form).entries());
      data.username = String(data.username || "").trim();
      const requestOptions = {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(data),
        cache: "no-store"
      };
      let response;
      let connectionError;
      // Render's free instance can sleep; retry transient connection failures while it wakes.
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          response = await fetch(API + "/admin/login", requestOptions);
          break;
        } catch (error) {
          connectionError = error;
          if (attempt === 3) throw error;
          msg.textContent = "Connecting to Academy server… Please wait.";
          await new Promise(resolve => setTimeout(resolve, [2500, 5000, 10000][attempt]));
        }
      }
      if (!response && connectionError) throw connectionError;
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 503) throw new Error("Admin login is not configured on the server. Please set ADMIN_PASSWORD in Render Environment and redeploy the backend.");
        if (response.status === 401) throw new Error("Username or password is incorrect. Check the Admin credentials configured in Render.");
        if (response.status === 404) throw new Error("Admin login API route was not found. The backend deployment may be outdated.");
        throw new Error(result.detail || result.message || "Sign in failed (HTTP " + response.status + ").");
      }
      if (!result.access_token) throw new Error("The server response did not include an access token. Please contact support.");
      sessionStorage.setItem(KEY, result.access_token);
      location.replace("admin-dashboard.html");
    } catch (error) {
      const message = error instanceof TypeError
        ? "Could not reach the Academy server. Check the backend deployment and CORS settings, then try again."
        : (error.message || "Unable to sign in. Please try again.");
      msg.textContent = message;
      msg.dataset.kind = "error";
    } finally {
      button.disabled = false;
      button.textContent = "Sign in securely";
    }
  });
})();