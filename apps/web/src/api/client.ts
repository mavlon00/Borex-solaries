export interface ApiUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  user: ApiUser;
}

export interface ApiErrorBody {
  message?: string | string[];
  statusCode?: number;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export type ApiRequest = <T>(
  path: string,
  options?: RequestInit,
) => Promise<T>;

export interface ApiClient {
  request: ApiRequest;
  register: (name: string, email: string, password: string) => Promise<AuthResponse>;
  login: (email: string, password: string) => Promise<AuthResponse>;
  refreshSession: () => Promise<AuthResponse>;
  logout: () => Promise<void>;
  getProfile: () => Promise<ApiUser>;
  updateProfile: (name: string) => Promise<ApiUser>;
  requestPasswordReset: (email: string) => Promise<{ status: 'ok' }>;
  resetPassword: (token: string, password: string) => Promise<{ status: 'ok' }>;
  verifyEmail: (token: string) => Promise<{ status: 'ok' }>;
  setAccessToken: (token: string | null) => void;
  clearAccessToken: () => void;
}

export function resolveApiBaseUrl(
  configuredUrl: string | undefined,
  isProduction: boolean,
): string {
  return (
    configuredUrl ??
    (isProduction
      ? 'https://api.borexsolaris.com/api/v1'
      : 'http://localhost:3001/api/v1')
  );
}

interface ApiClientOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

export function createApiClient({
  baseUrl,
  fetchImpl = fetch,
}: ApiClientOptions): ApiClient {
  let accessToken: string | null = null;
  let csrfToken: string | null = null;
  let csrfPromise: Promise<string> | null = null;
  let refreshPromise: Promise<AuthResponse> | null = null;

  const normalizedBaseUrl = baseUrl.replace(/\/$/, '');

  async function ensureCsrfToken(force = false): Promise<string> {
    if (!force && csrfToken) {
      return csrfToken;
    }
    if (csrfPromise) {
      return csrfPromise;
    }

    if (force) {
      csrfToken = null;
    }

    csrfPromise = (async () => {
      const response = await fetchImpl(`${normalizedBaseUrl}/auth/csrf-token`, {
        credentials: 'include',
      });
      const body = (await parseResponse(response)) as { csrfToken: string };
      csrfToken = body.csrfToken;
      return body.csrfToken;
    })();

    try {
      return await csrfPromise;
    } finally {
      csrfPromise = null;
    }
  }

  async function refreshSession(): Promise<AuthResponse> {
    if (refreshPromise) {
      return refreshPromise;
    }

    refreshPromise = (async () => {
      const token = await ensureCsrfToken();
      const response = await fetchImpl(
        `${normalizedBaseUrl}/auth/refresh`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'content-type': 'application/json',
            'x-csrf-token': token,
          },
        },
      );
      const body = (await parseResponse(response)) as AuthResponse;
      accessToken = body.accessToken;
      return body;
    })();

    try {
      return await refreshPromise;
    } catch (error) {
      accessToken = null;
      throw error;
    } finally {
      refreshPromise = null;
    }
  }

  async function request<T>(
    path: string,
    options: RequestInit = {},
    retry = true,
    csrfRetried = false,
  ): Promise<T> {
    const method = (options.method ?? 'GET').toUpperCase();
    const headers = new Headers(options.headers);
    if (accessToken) {
      headers.set('authorization', `Bearer ${accessToken}`);
    }

    if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
      const token = await ensureCsrfToken(true);
      headers.set('x-csrf-token', token);
    }

    const response = await fetchImpl(`${normalizedBaseUrl}${path}`, {
      ...options,
      method,
      headers,
      credentials: 'include',
    });

    if (response.status === 403 && !csrfRetried) {
      csrfToken = null;
      return request<T>(path, options, retry, true);
    }

    if (
      response.status === 401 &&
      retry &&
      path !== '/auth/login' &&
      path !== '/auth/register' &&
      path !== '/auth/refresh'
    ) {
      await refreshSession();
      return request<T>(path, options, false, csrfRetried);
    }

    return parseResponse(response) as Promise<T>;
  }

  async function register(
    name: string,
    email: string,
    password: string,
  ): Promise<AuthResponse> {
    const body = await request<AuthResponse>('/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    });
    accessToken = body.accessToken;
    return body;
  }

  async function login(
    email: string,
    password: string,
  ): Promise<AuthResponse> {
    const body = await request<AuthResponse>('/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    accessToken = body.accessToken;
    return body;
  }

  async function logout(): Promise<void> {
    await request<{ status: 'ok' }>('/auth/logout', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
    });
    accessToken = null;
  }

  async function getProfile(): Promise<ApiUser> {
    return request<ApiUser>('/auth/me');
  }

  async function updateProfile(name: string): Promise<ApiUser> {
    return request<ApiUser>('/auth/me', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name }),
    });
  }

  async function requestPasswordReset(
    email: string,
  ): Promise<{ status: 'ok' }> {
    return request<{ status: 'ok' }>('/auth/forgot-password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email }),
    });
  }

  async function resetPassword(
    token: string,
    password: string,
  ): Promise<{ status: 'ok' }> {
    return request<{ status: 'ok' }>('/auth/reset-password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token, password }),
    });
  }

  async function verifyEmail(token: string): Promise<{ status: 'ok' }> {
    return request<{ status: 'ok' }>('/auth/verify-email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token }),
    });
  }

  return {
    request,
    register,
    login,
    refreshSession,
    logout,
    getProfile,
    updateProfile,
    requestPasswordReset,
    resetPassword,
    verifyEmail,
    setAccessToken(token) {
      accessToken = token;
    },
    clearAccessToken() {
      accessToken = null;
    },
  };
}

async function parseResponse(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') ?? '';
  const body = contentType.includes('application/json')
    ? await response.json()
    : null;

  if (!response.ok) {
    const errorBody = body as ApiErrorBody | null;
    const message =
      typeof errorBody?.message === 'string'
        ? errorBody.message
        : Array.isArray(errorBody?.message)
          ? errorBody.message.join('; ')
          : `Request failed (${response.status})`;
    throw new ApiError(response.status, message);
  }

  return body;
}

export const apiBaseUrl = resolveApiBaseUrl(
  import.meta.env.VITE_API_BASE_URL,
  import.meta.env.PROD,
);

export const apiClient = createApiClient({ baseUrl: apiBaseUrl });
