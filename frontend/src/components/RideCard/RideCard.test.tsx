// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RideCard } from './RideCard';
import type { RideCardData } from './types';

afterEach(cleanup);

const RIDE: RideCardData = {
  id: 'test-ride',
  author: {
    firstName: 'Булат',
    lastName: 'Дурдыев',
    avatarUrl: null,
    phone: '+79922378745',
    vkUrl: 'https://vk.com/boolaton',
  },
  role: 'driver',
  direction: 'yugo-perm',
  date: '2026-12-05',
  departureAt: '2026-12-05T08:10:00+03:00',
  from: 'ул. Спортивная',
  to: 'ост Верхние муллы',
  price: 500,
  seats: 3,
  description: 'Демо',
};

describe('RideCard', () => {
  it('в ленте открывает окно контактов по клику и не показывает кнопки заранее', async () => {
    const user = userEvent.setup();
    render(<RideCard ride={RIDE} variant="feed" />);

    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getByRole('button', { name: /Открыть контакты/ }));

    expect(screen.getByRole('dialog')).toBeTruthy();

    const callLink = screen.getByRole('link', { name: 'Позвонить' });
    expect(callLink.getAttribute('href')).toBe('tel:+79922378745');

    const vkLink = screen.getByRole('link', { name: 'Написать в ВК' });
    expect(vkLink.getAttribute('href')).toBe('https://vk.com/boolaton');

    await user.click(screen.getByRole('button', { name: 'Закрыть' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('не показывает кнопки связи без контактных данных', async () => {
    const user = userEvent.setup();
    render(
      <RideCard
        ride={{ ...RIDE, author: { ...RIDE.author, phone: null, vkUrl: null } }}
        variant="feed"
      />
    );

    await user.click(screen.getByRole('button', { name: /Открыть контакты/ }));

    expect(screen.queryByRole('link', { name: 'Позвонить' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Написать в ВК' })).toBeNull();
    expect(screen.getByText('Контакты не указаны.')).toBeTruthy();
  });

  it('в «Моих поездках» показывает те же действия, что и в шаблонах', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    const onSave = vi.fn();
    render(<RideCard ride={RIDE} variant="my-rides" onAction={onAction} onSave={onSave} />);

    expect(screen.queryByRole('button', { name: 'Сделать шаблоном' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Скопировать текст' }));
    expect(onAction).toHaveBeenCalledWith('copy', RIDE);

    await user.click(screen.getByRole('button', { name: 'Удалить' }));
    expect(screen.getByText('Удалить поездку?')).toBeTruthy();
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Удалить' }));
    expect(onAction).toHaveBeenCalledWith('delete', RIDE);

    await user.click(screen.getByRole('button', { name: 'Редактировать' }));
    fireEvent.change(screen.getByLabelText('Описание'), {
      target: { value: 'Обновлённая поездка' },
    });
    fireEvent.submit(screen.getByTestId('ride-edit-form'));

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0]).toMatchObject({
      id: RIDE.id,
      description: 'Обновлённая поездка',
    });
  });

  it('при редактировании меняет направление и подставляет точки маршрута', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<RideCard ride={RIDE} variant="templates" onSave={onSave} />);

    await user.click(screen.getByRole('button', { name: 'Редактировать' }));
    await user.click(screen.getByRole('button', { name: /Поменять направление/ }));

    expect(screen.getByLabelText('Откуда *')).toHaveProperty('value', 'ост Верхние муллы');
    expect(screen.getByLabelText('Куда *')).toHaveProperty('value', 'ул. Белинского');
  });

  it('показывает попутчику время отправления диапазоном', () => {
    render(
      <RideCard
        ride={{
          ...RIDE,
          role: 'passenger',
          departureAt: '2026-12-05T18:00:00',
          arrivalAt: '2026-12-05T19:00:00',
          seats: null,
        }}
      />
    );

    expect(screen.getByText('Отправление: 18:00–19:00')).toBeTruthy();
  });

  it('в шаблонах показывает кнопку «Опубликовать»', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<RideCard ride={RIDE} variant="templates" onAction={onAction} />);

    await user.click(screen.getByRole('button', { name: 'Опубликовать' }));
    expect(onAction).toHaveBeenCalledWith('publish', RIDE);
  });
});
