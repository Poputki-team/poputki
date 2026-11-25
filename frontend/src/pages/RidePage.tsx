import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookRide, fetchRide } from '../api/rides';
import type { Booking } from '../api/types';
import { AMENITIES } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { cityName, getCity } from '../lib/cities';
import {
  formatDate,
  formatDuration,
  formatPrice,
  formatSeats,
  formatTime,
} from '../lib/format';
import { Avatar } from '../components/Avatar';
import {
  CarIcon,
  CheckIcon,
  ClockIcon,
  PinIcon,
  ShieldIcon,
  StarIcon,
  UserIcon,
} from '../components/Icons';

function arrivalTime(iso: string, durationMinutes: number): string {
  const date = new Date(new Date(iso).getTime() + durationMinutes * 60_000);
  return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

export function RidePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [seats, setSeats] = useState(1);
  const [booking, setBooking] = useState<Booking | null>(null);

  const rideQuery = useQuery({
    queryKey: ['ride', id],
    queryFn: () => fetchRide(id),
    enabled: Boolean(id),
  });

  const bookingMutation = useMutation({
    mutationFn: (count: number) => bookRide(id, count, user?.id ?? ''),
    onSuccess: (result) => {
      setBooking(result.booking);
      queryClient.setQueryData(['ride', id], result.ride);
      void queryClient.invalidateQueries({ queryKey: ['rides'] });
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });

  if (rideQuery.isLoading) {
    return (
      <div className="container page-loading">
        <div className="skeleton-block" />
        <div className="skeleton-block skeleton-block-short" />
      </div>
    );
  }

  const ride = rideQuery.data;
  if (!ride) {
    return (
      <div className="container page-empty">
        <h1>Поездка не найдена</h1>
        <p>Возможно, водитель уже удалил объявление.</p>
        <Link to="/search" className="button">
          Все поездки
        </Link>
      </div>
    );
  }

  const from = getCity(ride.from);
  const to = getCity(ride.to);
  const available = ride.seatsAvailable;

  function handleBooking() {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(`/rides/${ride?.id}`)}`);
      return;
    }
    bookingMutation.mutate(seats);
  }

  return (
    <div className="container ride-page">
      <nav className="breadcrumbs" aria-label="Хлебные крошки">
        <Link to="/">Главная</Link>
        <span>/</span>
        <Link to="/search">Поездки</Link>
        <span>/</span>
        <span>
          {cityName(ride.from)} — {cityName(ride.to)}
        </span>
      </nav>

      <div className="ride-page-layout">
        <div className="ride-page-main">
          <article className="panel ride-summary">
            <span className="eyebrow">
              <ClockIcon size={15} /> {formatDate(ride.departureAt)} ·{' '}
              {formatDuration(ride.durationMinutes)} в пути
            </span>
            <div className="ride-summary-route">
              <div className="summary-stop">
                <strong>{formatTime(ride.departureAt)}</strong>
                <span>{cityName(ride.from)}</span>
                <small>{from?.region}</small>
              </div>
              <div className="summary-path">
                <span className="summary-line" />
                <span className="summary-distance">{ride.distanceKm} км</span>
              </div>
              <div className="summary-stop summary-stop-end">
                <strong>{arrivalTime(ride.departureAt, ride.durationMinutes)}</strong>
                <span>{cityName(ride.to)}</span>
                <small>{to?.region}</small>
              </div>
            </div>
          </article>

          <article className="panel driver-panel">
            <h2>Водитель</h2>
            <Link
              to={`/drivers/${ride.driver.id}`}
              className="driver-row driver-row-link"
              title={`Открыть профиль ${ride.driver.firstName} ${ride.driver.lastName}`}
            >
              <Avatar
                firstName={ride.driver.firstName}
                lastName={ride.driver.lastName}
                src={ride.driver.avatarUrl}
                size={64}
              />
              <div className="driver-info">
                <h3>
                  {ride.driver.firstName} {ride.driver.lastName}
                  {ride.driver.verified && (
                    <span className="verified-badge" title="Профиль подтверждён">
                      <ShieldIcon size={14} /> Проверен
                    </span>
                  )}
                </h3>
                <p className="driver-stats">
                  <span className="rating">
                    <StarIcon size={13} />
                    {ride.driver.rating.toFixed(1).replace('.', ',')}
                  </span>
                  <span>{ride.driver.ridesCount} поездок</span>
                </p>
                {ride.driver.bio && <p className="driver-bio">{ride.driver.bio}</p>}
                <span className="driver-profile-hint">Открыть профиль водителя →</span>
              </div>
            </Link>

            <div className="car-row">
              <span className="car-icon">
                <CarIcon size={26} />
              </span>
              <div>
                <strong>
                  {ride.car.make} {ride.car.model}
                </strong>
                <span>
                  {ride.car.color}
                  {ride.car.year ? `, ${ride.car.year}` : ''}
                </span>
              </div>
            </div>
          </article>

          {ride.description && (
            <article className="panel">
              <h2>О поездке</h2>
              <p className="ride-description">{ride.description}</p>
            </article>
          )}

          {ride.amenities.length > 0 && (
            <article className="panel">
              <h2>Удобства</h2>
              <ul className="amenities-grid">
                {AMENITIES.filter((amenity) => ride.amenities.includes(amenity.id)).map(
                  (amenity) => (
                    <li key={amenity.id}>
                      <span className="amenity-icon">{amenity.icon}</span>
                      {amenity.label}
                    </li>
                  )
                )}
              </ul>
            </article>
          )}

          <article className="panel">
            <h2>Как проходит поездка</h2>
            <ol className="timeline">
              <li>
                <span className="timeline-icon">
                  <PinIcon size={18} />
                </span>
                <div>
                  <strong>Договоритесь о встрече</strong>
                  <p>Напишите водителю после бронирования и уточните точку сбора.</p>
                </div>
              </li>
              <li>
                <span className="timeline-icon">
                  <UserIcon size={18} />
                </span>
                <div>
                  <strong>Встретьтесь в условленном месте</strong>
                  <p>Приходите за 5–10 минут до отправления.</p>
                </div>
              </li>
              <li>
                <span className="timeline-icon">
                  <CheckIcon size={18} />
                </span>
                <div>
                  <strong>Оплатите поездку водителю</strong>
                  <p>Наличными или переводом — как договоритесь. Сервис комиссию не берёт.</p>
                </div>
              </li>
            </ol>
          </article>
        </div>

        <aside className="booking-panel">
          <div className="panel booking-card">
            <div className="booking-price">
              <strong>{formatPrice(ride.pricePerSeat)}</strong>
              <span>за место</span>
            </div>

            {booking ? (
              <div className="booking-success">
                <span className="success-icon">
                  <CheckIcon size={26} />
                </span>
                <h3>Место забронировано</h3>
                <p>
                  {formatSeats(booking.seats)} на поездку {cityName(ride.from)} —{' '}
                  {cityName(ride.to)}.
                </p>
                <Link to="/profile" className="button">
                  Мои бронирования
                </Link>
              </div>
            ) : available === 0 ? (
              <div className="booking-empty">
                <p>Свободных мест больше нет.</p>
                <Link to="/search" className="button button-ghost">
                  Найти другую поездку
                </Link>
              </div>
            ) : (
              <>
                <label className="field">
                  <span className="field-label">Количество мест</span>
                  <select
                    value={seats}
                    onChange={(event) => setSeats(Number(event.target.value))}
                  >
                    {Array.from({ length: available }, (_, index) => index + 1).map((count) => (
                      <option key={count} value={count}>
                        {formatSeats(count)}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="booking-total">
                  <span>Итого</span>
                  <strong>{formatPrice(ride.pricePerSeat * seats)}</strong>
                </div>

                {bookingMutation.isError && (
                  <p className="form-error">
                    {bookingMutation.error instanceof Error
                      ? bookingMutation.error.message
                      : 'Не удалось забронировать'}
                  </p>
                )}

                <button
                  type="button"
                  className="button button-wide"
                  onClick={handleBooking}
                  disabled={bookingMutation.isPending}
                >
                  {bookingMutation.isPending
                    ? 'Бронируем…'
                    : user
                      ? 'Забронировать'
                      : 'Войти и забронировать'}
                </button>

                <p className="booking-note">
                  Оплата водителю при встрече. Сервис не берёт комиссию.
                </p>
              </>
            )}
          </div>

          <div className="panel booking-help">
            <ShieldIcon size={20} />
            <div>
              <strong>Безопасная сделка</strong>
              <p>Смотрите рейтинг водителя и отзывы. Не переводите предоплату незнакомым.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
