import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchRides } from '../api/rides';
import { AMENITIES, type Amenity } from '../api/types';
import { CITIES, cityName } from '../lib/cities';
import { formatPrice } from '../lib/format';
import { SearchForm } from '../components/SearchForm';
import { RideCard } from '../components/RideCard';
import { ChevronDownIcon, RouteIcon } from '../components/Icons';

type SortMode = 'early' | 'cheap' | 'short';
type TimeMode = 'any' | 'morning' | 'day' | 'evening' | 'night';

const TIME_OPTIONS: Array<{ id: TimeMode; label: string; from: number; to: number }> = [
  { id: 'any', label: 'Любое время', from: 0, to: 24 },
  { id: 'morning', label: 'Утро 6:00–12:00', from: 6, to: 12 },
  { id: 'day', label: 'День 12:00–18:00', from: 12, to: 18 },
  { id: 'evening', label: 'Вечер 18:00–23:00', from: 18, to: 23 },
  { id: 'night', label: 'Ночь 23:00–6:00', from: 23, to: 30 },
];

function matchesTime(iso: string, mode: TimeMode): boolean {
  if (mode === 'any') return true;
  const option = TIME_OPTIONS.find((item) => item.id === mode);
  if (!option) return true;
  const hour = new Date(iso).getHours();
  if (mode === 'night') return hour >= 23 || hour < 6;
  return hour >= option.from && hour < option.to;
}

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const from = searchParams.get('from') ?? '';
  const to = searchParams.get('to') ?? '';
  const date = searchParams.get('date') ?? '';

  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [timeMode, setTimeMode] = useState<TimeMode>('any');
  const [selectedAmenities, setSelectedAmenities] = useState<Amenity[]>([]);
  const [sort, setSort] = useState<SortMode>('early');

  const ridesQuery = useQuery({
    queryKey: ['rides', from, to, date],
    queryFn: () => fetchRides({ from, to, date }),
  });

  const priceCeiling = useMemo(() => {
    const prices = ridesQuery.data?.map((ride) => ride.pricePerSeat) ?? [];
    return Math.max(5000, ...prices);
  }, [ridesQuery.data]);

  const rides = useMemo(() => {
    const list = (ridesQuery.data ?? [])
      .filter((ride) => (maxPrice === null ? true : ride.pricePerSeat <= maxPrice))
      .filter((ride) => matchesTime(ride.departureAt, timeMode))
      .filter((ride) =>
        selectedAmenities.every((amenity) => ride.amenities.includes(amenity))
      );

    return [...list].sort((a, b) => {
      if (sort === 'cheap') return a.pricePerSeat - b.pricePerSeat;
      if (sort === 'short') return a.durationMinutes - b.durationMinutes;
      return new Date(a.departureAt).getTime() - new Date(b.departureAt).getTime();
    });
  }, [ridesQuery.data, maxPrice, timeMode, selectedAmenities, sort]);

  const routeTitle =
    from || to
      ? `${from ? cityName(from) : 'Все города'} → ${to ? cityName(to) : 'Все города'}`
      : 'Все поездки';

  const suggestedCities = CITIES.filter((city) => city.id !== from).slice(0, 8);

  function toggleAmenity(amenity: Amenity) {
    setSelectedAmenities((current) =>
      current.includes(amenity) ? current.filter((item) => item !== amenity) : [...current, amenity]
    );
  }

  function resetFilters() {
    setMaxPrice(null);
    setTimeMode('any');
    setSelectedAmenities([]);
    setSort('early');
  }

  const hasFilters = maxPrice !== null || timeMode !== 'any' || selectedAmenities.length > 0;

  return (
    <>
      <section className="search-hero">
        <div className="container">
          <SearchForm
            initialFrom={from}
            initialTo={to}
            initialDate={date}
            compact
          />
        </div>
      </section>

      <div className="container search-layout">
        <aside className="filters-panel">
          <div className="filters-head">
            <h2>Фильтры</h2>
            {hasFilters && (
              <button type="button" className="text-button" onClick={resetFilters}>
                Сбросить
              </button>
            )}
          </div>

          <div className="filter-group">
            <h3>Цена за место</h3>
            <input
              type="range"
              min={100}
              max={priceCeiling}
              step={100}
              value={maxPrice ?? priceCeiling}
              onChange={(event) => setMaxPrice(Number(event.target.value))}
            />
            <div className="range-labels">
              <span>100 ₽</span>
              <span>до {formatPrice(maxPrice ?? priceCeiling)}</span>
            </div>
          </div>

          <div className="filter-group">
            <h3>Время отправления</h3>
            <div className="radio-list">
              {TIME_OPTIONS.map((option) => (
                <label key={option.id} className="radio-row">
                  <input
                    type="radio"
                    name="time"
                    checked={timeMode === option.id}
                    onChange={() => setTimeMode(option.id)}
                  />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <h3>Удобства</h3>
            <div className="checkbox-list">
              {AMENITIES.map((amenity) => (
                <label key={amenity.id} className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={selectedAmenities.includes(amenity.id)}
                    onChange={() => toggleAmenity(amenity.id)}
                  />
                  <span>
                    {amenity.icon} {amenity.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </aside>

        <section className="results">
          <div className="results-head">
            <div>
              <h1>{routeTitle}</h1>
              <p className="section-sub">
                {ridesQuery.isLoading
                  ? 'Ищем поездки…'
                  : `${rides.length} ${rides.length === 1 ? 'поездка' : 'поездок'} найдено`}
                {date ? ` на ${new Date(`${date}T12:00`).toLocaleDateString('ru-RU')}` : ''}
              </p>
            </div>

            <label className="sort-select">
              <span>Сортировка</span>
              <div className="select-wrap">
                <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
                  <option value="early">Сначала ранние</option>
                  <option value="cheap">Сначала дешёвые</option>
                  <option value="short">Сначала быстрые</option>
                </select>
                <ChevronDownIcon size={16} />
              </div>
            </label>
          </div>

          <div className="route-suggestions">
            {suggestedCities.map((city) => {
              const params = new URLSearchParams();
              if (from) params.set('from', from);
              params.set('to', city.id);
              if (date) params.set('date', date);
              return (
                <Link key={city.id} to={`/search?${params.toString()}`} className="route-chip">
                  {from ? `В ${city.name}` : city.name}
                </Link>
              );
            })}
          </div>

          {ridesQuery.isLoading ? (
            <div className="ride-list">
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="ride-card ride-card-skeleton" />
              ))}
            </div>
          ) : rides.length > 0 ? (
            <div className="ride-list">
              {rides.map((ride) => (
                <RideCard key={ride.id} ride={ride} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-icon">
                <RouteIcon size={40} />
              </span>
              <h2>Поездок не нашлось</h2>
              <p>Попробуйте изменить дату, убрать фильтры или создать свою поездку.</p>
              <div className="empty-actions">
                {hasFilters && (
                  <button type="button" className="button button-ghost" onClick={resetFilters}>
                    Сбросить фильтры
                  </button>
                )}
                <Link to="/rides/new" className="button">
                  Создать поездку
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
