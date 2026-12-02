import type { RideAuthor, RideCardData, RideTemplateSeed } from '../components/RideCard/types';
import { PERM_POINTS, YUGO_KAMSKY_POINTS } from './route';

/**
 * TODO(backend): заменить на данные API поездок.
 * Пока бэка нет, лента и шаблоны берутся из одного общего мок-источника,
 * чтобы опубликованный шаблон появлялся в ленте.
 */
export const MOCK_AUTHOR: RideAuthor = {
  firstName: 'Булат',
  lastName: 'Дурдыев',
  avatarUrl: '/avatar.svg',
  phone: '+79922378745',
  vkUrl: 'https://vk.com/boolaton',
};

/** Точки маршрутов Юго-Камский ↔ Пермь для подсказок в полях «Откуда» и «Куда». */
export const MOCK_ROUTE_POINTS = [...YUGO_KAMSKY_POINTS, ...PERM_POINTS] as const;

function toLocalDate(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, '0');
  const day = String(value.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function shiftMinutes(minutes: number): Date {
  return new Date(Date.now() + minutes * 60_000);
}

const FEED_DEPARTURE = shiftMinutes(20);
const FEED_ARRIVAL = new Date(FEED_DEPARTURE.getTime() + 130 * 60_000);

const SECOND_FEED_DEPARTURE = shiftMinutes(180);
const SECOND_FEED_ARRIVAL = new Date(SECOND_FEED_DEPARTURE.getTime() + 95 * 60_000);

const STALE_DRIVER_DEPARTURE = shiftMinutes(-5 * 24 * 60);
const STALE_DRIVER_ARRIVAL = new Date(STALE_DRIVER_DEPARTURE.getTime() + 110 * 60_000);

const STALE_PASSENGER_DEPARTURE = shiftMinutes(-9 * 24 * 60);
const STALE_PASSENGER_ARRIVAL = new Date(STALE_PASSENGER_DEPARTURE.getTime() + 125 * 60_000);

const MY_RIDE_DEPARTURE = shiftMinutes(18 * 60);
const MY_RIDE_ARRIVAL = new Date(MY_RIDE_DEPARTURE.getTime() + 60 * 60_000);

/** Лента: есть поездки обеих ролей и обоих направлений, включая прошедшие. */
export const MOCK_FEED_RIDES: RideCardData[] = [
  {
    id: 'mock-feed-driver',
    author: MOCK_AUTHOR,
    role: 'driver',
    direction: 'yugo-perm',
    date: toLocalDate(FEED_DEPARTURE),
    departureAt: FEED_DEPARTURE.toISOString(),
    arrivalAt: FEED_ARRIVAL.toISOString(),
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
    date: toLocalDate(SECOND_FEED_DEPARTURE),
    departureAt: SECOND_FEED_DEPARTURE.toISOString(),
    arrivalAt: SECOND_FEED_ARRIVAL.toISOString(),
    from: 'ост Хмели',
    to: 'д Полуденная',
    price: 700,
    description: 'Обратно, могу выйти в Полуденной',
  },
  {
    id: 'mock-feed-stale-driver',
    author: MOCK_AUTHOR,
    role: 'driver',
    direction: 'perm-yugo',
    date: toLocalDate(STALE_DRIVER_DEPARTURE),
    departureAt: STALE_DRIVER_DEPARTURE.toISOString(),
    arrivalAt: STALE_DRIVER_ARRIVAL.toISOString(),
    from: 'ост Верхние муллы',
    to: 'ул. Белинского',
    price: 450,
    seats: 2,
    description: 'Устаревший маршрут: рейс уже прошёл',
  },
  {
    id: 'mock-feed-stale-passenger',
    author: MOCK_AUTHOR,
    role: 'passenger',
    direction: 'yugo-perm',
    date: toLocalDate(STALE_PASSENGER_DEPARTURE),
    departureAt: STALE_PASSENGER_DEPARTURE.toISOString(),
    arrivalAt: STALE_PASSENGER_ARRIVAL.toISOString(),
    from: 'школа',
    to: 'Гознак',
    price: 650,
    description: 'Устаревший маршрут: рейс уже прошёл',
  },
];

export const MOCK_MY_RIDES: RideCardData[] = [
  {
    id: 'mock-my-ride',
    author: MOCK_AUTHOR,
    role: 'driver',
    direction: 'yugo-perm',
    date: toLocalDate(MY_RIDE_DEPARTURE),
    departureAt: MY_RIDE_DEPARTURE.toISOString(),
    arrivalAt: MY_RIDE_ARRIVAL.toISOString(),
    from: 'кафе Эдем',
    to: 'ост Больничный городок',
    price: 300,
    seats: 2,
    description: 'Заберу из центра Юго-Камского',
  },
];

/**
 * Шаблоны намеренно не содержат поле date — дата подставляется при показе.
 * Время хранится на фиксированной якоре-дате, важны только часы и минуты.
 * В списке есть шаблоны обеих ролей и обоих направлений.
 */
export const MOCK_TEMPLATES: RideTemplateSeed[] = [
  {
    id: 'mock-template-driver',
    author: MOCK_AUTHOR,
    role: 'driver',
    direction: 'yugo-perm',
    departureAt: '1970-01-01T07:30:00',
    arrivalAt: '1970-01-01T08:50:00',
    from: 'ул. Спортивная',
    to: 'ост Верхние муллы',
    price: 600,
    seats: 4,
    description: 'Утренний рейс через Полуденную и Гознак',
  },
  {
    id: 'mock-template-driver-back',
    author: MOCK_AUTHOR,
    role: 'driver',
    direction: 'perm-yugo',
    departureAt: '1970-01-01T18:00:00',
    arrivalAt: '1970-01-01T19:20:00',
    from: 'ост Хмели',
    to: 'кафе Эдем',
    price: 600,
    seats: 3,
    description: 'Вечерний рейс из Перми',
  },
  {
    id: 'mock-template-passenger',
    author: MOCK_AUTHOR,
    role: 'passenger',
    direction: 'perm-yugo',
    departureAt: '1970-01-01T18:00:00',
    arrivalAt: '1970-01-01T19:20:00',
    from: 'ост Больничный городок',
    to: 'ул. Белинского',
    price: 600,
    description: 'Вечерний обратный рейс',
  },
  {
    id: 'mock-template-passenger-forward',
    author: MOCK_AUTHOR,
    role: 'passenger',
    direction: 'yugo-perm',
    departureAt: '1970-01-01T06:30:00',
    arrivalAt: '1970-01-01T07:45:00',
    from: 'школа',
    to: 'Гознак',
    price: 550,
    description: 'Утренний рейс на работу',
  },
];
