// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RidesProvider } from '../../rides/RidesProvider';
import { SearchPage } from './SearchPage';

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

function makeRide(from: string, to: string, direction: 'yugo-perm' | 'perm-yugo') {
  return {
    id: 'ride-1',
    author: { firstName: 'Водитель', lastName: 'Тестовый', avatarUrl: null, phone: null, vkUrl: null },
    role: 'driver',
    direction,
    date: '2026-12-05',
    departureAt: '2026-12-05T10:10:00+03:00',
    arrivalAt: null,
    from,
    to,
    price: 500,
    seats: 3,
    description: 'Демо',
  };
}

afterEach(cleanup);

function renderSearch() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/search']}>
        <RidesProvider>
          <Routes>
            <Route path="/search" element={<SearchPage />} />
          </Routes>
        </RidesProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('SearchPage', () => {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);

    if (url.includes('/api/feed')) {
      const params = new URLSearchParams(url.split('?')[1]);
      const direction = params.get('direction');

      return jsonResponse({
        items: [
          direction === 'perm-yugo'
            ? makeRide('ост Верхние муллы', 'ул. Спортивная', 'perm-yugo')
            : makeRide('ул. Спортивная', 'ост Верхние муллы', 'yugo-perm'),
        ],
      });
    }

    throw new Error(`Неожиданный запрос: ${url}`);
  });

  beforeEach(() => {
    fetchMock.mockClear();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('показывает поездки выбранного направления', async () => {
    const user = userEvent.setup();
    renderSearch();

    await screen.findByText('с: ул. Спортивная');

    await user.click(screen.getByRole('button', { name: /Поменять направление/ }));

    await screen.findByText('с: ост Верхние муллы');
    expect(screen.queryByText('с: ул. Спортивная')).toBeNull();
  });
});
