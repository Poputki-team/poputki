export type Profile = {
  firstName: string;
  lastName: string;
  vkUrl: string;
  phone: string;
  about: string;
};

export const PROFILE_STORAGE_KEY = 'yuk.profile';

export const DEFAULT_PROFILE: Profile = {
  firstName: 'Булат',
  lastName: 'Дурдыев',
  vkUrl: 'https://vk.com/boolaton',
  phone: '+79922378745',
  about: 'Сбер',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readString(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback;
}

export function loadProfile(): Profile {
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;

    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return DEFAULT_PROFILE;

    return {
      firstName: readString(parsed.firstName, DEFAULT_PROFILE.firstName),
      lastName: readString(parsed.lastName, DEFAULT_PROFILE.lastName),
      vkUrl: readString(parsed.vkUrl, DEFAULT_PROFILE.vkUrl),
      phone: readString(parsed.phone, DEFAULT_PROFILE.phone),
      about: readString(parsed.about, DEFAULT_PROFILE.about),
    };
  } catch {
    // Недоступное или повреждённое хранилище — используем значения по умолчанию.
    return DEFAULT_PROFILE;
  }
}

export function saveProfile(profile: Profile): void {
  try {
    window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Хранилище недоступно (приватный режим, лимит квоты) — молча пропускаем.
  }
}

export function fullName(profile: Profile): string {
  return `${profile.firstName} ${profile.lastName}`.trim();
}

function phoneDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

/**
 * Приводит российский номер к 11 цифрам без символов.
 * Возвращает null, если номер слишком короткий.
 */
function normalizePhoneDigits(phone: string): string | null {
  const digits = phoneDigits(phone);
  if (digits.length === 11 && digits.startsWith('8')) return `7${digits.slice(1)}`;
  if (digits.length === 11 && digits.startsWith('7')) return digits;
  if (digits.length === 10) return `7${digits}`;
  return null;
}

export function isValidPhone(phone: string): boolean {
  return normalizePhoneDigits(phone) !== null;
}

export function formatPhone(phone: string): string {
  const digits = normalizePhoneDigits(phone);
  if (!digits) return phone.trim();
  return `+7 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7, 9)}-${digits.slice(9, 11)}`;
}

export function toTelHref(phone: string): string {
  const digits = normalizePhoneDigits(phone);
  if (!digits) return `tel:${phoneDigits(phone)}`;
  return `tel:+${digits}`;
}
