const JWT_KEY = "auth_jwt";

export function setJwt(token) {
  localStorage.setItem(JWT_KEY, token);
}

export function clearJwt() {
  localStorage.removeItem(JWT_KEY);
}

export function getJwt() {
  return localStorage.getItem(JWT_KEY);
}

/** In dev, always call the API on port 3000 unless VITE_API_URL is set explicitly. */
function apiBase() {
  const v = import.meta.env.VITE_API_URL;
  if (v != null && String(v).trim() !== "") {
    return String(v).replace(/\/$/, "");
  }
  if (import.meta.env.DEV) {
    return "http://localhost:3000";
  }
  return "";
}

export function apiUrl(path) {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${apiBase()}${p}`;
}

function networkMessage(err) {
  if (err instanceof TypeError && String(err.message).includes("fetch")) {
    return "Cannot reach the API. Start the backend: cd sos-material-master && node index.js (port 3000).";
  }
  return err?.message || "Request failed";
}

export async function apiFetch(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...options.headers };
  const token = getJwt();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  try {
    return await fetch(apiUrl(path), { credentials: "include", ...options, headers });
  } catch (err) {
    throw new Error(networkMessage(err));
  }
}
