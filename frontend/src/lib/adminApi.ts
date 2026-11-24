const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export async function adminFetch(endpoint: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  // Get token from localStorage as fallback for environments without cross-site cookie relay
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("savereel_admin_token") || localStorage.getItem("mediasaver_admin_token");
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
    credentials: "include", // sends HttpOnly session cookies
  });

  if (res.status === 401) {
    if (typeof window !== "undefined" && !window.location.pathname.includes("/admin/login")) {
      localStorage.removeItem("savereel_admin_token");
      localStorage.removeItem("mediasaver_admin_token");
      window.location.href = "/admin/login";
    }
  }

  return res;
}
