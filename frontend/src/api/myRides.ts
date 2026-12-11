import type { RideCardData } from '../components/RideCard/types';

type ApiRide = {
  id: string;
  templateId: string | null;
  departureAt: string;
  createdAt?: string;
  price: string;
  seatsTotal: number;
  seatsAvailable: number;
  description: string | null;
  fromPoint?: string | null;
  toPoint?: string | null;
  driver: {
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
    phone: string | null;
    vkUrl: string | null;
  };
  fromCity: { name: string };
  toCity: { name: string };
};

function directionFor(from: string, to: string): RideCardData['direction'] | null {
  const start = from.trim().toLocaleLowerCase('ru-RU');
  const end = to.trim().toLocaleLowerCase('ru-RU');

  if (start === 'юго-камский' && end === 'пермь') return 'yugo-perm';
  if (start === 'пермь' && end === 'юго-камский') return 'perm-yugo';

  return null;
}

function toCard(ride: ApiRide): RideCardData | null {
  const direction = directionFor(ride.fromCity.name, ride.toCity.name);
  if (!direction) return null;

  return {
    id: ride.id,
    templateId: ride.templateId,
    author: ride.driver,
    role: 'driver',
    direction,
    date: ride.departureAt.slice(0, 10),
    departureAt: ride.departureAt,
    arrivalAt: null,
    from: ride.fromPoint?.trim() || ride.fromCity.name,
    to: ride.toPoint?.trim() || ride.toCity.name,
    price: Number(ride.price),
    seats: ride.seatsAvailable,
    description: ride.description,
    createdAt: ride.createdAt,
  };
}

export async function fetchMyRides(): Promise<RideCardData[]> {
  const response = await fetch('/api/rides/me', {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`Не удалось загрузить поездки: HTTP ${response.status}`);
  }

  const data = (await response.json()) as { rides: ApiRide[] };
  return data.rides.map(toCard).filter((ride): ride is RideCardData => ride !== null);
}

export async function deleteMyRide(id: string): Promise<void> {
  const response = await fetch(`/api/rides/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`Не удалось удалить поездку: HTTP ${response.status}`);
  }
}
