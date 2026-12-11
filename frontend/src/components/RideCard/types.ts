import type { RideDirection } from '../../lib/route';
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
  /** Шаблон, по которому опубликована поездка (если есть). */
  templateId?: string | null;
  author: RideAuthor;
  role: RideRole;
  /** Направление маршрута: Юго-Камский → Пермь или обратно. */
  direction: RideDirection;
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
  /** Когда запись создана (ISO). */
  createdAt?: string;
};

/** Шаблон хранится без даты: она подставляется при показе карточки. */
export type RideTemplateSeed = Omit<RideCardData, 'date'>;

export type RideCardVariant = 'feed' | 'my-rides' | 'templates' | 'published';

export type RideCardAction = 'copy' | 'edit' | 'delete' | 'template' | 'publish';
