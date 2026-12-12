import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  createPassengerRequest,
  deletePassengerRequest,
  fetchMyPassengerRequests,
} from './passengerRequests';

afterEach(() => {
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function makeRequest(overrides: Record<string, unknown> = {}) {
  return {
    id: 'request-1',
    fromCityId: 'city-yugo',
    toCityId: 'city-perm',
    departureFrom: '2026-12-05T08:10:00.000Z',
    departureTo: '2026-12-05T09:10:00.000Z',
    price: '300.00',
    description: 'Нужно утром',
    status: 'ACTIVE',
    fromCity: { id: 'city-yugo', name: 'Юго-Камский' },
    toCity: { id: 'city-perm', name: 'Пермь' },
    passenger: {
      id: 'user-1',
      firstName: 'Анна',
      lastName: 'Смирнова',
      avatarUrl: null,
      phone: '+79990000000',
      vkUrl: null,
    },
    ...overrides,
  };
}

describe('fetchMyPassengerRequests', () => {
  it('преобразует объявление попутчика в карточку', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ requests: [makeRequest()] }))
    );

    const [card] = await fetchMyPassengerRequests();

    expect(card).toMatchObject({
      id: 'request-1',
      role: 'passenger',
      direction: 'yugo-perm',
      date: '2026-12-05',
      from: 'Юго-Камский',
      to: 'Пермь',
      price: 300,
      seats: null,
    });
    expect(card.author.firstName).toBe('Анна');
  });

  it('оставляет цену пустой, если она не задана', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ requests: [makeRequest({ price: null })] }))
    );

    const [card] = await fetchMyPassengerRequests();

    expect(card.price).toBeNull();
  });

  it('пропускает объявления с неизвестным направлением', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          requests: [
            makeRequest(),
            makeRequest({
              id: 'request-2',
              fromCity: { id: 'city-moscow', name: 'Москва' },
              toCity: { id: 'city-kazan', name: 'Казань' },
            }),
          ],
        })
      )
    );

    const cards = await fetchMyPassengerRequests();

    expect(cards.map((card) => card.id)).toEqual(['request-1']);
  });

  it('бросает ошибку при неуспешном ответе', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({}, 500))
    );

    await expect(fetchMyPassengerRequests()).rejects.toThrow('HTTP 500');
  });
});

describe('createPassengerRequest', () => {
  it('отправляет данные и возвращает созданное объявление', async () => {
    const input = {
      fromCityId: 'city-yugo',
      toCityId: 'city-perm',
      departureFrom: '2026-12-05T08:10:00.000Z',
      description: 'Нужно утром',
    };
    let calledInit: RequestInit | undefined;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        calledInit = init;
        return jsonResponse({ request: makeRequest() }, 201);
      })
    );

    const request = await createPassengerRequest(input);

    expect(request.id).toBe('request-1');
    expect(calledInit?.method).toBe('POST');
    expect(calledInit?.credentials).toBe('include');
    expect(JSON.parse(String(calledInit?.body))).toEqual(input);
  });

  it('использует сообщение об ошибке из ответа API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ error: { message: 'Города должны отличаться' } }, 400))
    );

    await expect(
      createPassengerRequest({
        fromCityId: 'city-yugo',
        toCityId: 'city-yugo',
        departureFrom: '2026-12-05T08:10:00.000Z',
      })
    ).rejects.toThrow('Города должны отличаться');
  });
});

describe('deletePassengerRequest', () => {
  it('отправляет DELETE с закодированным идентификатором', async () => {
    let calledUrl = '';
    let calledInit: RequestInit | undefined;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        calledUrl = String(input);
        calledInit = init;
        return new Response(null, { status: 204 });
      })
    );

    await deletePassengerRequest('request/1');

    expect(calledUrl).toBe('/api/passenger-requests/request%2F1');
    expect(calledInit?.method).toBe('DELETE');
  });

  it('бросает ошибку при неуспешном удалении', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({}, 403))
    );

    await expect(deletePassengerRequest('request-1')).rejects.toThrow('HTTP 403');
  });
});
