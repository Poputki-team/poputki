import { describe, expect, it } from 'vitest';
import {
  formatRideDate,
  formatRidePrice,
  formatRideTime,
  formatRideTimeRange,
  getTimeUntilLabel,
} from './ride';

const NOW = new Date('2026-12-01T10:00:00Z').getTime();

describe('getTimeUntilLabel', () => {
  it('показывает минуты, если до отправления меньше часа', () => {
    expect(getTimeUntilLabel('2026-12-01T10:20:00Z', NOW)).toBe('Через 20 мин');
  });

  it('показывает часы и минуты', () => {
    expect(getTimeUntilLabel('2026-12-01T12:15:00Z', NOW)).toBe('Через 2 ч 15 мин');
  });

  it('показывает дни для дальних поездок', () => {
    expect(getTimeUntilLabel('2026-12-03T12:00:00Z', NOW)).toBe('Через 2 дн');
  });

  it('возвращает null, если время отправления прошло', () => {
    expect(getTimeUntilLabel('2026-12-01T09:00:00Z', NOW)).toBeNull();
  });

  it('возвращает null для некорректного времени', () => {
    expect(getTimeUntilLabel('не дата', NOW)).toBeNull();
  });
});

describe('formatRideTime', () => {
  it('форматирует одиночное время', () => {
    const departure = new Date(2026, 11, 5, 8, 10);
    expect(formatRideTime(departure.toISOString())).toBe('8:10');
  });

  it('форматирует период отправления и прибытия', () => {
    const departure = new Date(2026, 11, 5, 8, 10);
    const arrival = new Date(2026, 11, 5, 19, 20);
    expect(formatRideTime(departure.toISOString(), arrival.toISOString())).toBe('с 8:10 до 19:20');
  });
});

describe('formatRideDate', () => {
  it('показывает день и месяц для текущего года', () => {
    const year = new Date().getFullYear();
    expect(formatRideDate(`${year}-12-05`)).toBe('5 декабря');
  });

  it('добавляет год для другого года', () => {
    const formatted = formatRideDate('2020-12-05');
    expect(formatted).toContain('5 декабря');
    expect(formatted).toContain('2020');
  });
});

describe('formatRidePrice', () => {
  it('добавляет разделители разрядов и знак рубля', () => {
    expect(formatRidePrice(800)).toBe('800 ₽');
    expect(formatRidePrice(12500)).toBe('12\u00A0500 ₽');
  });

  it('форматирует ноль', () => {
    expect(formatRidePrice(0)).toBe('0 ₽');
  });
});

describe('formatRideTimeRange', () => {
  it('показывает диапазон времени отправления попутчика', () => {
    const departure = new Date(2026, 11, 5, 18, 0);
    const rangeEnd = new Date(2026, 11, 5, 19, 0);

    expect(formatRideTimeRange(departure.toISOString(), rangeEnd.toISOString())).toBe(
      '18:00–19:00'
    );
  });

  it('показывает только начало, если конец диапазона не задан или некорректен', () => {
    const departure = new Date(2026, 11, 5, 18, 0);

    expect(formatRideTimeRange(departure.toISOString())).toBe('18:00');
    expect(formatRideTimeRange(departure.toISOString(), 'не дата')).toBe('18:00');
  });

  it('возвращает пустую строку для некорректного начала', () => {
    expect(formatRideTimeRange('не дата', '2026-12-05T19:00:00')).toBe('');
  });
});
