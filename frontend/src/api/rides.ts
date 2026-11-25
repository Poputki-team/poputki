import { distanceKm, durationMinutes, getCity } from '../lib/cities';
import type {
  Amenity,
  Booking,
  BookingWithRide,
  Car,
  CreateRideInput,
  Driver,
  DriverProfile,
  Ride,
  RideFilters,
} from './types';

const RIDES_KEY = 'poputki.rides.v2';
const BOOKINGS_KEY = 'poputki.bookings.v2';

function delay(ms = 180): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function at(daysAhead: number, hour: number, minute: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

const DRIVERS: Driver[] = [
  {
    id: 'driver-1',
    firstName: 'Михаил',
    lastName: 'Плаксин',
    rating: 4.9,
    ridesCount: 128,
    verified: true,
    bio: 'Даешь больше поездок хороших и разных',
    avatarUrl: 'https://www.hse.ru/pubs/share/thumb/900621601:c1293x1293+395+51:r380x380!.jpg',
    vkUrl:
      'https://vk.ru/search?q=%D0%9C%D0%B8%D1%85%D0%B0%D0%B8%D0%BB%20%D0%9F%D0%BB%D0%B0%D0%BA%D1%81%D0%B8%D0%BD&z=video-228506874_456239027',
    phone: '+7 916 214-33-08',
    bank: 'sber',
  },
  {
    id: 'driver-2',
    firstName: 'Евгений',
    lastName: 'Морозов',
    rating: 5,
    ridesCount: 64,
    verified: true,
    bio: 'Если вы щас это не выучите, вы потом так попадете...',
    avatarUrl: 'https://www.hse.ru/pubs/share/thumb/902875551:c380x380+0+0:r380x380!',
    vkUrl: 'https://www.hse.ru/pubs/share/thumb/902875551:c380x380+0+0:r380x380!',
    phone: '+7 921 555-19-42',
    bank: 'tbank',
  },
  {
    id: 'driver-3',
    firstName: 'Людмила',
    lastName: 'Лядова',
    rating: 4.8,
    ridesCount: 212,
    verified: true,
    bio: 'Короче вчера мне опять какой то пидр программист лям за комуналку выписал, ну я и сказала ему все что думала.',
    avatarUrl: 'https://www.hse.ru/pubs/share/thumb/894663294:c720x720+0+0:r380x380!.jpeg',
    vkUrl: 'https://vk.ru/ln_lyadova',
    phone: '+7 903 771-02-56',
    bank: 'vtb',
  },
  {
    id: 'driver-4',
    firstName: 'Владлена',
    lastName: 'Марквирер',
    rating: 4.95,
    ridesCount: 87,
    verified: false,
    bio: 'Не выполнена индексация: структура узла списка и сам список – неверны',
    avatarUrl: 'https://www.hse.ru/pubs/share/thumb/896909200:c190x190+0+0:r380x380!',
    vkUrl: 'https://vk.ru/id91876426',
    phone: '+7 926 480-11-73',
    bank: 'alfa',
  },
  {
    id: 'driver-5',
    firstName: 'Марина',
    lastName: 'Радионова',
    rating: 4.7,
    ridesCount: 35,
    verified: true,
    bio: 'Проявляем чудеса женской логики',
    avatarUrl: 'https://www.hse.ru/pubs/share/thumb/1152761204:c380x380+0+0:r380x380!',
    vkUrl: 'https://vk.ru/id486932671',
    phone: '+7 917 302-64-90',
    bank: 'sber',
  },
  {
    id: 'driver-6',
    firstName: 'Вадим',
    lastName: 'Docent Кушев',
    rating: 4.99,
    ridesCount: 156,
    verified: true,
    bio: 'Покупайте рюкзаки',
    avatarUrl: 'https://www.hse.ru/pubs/share/thumb/894662849:c720x720+0+0:r380x380!',
    vkUrl: 'https://vk.ru/id11876163',
    phone: '+7 911 208-77-31',
    bank: 'gazprom',
  },
];

const CARS: Car[] = [
  { make: 'Volkswagen', model: 'Passat', color: 'Серый', year: 2019 },
  { make: 'Toyota', model: 'Camry', color: 'Белый', year: 2021 },
  { make: 'Skoda', model: 'Octavia', color: 'Синий', year: 2018 },
  { make: 'Hyundai', model: 'Tucson', color: 'Чёрный', year: 2022 },
  { make: 'Kia', model: 'Rio', color: 'Красный', year: 2017 },
  { make: 'Lada', model: 'Vesta', color: 'Серебристый', year: 2020 },
];

type Seed = {
  from: string;
  to: string;
  daysAhead: number;
  hour: number;
  minute: number;
  pricePerSeat: number;
  seatsTotal: number;
  seatsAvailable: number;
  driver: number;
  car: number;
  amenities: Amenity[];
  description: string;
};

const SEEDS: Seed[] = [
  {
    from: 'moscow',
    to: 'spb',
    daysAhead: 1,
    hour: 7,
    minute: 30,
    pricePerSeat: 1300,
    seatsTotal: 3,
    seatsAvailable: 2,
    driver: 0,
    car: 0,
    amenities: ['luggage', 'music', 'wifi'],
    description: 'Выезжаю от метро Спортивная. Остановка в Твери на 15 минут.',
  },
  {
    from: 'moscow',
    to: 'spb',
    daysAhead: 1,
    hour: 18,
    minute: 0,
    pricePerSeat: 1500,
    seatsTotal: 3,
    seatsAvailable: 3,
    driver: 1,
    car: 1,
    amenities: ['animals', 'luggage', 'childSeat'],
    description: 'Комфортный седан, в салоне не курят. Можно с ребёнком.',
  },
  {
    from: 'spb',
    to: 'moscow',
    daysAhead: 2,
    hour: 9,
    minute: 0,
    pricePerSeat: 1200,
    seatsTotal: 4,
    seatsAvailable: 4,
    driver: 2,
    car: 2,
    amenities: ['luggage', 'music'],
    description: 'Обратная поездка, беру до 3 попутчиков. Багажник свободен.',
  },
  {
    from: 'moscow',
    to: 'kazan',
    daysAhead: 2,
    hour: 6,
    minute: 45,
    pricePerSeat: 1800,
    seatsTotal: 3,
    seatsAvailable: 1,
    driver: 2,
    car: 3,
    amenities: ['luggage', 'wifi', 'music'],
    description: 'Дальняя поездка, выезд ранний. Остановки каждые 2–3 часа.',
  },
  {
    from: 'moscow',
    to: 'nizhny',
    daysAhead: 1,
    hour: 15,
    minute: 30,
    pricePerSeat: 1000,
    seatsTotal: 2,
    seatsAvailable: 2,
    driver: 4,
    car: 5,
    amenities: ['luggage'],
    description: 'Еду на выходные. Возьму 1–2 человека, без больших сумок.',
  },
  {
    from: 'kazan',
    to: 'moscow',
    daysAhead: 3,
    hour: 10,
    minute: 0,
    pricePerSeat: 1700,
    seatsTotal: 3,
    seatsAvailable: 3,
    driver: 5,
    car: 4,
    amenities: ['animals', 'luggage', 'music'],
    description: 'Со мной едет небольшая собака. Она спит всю дорогу.',
  },
  {
    from: 'moscow',
    to: 'tula',
    daysAhead: 1,
    hour: 19,
    minute: 15,
    pricePerSeat: 450,
    seatsTotal: 3,
    seatsAvailable: 3,
    driver: 3,
    car: 2,
    amenities: ['music'],
    description: 'Быстрая поездка после работы. Заберу от метро.',
  },
  {
    from: 'moscow',
    to: 'yaroslavl',
    daysAhead: 2,
    hour: 8,
    minute: 30,
    pricePerSeat: 700,
    seatsTotal: 4,
    seatsAvailable: 3,
    driver: 1,
    car: 1,
    amenities: ['luggage', 'childSeat', 'animals'],
    description: 'Поездка с остановкой в Сергиевом Посаде по желанию.',
  },
  {
    from: 'voronezh',
    to: 'moscow',
    daysAhead: 2,
    hour: 17,
    minute: 0,
    pricePerSeat: 900,
    seatsTotal: 3,
    seatsAvailable: 2,
    driver: 0,
    car: 0,
    amenities: ['luggage', 'music'],
    description: 'Выезд от центра. В Москве смогу довезти до метро.',
  },
  {
    from: 'krasnodar',
    to: 'sochi',
    daysAhead: 3,
    hour: 9,
    minute: 30,
    pricePerSeat: 800,
    seatsTotal: 4,
    seatsAvailable: 4,
    driver: 5,
    car: 3,
    amenities: ['animals', 'luggage'],
    description: 'Едем к морю! Места есть, багажник вместительный.',
  },
  {
    from: 'ekb',
    to: 'kazan',
    daysAhead: 4,
    hour: 7,
    minute: 0,
    pricePerSeat: 1400,
    seatsTotal: 3,
    seatsAvailable: 3,
    driver: 4,
    car: 5,
    amenities: ['luggage', 'music'],
    description: 'Ранний выезд, чтобы не стоять в пробках.',
  },
  {
    from: 'moscow',
    to: 'vladimir',
    daysAhead: 1,
    hour: 12,
    minute: 0,
    pricePerSeat: 500,
    seatsTotal: 3,
    seatsAvailable: 2,
    driver: 3,
    car: 4,
    amenities: ['music', 'wifi'],
    description: 'Дневная поездка, возьму попутчиков без крупного багажа.',
  },
];

function createSeedRides(): Ride[] {
  return SEEDS.map((seed, index) => {
    const from = getCity(seed.from);
    const to = getCity(seed.to);
    const distance = from && to ? distanceKm(from, to) : 500;
    return {
      id: `seed-ride-${index + 1}`,
      from: seed.from,
      to: seed.to,
      departureAt: at(seed.daysAhead, seed.hour, seed.minute),
      pricePerSeat: seed.pricePerSeat,
      seatsTotal: seed.seatsTotal,
      seatsAvailable: seed.seatsAvailable,
      driver: DRIVERS[seed.driver] ?? DRIVERS[0]!,
      car: CARS[seed.car] ?? CARS[0]!,
      description: seed.description,
      amenities: seed.amenities,
      distanceKm: distance,
      durationMinutes: durationMinutes(distance),
      createdAt: new Date().toISOString(),
    };
  });
}

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // В приватном режиме localStorage может быть недоступен — работаем в памяти.
  }
}

let ridesCache: Ride[] | null = null;
let bookingsCache: Booking[] | null = null;

/** Дополняет сохранённые профили водителей новыми полями из демо-данных. */
function hydrateDriver(driver: Driver): Driver {
  const seed = DRIVERS.find((item) => item.id === driver.id);
  return seed ? { ...seed, ...driver } : driver;
}

function loadRides(): Ride[] {
  if (ridesCache) return ridesCache;
  const stored = readJson<Ride[]>(RIDES_KEY);
  if (Array.isArray(stored) && stored.length > 0) {
    const hydrated = stored.map((ride) => ({ ...ride, driver: hydrateDriver(ride.driver) }));
    ridesCache = hydrated;
    return hydrated;
  }
  const seeded = createSeedRides();
  ridesCache = seeded;
  writeJson(RIDES_KEY, seeded);
  return seeded;
}

function saveRides(rides: Ride[]): void {
  ridesCache = rides;
  writeJson(RIDES_KEY, rides);
}

function loadBookings(): Booking[] {
  if (bookingsCache) return bookingsCache;
  const stored = readJson<Booking[]>(BOOKINGS_KEY);
  bookingsCache = Array.isArray(stored) ? stored : [];
  return bookingsCache;
}

function saveBookings(bookings: Booking[]): void {
  bookingsCache = bookings;
  writeJson(BOOKINGS_KEY, bookings);
}

function isSameLocalDay(iso: string, dateInput: string): boolean {
  const date = new Date(iso);
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}` === dateInput;
}

export async function fetchRides(filters: RideFilters = {}): Promise<Ride[]> {
  await delay();
  const now = Date.now();
  return loadRides()
    .filter((ride) => new Date(ride.departureAt).getTime() > now)
    .filter((ride) => (filters.from ? ride.from === filters.from : true))
    .filter((ride) => (filters.to ? ride.to === filters.to : true))
    .filter((ride) => (filters.date ? isSameLocalDay(ride.departureAt, filters.date) : true))
    .sort((a, b) => new Date(a.departureAt).getTime() - new Date(b.departureAt).getTime());
}

export async function fetchRide(id: string): Promise<Ride | null> {
  await delay(120);
  return loadRides().find((ride) => ride.id === id) ?? null;
}

export async function fetchDriverProfile(id: string): Promise<DriverProfile | null> {
  await delay(150);
  const rides = loadRides();
  const driver =
    DRIVERS.find((item) => item.id === id) ??
    rides.map((ride) => ride.driver).find((item) => item.id === id) ??
    null;

  if (!driver) return null;

  const now = Date.now();
  return {
    driver: hydrateDriver(driver),
    rides: rides
      .filter((ride) => ride.driver.id === id && new Date(ride.departureAt).getTime() > now)
      .sort((a, b) => new Date(a.departureAt).getTime() - new Date(b.departureAt).getTime()),
  };
}

export async function createRide(input: CreateRideInput, driver: Driver): Promise<Ride> {
  await delay(250);
  const from = getCity(input.from);
  const to = getCity(input.to);
  if (!from || !to || input.from === input.to) {
    throw new Error('Некорректный маршрут');
  }
  const distance = distanceKm(from, to);
  const ride: Ride = {
    id: `ride-${crypto.randomUUID()}`,
    from: input.from,
    to: input.to,
    departureAt: input.departureAt,
    pricePerSeat: input.pricePerSeat,
    seatsTotal: input.seatsTotal,
    seatsAvailable: input.seatsTotal,
    driver,
    car: input.car,
    description: input.description,
    amenities: input.amenities,
    distanceKm: distance,
    durationMinutes: durationMinutes(distance),
    createdAt: new Date().toISOString(),
  };
  saveRides([ride, ...loadRides()]);
  return ride;
}

export async function bookRide(
  rideId: string,
  seats: number,
  userId: string
): Promise<{ ride: Ride; booking: Booking }> {
  await delay(250);
  const rides = loadRides();
  const ride = rides.find((item) => item.id === rideId);
  if (!ride) throw new Error('Поездка не найдена');
  if (ride.seatsAvailable < seats) throw new Error('Недостаточно свободных мест');

  const updated: Ride = { ...ride, seatsAvailable: ride.seatsAvailable - seats };
  saveRides(rides.map((item) => (item.id === rideId ? updated : item)));

  const booking: Booking = {
    id: `booking-${crypto.randomUUID()}`,
    rideId,
    userId,
    seats,
    createdAt: new Date().toISOString(),
  };
  saveBookings([booking, ...loadBookings()]);
  return { ride: updated, booking };
}

export async function fetchBookings(userId: string): Promise<BookingWithRide[]> {
  await delay(150);
  const rides = loadRides();
  return loadBookings()
    .filter((booking) => booking.userId === userId)
    .map((booking) => {
      const ride = rides.find((item) => item.id === booking.rideId);
      return ride ? { booking, ride } : null;
    })
    .filter((item): item is BookingWithRide => item !== null)
    .sort(
      (a, b) => new Date(b.booking.createdAt).getTime() - new Date(a.booking.createdAt).getTime()
    );
}

export async function fetchMyRides(userId: string): Promise<Ride[]> {
  await delay(150);
  return loadRides()
    .filter((ride) => ride.driver.id === userId)
    .sort((a, b) => new Date(a.departureAt).getTime() - new Date(b.departureAt).getTime());
}
