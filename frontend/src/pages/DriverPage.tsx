import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchDriverProfile } from '../api/rides';
import { useAuth } from '../auth/AuthContext';
import { bankLabel, phoneHref } from '../lib/profile';
import { Avatar } from '../components/Avatar';
import { RideCard } from '../components/RideCard';
import {
  BankIcon,
  PhoneIcon,
  RouteIcon,
  ShieldIcon,
  StarIcon,
  VkIcon,
} from '../components/Icons';

function vkDisplay(url: string): string {
  return url.replace(/^https?:\/\//i, '').replace(/\/$/, '');
}

export function DriverPage() {
  const { id = '' } = useParams();
  const { user } = useAuth();
  const profileQuery = useQuery({
    queryKey: ['driver', id],
    queryFn: () => fetchDriverProfile(id),
    enabled: Boolean(id),
  });

  if (profileQuery.isLoading) {
    return (
      <div className="container page-loading">
        <div className="skeleton-block" />
        <div className="skeleton-block skeleton-block-short" />
      </div>
    );
  }

  const profile = profileQuery.data;
  if (!profile) {
    return (
      <div className="container page-empty">
        <h1>Профиль не найден</h1>
        <p>Возможно, водитель больше не публикует поездки.</p>
        <Link to="/search" className="button">
          Все поездки
        </Link>
      </div>
    );
  }

  const { driver, rides } = profile;
  const bank = bankLabel(driver.bank);
  const isMe = user?.id === driver.id;

  return (
    <div className="container driver-page">
      <nav className="breadcrumbs" aria-label="Хлебные крошки">
        <Link to="/">Главная</Link>
        <span>/</span>
        <Link to="/search">Поездки</Link>
        <span>/</span>
        <span>
          {driver.firstName} {driver.lastName}
        </span>
      </nav>

      <section className="panel profile-card driver-card">
        <div className="profile-identity">
          <Avatar
            firstName={driver.firstName}
            lastName={driver.lastName}
            src={driver.avatarUrl}
            size={96}
          />
          <div>
            <h1>
              {driver.firstName} {driver.lastName}
              {driver.verified && (
                <span className="verified-badge" title="Профиль подтверждён">
                  <ShieldIcon size={14} /> Проверен
                </span>
              )}
            </h1>
            <p className="profile-meta">
              <span className="rating">
                <StarIcon size={14} />
                {driver.rating.toFixed(1).replace('.', ',')}
              </span>
              <span>{driver.ridesCount} поездок</span>
            </p>
            {driver.bio && <p className="driver-bio">{driver.bio}</p>}
          </div>
        </div>

        <div className="profile-actions">
          {driver.vkUrl && (
            <a
              className="button button-ghost"
              href={driver.vkUrl}
              target="_blank"
              rel="noreferrer"
            >
              <VkIcon size={17} /> Написать в VK
            </a>
          )}
          {driver.phone && (
            <a className="button button-ghost" href={phoneHref(driver.phone)}>
              <PhoneIcon size={17} /> Позвонить
            </a>
          )}
          {isMe && (
            <Link to="/profile" className="button">
              Редактировать профиль
            </Link>
          )}
        </div>

        <div className="profile-details">
          <div className="profile-detail">
            <span className="profile-detail-icon">
              <VkIcon size={18} />
            </span>
            <div>
              <span className="profile-detail-label">ВКонтакте</span>
              {driver.vkUrl ? (
                <a
                  className="profile-detail-value profile-detail-link"
                  href={driver.vkUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {vkDisplay(driver.vkUrl)}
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
              {driver.phone ? (
                <a className="profile-detail-value profile-detail-link" href={phoneHref(driver.phone)}>
                  {driver.phone}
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
      </section>

      <section className="driver-rides">
        <div className="section-head">
          <div>
            <h2>Поездки водителя</h2>
            <p className="section-sub">Ближайшие маршруты, куда можно присоединиться</p>
          </div>
        </div>

        {rides.length > 0 ? (
          <div className="ride-list">
            {rides.map((ride) => (
              <RideCard key={ride.id} ride={ride} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-icon">
              <RouteIcon size={36} />
            </span>
            <h2>Ближайших поездок нет</h2>
            <p>Загляните позже — водитель часто публикует новые маршруты.</p>
            <Link to="/search" className="button">
              Найти другую поездку
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
