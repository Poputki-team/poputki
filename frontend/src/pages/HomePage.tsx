import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchRides } from '../api/rides';
import { POPULAR_ROUTES, cityName, distanceKm, getCity } from '../lib/cities';
import { formatPrice } from '../lib/format';
import { SearchForm } from '../components/SearchForm';
import { RideCard } from '../components/RideCard';
import { ArrowRightIcon, CheckIcon, RouteIcon, ShieldIcon, UserIcon } from '../components/Icons';

export function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [banner, setBanner] = useState<string | null>(null);

  useEffect(() => {
    const auth = searchParams.get('auth');
    if (auth === 'ok') setBanner('Вы вошли через VK ID. Профиль сохранён в базе.');
    if (auth === 'error') setBanner('Не удалось войти через VK ID. Попробуйте ещё раз.');
    if (auth) {
      const next = new URLSearchParams(searchParams);
      next.delete('auth');
      next.delete('reason');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const ridesQuery = useQuery({
    queryKey: ['rides', 'home'],
    queryFn: () => fetchRides(),
  });
  const upcoming = ridesQuery.data?.slice(0, 3) ?? [];

  return (
    <>
      <section className="hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <span className="eyebrow">
              <RouteIcon size={16} /> Междугородние поездки
            </span>
            <h1>
              Доедем <span className="hero-accent">вместе</span>
            </h1>
            <p>
              Попутчики по всей России: дешевле автобуса, быстрее поезда и всегда по-человечески.
              Найдите поездку за пару минут.
            </p>
            <div className="hero-trust">
              <span>
                <CheckIcon size={16} /> Без комиссии
              </span>
              <span>
                <ShieldIcon size={16} /> Проверенные профили
              </span>
              <span>
                <UserIcon size={16} /> 12 000+ попутчиков
              </span>
            </div>
          </div>

          <div className="hero-search">
            <h2>Куда едем?</h2>
            <SearchForm />
          </div>
        </div>
      </section>

      {banner && (
        <div className="container">
          <div className="banner">
            <span>{banner}</span>
            <button type="button" className="banner-close" onClick={() => setBanner(null)}>
              ×
            </button>
          </div>
        </div>
      )}

      <section className="section container">
        <div className="section-head">
          <div>
            <h2>Популярные направления</h2>
            <p className="section-sub">Цены от попутчиков, которые уже собираются в дорогу</p>
          </div>
        </div>
        <div className="popular-grid">
          {POPULAR_ROUTES.map((route) => {
            const from = getCity(route.from);
            const to = getCity(route.to);
            const distance = from && to ? distanceKm(from, to) : null;
            return (
              <Link
                key={`${route.from}-${route.to}`}
                to={`/search?from=${route.from}&to=${route.to}`}
                className="popular-card"
              >
                <div className="popular-route">
                  <span className="route-dot route-dot-from" />
                  <strong>{cityName(route.from)}</strong>
                  <ArrowRightIcon size={16} />
                  <span className="route-dot route-dot-to" />
                  <strong>{cityName(route.to)}</strong>
                </div>
                <div className="popular-meta">
                  {distance ? <span>{distance} км</span> : null}
                  <span>от {formatPrice(route.price)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="section section-muted">
        <div className="container">
          <div className="section-head">
            <div>
              <h2>Ближайшие поездки</h2>
              <p className="section-sub">Живые объявления водителей</p>
            </div>
            <Link to="/search" className="text-link">
              Все поездки <ArrowRightIcon size={16} />
            </Link>
          </div>

          {ridesQuery.isLoading ? (
            <div className="ride-list">
              {[1, 2, 3].map((item) => (
                <div key={item} className="ride-card ride-card-skeleton" />
              ))}
            </div>
          ) : upcoming.length > 0 ? (
            <div className="ride-list">
              {upcoming.map((ride) => (
                <RideCard key={ride.id} ride={ride} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>Пока нет предстоящих поездок. Создайте свою!</p>
              <Link to="/rides/new" className="button">
                Создать поездку
              </Link>
            </div>
          )}
        </div>
      </section>

      <section className="section container">
        <h2>Как это работает</h2>
        <div className="steps-grid">
          <article className="step-card">
            <span className="step-number">01</span>
            <h3>Найдите маршрут</h3>
            <p>Укажите откуда, куда и когда. Мы покажем поездки водителей по пути.</p>
          </article>
          <article className="step-card">
            <span className="step-number">02</span>
            <h3>Забронируйте место</h3>
            <p>Выберите количество мест и отправьте заявку. Оплата — водителю при встрече.</p>
          </article>
          <article className="step-card">
            <span className="step-number">03</span>
            <h3>Поехали</h3>
            <p>Встретьтесь в условленном месте и отправляйтесь. Попутчики, музыка и дорога.</p>
          </article>
        </div>
      </section>

      <section className="container">
        <div className="cta-banner">
          <div>
            <h2>Едете в другой город?</h2>
            <p>Возьмите попутчиков: разделите расходы на топливо и скрасьте дорогу.</p>
          </div>
          <Link to="/rides/new" className="button button-light">
            Создать поездку <ArrowRightIcon size={18} />
          </Link>
        </div>
      </section>
    </>
  );
}
