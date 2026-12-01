// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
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
  date: '2026-12-05',
  departureAt: '2026-12-05T08:10:00+03:00',
  from: 'Казань',
  to: 'Тула',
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

  it('в «Моих поездках» показывает иконки действий и кнопку шаблона', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<RideCard ride={RIDE} variant="my-rides" onAction={onAction} />);

    expect(screen.getByRole('button', { name: 'Сделать шаблоном' })).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Удалить' }));
    expect(onAction).toHaveBeenCalledWith('delete', RIDE);

    await user.click(screen.getByRole('button', { name: 'Копировать' }));
    expect(onAction).toHaveBeenCalledWith('copy', RIDE);
  });

  it('в шаблонах показывает кнопку «Опубликовать»', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<RideCard ride={RIDE} variant="templates" onAction={onAction} />);

    await user.click(screen.getByRole('button', { name: 'Опубликовать' }));
    expect(onAction).toHaveBeenCalledWith('publish', RIDE);
  });
});
