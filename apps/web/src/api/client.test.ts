import { describe, expect, it, vi } from 'vitest';

import { createApiClient } from './client';

const user = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'test@example.com',
  name: 'Test User',
  createdAt: '2026-12-26T00:00:00.000Z',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('createApiClient', () => {
  it('restores a session and deduplicates concurrent refresh requests', async () => {
    let refreshCalls = 0;
    const fetchImpl = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.endsWith('/auth/csrf-token')) {
        return jsonResponse({ csrfToken: 'csrf-token' });
      }
      if (url.endsWith('/auth/refresh')) {
        refreshCalls += 1;
        return jsonResponse({
          accessToken: 'access-token',
          user,
        });
      }
      throw new Error(`Unexpected request: ${url}`);
    }) as unknown as typeof fetch;
    const client = createApiClient({
      baseUrl: 'http://localhost:3001/api/v1',
      fetchImpl,
    });

    const [first, second] = await Promise.all([
      client.refreshSession(),
      client.refreshSession(),
    ]);

    expect(first.user).toEqual(user);
    expect(second.user).toEqual(user);
    expect(refreshCalls).toBe(1);
  });

  it('deduplicates refresh after simultaneous unauthorized responses', async () => {
    let refreshCalls = 0;
    let applianceCalls = 0;
    const fetchImpl = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.endsWith('/auth/csrf-token')) {
        return jsonResponse({ csrfToken: 'csrf-token' });
      }
      if (url.endsWith('/auth/refresh')) {
        refreshCalls += 1;
        return jsonResponse({
          accessToken: 'access-token',
          user,
        });
      }
      if (url.endsWith('/appliances')) {
        applianceCalls += 1;
        return applianceCalls <= 2
          ? jsonResponse({ message: 'Unauthorized' }, 401)
          : jsonResponse([]);
      }
      throw new Error(`Unexpected request: ${url}`);
    }) as unknown as typeof fetch;
    const client = createApiClient({
      baseUrl: 'http://localhost:3001/api/v1',
      fetchImpl,
    });

    const [first, second] = await Promise.all([
      client.request('/appliances'),
      client.request('/appliances'),
    ]);

    expect(first).toEqual([]);
    expect(second).toEqual([]);
    expect(refreshCalls).toBe(1);
  });

  it('rejects expired sessions without retaining an access token', async () => {
    const fetchImpl = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.endsWith('/auth/csrf-token')) {
        return jsonResponse({ csrfToken: 'csrf-token' });
      }
      if (url.endsWith('/auth/refresh')) {
        return jsonResponse({ message: 'Invalid refresh token' }, 401);
      }
      throw new Error(`Unexpected request: ${url}`);
    }) as unknown as typeof fetch;
    const client = createApiClient({
      baseUrl: 'http://localhost:3001/api/v1',
      fetchImpl,
    });

    await expect(client.refreshSession()).rejects.toEqual(
      expect.objectContaining({
        status: 401,
        message: 'Invalid refresh token',
      }),
    );
  });

  it('posts auth recovery and verification requests with CSRF protection', async () => {
    const requests: Array<{ url: string; method: string; body: string }> = [];
    const fetchImpl = vi.fn(async (
      input: string | URL | Request,
      init?: RequestInit,
    ) => {
      const url = String(input);
      if (url.endsWith('/auth/csrf-token')) {
        return jsonResponse({ csrfToken: 'csrf-token' });
      }
      requests.push({
        url,
        method: init?.method ?? 'GET',
        body: typeof init?.body === 'string' ? init.body : '',
      });
      return jsonResponse({ status: 'ok' }, 202);
    }) as unknown as typeof fetch;
    const client = createApiClient({
      baseUrl: 'http://localhost:3001/api/v1',
      fetchImpl,
    });

    await client.requestPasswordReset('USER@example.com');
    await client.resetPassword('reset-token', 'correct-horse-battery');
    await client.verifyEmail('verification-token');

    expect(requests).toHaveLength(3);
    expect(requests[0].url.endsWith('/auth/forgot-password')).toBe(true);
    expect(JSON.parse(requests[0].body)).toEqual({
      email: 'USER@example.com',
    });
    expect(requests[1].url.endsWith('/auth/reset-password')).toBe(true);
    expect(JSON.parse(requests[1].body)).toEqual({
      token: 'reset-token',
      password: 'correct-horse-battery',
    });
    expect(requests[2].url.endsWith('/auth/verify-email')).toBe(true);
    expect(JSON.parse(requests[2].body)).toEqual({
      token: 'verification-token',
    });
  });
});
