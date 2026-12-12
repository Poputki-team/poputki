// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';

import { formatRideDate } from '../../lib/ride';
import { todayDate } from '../../rides/templateRides';
import { TemplatesPage } from './TemplatesPage';

const TEMPLATE = {
  id: 'template-1',
  fromCityId: 'city-yugo',
  toCityId: 'city-perm',
  departureTime: '10:15',
  fromPoint: 'школа',
  toPoint: 'Гознак',
  price: '500.00',
  seatsTotal: 3,
  description: 'Утренний рейс',
  amenities: [],
  isActive: true,
  fromCity: { id: 'city-yugo', name: 'Юго-Камский' },
  toCity: { id: 'city-perm', name: 'Пермь' },
  driver: {
    id: 'driver-1',
    firstName: 'Иван',
    lastName: 'Петров',
    avatarUrl: null,
    phone: null,
    vkUrl: null,
  },
};

function tomorrowDate(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return todayDate(tomorrow);
}

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

function makePublishedRide(departureAt: string) {
  return {
    id: 'ride-1',
    templateId: TEMPLATE.id,
    departureAt,
    price: '500.00',
    seatsTotal: 3,
    seatsAvailable: 3,
    description: TEMPLATE.description,
    driver: {
      firstName: 'Иван',
      lastName: 'Петров',
      avatarUrl: null,
      phone: null,
      vkUrl: null,
    },
    fromCity: { name: 'Юго-Камский' },
    toCity: { name: 'Пермь' },
  };
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/templates?role=driver&direction=yugo-perm']}>
        <TemplatesPage />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('TemplatesPage — дата шаблона', () => {
  let publishedRides: ReturnType<typeof makePublishedRide>[] = [];
  let template: typeof TEMPLATE = { ...TEMPLATE };

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? 'GET';

    if (url.includes('/api/rides/me')) {
      return jsonResponse({ rides: publishedRides });
    }

    if (url.includes('/publish') && method === 'POST') {
      const body = JSON.parse(String(init?.body)) as { departureAt: string };
      const ride = makePublishedRide(body.departureAt);
      publishedRides = [ride];
      return jsonResponse({ ride });
    }

    if (method === 'PATCH') {
      const body = JSON.parse(String(init?.body)) as Partial<typeof TEMPLATE>;
      template = { ...template, ...body };
      return jsonResponse({ template });
    }

    if (url.includes('/api/ride-templates/me')) {
      return jsonResponse({ templates: [template] });
    }

    throw new Error(`Неожиданный запрос: ${method} ${url}`);
  });

  beforeEach(() => {
    publishedRides = [];
    template = { ...TEMPLATE };
    fetchMock.mockClear();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('сохраняет выбранную дату, публикует с ней и показывает отметку', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('с: школа');
    expect(screen.queryByText(/Опубликовано/)).toBeNull();

    const tomorrow = tomorrowDate();

    await user.click(screen.getByRole('button', { name: 'Редактировать' }));
    fireEvent.change(screen.getByLabelText('Дата и время *'), {
      target: { value: `${tomorrow}T10:15` },
    });
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(await screen.findByText(formatRideDate(tomorrow))).toBeTruthy();
    expect(screen.queryByLabelText('Дата и время *')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Опубликовать' }));

    await waitFor(() => {
      const publishCall = fetchMock.mock.calls.find(([url]) => String(url).includes('/publish'));
      expect(publishCall).toBeTruthy();

      const body = JSON.parse(String(publishCall?.[1]?.body)) as { departureAt: string };
      const published = new Date(body.departureAt);

      expect(todayDate(published)).toBe(tomorrow);
      expect(published.getHours()).toBe(10);
      expect(published.getMinutes()).toBe(15);
    });

    // После публикации открывается режим «Мои поездки» с опубликованной поездкой
    expect(await screen.findByText(formatRideDate(tomorrow))).toBeTruthy();
  });

  it('публикует прошедшее сегодняшнее время на завтра без ошибки', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByText('с: школа');

    const today = todayDate();

    await user.click(screen.getByRole('button', { name: 'Редактировать' }));
    fireEvent.change(screen.getByLabelText('Дата и время *'), {
      target: { value: `${today}T00:00` },
    });
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(screen.queryByText('Дата и время отправления должны быть в будущем.')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Опубликовать' }));

    await waitFor(() => {
      const publishCall = fetchMock.mock.calls.find(([url]) => String(url).includes('/publish'));
      expect(publishCall).toBeTruthy();

      const body = JSON.parse(String(publishCall?.[1]?.body)) as { departureAt: string };
      const published = new Date(body.departureAt);

      expect(todayDate(published)).toBe(tomorrowDate());
      expect(published.getHours()).toBe(0);
      expect(published.getMinutes()).toBe(0);
      expect(today).not.toBe(tomorrowDate());
    });

    expect(screen.queryByText('Дата и время отправления должны быть в будущем.')).toBeNull();
    // После публикации открывается режим «Мои поездки» с опубликованной поездкой
    expect(await screen.findByText('с: Юго-Камский')).toBeTruthy();
    expect(await screen.findByText('до: Пермь')).toBeTruthy();
  });
});
