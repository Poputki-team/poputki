import { afterEach, describe, expect, it, vi } from 'vitest';

import { deleteMyRide, fetchMyRides } from './myRides';

afterEach(() => {
  vi.unstubAllGlobals();
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function makeRide(overrides: Record<string, unknown> = {}) {
  return {
    id: 'ride-1',
    templateId: 'template-1',
    departureAt: '2026-12-05T08:10:00+03:00',
    createdAt: '2026-12-01T00:00:00.000Z',
    price: '500.00',
    seatsTotal: 3,
    seatsAvailable: 2,
    description: 'Утренний рейс',
    fromPoint: 'школа',
    toPoint: 'Гознак',
    driver: {
      firstName: 'Иван',
      lastName: 'Петров',
      avatarUrl: null,
      phone: '+79990000000',
      vkUrl: 'https://vk.com/ivan',
    },
    fromCity: { name: 'Юго-Камский' },
    toCity: { name: 'Пермь' },
    ...overrides,
  };
}

describe('fetchMyRides', () => {
  it('преобразует поездку API в карточку', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ rides: [makeRide()] }))
    );

    const [ride] = await fetchMyRides();

    expect(ride).toMatchObject({
      id: 'ride-1',
      templateId: 'template-1',
      role: 'driver',
      direction: 'yugo-perm',
      date: '2026-12-05',
      from: 'школа',
      to: 'Гознак',
      price: 500,
      seats: 2,
    });
    expect(ride.author.firstName).toBe('Иван');
  });

  it('определяет обратное направление', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          rides: [
            makeRide({
              fromCity: { name: 'Пермь' },
              toCity: { name: 'Юго-Камский' },
            }),
          ],
        })
      )
    );

    const [ride] = await fetchMyRides();

    expect(ride.direction).toBe('perm-yugo');
  });

  it('подставляет город, если точка маршрута не задана', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ rides: [makeRide({ fromPoint: '  ', toPoint: null })] }))
    );

    const [ride] = await fetchMyRides();

    expect(ride.from).toBe('Юго-Камский');
    expect(ride.to).toBe('Пермь');
  });

  it('пропускает поездки с неизвестным направлением', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        jsonResponse({
          rides: [
            makeRide(),
            makeRide({
              id: 'ride-2',
              fromCity: { name: 'Москва' },
              toCity: { name: 'Казань' },
            }),
          ],
        })
      )
    );

    const rides = await fetchMyRides();

    expect(rides.map((ride) => ride.id)).toEqual(['ride-1']);
  });

  it('бросает ошибку при неуспешном ответе', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({}, 500))
    );

    await expect(fetchMyRides()).rejects.toThrow('HTTP 500');
  });
});

describe('deleteMyRide', () => {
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

    await deleteMyRide('ride/1');

    expect(calledUrl).toBe('/api/rides/ride%2F1');
    expect(calledInit?.method).toBe('DELETE');
    expect(calledInit?.credentials).toBe('include');
  });

  it('бросает ошибку при неуспешном удалении', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({}, 404))
    );

    await expect(deleteMyRide('ride-1')).rejects.toThrow('HTTP 404');
  });
});
