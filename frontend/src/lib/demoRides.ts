import type { RideAuthor, RideCardData } from '../components/RideCard/types';

/**
 * ДЕМО-ДАННЫЕ для визуальной проверки карточек.
 * Автор — реальные данные профиля из src/auth/localAuth.ts.
 * Маршруты, цены и описания помечены как демонстрационные.
 */
const DEMO_AUTHOR: RideAuthor = {
  firstName: 'Булат',
  lastName: 'Дурдыев',
  avatarUrl: '/avatar.svg',
  phone: '+79922378745',
  vkUrl: 'https://vk.com/boolaton',
};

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

const MY_RIDE_DEPARTURE = shiftMinutes(18 * 60);
const MY_RIDE_ARRIVAL = new Date(MY_RIDE_DEPARTURE.getTime() + 60 * 60_000);

const TEMPLATE_DEPARTURE = shiftMinutes(30 * 60);
const TEMPLATE_ARRIVAL = new Date(TEMPLATE_DEPARTURE.getTime() + 75 * 60_000);

export const DEMO_FEED_RIDES: RideCardData[] = [
  {
    id: 'demo-feed-driver',
    author: DEMO_AUTHOR,
    role: 'driver',
    direction: 'yugo-perm',
    date: toLocalDate(FEED_DEPARTURE),
    departureAt: FEED_DEPARTURE.toISOString(),
    arrivalAt: FEED_ARRIVAL.toISOString(),
    from: 'Казань',
    to: 'Набережные Челны',
    price: 500,
    seats: 3,
    description: 'Демо: багаж небольшой, без животных',
  },
  {
    id: 'demo-feed-passenger',
    author: DEMO_AUTHOR,
    role: 'passenger',
    direction: 'yugo-perm',
    date: toLocalDate(SECOND_FEED_DEPARTURE),
    departureAt: SECOND_FEED_DEPARTURE.toISOString(),
    arrivalAt: SECOND_FEED_ARRIVAL.toISOString(),
    from: 'Москва',
    to: 'Тула',
    price: 700,
    description: 'Демо: одно место в легковой машине',
  },
];

export const DEMO_MY_RIDES: RideCardData[] = [
  {
    id: 'demo-my-ride',
    author: DEMO_AUTHOR,
    role: 'driver',
    direction: 'yugo-perm',
    date: toLocalDate(MY_RIDE_DEPARTURE),
    departureAt: MY_RIDE_DEPARTURE.toISOString(),
    arrivalAt: MY_RIDE_ARRIVAL.toISOString(),
    from: 'Казань',
    to: 'Иннополис',
    price: 300,
    seats: 2,
    description: 'Демо: заберу от метро «Козья слобода»',
  },
];

export const DEMO_TEMPLATES: RideCardData[] = [
  {
    id: 'demo-template',
    author: DEMO_AUTHOR,
    role: 'driver',
    direction: 'yugo-perm',
    date: toLocalDate(TEMPLATE_DEPARTURE),
    departureAt: TEMPLATE_DEPARTURE.toISOString(),
    arrivalAt: TEMPLATE_ARRIVAL.toISOString(),
    from: 'Казань',
    to: 'Аэропорт Казань',
    price: 800,
    seats: 4,
    description: 'Демо: шаблон для утренних рейсов',
  },
];
