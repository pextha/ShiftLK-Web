const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
const API_URL = RAW_API_URL.replace(/\/api\/v1\/?$/, '').replace(/\/$/, '');

export const ADMIN_ACTIVITY_STORAGE_KEY = 'shiftlk_admin_last_activity';

export class ApiError extends Error {
  code: string;
  status: number;
  details?: any;

  constructor(message: string, code: string = 'API_ERROR', status: number = 500, details?: any) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

let lastActivityTs = Date.now();
let lastRefreshTs = 0;
let activeRefreshPromise: Promise<boolean> | null = null;

/**
 * Records admin interaction timestamp (synced across open admin tabs via localStorage).
 */
export function markAdminActivity(now: number = Date.now()): void {
  lastActivityTs = now;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ADMIN_ACTIVITY_STORAGE_KEY, String(now));
    } catch {
      // Ignore storage quota/privacy mode errors
    }
  }
}

export function getLastAdminActivity(): number {
  if (typeof window !== 'undefined') {
    try {
      const stored = Number(window.localStorage.getItem(ADMIN_ACTIVITY_STORAGE_KEY) || 0);
      if (stored > lastActivityTs) {
        lastActivityTs = stored;
      }
    } catch {
      // Ignore
    }
  }
  return lastActivityTs;
}

export function getLastRefreshTimestamp(): number {
  return lastRefreshTs;
}

export function markSessionRefreshed(now: number = Date.now()): void {
  lastRefreshTs = now;
}

/**
 * Single-flight silent access-token refresh using the HTTP-only `refresh_token` cookie.
 * Multiple concurrent 401 responses share the exact same refresh request.
 */
export async function refreshAdminSession(): Promise<boolean> {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    try {
      const res = await fetch(`${API_URL}/api/v1/admin/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      if (res.ok) {
        lastRefreshTs = Date.now();
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

/**
 * Wrapper around `fetch` for admin FormData uploads (Cloudflare R2 images/designs)
 * that silently refreshes the access token and retries once on 401.
 */
export async function authorizedFetch(
  input: string,
  init: RequestInit = {}
): Promise<Response> {
  markAdminActivity();

  let response = await fetch(input, {
    credentials: 'include',
    ...init,
  });

  if (response.status === 401) {
    const refreshed = await refreshAdminSession();
    if (refreshed) {
      response = await fetch(input, {
        credentials: 'include',
        ...init,
      });
    }
  }

  return response;
}

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined | null>;
  skipAuthRefresh?: boolean;
}

function isAuthEndpoint(endpoint: string): boolean {
  return (
    endpoint.includes('/admin/auth/login') ||
    endpoint.includes('/admin/auth/refresh') ||
    endpoint.includes('/admin/auth/logout')
  );
}

export async function apiClient<T = any>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { params, headers, skipAuthRefresh, ...restOptions } = options;

  let url = endpoint.startsWith('http') ? endpoint : `${API_URL}${endpoint}`;

  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url += (url.includes('?') ? '&' : '?') + queryString;
    }
  }

  const defaultHeaders: HeadersInit = {
    Accept: 'application/json',
    ...(restOptions.body && !(restOptions.body instanceof FormData)
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...headers,
  };

  const executeFetch = () =>
    fetch(url, {
      credentials: 'include',
      headers: defaultHeaders,
      ...restOptions,
    });

  try {
    let response = await executeFetch();

    // Transparently refresh access_token once on 401 so active work is never lost
    if (response.status === 401 && !skipAuthRefresh && !isAuthEndpoint(endpoint)) {
      const refreshed = await refreshAdminSession();
      if (refreshed) {
        response = await executeFetch();
      }
    }

    if (response.ok && !isAuthEndpoint(endpoint)) {
      markAdminActivity();
    }

    // Handle CSV or text responses
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('text/csv') || contentType.includes('text/plain')) {
      if (!response.ok) {
        throw new ApiError('Failed to fetch file', 'DOWNLOAD_FAILED', response.status);
      }
      return (await response.text()) as unknown as T;
    }

    let json: any = {};
    try {
      json = await response.json();
    } catch {
      json = {};
    }

    if (!response.ok) {
      const errObj = json.error || {};
      const message =
        errObj.message || json.message || `Request failed with status ${response.status}`;
      const code = errObj.code || 'HTTP_ERROR';

      // Redirect to login ONLY after silent refresh also failed
      if (
        response.status === 401 &&
        !isAuthEndpoint(endpoint) &&
        typeof window !== 'undefined' &&
        window.location.pathname.startsWith('/admin') &&
        !window.location.pathname.startsWith('/admin/login')
      ) {
        const redirectParam = encodeURIComponent(window.location.pathname + window.location.search);
        window.location.href = `/admin/login?reason=expired&redirect=${redirectParam}`;
      }

      throw new ApiError(message, code, response.status, errObj.details);
    }

    // If response contains pagination alongside data, preserve the entire envelope
    if (json.pagination !== undefined && json.data !== undefined) {
      return json as T;
    }

    return (json.data !== undefined ? json.data : json) as T;
  } catch (error: any) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(
      error.message || 'Unable to connect to server. Please check your connection.',
      'NETWORK_ERROR',
      0
    );
  }
}
