const TOKEN_KEY = "smartdesk_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const res = await fetch(`/api${path}`, { ...init, headers });
  const data = (await res.json().catch(() => ({}))) as T;
  if (res.status === 401 && token) {
    setToken(null);
    window.location.assign("/login");
    throw new ApiError("Unauthorized", 401, data);
  }
  if (!res.ok) {
    const msg =
      typeof data === "object" && data && "error" in data && typeof (data as { error?: { message?: string } }).error?.message === "string"
        ? (data as { error: { message: string } }).error.message
        : `Request failed (${res.status})`;
    throw new ApiError(msg, res.status, data);
  }
  return data;
}
