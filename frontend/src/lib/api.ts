export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const email = typeof window !== "undefined" ? localStorage.getItem("ad_user_email") || "" : "";
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(email ? { "x-user-email": email } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}
