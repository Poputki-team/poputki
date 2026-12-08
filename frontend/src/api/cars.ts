export type Car = {
  id: string;
  make: string;
  model: string;
  color: string;
  year: number | null;
  createdAt: string;
  updatedAt: string;
};

export type CarInput = {
  make: string;
  model: string;
  color: string;
  year?: number | null;
};

async function readError(response: Response): Promise<string> {
  const data = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;

  return data?.error?.message ?? `Ошибка запроса: HTTP ${response.status}`;
}

export async function fetchMyCars(): Promise<Car[]> {
  const response = await fetch('/api/cars/me', {
    credentials: 'include',
  });

  if (!response.ok) throw new Error(await readError(response));

  const data = (await response.json()) as { cars: Car[] };
  return data.cars;
}

export async function createCar(input: CarInput): Promise<Car> {
  const response = await fetch('/api/cars', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!response.ok) throw new Error(await readError(response));

  const data = (await response.json()) as { car: Car };
  return data.car;
}

export async function deleteCar(id: string): Promise<void> {
  const response = await fetch(`/api/cars/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
  });

  if (!response.ok) throw new Error(await readError(response));
}
