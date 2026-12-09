import { http, HttpResponse } from 'msw';

import type { RideCardData } from '../components/RideCard/types';
import type { RideTemplate } from '../api/rideTemplates';

const MOCK_AUTHOR = {
  firstName: 'Булат',
  lastName: 'Дурдыев',
  avatarUrl: null as string | null,
  phone: '+79922378745',
  vkUrl: 'https://vk.com/boolaton',
};

const MOCK_FEED: RideCardData[] = [
  {
    id: 'mock-feed-driver',
    author: MOCK_AUTHOR,
    role: 'driver',
    direction: 'yugo-perm',
    date: '2026-12-05',
    departureAt: '2026-12-05T08:10:00+03:00',
    arrivalAt: '2026-12-05T10:20:00+03:00',
    from: 'ул. Спортивная',
    to: 'ост Верхние муллы',
    price: 500,
    seats: 3,
    description: 'Через Полуденную и Гознак',
  },
  {
    id: 'mock-feed-passenger',
    author: MOCK_AUTHOR,
    role: 'passenger',
    direction: 'perm-yugo',
    date: '2026-12-05',
    departureAt: '2026-12-05T18:00:00+03:00',
    arrivalAt: '2026-12-05T19:35:00+03:00',
    from: 'ост Хмели',
    to: 'д Полуденная',
    price: 700,
    seats: null,
    description: 'Обратно, могу выйти в Полуденной',
  },
  {
    id: 'mock-feed-stale-driver',
    author: MOCK_AUTHOR,
    role: 'driver',
    direction: 'perm-yugo',
    date: '2026-11-20',
    departureAt: '2026-11-20T08:10:00+03:00',
    arrivalAt: '2026-11-20T10:20:00+03:00',
    from: 'ост Верхние муллы',
    to: 'ул. Белинского',
    price: 450,
    seats: 2,
    description: 'Устаревший маршрут',
  },
  {
    id: 'mock-feed-stale-passenger',
    author: MOCK_AUTHOR,
    role: 'passenger',
    direction: 'yugo-perm',
    date: '2026-11-16',
    departureAt: '2026-11-16T18:00:00+03:00',
    arrivalAt: '2026-11-16T19:35:00+03:00',
    from: 'школа',
    to: 'Гознак',
    price: 650,
    seats: null,
    description: 'Устаревший маршрут',
  },
];

const MOCK_MY_RIDES = [
  {
    id: 'mock-my-ride',
    departureAt: '2026-12-05T10:00:00+03:00',
    price: '300.00',
    seatsTotal: 2,
    seatsAvailable: 2,
    description: 'Заберу из центра',
    driver: {
      firstName: 'Булат',
      lastName: 'Дурдыев',
      avatarUrl: null,
      phone: '+79922378745',
      vkUrl: 'https://vk.com/boolaton',
    },
    fromCity: { name: 'кафе Эдем' },
    toCity: { name: 'ост Больничный городок' },
  },
];

// Изменяемое состояние для шаблонов (чтобы PATCH/DELETE влияли на GET)
let templatesStore: RideTemplate[] = [
  {
    id: 'mock-template-driver',
    fromCityId: 'city-yugo',
    toCityId: 'city-perm',
    carId: 'car-1',
    departureTime: '08:00',
    fromPoint: 'ул. Спортивная',
    toPoint: 'ост Верхние муллы',
    price: '600.00',
    seatsTotal: 4,
    description: 'Утренний рейс',
    amenities: [],
    isActive: true,
    car: { id: 'car-1', make: 'Lada', model: 'Vesta', color: 'Белый', year: 2021 },
    fromCity: { id: 'city-yugo', name: 'Юго-Камский' },
    toCity: { id: 'city-perm', name: 'Пермь' },
    driver: { id: 'driver-1', firstName: 'Булат', lastName: 'Дурдыев', avatarUrl: null, phone: null, vkUrl: null },
  },
];

const MOCK_CARS = [
  { id: 'car-1', make: 'Lada', model: 'Vesta', color: 'Белый', year: 2021, createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
];

const MOCK_USER = {
  id: 'user-1',
  vkId: '123',
  firstName: 'Иван',
  lastName: 'Петров',
  email: null,
  avatarUrl: null,
  vkUrl: null,
  phone: null,
  bank: null,
  createdAt: '2026-01-01T00:00:00.000Z',
};

const MOCK_CITIES = [
  { id: 'city-perm', region: 'Пермский край', name: 'Пермь', type: 'город', municipality: null, latitude: 58.0, longitude: 56.3 },
  { id: 'city-yugo', region: 'Пермский край', name: 'Юго-Камский', type: 'посёлок', municipality: null, latitude: 56.7, longitude: 57.1 },
];

export function resetTemplatesStore() {
  templatesStore = [
    {
      id: 'mock-template-driver',
      fromCityId: 'city-yugo',
      toCityId: 'city-perm',
      carId: 'car-1',
      departureTime: '08:00',
      fromPoint: 'ул. Спортивная',
      toPoint: 'ост Верхние муллы',
      price: '600.00',
      seatsTotal: 4,
      description: 'Утренний рейс',
      amenities: [],
      isActive: true,
      car: { id: 'car-1', make: 'Lada', model: 'Vesta', color: 'Белый', year: 2021 },
      fromCity: { id: 'city-yugo', name: 'Юго-Камский' },
      toCity: { id: 'city-perm', name: 'Пермь' },
      driver: { id: 'driver-1', firstName: 'Булат', lastName: 'Дурдыев', avatarUrl: null, phone: null, vkUrl: null },
    },
  ];
}

export const handlers = [
  http.get('/api/feed', ({ request }) => {
    const url = new URL(request.url);
    const direction = url.searchParams.get('direction') ?? 'yugo-perm';
    const role = url.searchParams.get('role');
    let filtered = MOCK_FEED.filter((item) => item.direction === direction);
    // Попутчик видит только поездки водителей, водитель — только попутчиков
    if (role === 'passenger') {
      filtered = filtered.filter((item) => item.role === 'driver');
    } else if (role === 'driver') {
      filtered = filtered.filter((item) => item.role === 'passenger');
    }
    return HttpResponse.json({ items: filtered });
  }),

  http.get('/api/rides/me', () => {
    return HttpResponse.json({ rides: MOCK_MY_RIDES });
  }),

  http.delete('/api/rides/:id', () => {
    return new HttpResponse(null, { status: 204 });
  }),

  http.get('/api/ride-templates/me', () => {
    return HttpResponse.json({ templates: templatesStore });
  }),

  http.get('/api/cars/me', () => {
    return HttpResponse.json({ cars: MOCK_CARS });
  }),

  http.get('/api/auth/me', () => {
    return HttpResponse.json({ user: MOCK_USER });
  }),

  http.get('/api/cities', () => {
    return HttpResponse.json({ cities: MOCK_CITIES });
  }),

  http.post('/api/auth/logout', () => {
    return HttpResponse.json({ success: true });
  }),

  http.post('/api/ride-templates', async ({ request }) => {
    const body = await request.json();
    const newTemplate = {
      id: `mock-template-new-${Date.now()}`,
      ...body,
      driver: MOCK_AUTHOR,
      fromCity: { id: 'city-yugo', name: 'Юго-Камский' },
      toCity: { id: 'city-perm', name: 'Пермь' },
      car: MOCK_CARS[0],
    };
    templatesStore.push(newTemplate);
    return HttpResponse.json({ template: newTemplate });
  }),

  http.patch('/api/ride-templates/:id', async ({ request, params }) => {
    const body = await request.json();
    templatesStore = templatesStore.map((t) =>
      t.id === params.id ? { ...t, ...body } : t,
    );
    const updated = templatesStore.find((t) => t.id === params.id);
    return HttpResponse.json({ template: updated });
  }),

  http.delete('/api/ride-templates/:id', ({ params }) => {
    templatesStore = templatesStore.filter((t) => t.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),

  http.post('/api/ride-templates/:id/publish', async ({ params }) => {
    return HttpResponse.json(
      {
        ride: {
          id: 'mock-published-ride',
          templateId: params.id as string,
          driver: MOCK_AUTHOR,
          fromCity: { id: 'city-yugo', name: 'Юго-Камский' },
          toCity: { id: 'city-perm', name: 'Пермь' },
          car: MOCK_CARS[0],
          departureAt: '2026-12-06T08:00:00+03:00',
          price: '600.00',
          seatsTotal: 4,
          seatsAvailable: 4,
          status: 'PUBLISHED',
          description: 'Опубликованный утренний рейс',
          amenities: [],
          fromPoint: 'ул. Спортивная',
          toPoint: 'ост Верхние муллы',
        },
      },
      { status: 201 },
    );
  }),

  http.post('/api/passenger-requests', async ({ request }) => {
    const body = await request.json();
    return HttpResponse.json(
      {
        request: {
          id: 'mock-passenger-request',
          ...body,
          passenger: MOCK_AUTHOR,
          fromCity: { id: 'city-yugo', name: 'Юго-Камский' },
          toCity: { id: 'city-perm', name: 'Пермь' },
        },
      },
      { status: 201 },
    );
  }),
];
