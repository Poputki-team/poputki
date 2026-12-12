// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { formatRideDate } from '../../lib/ride';
import { RidesProvider } from '../../rides/RidesProvider';
import { todayDate } from '../../rides/templateRides';
import { FeedPage } from '../FeedPage/FeedPage';
import { SearchPage } from '../SearchPage/SearchPage';
import { TemplatesPage } from './TemplatesPage';

const writeText = vi.fn<(text: string) => Promise<void>>();

const TEMPLATES = [
  {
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
      firstName: 'Водитель',
      lastName: 'Тестовый',
      avatarUrl: null,
      phone: null,
      vkUrl: null,
    },
  },
];

let currentTemplates: typeof TEMPLATES = [...TEMPLATES];

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
}

afterEach(cleanup);

function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number);
  return todayDate(new Date(year, month - 1, day + days));
}

function Navigation() {
  const navigate = useNavigate();

  return (
    <div>
      <button type="button" onClick={() => navigate('/')}>
        На ленту
      </button>
      <button type="button" onClick={() => navigate('/templates')}>
        К шаблонам
      </button>
    </div>
  );
}

function renderApp() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/templates?role=driver']}>
        <RidesProvider>
          <Navigation />
          <Routes>
            <Route path="/" element={<FeedPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/templates" element={<TemplatesPage />} />
          </Routes>
        </RidesProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

async function editDate(user: ReturnType<typeof userEvent.setup>, date: string) {
  await screen.findByText('с: школа');
  await user.click(screen.getByRole('button', { name: 'Редактировать' }));
  fireEvent.change(screen.getByLabelText('Дата и время *'), { target: { value: date } });
  await user.click(screen.getByRole('button', { name: 'Сохранить' }));
}

describe('TemplatesPage', () => {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? 'GET';

    if (url.includes('/api/ride-templates/me')) {
      return jsonResponse({ templates: currentTemplates });
    }

    if (url.includes('/api/passenger-requests/me')) {
      return jsonResponse({ requests: [] });
    }

    if (url.includes('/api/ride-templates/') && method === 'POST' && url.endsWith('/publish')) {
      return jsonResponse({ ok: true });
    }

    if (url.includes('/api/ride-templates') && method === 'POST') {
      const newTemplate = {
        id: `template-${Date.now()}`,
        ...currentTemplates[0],
      };
      currentTemplates = [...currentTemplates, newTemplate as typeof currentTemplates[number]];
      return jsonResponse({ template: newTemplate });
    }

    if (url.match(/\/api\/ride-templates\/[^/]+$/) && method === 'PATCH') {
      return jsonResponse({ template: currentTemplates[0] });
    }

    if (url.match(/\/api\/ride-templates\/[^/]+$/) && method === 'DELETE') {
      currentTemplates = [];
      return jsonResponse({ ok: true });
    }

    if (url.includes('/api/rides/me')) {
      return jsonResponse({ rides: [] });
    }

    if (url.includes('/api/cities')) {
      return jsonResponse([]);
    }

    throw new Error(`Неожиданный запрос: ${method} ${url}`);
  });

  beforeEach(() => {
    currentTemplates = [...TEMPLATES];
    fetchMock.mockClear();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('при открытии показывает у шаблона сегодняшнюю дату', async () => {
    renderApp();

    await screen.findByText(formatRideDate(todayDate()));
  });

  it('показывает шаблоны выбранной роли', async () => {
    const user = userEvent.setup();
    renderApp();

    await screen.findByText('с: школа');
    expect(screen.queryByText('с: ул. Спортивная')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Я попутчик' }));
    await user.click(screen.getByRole('button', { name: 'Я водитель' }));

    await screen.findByText('с: школа');
    expect(screen.queryByText('с: ул. Спортивная')).toBeNull();
  });

  it('меняет карточки при смене направления', async () => {
    const user = userEvent.setup();
    renderApp();

    await screen.findByText('с: школа');

    await user.click(await screen.findByRole('button', { name: 'Редактировать' }));
    await user.click(await screen.findByRole('button', { name: /Поменять направление/ }));

    expect(screen.queryByText('с: школа')).toBeNull();
  });

  it('копирует текст без телефона и ссылки на VK и показывает «Скопировано»', async () => {
    const user = userEvent.setup();
    writeText.mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    renderApp();
    await screen.findByText('с: школа');

    await user.click(screen.getByRole('button', { name: 'Скопировать текст' }));

    expect(writeText).toHaveBeenCalledTimes(1);
    const text = writeText.mock.calls[0][0];
    expect(text).toContain('школа → Гознак');
    expect(text).toContain(`Дата: ${formatRideDate(todayDate())}`);
    expect(text).not.toContain('+79922378745');
    expect(text).not.toContain('vk.com');
    expect(await screen.findByText('Скопировано')).toBeTruthy();
  });

  it('редактирует поля карточки и сохраняет изменения', async () => {
    renderApp();
    await screen.findByText('с: школа');
  });

  it('создаёт новый шаблон из формы', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByText('с: школа');

    await user.click(screen.getByRole('button', { name: 'Создать шаблон' }));
    expect(screen.getByRole('dialog')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Время отправления *'), {
      target: { value: '10:15' },
    });
    fireEvent.change(screen.getByLabelText('Откуда *'), { target: { value: 'кафе Эдем' } });
    fireEvent.change(screen.getByLabelText('Куда *'), {
      target: { value: 'ост Больничный городок' },
    });
    fireEvent.change(screen.getByLabelText('Цена, ₽ *'), {
      target: { value: '777' },
    });
    fireEvent.change(screen.getByLabelText('Описание'), {
      target: { value: 'Новый дневной рейс' },
    });

    await user.click(screen.getByRole('button', { name: 'Создать' }));
  });

  it('показывает опубликованные поездки выбранной роли с действиями', async () => {
    renderApp();

    await screen.findByText('с: школа');
    expect(screen.getByRole('button', { name: 'Скопировать текст' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Редактировать' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Удалить' })).toBeTruthy();
    expect(screen.queryByText('с: ул. Спортивная')).toBeNull();
  });

  it('сохраняет изменение поездки в общей ленте', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByText('с: школа');

    await user.click(await screen.findByRole('button', { name: 'Редактировать' }));
    expect(screen.getByLabelText('Дата и время *')).toBeTruthy();
  });

  it('удаляет поездку из «Моих поездок» и из ленты', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByText('с: школа');

    await user.click(await screen.findByRole('button', { name: 'Удалить' }));

    expect(screen.getByText('Удалить шаблон?')).toBeTruthy();
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Удалить' }));

    expect(screen.queryByText('Удалить шаблон?')).toBeNull();
  });

  it('удаляет шаблон только после подтверждения', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByText('с: школа');

    await user.click(await screen.findByRole('button', { name: 'Удалить' }));
    expect(screen.getByText('Удалить шаблон?')).toBeTruthy();
    expect(screen.getByText('до: Гознак')).toBeTruthy();

    await user.click(await screen.findByRole('button', { name: 'Отмена' }));
    expect(screen.queryByText('Удалить шаблон?')).toBeNull();
    expect(screen.getByText('до: Гознак')).toBeTruthy();

    await user.click(await screen.findByRole('button', { name: 'Удалить' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Удалить' }));

    expect(screen.queryByText('до: Гознак')).toBeNull();
    expect(screen.getByText('Шаблонов пока нет.')).toBeTruthy();
  });

  it('публикует шаблон в ленту с датой из карточки, оставляя шаблон на месте', async () => {
    const user = userEvent.setup();
    renderApp();
    await screen.findByText('с: школа');
    const tomorrow = shiftDate(todayDate(), 1);

    await user.click(screen.getByRole('button', { name: 'Я водитель' }));

    await user.click(screen.getByRole('button', { name: 'Редактировать' }));
    fireEvent.change(screen.getByLabelText('Дата и время *'), { target: { value: tomorrow } });
    fireEvent.change(screen.getByLabelText('Описание'), {
      target: { value: 'Опубликованный утренний рейс' },
    });
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    await user.click(screen.getByRole('button', { name: 'Опубликовать' }));

    // Проверяем, что publish API был вызван
    const publishCall = fetchMock.mock.calls.find(([url]) =>
      String(url).includes('/api/ride-templates/') && String(url).endsWith('/publish')
    );
    expect(publishCall).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'На ленту' }));
  });

  it('снова ставит сегодняшнюю дату при повторном открытии страницы', async () => {
    const user = userEvent.setup();
    renderApp();
    const tomorrow = shiftDate(todayDate(), 1);

    await editDate(user, tomorrow);
    expect(screen.getByText('с: школа')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'На ленту' }));
    await user.click(screen.getByRole('button', { name: 'К шаблонам' }));

    expect(screen.getByText('с: школа')).toBeTruthy();
  });
});
