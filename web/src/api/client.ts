const BASE = (import.meta.env.VITE_API_URL ?? '') + '/api/v1';
export const USE_MOCKS = import.meta.env.VITE_USE_MOCKS === 'true';
const TOKEN_KEY = 'futa_token';
const ROLE_KEY = 'futa_role';
const NAME_KEY = 'futa_name';

/** Roles the contract allows to publish and verify. */
const ADMIN_ROLES = ['department_admin', 'faculty_admin', 'sug', 'super_admin'];

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export type Query = Record<string, string | number | boolean | undefined>;

export function setToken(token: string | null) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function readItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeItem(key: string, value: string | null) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    /* storage unavailable */
  }
}

/**
 * Remember who is signed in, so a reload keeps the role without re-fetching.
 * The token itself is managed by setToken().
 */
export function setSession(user: { role: string; full_name?: string } | null) {
  writeItem(ROLE_KEY, user?.role ?? null);
  writeItem(NAME_KEY, user?.full_name ?? null);
}

export function getRole(): string | null {
  return readItem(ROLE_KEY);
}

/**
 * Guard for admin screens. The server is the real authority (bearerAuth + role
 * checks on /admin/*); this only stops the UI from rendering for someone who
 * cannot use it.
 */
export function isAdmin(): boolean {
  return hasToken() && ADMIN_ROLES.includes(getRole() ?? '');
}

/** True when we are holding a token, so a request to /auth/me is worth making. */
export function hasToken(): boolean {
  return getToken() !== null;
}

export async function request<T>(
  method: string,
  path: string,
  opts: { query?: Query; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  if (USE_MOCKS) {
    const { mockRequest } = await import('./mock');
    return (await mockRequest(method, path, opts.query, opts.body)) as T;
  }

  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    if (v !== undefined) params.set(k, String(v));
  }
  const qs = params.toString();

  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}${qs ? `?${qs}` : ''}`, {
    method,
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    signal: opts.signal,
  });

  if (!res.ok) {
    let detail = res.statusText;
    try {
      const data = await res.json();
      if (typeof data.detail === 'string') detail = data.detail;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(res.status, detail);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

export const apiGet = <T>(path: string, query?: Query, signal?: AbortSignal) =>
  request<T>('GET', path, { query, signal });
export const apiPost = <T>(path: string, body?: unknown) => request<T>('POST', path, { body });
