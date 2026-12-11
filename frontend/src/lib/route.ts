/**
 * Направления и точки маршрутов Юго-Камский ↔ Пермь.
 * TODO(backend): заменить на справочник маршрутов из API.
 */
export type RideDirection = 'yugo-perm' | 'perm-yugo';

export const YUGO_KAMSKY_POINTS = [
  'ул. Белинского',
  'д Полуденная',
  'школа',
  'кафе Эдем',
  'ул Спортивная',
  'Автовокзал',
] as const;

export const PERM_POINTS = [
  'ост Верхние муллы',
  'Гознак',
  'отв Култаево',
  'ост Хмели',
  'ост Больничный городок',
  'Центр',
] as const;

export const DEFAULT_DIRECTION: RideDirection = 'yugo-perm';

export const DIRECTION_OPTIONS: ReadonlyArray<{ value: RideDirection; label: string }> = [
  { value: 'yugo-perm', label: 'Юго-Камский → Пермь' },
  { value: 'perm-yugo', label: 'Пермь → Юго-Камский' },
];

export function parseDirection(value: string | null): RideDirection {
  return value === 'perm-yugo' ? 'perm-yugo' : DEFAULT_DIRECTION;
}

export function getDirectionLabel(direction: RideDirection): string {
  return DIRECTION_OPTIONS.find((option) => option.value === direction)?.label ?? '';
}

/** Точки отправления или прибытия для выбранного направления. */
export function pointsForSide(direction: RideDirection, side: 'from' | 'to'): readonly string[] {
  const startsInYugoKamsky = direction === 'yugo-perm';
  if (side === 'from') {
    return startsInYugoKamsky ? YUGO_KAMSKY_POINTS : PERM_POINTS;
  }
  return startsInYugoKamsky ? PERM_POINTS : YUGO_KAMSKY_POINTS;
}

/** Точки по умолчанию для формы: первая точка отправления и прибытия. */
export function defaultPoints(direction: RideDirection): { from: string; to: string } {
  return {
    from: pointsForSide(direction, 'from')[0],
    to: pointsForSide(direction, 'to')[0],
  };
}
