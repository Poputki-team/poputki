import type { RideCardData } from '../components/RideCard/types';
import type { RideDirection } from '../lib/route';

export type PassengerRequestInput = {
  fromCityId: string;
  toCityId: string;
  departureFrom: string;
  departureTo?: string;
  price?: string;
  description?: string | null;
};

export type PassengerRequest = {
  id: string;
  fromCityId: string;
  toCityId: string;
  departureFrom: string;
  departureTo: string | null;
  price: string | null;
  description: string | null;
  status: 'ACTIVE' | 'CLOSED' | 'CANCELLED' | 'EXPIRED';
  fromCity: { id: string; name: string };
  toCity: { id: string; name: string };
  passenger: {
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
    phone: string | null;
    vkUrl: string | null;
  };
};

async function readError(response: Response): Promise<string> {
  const data = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;

  return data?.error?.message ?? `Ошибка запроса: HTTP ${response.status}`;
}

export async function createPassengerRequest(
  input: PassengerRequestInput
): Promise<PassengerRequest> {
  const response = await fetch('/api/passenger-requests', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!response.ok) throw new Error(await readError(response));

  const data = (await response.json()) as { request: PassengerRequest };
  return data.request;
}

function directionFor(from: string, to: string): RideDirection | null {
  const start = from.trim().toLocaleLowerCase('ru-RU');
  const end = to.trim().toLocaleLowerCase('ru-RU');

  if (start === 'юго-камский' && end === 'пермь') return 'yugo-perm';
  if (start === 'пермь' && end === 'юго-камский') return 'perm-yugo';

  return null;
}

function toCard(request: PassengerRequest): RideCardData | null {
  const direction = directionFor(request.fromCity.name, request.toCity.name);
  if (!direction) return null;

  return {
    id: request.id,
    author: request.passenger,
    role: 'passenger',
    direction,
    date: request.departureFrom.slice(0, 10),
    departureAt: request.departureFrom,
    arrivalAt: request.departureTo,
    from: request.fromCity.name,
    to: request.toCity.name,
    price: request.price != null ? Number(request.price) : null,
    seats: null,
    description: request.description,
  };
}

export async function fetchMyPassengerRequests(): Promise<RideCardData[]> {
  const response = await fetch('/api/passenger-requests/me', {
    credentials: 'include',
  });

  if (!response.ok) throw new Error(await readError(response));

  const data = (await response.json()) as { requests: PassengerRequest[] };
  return data.requests
    .map(toCard)
    .filter((request): request is RideCardData => request !== null);
}

export async function deletePassengerRequest(id: string): Promise<void> {
  const response = await fetch(`/api/passenger-requests/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
  });

  if (!response.ok) throw new Error(await readError(response));
}
