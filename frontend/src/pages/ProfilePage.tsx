import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { fetchBookings, fetchMyRides } from '../api/rides';
import type { AuthUser } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { cityName } from '../lib/cities';
import {
  formatDate,
  formatPrice,
  formatSeats,
  formatTime,
} from '../lib/format';
import { BANKS, bankLabel, normalizeVkUrl, phoneHref } from '../lib/profile';
import { Avatar } from '../components/Avatar';
import { RideCard } from '../components/RideCard';
import {
  ArrowRightIcon,
  BankIcon,
  ClockIcon,
  EditIcon,
  LogoutIcon,
  PhoneIcon,
  PinIcon,
  RouteIcon,
  StarIcon,
  VkIcon,
} from '../components/Icons';

type Tab = 'bookings' | 'rides';

type ProfileForm = {
  firstName: string;
  lastName: string;
  vkUrl: string;
  phone: string;
  bank: string;
};

const profileSchema = z.object({
  firstName: z.string().trim().min(1, 'Укажите имя').max(60, 'Слишком длинное имя'),
  lastName: z.string().trim().min(1, 'Укажите фамилию').max(60, 'Слишком длинная фамилия'),
  vkUrl: z
    .string()
    .trim()
    .max(200, 'Слишком длинная ссылка')
    .refine(
      (value) => !value || /^https?:\/\/(www\.)?vk\.(com|ru)\/\S+$/i.test(value),
      'Ссылка должна вести на профиль VK'
    ),
  phone: z
    .string()
    .trim()
    .refine(
      (value) => !value || /^\+?[\d\s()-]{10,20}$/.test(value),
      'Некорректный номер телефона'
    ),
  bank: z.string().trim().max(40),
});

function collectErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !result[key]) result[key] = issue.message;
  }
  return result;
}

function toForm(user: AuthUser): ProfileForm {
  return {
    firstName: user.firstName,
    lastName: user.lastName,
    vkUrl: user.vkUrl ?? '',
    phone: user.phone ?? '',
    bank: user.bank ?? '',
  };
}

function vkDisplay(url: string): string {
  return url.replace(/^https?:\/\//i, '').replace(/\/$/, '');
}

export function ProfilePage() {
  const { user, isLoading, logout, isLoggingOut, updateProfile, isUpdatingProfile } = useAuth();
  const [tab, setTab] = useState<Tab>('bookings');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ProfileForm>({
    firstName: '',
    lastName: '',
    vkUrl: '',
    phone: '',
    bank: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saveError, setSaveError] = useState<string | null>(null);

  const userId = user?.id ?? '';
  const bookingsQuery = useQuery({
    queryKey: ['bookings', userId],
    queryFn: () => fetchBookings(userId),
    enabled: Boolean(userId),
  });
  const ridesQuery = useQuery({
    queryKey: ['my-rides', userId],
    queryFn: () => fetchMyRides(userId),
    enabled: Boolean(userId),
  });

  if (isLoading) {
    return (
      <div className="container page-loading">
        <div className="skeleton-block skeleton-block-short" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login?next=%2Fprofile" replace />;
  }

  const bookings = bookingsQuery.data ?? [];
  const myRides = ridesQuery.data ?? [];
  const bank = bankLabel(user.bank);

  function startEditing() {
    setForm(toForm(user!));
    setErrors({});
    setSaveError(null);
    setEditing(true);
  }

  function update<K extends keyof ProfileForm>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = profileSchema.safeParse({ ...form, vkUrl: normalizeVkUrl(form.vkUrl) });
    if (!parsed.success) {
      setErrors(collectErrors(parsed.error));
      return;
    }

    setSaveError(null);
    try {
      await updateProfile({
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        vkUrl: normalizeVkUrl(parsed.data.vkUrl) || null,
        phone: parsed.data.phone || null,
        bank: parsed.data.bank || null,
      });
      setEditing(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Не удалось сохранить профиль');
    }
  }

  return (
    <div className="container profile-page">
      <section className="panel profile-card">
        <div className="profile-identity">
          <Avatar
            firstName={user.firstName}
            lastName={user.lastName}
            src={user.avatarUrl}
            size={84}
          />
          <div>
            <h1>
              {user.firstName} {user.lastName}
            </h1>
            <p className="profile-meta">
              <span>
                <StarIcon size={14} /> 5,0 · новый участник
              </span>
              {user.email && <span>{user.email}</span>}
            </p>
          </div>
        </div>

        <div className="profile-stats">
          <div>
            <strong>{bookings.length}</strong>
            <span>бронирований</span>
          </div>
          <div>
            <strong>{myRides.length}</strong>
            <span>созданных поездок</span>
          </div>
          <div>
            <strong>0</strong>
            <span>отзывов</span>
          </div>
        </div>

        {!editing && (
          <div className="profile-actions">
            <button type="button" className="button button-ghost" onClick={startEditing}>
              <EditIcon size={17} /> Редактировать
            </button>
            <Link to="/rides/new" className="button">
              Создать поездку
            </Link>
            <button
              type="button"
              className="button button-ghost"
              onClick={() => void logout()}
              disabled={isLoggingOut}
            >
              <LogoutIcon size={18} /> Выйти
            </button>
          </div>
        )}

        {editing ? (
          <form className="profile-edit" onSubmit={(event) => void submit(event)}>
            <div className="form-grid">
              <label className="field">
                <span className="field-label">Имя</span>
                <input
                  value={form.firstName}
                  onChange={(event) => update('firstName', event.target.value)}
                  aria-invalid={Boolean(errors.firstName)}
                  autoComplete="given-name"
                />
                {errors.firstName && <span className="form-error">{errors.firstName}</span>}
              </label>

              <label className="field">
                <span className="field-label">Фамилия</span>
                <input
                  value={form.lastName}
                  onChange={(event) => update('lastName', event.target.value)}
                  aria-invalid={Boolean(errors.lastName)}
                  autoComplete="family-name"
                />
                {errors.lastName && <span className="form-error">{errors.lastName}</span>}
              </label>

              <label className="field">
                <span className="field-label">Телефон</span>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(event) => update('phone', event.target.value)}
                  placeholder="+7 999 123-45-67"
                  aria-invalid={Boolean(errors.phone)}
                  autoComplete="tel"
                />
                {errors.phone && <span className="form-error">{errors.phone}</span>}
              </label>

              <label className="field">
                <span className="field-label">Ссылка на VK</span>
                <input
                  value={form.vkUrl}
                  onChange={(event) => update('vkUrl', event.target.value)}
                  placeholder="https://vk.com/username"
                  aria-invalid={Boolean(errors.vkUrl)}
                  inputMode="url"
                />
                {errors.vkUrl && <span className="form-error">{errors.vkUrl}</span>}
              </label>

              <label className="field">
                <span className="field-label">Банк для переводов</span>
                <select value={form.bank} onChange={(event) => update('bank', event.target.value)}>
                  <option value="">Не указан</option>
                  {BANKS.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <p className="profile-photo-note">
              Фото подтягивается из VK ID. Загрузка своего фото появится позже.
            </p>

            {saveError && <p className="form-error form-error-block">{saveError}</p>}

            <div className="profile-actions">
              <button type="submit" className="button" disabled={isUpdatingProfile}>
                {isUpdatingProfile ? 'Сохраняем…' : 'Сохранить'}
              </button>
              <button
                type="button"
                className="button button-ghost"
                onClick={() => setEditing(false)}
                disabled={isUpdatingProfile}
              >
                Отмена
              </button>
            </div>
          </form>
        ) : (
          <div className="profile-details">
            <div className="profile-detail">
              <span className="profile-detail-icon">
                <VkIcon size={18} />
              </span>
              <div>
                <span className="profile-detail-label">ВКонтакте</span>
                {user.vkUrl ? (
                  <a
                    className="profile-detail-value profile-detail-link"
                    href={user.vkUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {vkDisplay(user.vkUrl)}
                  </a>
                ) : (
                  <span className="profile-detail-value profile-detail-empty">Не указана</span>
                )}
              </div>
            </div>

            <div className="profile-detail">
              <span className="profile-detail-icon">
                <PhoneIcon size={18} />
              </span>
              <div>
                <span className="profile-detail-label">Телефон</span>
                {user.phone ? (
                  <a className="profile-detail-value profile-detail-link" href={phoneHref(user.phone)}>
                    {user.phone}
                  </a>
                ) : (
                  <span className="profile-detail-value profile-detail-empty">Не указан</span>
                )}
              </div>
            </div>

            <div className="profile-detail">
              <span className="profile-detail-icon">
                <BankIcon size={18} />
              </span>
              <div>
                <span className="profile-detail-label">Банк для переводов</span>
                {bank ? (
                  <span className="profile-detail-value">{bank}</span>
                ) : (
                  <span className="profile-detail-value profile-detail-empty">Не указан</span>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="tabs" role="tablist" aria-label="Мои поездки">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'bookings'}
          className={`tab ${tab === 'bookings' ? 'is-active' : ''}`}
          onClick={() => setTab('bookings')}
        >
          Мои бронирования
          <span className="tab-count">{bookings.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'rides'}
          className={`tab ${tab === 'rides' ? 'is-active' : ''}`}
          onClick={() => setTab('rides')}
        >
          Мои поездки
          <span className="tab-count">{myRides.length}</span>
        </button>
      </div>

      {tab === 'bookings' ? (
        bookingsQuery.isLoading ? (
          <div className="skeleton-block skeleton-block-short" />
        ) : bookings.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">
              <PinIcon size={36} />
            </span>
            <h2>Бронирований пока нет</h2>
            <p>Найдите попутчика — забронированное место появится здесь.</p>
            <Link to="/search" className="button">
              Найти поездку
            </Link>
          </div>
        ) : (
          <div className="booking-list">
            {bookings.map(({ booking, ride }) => (
              <article key={booking.id} className="panel booking-row">
                <div className="booking-row-main">
                  <span className="booking-row-date">
                    <ClockIcon size={16} />
                    {formatDate(ride.departureAt)}, {formatTime(ride.departureAt)}
                  </span>
                  <Link to={`/rides/${ride.id}`} className="booking-row-route">
                    {cityName(ride.from)} <ArrowRightIcon size={16} /> {cityName(ride.to)}
                  </Link>
                  <span className="booking-row-seats">
                    {formatSeats(booking.seats)} · {formatPrice(ride.pricePerSeat * booking.seats)}
                  </span>
                </div>
                <div className="booking-row-side">
                  <span className="status-badge">Забронировано</span>
                  <Link to={`/rides/${ride.id}`} className="text-link">
                    Открыть <ArrowRightIcon size={15} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )
      ) : ridesQuery.isLoading ? (
        <div className="skeleton-block skeleton-block-short" />
      ) : myRides.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">
            <RouteIcon size={36} />
          </span>
          <h2>Вы ещё не создавали поездок</h2>
          <p>Опубликуйте маршрут и возьмите попутчиков, чтобы разделить расходы.</p>
          <Link to="/rides/new" className="button">
            Создать поездку
          </Link>
        </div>
      ) : (
        <div className="ride-list">
          {myRides.map((ride) => (
            <RideCard key={ride.id} ride={ride} />
          ))}
        </div>
      )}
    </div>
  );
}
