export type RideRole = 'passenger' | 'driver';

export const DEFAULT_ROLE: RideRole = 'passenger';

export function parseRole(value: string | null): RideRole {
  return value === 'driver' ? 'driver' : DEFAULT_ROLE;
}

export function buildRoleSearch(role: RideRole): string {
  return `?role=${role}`;
}
