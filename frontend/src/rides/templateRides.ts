import type { RideCardData, RideTemplateSeed } from '../components/RideCard/types';
import { formatRideDate, formatRidePrice, formatRideTime } from '../lib/ride';

/** Якорная дата для хранения только времени в шаблонах. */
const TEMPLATE_TIME_ANCHOR = '1970-01-01';

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Возвращает сегодняшнюю дату в формате YYYY-MM-DD (локальное время). */
export function todayDate(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Переносит время из ISO-строки на указанную дату (YYYY-MM-DD).
 * Возвращает null, если время некорректно или не задано.
 */
export function combineDateAndTime(date: string, value: string | null | undefined): string | null {
  if (!value) return null;

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;

  const time = `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}:${pad(parsed.getSeconds())}`;
  return `${date}T${time}`;
}

/** Оставляет от значения только время на якорной дате. */
function toTimeAnchor(value: string): string {
  return combineDateAndTime(TEMPLATE_TIME_ANCHOR, value) ?? value;
}

/** Подставляет дату в шаблон для показа в карточке. */
export function applyTemplateDate(seed: RideTemplateSeed, date: string): RideCardData {
  return {
    ...seed,
    date,
    departureAt: combineDateAndTime(date, seed.departureAt) ?? seed.departureAt,
    arrivalAt: seed.arrivalAt ? combineDateAndTime(date, seed.arrivalAt) : seed.arrivalAt,
  };
}

/** Убирает дату из отредактированной карточки, сохраняя только время. */
export function toTemplateSeed(ride: RideCardData): RideTemplateSeed {
  return {
    id: ride.id,
    author: ride.author,
    role: ride.role,
    direction: ride.direction,
    departureAt: toTimeAnchor(ride.departureAt),
    arrivalAt: ride.arrivalAt ? toTimeAnchor(ride.arrivalAt) : ride.arrivalAt,
    from: ride.from,
    to: ride.to,
    price: ride.price,
    seats: ride.seats,
    description: ride.description,
  };
}

/** Значение для <input type="time"> в формате HH:mm. */
export function formatTimeInput(value: string | null | undefined): string {
  if (!value) return '';

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '';

  return `${pad(parsed.getHours())}:${pad(parsed.getMinutes())}`;
}

/**
 * Текст карточки для буфера обмена.
 * Контакты (телефон и ссылка на VK) сюда не попадают.
 */
export function buildRideClipboardText(ride: RideCardData): string {
  const lines = [`Поездка: ${ride.from} → ${ride.to}`, `Дата: ${formatRideDate(ride.date)}`];

  const time = formatRideTime(ride.departureAt, ride.arrivalAt);
  if (time) lines.push(`Время: ${time}`);
  if (ride.price != null) lines.push(`Цена: ${formatRidePrice(ride.price)}`);
  if (ride.role === 'driver' && ride.seats != null) lines.push(`Мест: ${ride.seats}`);
  if (ride.description) lines.push(`Описание: ${ride.description}`);

  return lines.join('\n');
}
