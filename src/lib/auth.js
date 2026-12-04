async function postAuthRequest(path, body) {
  const response = await fetch(path, {
    method: "POST",
    credentials: "same-origin",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const result = await response.json();

  if (!response.ok || !result.success) {
    return {
      success: false,
      message: result.message || "Permintaan autentikasi gagal.",
    };
  }

  return result;
}

export function login({ email, password }) {
  return postAuthRequest("/api/auth/login", { email, password });
}

export function logout() {
  return postAuthRequest("/api/auth/logout");
}
