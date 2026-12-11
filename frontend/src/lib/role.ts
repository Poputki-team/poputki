export type RideRole = 'passenger' | 'driver';

export const DEFAULT_ROLE: RideRole = 'passenger';

const ROLE_STORAGE_KEY = 'poputki.role';

export function parseRole(value: string | null): RideRole {
  return value === 'driver' ? 'driver' : DEFAULT_ROLE;
}

export function readStoredRole(): RideRole {
  if (typeof window === 'undefined') return DEFAULT_ROLE;
  const value = window.localStorage.getItem(ROLE_STORAGE_KEY);
  return value === 'driver' ? 'driver' : DEFAULT_ROLE;
}

export function writeStoredRole(role: RideRole): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(ROLE_STORAGE_KEY, role);
}

export function resolveRole(value: string | null): RideRole {
  return value === null ? readStoredRole() : parseRole(value);
}

export function buildRoleSearch(role: RideRole): string {
  return `?role=${role}`;
}
