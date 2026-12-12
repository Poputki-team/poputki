// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RidesProvider } from '../../rides/RidesProvider';
import { FeedPage } from './FeedPage';

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

afterEach(cleanup);

function renderFeed(role: 'passenger' | 'driver') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[`/?role=${role}`]}>
        <RidesProvider>
          <Routes>
            <Route path="/" element={<FeedPage />} />
          </Routes>
        </RidesProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('FeedPage', () => {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);

    if (url.includes('/api/feed')) {
      const params = new URLSearchParams(url.split('?')[1]);
      const role = params.get('role');
      const direction = params.get('direction');

      let from: string;
      let to: string;

      if (role === 'driver') {
        from = direction === 'yugo-perm' ? 'школа' : 'ост Хмели';
        to = direction === 'yugo-perm' ? 'ост Хмели' : 'школа';
      } else {
        from = direction === 'yugo-perm' ? 'ул. Спортивная' : 'ост Верхние муллы';
        to = direction === 'yugo-perm' ? 'ост Верхние муллы' : 'ул. Спортивная';
      }

      return jsonResponse({
        items: [
          {
            id: 'ride-1',
            author: {
              firstName: 'Человек',
              lastName: 'Тестовый',
              avatarUrl: null,
              phone: null,
              vkUrl: null,
            },
            role: role === 'driver' ? 'passenger' : 'driver',
            direction: direction as 'yugo-perm' | 'perm-yugo',
            date: '2026-12-05',
            departureAt: '2026-12-05T10:10:00+03:00',
            arrivalAt: null,
            from,
            to,
            price: 500,
            seats: 3,
            description: 'Демо',
          },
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

  it('попутчику показывает водителей выбранного направления', async () => {
    renderFeed('passenger');

    await screen.findByText('с: ул. Спортивная');
    expect(screen.queryByText('с: ост Верхние муллы')).toBeNull();
    expect(screen.getAllByLabelText('Водитель').length).toBeGreaterThan(0);
  });

  it('при смене направления показывает поездки другого направления', async () => {
    const user = userEvent.setup();
    renderFeed('passenger');

    await user.click(screen.getByRole('button', { name: /Поменять направление/ }));

    expect(screen.getByText('с: ост Верхние муллы')).toBeTruthy();
    expect(screen.queryByText('с: ул. Спортивная')).toBeNull();
  });

  it('водителю показывает попутчиков выбранного направления без знака водителя', async () => {
    const user = userEvent.setup();
    renderFeed('passenger');

    await user.click(screen.getByRole('button', { name: 'Я водитель' }));

    expect(screen.getByText('с: школа')).toBeTruthy();
    expect(screen.queryByText('с: ул. Спортивная')).toBeNull();
    expect(screen.queryByLabelText('Водитель')).toBeNull();

    await user.click(screen.getByRole('button', { name: /Поменять направление/ }));

    expect(screen.getByText('с: ост Хмели')).toBeTruthy();
    expect(screen.queryByText('с: школа')).toBeNull();
  });
});
