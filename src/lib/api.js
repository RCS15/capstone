export async function apiRequest(path, { method = "GET", body, signal } = {}) {
  const response = await fetch(path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("Respons server tidak valid.");
  }

  if (!response.ok || result?.success === false) {
    const error = new Error(result?.message || "Permintaan gagal.");
    error.status = response.status;
    throw error;
  }

  return result;
}

export async function apiRequestAll(path, { limit = 100, signal } = {}) {
  const [pathname, search = ""] = path.split("?");
  const params = new URLSearchParams(search);
  params.set("page", "1");
  params.set("limit", String(limit));

  const firstPage = await apiRequest(`${pathname}?${params.toString()}`, {
    signal,
  });
  const totalPages =
    firstPage.total_pages ?? firstPage.pagination?.total_pages ?? 1;
  const data = [...(firstPage.data ?? [])];

  for (let page = 2; page <= totalPages; page += 1) {
    params.set("page", String(page));
    const result = await apiRequest(`${pathname}?${params.toString()}`, {
      signal,
    });
    data.push(...(result.data ?? []));
  }

  return data;
}
