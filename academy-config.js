// Configure once after the backend is deployed; localhost works automatically.
(() => {
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);
  const configured = localStorage.getItem("academy_api");
  window.SARAS_ACADEMY_API_BASE = (configured || (local
    ? "http://127.0.0.1:8000"
    : "https://saraslabs-academy-api-sg.onrender.com")).replace(/\/$/, "");
})();

