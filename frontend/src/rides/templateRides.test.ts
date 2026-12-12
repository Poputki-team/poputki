import { describe, expect, it } from 'vitest';

import type { RideCardData, RideTemplateSeed } from '../components/RideCard/types';
import {
  applyTemplateDate,
  buildRideClipboardText,
  combineDateAndTime,
  formatTimeInput,
  todayDate,
  toTemplateSeed,
} from './templateRides';

const SEED: RideTemplateSeed = {
  id: 'template-1',
  author: {
    firstName: 'Иван',
    lastName: 'Петров',
    avatarUrl: null,
    phone: '+79990000000',
    vkUrl: 'https://vk.com/ivan',
  },
  role: 'driver',
  direction: 'yugo-perm',
  departureAt: '2026-12-05T08:10:00',
  arrivalAt: '2026-12-05T19:20:00',
  from: 'школа',
  to: 'Гознак',
  price: 500,
  seats: 3,
  description: 'Утренний рейс',
};

const RIDE: RideCardData = { ...SEED, date: '2026-12-05' };

describe('todayDate', () => {
  it('возвращает локальную дату в формате YYYY-MM-DD с ведущими нулями', () => {
    expect(todayDate(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(todayDate(new Date(2026, 11, 31))).toBe('2026-12-31');
  });
});

describe('combineDateAndTime', () => {
  it('переносит время на указанную дату', () => {
    expect(combineDateAndTime('2026-06-01', '2026-12-05T08:10:30')).toBe('2026-06-01T08:10:30');
  });

  it('возвращает null для пустого или некорректного значения', () => {
    expect(combineDateAndTime('2026-06-01', null)).toBeNull();
    expect(combineDateAndTime('2026-06-01', '')).toBeNull();
    expect(combineDateAndTime('2026-06-01', 'не дата')).toBeNull();
  });
});

describe('applyTemplateDate', () => {
  it('подставляет дату в шаблон, сохраняя время', () => {
    const ride = applyTemplateDate(SEED, '2026-06-01');

    expect(ride.date).toBe('2026-06-01');
    expect(ride.departureAt).toBe('2026-06-01T08:10:00');
    expect(ride.arrivalAt).toBe('2026-06-01T19:20:00');
  });

  it('не добавляет время прибытия, если в шаблоне его нет', () => {
    const ride = applyTemplateDate({ ...SEED, arrivalAt: null }, '2026-06-01');

    expect(ride.arrivalAt).toBeNull();
  });
});

describe('toTemplateSeed', () => {
  it('убирает дату, оставляя только время на якорной дате', () => {
    const seed = toTemplateSeed(RIDE);

    expect(seed).not.toHaveProperty('date');
    expect(seed.departureAt).toBe('1970-01-01T08:10:00');
    expect(seed.arrivalAt).toBe('1970-01-01T19:20:00');
  });

  it('сохраняет отсутствующее время прибытия', () => {
    const seed = toTemplateSeed({ ...RIDE, arrivalAt: null });

    expect(seed.arrivalAt).toBeNull();
  });
});

describe('formatTimeInput', () => {
  it('возвращает время в формате HH:mm', () => {
    expect(formatTimeInput('2026-12-05T08:10:00')).toBe('08:10');
  });

  it('возвращает пустую строку для пустого или некорректного значения', () => {
    expect(formatTimeInput(null)).toBe('');
    expect(formatTimeInput(undefined)).toBe('');
    expect(formatTimeInput('не дата')).toBe('');
  });
});

describe('buildRideClipboardText', () => {
  it('собирает текст поездки водителя без контактов', () => {
    const text = buildRideClipboardText(RIDE);

    expect(text).toContain('Поездка: школа → Гознак');
    expect(text).toContain('Время: с 8:10 до 19:20');
    expect(text).toContain('Цена: 500 ₽');
    expect(text).toContain('Мест: 3');
    expect(text).toContain('Описание: Утренний рейс');
    expect(text).not.toContain('+79990000000');
    expect(text).not.toContain('vk.com');
  });

  it('не показывает места и цену, если они не заданы', () => {
    const text = buildRideClipboardText({
      ...RIDE,
      role: 'passenger',
      seats: null,
      price: null,
      description: null,
    });

    expect(text).not.toContain('Мест:');
    expect(text).not.toContain('Цена:');
    expect(text).not.toContain('Описание:');
  });
});
