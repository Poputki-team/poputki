// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';

import { TemplatesPage } from './TemplatesPage';

const REQUEST = {
  id: 'request-1',
  fromCityId: 'city-yugo',
  toCityId: 'city-perm',
  departureFrom: '2026-12-10T05:30:00.000Z',
  departureTo: null,
  price: '300.00',
  description: 'Нужно утром на работу',
  status: 'ACTIVE',
  fromCity: { id: 'city-yugo', name: 'Юго-Камский' },
  toCity: { id: 'city-perm', name: 'Пермь' },
  passenger: {
    id: 'user-1',
    firstName: 'Анна',
    lastName: 'Смирнова',
    avatarUrl: null,
    phone: '+79990000000',
    vkUrl: null,
  },
};

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

function renderPage(role: 'passenger' | 'driver') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/templates?role=${role}&direction=yugo-perm`]}>
        <TemplatesPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('TemplatesPage — мои объявления попутчика', () => {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);

    if (url.includes('/api/passenger-requests/me')) {
      return jsonResponse({ requests: [REQUEST] });
    }

    if (url.includes('/api/ride-templates/me')) {
      return jsonResponse({ templates: [] });
    }

    if (url.includes('/api/rides/me')) {
      return jsonResponse({ rides: [] });
    }

    throw new Error(`Неожиданный запрос: ${url}`);
  });

  beforeEach(() => {
    fetchMock.mockClear();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('показывает созданные попутчиком объявления в «Моих поездках»', async () => {
    renderPage('passenger');

    expect(await screen.findByText('Нужно утром на работу')).toBeTruthy();
    expect(screen.getByText('с: Юго-Камский')).toBeTruthy();
    expect(screen.getByText('до: Пермь')).toBeTruthy();
    expect(screen.getByText('300 ₽')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Мои поездки' })).toBeTruthy();
  });

  it('не показывает бесполезную кнопку «Найти поездку»', async () => {
    renderPage('passenger');

    await screen.findByText('Нужно утром на работу');
    expect(screen.queryByRole('button', { name: 'Найти поездку' })).toBeNull();
  });
});
