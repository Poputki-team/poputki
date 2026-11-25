export type City = {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
};

export const CITIES: City[] = [
  { id: 'moscow', name: 'Москва', region: 'Москва', lat: 55.7558, lon: 37.6173 },
  {
    id: 'spb',
    name: 'Санкт-Петербург',
    region: 'Ленинградская область',
    lat: 59.9343,
    lon: 30.3351,
  },
  { id: 'kazan', name: 'Казань', region: 'Татарстан', lat: 55.7963, lon: 49.1088 },
  {
    id: 'nizhny',
    name: 'Нижний Новгород',
    region: 'Нижегородская область',
    lat: 56.3269,
    lon: 44.0059,
  },
  {
    id: 'ekb',
    name: 'Екатеринбург',
    region: 'Свердловская область',
    lat: 56.8389,
    lon: 60.6057,
  },
  { id: 'sochi', name: 'Сочи', region: 'Краснодарский край', lat: 43.5855, lon: 39.7231 },
  { id: 'krasnodar', name: 'Краснодар', region: 'Краснодарский край', lat: 45.0355, lon: 38.9753 },
  { id: 'voronezh', name: 'Воронеж', region: 'Воронежская область', lat: 51.672, lon: 39.1843 },
  {
    id: 'rostov',
    name: 'Ростов-на-Дону',
    region: 'Ростовская область',
    lat: 47.2225,
    lon: 39.7187,
  },
  { id: 'samara', name: 'Самара', region: 'Самарская область', lat: 53.1959, lon: 50.1002 },
  { id: 'yaroslavl', name: 'Ярославль', region: 'Ярославская область', lat: 57.6261, lon: 39.8845 },
  { id: 'tver', name: 'Тверь', region: 'Тверская область', lat: 56.8587, lon: 35.9176 },
  { id: 'vladimir', name: 'Владимир', region: 'Владимирская область', lat: 56.129, lon: 40.407 },
  { id: 'tula', name: 'Тула', region: 'Тульская область', lat: 54.1931, lon: 37.6178 },
];

export function getCity(id: string): City | undefined {
  return CITIES.find((city) => city.id === id);
}

export function cityName(id: string): string {
  return getCity(id)?.name ?? id;
}

/** Расстояние по прямой (формула гаверсинуса), округлённое до 10 км. */
export function distanceKm(from: City, to: City): number {
  const earthRadius = 6371;
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(to.lat - from.lat);
  const dLon = toRad(to.lon - from.lon);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.lat)) * Math.cos(toRad(to.lat)) * Math.sin(dLon / 2) ** 2;
  const distance = 2 * earthRadius * Math.asin(Math.sqrt(a));
  return Math.max(10, Math.round((distance * 1.15) / 10) * 10);
}

/** Время в пути при средней скорости ~75 км/ч, с запасом на остановки. */
export function durationMinutes(distance: number): number {
  return Math.max(30, Math.round((distance / 75) * 60));
}

export const POPULAR_ROUTES: Array<{ from: string; to: string; price: number }> = [
  { from: 'moscow', to: 'spb', price: 1200 },
  { from: 'moscow', to: 'kazan', price: 1500 },
  { from: 'moscow', to: 'nizhny', price: 900 },
  { from: 'spb', to: 'moscow', price: 1200 },
  { from: 'moscow', to: 'tula', price: 400 },
  { from: 'kazan', to: 'samara', price: 700 },
];
