import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchFeed } from './feed';

afterEach(() => {
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('fetchFeed', () => {
  it('запрашивает ленту с ролью и направлением и возвращает элементы', async () => {
    const items = [{ id: 'ride-1' }];
    let calledUrl = '';
    let calledInit: RequestInit | undefined;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        calledUrl = String(input);
        calledInit = init;
        return jsonResponse({ items });
      })
    );

    const result = await fetchFeed('driver', 'yugo-perm');

    expect(result).toEqual(items);
    expect(calledUrl).toBe('/api/feed?role=driver&direction=yugo-perm');
    expect(calledInit?.credentials).toBe('include');
  });

  it('бросает ошибку с кодом ответа при неуспешном запросе', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({}, 503))
    );

    await expect(fetchFeed('passenger', 'perm-yugo')).rejects.toThrow('HTTP 503');
  });
});
