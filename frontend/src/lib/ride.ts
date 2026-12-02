function formatClock(value: Date): string {
  const hours = value.getHours();
  const minutes = String(value.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

/**
 * Форматирует дату поездки (YYYY-MM-DD) для показа в карточке.
 * Год добавляется только если он отличается от текущего.
 */
export function formatRideDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  if (!year || !month || !day) return date;

  const value = new Date(year, month - 1, day);
  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' };
  if (year !== new Date().getFullYear()) options.year = 'numeric';

  return new Intl.DateTimeFormat('ru-RU', options).format(value);
}

/**
 * Форматирует цену поездки: «800 ₽».
 */
export function formatRidePrice(price: number): string {
  return `${new Intl.NumberFormat('ru-RU').format(price)} ₽`;
}

/**
 * Форматирует время отправления или период «с … до …».
 * Возвращает пустую строку, если время отправления некорректно.
 */
export function formatRideTime(departureAt: string, arrivalAt?: string | null): string {
  const departure = new Date(departureAt);
  if (Number.isNaN(departure.getTime())) return '';

  const start = formatClock(departure);
  if (!arrivalAt) return start;

  const arrival = new Date(arrivalAt);
  if (Number.isNaN(arrival.getTime())) return start;

  return `с ${start} до ${formatClock(arrival)}`;
}

/**
 * Форматирует диапазон времени отправления попутчика: «18:00–19:00».
 * Для попутчика в arrivalAt хранится конец желаемого диапазона отправления.
 */
export function formatRideTimeRange(departureAt: string, rangeEndAt?: string | null): string {
  const departure = new Date(departureAt);
  if (Number.isNaN(departure.getTime())) return '';

  const start = formatClock(departure);
  if (!rangeEndAt) return start;

  const rangeEnd = new Date(rangeEndAt);
  if (Number.isNaN(rangeEnd.getTime())) return start;

  return `${start}–${formatClock(rangeEnd)}`;
}

/**
 * Возвращает «Через …» до отправления, либо null, если время уже прошло
 * или не задано.
 */
export function getTimeUntilLabel(departureAt: string, now: number): string | null {
  const departure = new Date(departureAt).getTime();
  if (Number.isNaN(departure) || departure <= now) return null;

  const totalMinutes = Math.ceil((departure - now) / 60_000);
  if (totalMinutes < 60) return `Через ${totalMinutes} мин`;

  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours < 24) {
    return minutes > 0 ? `Через ${hours} ч ${minutes} мин` : `Через ${hours} ч`;
  }

  return `Через ${Math.floor(hours / 24)} дн`;
}
