import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest, buildQuery, onUnauthorized } from './api-client.js';

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('apiRequest', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('builds query strings without empty values', () => {
    expect(buildQuery({ search: 'api', status: undefined, page: 2, empty: '' })).toBe(
      '?search=api&page=2',
    );
    expect(buildQuery({})).toBe('');
  });

  it('sends JSON with same-origin credentials', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(200, { ok: true }));
    vi.stubGlobal('fetch', fetchMock);
    await apiRequest('/monitors', { method: 'POST', body: { name: 'x' } });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/v1/monitors');
    expect(init).toMatchObject({
      method: 'POST',
      credentials: 'same-origin',
      body: '{"name":"x"}',
    });
  });

  it('turns error responses into ApiError with details', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(400, {
          statusCode: 400,
          error: 'Bad request',
          message: 'Some fields are not valid.',
          details: ['a'],
        }),
      ),
    );
    const error = await apiRequest('/monitors').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).details).toEqual(['a']);
    expect((error as ApiError).message).toBe('Some fields are not valid.');
  });

  it('notifies listeners on 401 unless silenced', async () => {
    const listener = vi.fn();
    const unsubscribe = onUnauthorized(listener);
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async () => jsonResponse(401, { statusCode: 401, message: 'x' })),
    );
    await apiRequest('/monitors').catch(() => undefined);
    await apiRequest('/auth/session', { silentUnauthorized: true }).catch(() => undefined);
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it('reports network failures with a helpful message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(apiRequest('/monitors')).rejects.toMatchObject({
      status: 0,
      message: 'Could not reach the server. Please check your connection and try again.',
    });
  });
});
