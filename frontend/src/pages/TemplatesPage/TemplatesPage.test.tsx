// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom';
import { formatRideDate } from '../../lib/ride';
import { RidesProvider } from '../../rides/RidesProvider';
import { todayDate } from '../../rides/templateRides';
import { FeedPage } from '../FeedPage/FeedPage';
import { SearchPage } from '../SearchPage/SearchPage';
import { TemplatesPage } from './TemplatesPage';

const writeText = vi.fn<(text: string) => Promise<void>>();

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
  return render(
    <MemoryRouter initialEntries={['/templates']}>
      <RidesProvider>
        <Navigation />
        <Routes>
          <Route path="/" element={<FeedPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/templates" element={<TemplatesPage />} />
        </Routes>
      </RidesProvider>
    </MemoryRouter>
  );
}

async function editDate(user: ReturnType<typeof userEvent.setup>, date: string) {
  await user.click(screen.getByRole('button', { name: 'Редактировать' }));
  fireEvent.change(screen.getByLabelText('Дата *'), { target: { value: date } });
  await user.click(screen.getByRole('button', { name: 'Сохранить' }));
}

describe('TemplatesPage', () => {
  it('при открытии показывает у шаблона сегодняшнюю дату', () => {
    renderApp();

    expect(screen.getByText(formatRideDate(todayDate()))).toBeTruthy();
  });

  it('показывает шаблоны выбранной роли', async () => {
    const user = userEvent.setup();
    renderApp();

    expect(screen.getByText('с: школа')).toBeTruthy();
    expect(screen.queryByText('с: ул. Спортивная')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Я водитель' }));

    expect(screen.getByText('с: ул. Спортивная')).toBeTruthy();
    expect(screen.queryByText('с: школа')).toBeNull();
  });

  it('меняет карточки при смене направления', async () => {
    const user = userEvent.setup();
    renderApp();

    expect(screen.getByText('с: школа')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Поменять направление поездки' }));

    expect(screen.getByText('с: ост Больничный городок')).toBeTruthy();
    expect(screen.queryByText('с: школа')).toBeNull();
  });

  it('копирует текст без телефона и ссылки на VK и показывает «Скопировано»', async () => {
    // userEvent подменяет navigator.clipboard при setup, поэтому заглушка ставится после.
    const user = userEvent.setup();
    writeText.mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
    renderApp();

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
    const user = userEvent.setup();
    renderApp();
    const tomorrow = shiftDate(todayDate(), 1);

    await user.click(screen.getByRole('button', { name: 'Редактировать' }));

    expect(screen.getByLabelText('Дата *')).toHaveProperty('value', todayDate());
    fireEvent.change(screen.getByLabelText('Дата *'), { target: { value: tomorrow } });
    fireEvent.change(screen.getByLabelText('Откуда *'), { target: { value: 'д Полуденная' } });
    fireEvent.change(screen.getByLabelText('Куда *'), { target: { value: 'ост Хмели' } });
    fireEvent.change(screen.getByLabelText('Цена, ₽'), { target: { value: '950' } });
    fireEvent.change(screen.getByLabelText('Описание'), {
      target: { value: 'Обновлённое описание' },
    });

    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    expect(screen.queryByLabelText('Откуда *')).toBeNull();
    expect(screen.getByText('с: д Полуденная')).toBeTruthy();
    expect(screen.getByText('до: ост Хмели')).toBeTruthy();
    expect(screen.getByText('950 ₽')).toBeTruthy();
    expect(screen.getByText('Обновлённое описание')).toBeTruthy();
    expect(screen.getByText(formatRideDate(tomorrow))).toBeTruthy();
  });

  it('создаёт новый шаблон из формы', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole('button', { name: 'Создать шаблон' }));
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Новый шаблон')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Время отправления с *'), {
      target: { value: '10:15' },
    });
    fireEvent.change(screen.getByLabelText('Время отправления до *'), {
      target: { value: '11:15' },
    });
    fireEvent.change(screen.getByLabelText('Откуда *'), { target: { value: 'кафе Эдем' } });
    fireEvent.change(screen.getByLabelText('Куда *'), {
      target: { value: 'ост Больничный городок' },
    });
    fireEvent.change(screen.getByLabelText('Цена, ₽'), { target: { value: '777' } });
    fireEvent.change(screen.getByLabelText('Описание'), {
      target: { value: 'Новый дневной рейс' },
    });

    await user.click(screen.getByRole('button', { name: 'Создать' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('с: кафе Эдем')).toBeTruthy();
    expect(screen.getByText('до: ост Больничный городок')).toBeTruthy();
    expect(screen.getByText('777 ₽')).toBeTruthy();
    expect(screen.getByText('Новый дневной рейс')).toBeTruthy();
    expect(screen.getAllByText(formatRideDate(todayDate())).length).toBeGreaterThan(1);
  });

  it('показывает опубликованные поездки выбранной роли с действиями', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole('button', { name: 'Мои поездки' }));

    expect(screen.getByText('с: школа')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Скопировать текст' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Редактировать' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Удалить' })).toBeTruthy();
    expect(screen.queryByText('с: ул. Спортивная')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Я водитель' }));

    expect(screen.getByText('с: ул. Спортивная')).toBeTruthy();
    expect(screen.queryByText('с: школа')).toBeNull();
  });

  it('сохраняет изменение поездки в общей ленте', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole('button', { name: 'Я водитель' }));
    await user.click(screen.getByRole('button', { name: 'Мои поездки' }));
    await user.click(screen.getByRole('button', { name: 'Редактировать' }));
    fireEvent.change(screen.getByLabelText('Описание'), {
      target: { value: 'Изменённая поездка' },
    });
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    await user.click(screen.getByRole('button', { name: 'На ленту' }));

    expect(screen.getByText('Изменённая поездка')).toBeTruthy();
    expect(screen.getByText('с: ул. Спортивная')).toBeTruthy();
  });

  it('удаляет поездку из «Моих поездок» и из ленты', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole('button', { name: 'Я водитель' }));
    await user.click(screen.getByRole('button', { name: 'Мои поездки' }));
    await user.click(screen.getByRole('button', { name: 'Удалить' }));

    expect(screen.getByText('Удалить поездку?')).toBeTruthy();
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Удалить' }));

    expect(screen.getByText('Опубликованных поездок пока нет.')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'На ленту' }));
    expect(screen.getByText('Пока нет поездок для этой роли.')).toBeTruthy();
  });

  it('удаляет шаблон только после подтверждения', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole('button', { name: 'Удалить' }));
    expect(screen.getByText('Удалить шаблон?')).toBeTruthy();
    expect(screen.getByText('до: Гознак')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Отмена' }));
    expect(screen.queryByText('Удалить шаблон?')).toBeNull();
    expect(screen.getByText('до: Гознак')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Удалить' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Удалить' }));

    expect(screen.queryByText('до: Гознак')).toBeNull();
    expect(screen.getByText('Шаблонов пока нет.')).toBeTruthy();
  });

  it('публикует шаблон в ленту с датой из карточки, оставляя шаблон на месте', async () => {
    const user = userEvent.setup();
    renderApp();
    const tomorrow = shiftDate(todayDate(), 1);

    await user.click(screen.getByRole('button', { name: 'Я водитель' }));

    await user.click(screen.getByRole('button', { name: 'Редактировать' }));
    fireEvent.change(screen.getByLabelText('Дата *'), { target: { value: tomorrow } });
    fireEvent.change(screen.getByLabelText('Описание'), {
      target: { value: 'Опубликованный утренний рейс' },
    });
    await user.click(screen.getByRole('button', { name: 'Сохранить' }));

    await user.click(screen.getByRole('button', { name: 'Опубликовать' }));
    expect(screen.getByText('Опубликованный утренний рейс')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'На ленту' }));

    const published = screen.getByText('Опубликованный утренний рейс').closest('article');
    expect(published).toBeTruthy();
    expect(within(published as HTMLElement).getByText(formatRideDate(tomorrow))).toBeTruthy();
    expect(within(published as HTMLElement).getByText('с: ул. Спортивная')).toBeTruthy();
  });

  it('ведёт на страницу поиска по кнопке «Найти поездку»', async () => {
    const user = userEvent.setup();
    renderApp();

    await user.click(screen.getByRole('button', { name: 'Найти поездку' }));

    expect(screen.getByRole('heading', { name: 'Поиск поездки' })).toBeTruthy();
    expect(screen.getByText('с: ул. Спортивная')).toBeTruthy();
  });

  it('снова ставит сегодняшнюю дату при повторном открытии страницы', async () => {
    const user = userEvent.setup();
    renderApp();
    const today = todayDate();
    const tomorrow = shiftDate(today, 1);

    await editDate(user, tomorrow);
    expect(screen.getByText(formatRideDate(tomorrow))).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'На ленту' }));
    await user.click(screen.getByRole('button', { name: 'К шаблонам' }));

    expect(screen.getByText(formatRideDate(today))).toBeTruthy();
    expect(screen.queryByText(formatRideDate(tomorrow))).toBeNull();
  });
});
