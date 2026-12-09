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
