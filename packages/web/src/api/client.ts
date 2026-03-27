export const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

// Module-level token — set via setAuthToken when auth state changes
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(`${apiUrl}${path}`, { ...options, headers });

  if (response.status === 401) {
    // Only redirect if we had a token (expired session). If there was no token,
    // the caller (e.g. LoginPage) should handle the 401 themselves.
    if (authToken) {
      window.location.href = '/login';
      return new Promise(() => {});
    }
    const body = await response.json().catch(() => ({ message: response.statusText }));
    throw Object.assign(new Error(body.message || 'Unauthorized'), { status: 401, body });
  }

  if (!response.ok) {
    const body = await response.json().catch(() => ({ message: response.statusText }));
    throw Object.assign(new Error(body.message || 'Request failed'), {
      status: response.status,
      body,
    });
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
