import { useMemo, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { createRide } from '../api/rides';
import type { Amenity, Driver } from '../api/types';
import { AMENITIES } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { CITIES, cityName, distanceKm, durationMinutes, getCity } from '../lib/cities';
import { dateTimeToIso, formatDuration, formatPrice, todayInputValue } from '../lib/format';
import { ArrowRightIcon, CarIcon, PinIcon } from '../components/Icons';

const rideSchema = z
  .object({
    from: z.string().min(1, 'Выберите город отправления'),
    to: z.string().min(1, 'Выберите город прибытия'),
    date: z.string().min(1, 'Укажите дату'),
    time: z.string().regex(/^\d{2}:\d{2}$/, 'Укажите время'),
    price: z.coerce
      .number()
      .int()
      .min(100, 'Минимальная цена — 100 ₽')
      .max(20000, 'Максимальная цена — 20 000 ₽'),
    seats: z.coerce.number().int().min(1, 'Минимум 1 место').max(6, 'Максимум 6 мест'),
    carMake: z.string().trim().min(2, 'Укажите марку'),
    carModel: z.string().trim().min(1, 'Укажите модель'),
    carColor: z.string().trim().min(2, 'Укажите цвет'),
    description: z.string().trim().max(500, 'Не больше 500 символов').optional(),
    amenities: z.array(
      z.enum(['animals', 'luggage', 'music', 'wifi', 'childSeat', 'smoking'])
    ),
  })
  .refine((data) => data.from !== data.to, {
    message: 'Города должны отличаться',
    path: ['to'],
  })
  .refine((data) => new Date(`${data.date}T${data.time}`).getTime() > Date.now(), {
    message: 'Дата и время должны быть в будущем',
    path: ['date'],
  });

type RideForm = z.infer<typeof rideSchema>;

type FormState = {
  from: string;
  to: string;
  date: string;
  time: string;
  price: string;
  seats: string;
  carMake: string;
  carModel: string;
  carColor: string;
  description: string;
};

const INITIAL_FORM: FormState = {
  from: '',
  to: '',
  date: todayInputValue(),
  time: '09:00',
  price: '1000',
  seats: '3',
  carMake: '',
  carModel: '',
  carColor: '',
  description: '',
};

function collectErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !result[key]) result[key] = issue.message;
  }
  return result;
}

export function CreateRidePage() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [amenities, setAmenities] = useState<Amenity[]>(['luggage', 'music']);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const distance = useMemo(() => {
    const from = getCity(form.from);
    const to = getCity(form.to);
    if (!from || !to || form.from === form.to) return null;
    return distanceKm(from, to);
  }, [form.from, form.to]);

  const mutation = useMutation({
    mutationFn: (data: RideForm) => {
      if (!user) throw new Error('Нужно войти в аккаунт');
      const driver: Driver = {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        rating: 5,
        ridesCount: 0,
        verified: Boolean(user.vkId),
        bio: 'Новый водитель на Попутках',
        avatarUrl: user.avatarUrl,
        vkUrl: user.vkUrl,
        phone: user.phone,
        bank: user.bank,
      };
      return createRide(
        {
          from: data.from,
          to: data.to,
          departureAt: dateTimeToIso(data.date, data.time),
          pricePerSeat: data.price,
          seatsTotal: data.seats,
          car: { make: data.carMake, model: data.carModel, color: data.carColor },
          description: data.description || undefined,
          amenities: data.amenities,
        },
        driver
      );
    },
    onSuccess: (ride) => navigate(`/rides/${ride.id}`),
  });

  if (isLoading) {
    return (
      <div className="container page-loading">
        <div className="skeleton-block" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login?next=%2Frides%2Fnew" replace />;
  }

  function update<K extends keyof FormState>(key: K, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function toggleAmenity(amenity: Amenity) {
    setAmenities((current) =>
      current.includes(amenity) ? current.filter((item) => item !== amenity) : [...current, amenity]
    );
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsed = rideSchema.safeParse({ ...form, amenities });
    if (!parsed.success) {
      setErrors(collectErrors(parsed.error));
      return;
    }
    setErrors({});
    mutation.mutate(parsed.data);
  }

  const priceNumber = Number(form.price) || 0;
  const seatsNumber = Number(form.seats) || 0;

  return (
    <div className="container create-page">
      <div className="create-head">
        <h1>Создать поездку</h1>
        <p className="section-sub">
          Возьмите попутчиков и разделите расходы на топливо. Объявление займёт пару минут.
        </p>
      </div>

      <form className="create-layout" onSubmit={submit}>
        <div className="create-form">
          <section className="panel">
            <h2>Маршрут</h2>
            <div className="form-grid">
              <label className="field">
                <span className="field-label">Откуда</span>
                <select
                  value={form.from}
                  onChange={(event) => update('from', event.target.value)}
                  aria-invalid={Boolean(errors.from)}
                >
                  <option value="">Выберите город</option>
                  {CITIES.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
                {errors.from && <span className="form-error">{errors.from}</span>}
              </label>

              <label className="field">
                <span className="field-label">Куда</span>
                <select
                  value={form.to}
                  onChange={(event) => update('to', event.target.value)}
                  aria-invalid={Boolean(errors.to)}
                >
                  <option value="">Выберите город</option>
                  {CITIES.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
                {errors.to && <span className="form-error">{errors.to}</span>}
              </label>

              <label className="field">
                <span className="field-label">Дата</span>
                <input
                  type="date"
                  value={form.date}
                  min={todayInputValue()}
                  onChange={(event) => update('date', event.target.value)}
                  aria-invalid={Boolean(errors.date)}
                />
                {errors.date && <span className="form-error">{errors.date}</span>}
              </label>

              <label className="field">
                <span className="field-label">Время отправления</span>
                <input
                  type="time"
                  value={form.time}
                  onChange={(event) => update('time', event.target.value)}
                  aria-invalid={Boolean(errors.time)}
                />
                {errors.time && <span className="form-error">{errors.time}</span>}
              </label>
            </div>
          </section>

          <section className="panel">
            <h2>Места и цена</h2>
            <div className="form-grid">
              <label className="field">
                <span className="field-label">Свободных мест</span>
                <select value={form.seats} onChange={(event) => update('seats', event.target.value)}>
                  {[1, 2, 3, 4, 5, 6].map((count) => (
                    <option key={count} value={count}>
                      {count}
                    </option>
                  ))}
                </select>
                {errors.seats && <span className="form-error">{errors.seats}</span>}
              </label>

              <label className="field">
                <span className="field-label">Цена за место, ₽</span>
                <input
                  type="number"
                  min={100}
                  max={20000}
                  step={50}
                  value={form.price}
                  onChange={(event) => update('price', event.target.value)}
                  aria-invalid={Boolean(errors.price)}
                />
                {errors.price && <span className="form-error">{errors.price}</span>}
              </label>
            </div>
          </section>

          <section className="panel">
            <h2>Автомобиль</h2>
            <div className="form-grid form-grid-3">
              <label className="field">
                <span className="field-label">Марка</span>
                <input
                  type="text"
                  placeholder="Например, Skoda"
                  value={form.carMake}
                  onChange={(event) => update('carMake', event.target.value)}
                  aria-invalid={Boolean(errors.carMake)}
                />
                {errors.carMake && <span className="form-error">{errors.carMake}</span>}
              </label>

              <label className="field">
                <span className="field-label">Модель</span>
                <input
                  type="text"
                  placeholder="Octavia"
                  value={form.carModel}
                  onChange={(event) => update('carModel', event.target.value)}
                  aria-invalid={Boolean(errors.carModel)}
                />
                {errors.carModel && <span className="form-error">{errors.carModel}</span>}
              </label>

              <label className="field">
                <span className="field-label">Цвет</span>
                <input
                  type="text"
                  placeholder="Серебристый"
                  value={form.carColor}
                  onChange={(event) => update('carColor', event.target.value)}
                  aria-invalid={Boolean(errors.carColor)}
                />
                {errors.carColor && <span className="form-error">{errors.carColor}</span>}
              </label>
            </div>
          </section>

          <section className="panel">
            <h2>Детали</h2>
            <label className="field">
              <span className="field-label">Комментарий для попутчиков</span>
              <textarea
                rows={4}
                maxLength={500}
                placeholder="Точка сбора, остановки, багаж, пожелания…"
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
              />
              <span className="char-count">{form.description.length}/500</span>
              {errors.description && <span className="form-error">{errors.description}</span>}
            </label>

            <h3 className="amenities-title">Удобства в поездке</h3>
            <div className="amenities-options">
              {AMENITIES.map((amenity) => (
                <label
                  key={amenity.id}
                  className={`amenity-option ${amenities.includes(amenity.id) ? 'is-selected' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={amenities.includes(amenity.id)}
                    onChange={() => toggleAmenity(amenity.id)}
                  />
                  <span>{amenity.icon}</span>
                  {amenity.label}
                </label>
              ))}
            </div>
          </section>

          {mutation.isError && (
            <p className="form-error form-error-block">
              {mutation.error instanceof Error ? mutation.error.message : 'Не удалось создать поездку'}
            </p>
          )}

          <button type="submit" className="button button-wide button-lg" disabled={mutation.isPending}>
            {mutation.isPending ? 'Публикуем…' : 'Опубликовать поездку'}
          </button>
        </div>

        <aside className="create-preview">
          <div className="panel preview-card">
            <span className="preview-label">Предпросмотр</span>
            <h3>
              {form.from ? cityName(form.from) : 'Откуда'} <ArrowRightIcon size={18} />{' '}
              {form.to ? cityName(form.to) : 'Куда'}
            </h3>

            <ul className="preview-list">
              <li>
                <PinIcon size={17} />
                <span>
                  {form.date || 'Дата'} в {form.time || '—'}
                </span>
              </li>
              <li>
                <CarIcon size={17} />
                <span>
                  {[form.carMake, form.carModel].filter(Boolean).join(' ') || 'Автомобиль'}
                  {form.carColor ? `, ${form.carColor}` : ''}
                </span>
              </li>
              {distance && (
                <li>
                  <span className="preview-dot" />
                  <span>
                    ≈ {distance} км · {formatDuration(durationMinutes(distance))}
                  </span>
                </li>
              )}
            </ul>

            <div className="preview-total">
              <span>Цена за место</span>
              <strong>{formatPrice(priceNumber)}</strong>
            </div>
            <p className="preview-note">
              При {seatsNumber} {seatsNumber === 1 ? 'месте' : 'местах'} вы получите до{' '}
              <strong>{formatPrice(priceNumber * seatsNumber)}</strong> за поездку.
            </p>
          </div>

          <div className="panel preview-tip">
            <strong>Совет</strong>
            <p>Поездки с фото автомобиля и подробным описанием бронируют на 40% чаще.</p>
          </div>
        </aside>
      </form>
    </div>
  );
}
