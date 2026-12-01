import type { RideRole } from '../../lib/role';

export type RideAuthor = {
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  phone: string | null;
  vkUrl: string | null;
};

export type RideCardData = {
  id: string;
  author: RideAuthor;
  role: RideRole;
  /** Дата поездки в формате YYYY-MM-DD. */
  date: string;
  /** Время отправления в формате ISO. */
  departureAt: string;
  /** Время прибытия в формате ISO; если задано, показывается период. */
  arrivalAt?: string | null;
  from: string;
  to: string;
  price?: number | null;
  /** Количество мест — показывается только для карточек водителя. */
  seats?: number | null;
  description?: string | null;
};

export type RideCardVariant = 'feed' | 'my-rides' | 'templates';

export type RideCardAction = 'copy' | 'edit' | 'delete' | 'template' | 'publish';
