import { useAuthStore } from '@/stores/useAuthStore';

// ─────────────────────────────────────────────────────────────────────────────
// Base URL — resolved once at module load time so we catch mis-configuration
// early (a visible console warning) rather than silently sending requests to
// "undefined/endpoint".
// ─────────────────────────────────────────────────────────────────────────────
const RAW_API_URL = import.meta.env.VITE_API_URL as string | undefined;

if (!RAW_API_URL) {
  console.error(
    '[api] VITE_API_URL is not defined.\n' +
      'Create FrontEnd/.env and set:\n' +
      '  VITE_API_URL=http://localhost:3000/api\n' +
      'Then restart the dev server.'
  );
}

export const API_BASE_URL = RAW_API_URL ?? 'http://localhost:3000/api';

// ─────────────────────────────────────────────────────────────────────────────
// Typed API error — carries the HTTP status so callers can branch on it
// ─────────────────────────────────────────────────────────────────────────────
export class ApiError extends Error {
  readonly status: number;
  readonly data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Request options
// ─────────────────────────────────────────────────────────────────────────────
interface RequestOptions extends Omit<RequestInit, 'headers'> {
  headers?: Record<string, string>;
}

// ─────────────────────────────────────────────────────────────────────────────
// Core request helper
// ─────────────────────────────────────────────────────────────────────────────
export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const token = useAuthStore.getState().token;
  const isFormData = options.body instanceof FormData;

  // Build headers — skip Content-Type for multipart so the browser sets the
  // correct boundary automatically.
  const headers: Record<string, string> = {
    ...(!isFormData ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers ?? {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const url = `${API_BASE_URL}${endpoint}`;

  let response: Response;

  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (networkErr) {
    // Network-level failure (offline, DNS, CORS preflight blocked, etc.)
    const msg =
      networkErr instanceof Error
        ? `Network error — ${networkErr.message}`
        : 'Network error — could not reach the server';
    throw new ApiError(msg, 0, networkErr);
  }

  // Parse response body — try JSON first, fall back to plain text
  const contentType = response.headers.get('content-type') ?? '';
  let data: unknown;

  try {
    if (contentType.includes('application/json')) {
      data = await response.json();
    } else {
      const text = await response.text();
      // Wrap plain-text responses in a shape consistent with the API contract
      data = { message: text || `HTTP ${response.status}` };
    }
  } catch {
    data = { message: `HTTP ${response.status} — could not parse response body` };
  }

  if (!response.ok) {
    // Extract the most descriptive error message available
    const message =
      (data as Record<string, unknown>)?.message?.toString() ??
      `Request failed with status ${response.status}`;

    throw new ApiError(message, response.status, data);
  }

  return data as T;
}

// ─────────────────────────────────────────────────────────────────────────────
// Convenience helpers
// ─────────────────────────────────────────────────────────────────────────────

export const apiGet = <T = unknown>(endpoint: string, options?: RequestOptions) =>
  apiRequest<T>(endpoint, { method: 'GET', ...options });

export const apiPost = <T = unknown>(
  endpoint: string,
  body: unknown,
  options?: RequestOptions
) =>
  apiRequest<T>(endpoint, {
    method: 'POST',
    body: body instanceof FormData ? body : JSON.stringify(body),
    ...options,
  });

export const apiPut = <T = unknown>(
  endpoint: string,
  body: unknown,
  options?: RequestOptions
) =>
  apiRequest<T>(endpoint, {
    method: 'PUT',
    body: JSON.stringify(body),
    ...options,
  });

export const apiDelete = <T = unknown>(endpoint: string, options?: RequestOptions) =>
  apiRequest<T>(endpoint, { method: 'DELETE', ...options });
