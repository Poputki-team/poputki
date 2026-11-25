import { Link, useNavigate } from 'react-router-dom';
import type { Ride } from '../api/types';
import { amenityIcon, amenityLabel } from '../api/types';
import { cityName } from '../lib/cities';
import { formatDate, formatDuration, formatPrice, formatSeats, formatTime } from '../lib/format';
import { Avatar } from './Avatar';
import { StarIcon } from './Icons';

export function RideCard({ ride }: { ride: Ride }) {
  const navigate = useNavigate();
  const isFewSeats = ride.seatsAvailable === 1;
  const driverPath = `/drivers/${ride.driver.id}`;

  function openDriver(event: { preventDefault: () => void; stopPropagation: () => void }) {
    event.preventDefault();
    event.stopPropagation();
    navigate(driverPath);
  }

  return (
    <Link
      to={`/rides/${ride.id}`}
      className="ride-card"
      aria-label={`Поездка ${cityName(ride.from)} — ${cityName(ride.to)}, ${formatDate(
        ride.departureAt
      )}, ${formatTime(ride.departureAt)}`}
    >
      <div className="ride-time">
        <strong>{formatTime(ride.departureAt)}</strong>
        <span>{formatDate(ride.departureAt)}</span>
      </div>

      <div className="ride-body">
        <div className="ride-route">
          <div className="route-stop">
            <span className="route-dot route-dot-from" />
            <span className="route-city">{cityName(ride.from)}</span>
          </div>
          <span className="route-line" />
          <div className="route-stop">
            <span className="route-dot route-dot-to" />
            <span className="route-city">{cityName(ride.to)}</span>
          </div>
        </div>

        <p className="ride-meta">
          В пути {formatDuration(ride.durationMinutes)} · {ride.distanceKm} км
        </p>

        <div className="ride-driver">
          <Avatar
            firstName={ride.driver.firstName}
            lastName={ride.driver.lastName}
            src={ride.driver.avatarUrl}
            size={32}
          />
          <span
            className="ride-driver-name ride-driver-name-link"
            role="link"
            tabIndex={0}
            title={`Открыть профиль ${ride.driver.firstName} ${ride.driver.lastName}`}
            onClick={openDriver}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') openDriver(event);
            }}
          >
            {ride.driver.firstName} {ride.driver.lastName}
          </span>
          <span className="rating">
            <StarIcon size={13} />
            {ride.driver.rating.toFixed(1).replace('.', ',')}
          </span>
          <span className="ride-car">
            {ride.car.make} {ride.car.model}
          </span>
        </div>

        {ride.amenities.length > 0 && (
          <div className="ride-amenities">
            {ride.amenities.map((amenity) => (
              <span key={amenity} title={amenityLabel(amenity)} aria-label={amenityLabel(amenity)}>
                {amenityIcon(amenity)}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="ride-side">
        <div className="ride-price">
          <strong>{formatPrice(ride.pricePerSeat)}</strong>
          <span>за место</span>
        </div>
        <span className={`seats-badge ${isFewSeats ? 'seats-badge-few' : ''}`}>
          {ride.seatsAvailable > 0 ? formatSeats(ride.seatsAvailable) : 'Мест нет'}
        </span>
        <span className="ride-open">Подробнее</span>
      </div>
    </Link>
  );
}
