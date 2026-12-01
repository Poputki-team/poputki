import type { AuthUser } from '../api/types';

export const LOCAL_USER_KEY = 'yuk.auth.user';

const LOCAL_USER: AuthUser = {
  id: 'local-bulat',
  vkId: 'boolaton',
  firstName: 'Булат',
  lastName: 'Дурдыев',
  email: null,
  avatarUrl: '/avatar.svg',
  vkUrl: 'https://vk.com/boolaton',
  phone: '+79922378745',
  bank: 'Сбер',
  createdAt: '2024-01-01T00:00:00.000Z',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readOptionalString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

type StoredLocalUser = {
  id: string;
  firstName: string;
  lastName: string;
  avatarUrl?: unknown;
  vkUrl?: unknown;
  phone?: unknown;
  bank?: unknown;
};

function isLocalUser(value: unknown): value is StoredLocalUser {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.firstName === 'string' &&
    typeof value.lastName === 'string'
  );
}

export function createLocalUser(): AuthUser {
  return { ...LOCAL_USER };
}

export function readLocalUser(): AuthUser | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_USER_KEY);
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (!isLocalUser(parsed)) return null;

    return {
      ...LOCAL_USER,
      id: parsed.id,
      firstName: parsed.firstName,
      lastName: parsed.lastName,
      avatarUrl: readOptionalString(parsed.avatarUrl) ?? LOCAL_USER.avatarUrl,
      vkUrl: readOptionalString(parsed.vkUrl) ?? LOCAL_USER.vkUrl,
      phone: readOptionalString(parsed.phone) ?? LOCAL_USER.phone,
      bank: readOptionalString(parsed.bank) ?? LOCAL_USER.bank,
    };
  } catch {
    return null;
  }
}

export function writeLocalUser(user: AuthUser): void {
  try {
    window.localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
  } catch {
    // Хранилище недоступно — сессия останется только в памяти на время жизни вкладки.
  }
}

export function clearLocalUser(): void {
  try {
    window.localStorage.removeItem(LOCAL_USER_KEY);
  } catch {
    // Хранилище недоступно — очищать нечего.
  }
}
