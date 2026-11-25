export const BANKS = [
  { id: 'sber', label: 'Сбербанк' },
  { id: 'vtb', label: 'ВТБ' },
  { id: 'tbank', label: 'Т-Банк' },
  { id: 'alfa', label: 'Альфа-Банк' },
  { id: 'gazprom', label: 'Газпромбанк' },
  { id: 'raiffeisen', label: 'Райффайзенбанк' },
  { id: 'ozon', label: 'Озон Банк' },
  { id: 'other', label: 'Другой банк' },
] as const;

export function bankLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  return BANKS.find((bank) => bank.id === value)?.label ?? value;
}

/** Принимает `vk.com/username` и возвращает полноценную ссылку. */
export function normalizeVkUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^(www\.)?vk\.(com|ru)\//i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

export function phoneHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}
