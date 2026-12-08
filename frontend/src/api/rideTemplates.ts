export type RideTemplate = {
  id: string;
  fromCityId: string;
  toCityId: string;
  carId: string;
  departureTime: string;
  fromPoint: string;
  toPoint: string;
  price: string;
  seatsTotal: number;
  description: string | null;
  amenities: string[];
  isActive: boolean;
  car: {
    id: string;
    make: string;
    model: string;
    color: string;
    year: number | null;
  };
  fromCity: { id: string; name: string };
  toCity: { id: string; name: string };
  driver: {
    id: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
    phone: string | null;
    vkUrl: string | null;
  };
};

export type RideTemplateInput = {
  fromCityId: string;
  toCityId: string;
  carId: string;
  departureTime: string;
  fromPoint: string;
  toPoint: string;
  price: string;
  seatsTotal: number;
  description: string | null;
  amenities: string[];
};

export type RideTemplatePatch = Partial<RideTemplateInput> & {
  isActive?: boolean;
};

async function errorMessage(response: Response): Promise<string> {
  const data = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;

  return data?.error?.message ?? `Ошибка запроса: HTTP ${response.status}`;
}

export async function fetchMyRideTemplates(): Promise<RideTemplate[]> {
  const response = await fetch('/api/ride-templates/me', {
    credentials: 'include',
  });

  if (!response.ok) throw new Error(await errorMessage(response));

  const data = (await response.json()) as { templates: RideTemplate[] };
  return data.templates;
}

export async function createRideTemplate(input: RideTemplateInput): Promise<RideTemplate> {
  const response = await fetch('/api/ride-templates', {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!response.ok) throw new Error(await errorMessage(response));

  const data = (await response.json()) as { template: RideTemplate };
  return data.template;
}

export async function updateRideTemplate(
  id: string,
  input: RideTemplatePatch
): Promise<RideTemplate> {
  const response = await fetch(`/api/ride-templates/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  });

  if (!response.ok) throw new Error(await errorMessage(response));

  const data = (await response.json()) as { template: RideTemplate };
  return data.template;
}

export async function deleteRideTemplate(id: string): Promise<void> {
  const response = await fetch(`/api/ride-templates/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    credentials: 'include',
  });

  if (!response.ok) throw new Error(await errorMessage(response));
}

export async function publishRideTemplate(id: string, departureAt: string): Promise<void> {
  const response = await fetch(`/api/ride-templates/${encodeURIComponent(id)}/publish`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ departureAt }),
  });

  if (!response.ok) throw new Error(await errorMessage(response));
}
