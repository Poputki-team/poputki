import { describe, expect, it } from 'vitest';

import {
  DEFAULT_DIRECTION,
  PERM_POINTS,
  YUGO_KAMSKY_POINTS,
  defaultPoints,
  getDirectionLabel,
  parseDirection,
  pointsForSide,
} from './route';

describe('parseDirection', () => {
  it('распознаёт известные направления', () => {
    expect(parseDirection('yugo-perm')).toBe('yugo-perm');
    expect(parseDirection('perm-yugo')).toBe('perm-yugo');
  });

  it('возвращает направление по умолчанию для пустого и неизвестного значения', () => {
    expect(parseDirection(null)).toBe(DEFAULT_DIRECTION);
    expect(parseDirection('unknown')).toBe(DEFAULT_DIRECTION);
  });
});

describe('getDirectionLabel', () => {
  it('возвращает человекочитаемую подпись направления', () => {
    expect(getDirectionLabel('yugo-perm')).toBe('Юго-Камский → Пермь');
    expect(getDirectionLabel('perm-yugo')).toBe('Пермь → Юго-Камский');
  });
});

describe('pointsForSide', () => {
  it('для прямого направления отдаёт точки Юго-Камского и Перми', () => {
    expect(pointsForSide('yugo-perm', 'from')).toBe(YUGO_KAMSKY_POINTS);
    expect(pointsForSide('yugo-perm', 'to')).toBe(PERM_POINTS);
  });

  it('для обратного направления меняет стороны местами', () => {
    expect(pointsForSide('perm-yugo', 'from')).toBe(PERM_POINTS);
    expect(pointsForSide('perm-yugo', 'to')).toBe(YUGO_KAMSKY_POINTS);
  });
});

describe('defaultPoints', () => {
  it('берёт первые точки выбранного направления', () => {
    expect(defaultPoints('yugo-perm')).toEqual({
      from: YUGO_KAMSKY_POINTS[0],
      to: PERM_POINTS[0],
    });
    expect(defaultPoints('perm-yugo')).toEqual({
      from: PERM_POINTS[0],
      to: YUGO_KAMSKY_POINTS[0],
    });
  });
});
