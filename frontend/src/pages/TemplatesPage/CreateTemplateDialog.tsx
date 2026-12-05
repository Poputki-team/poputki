import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';

import { fetchMyCars } from '../../api/cars';
import type { RideTemplateInput } from '../../api/rideTemplates';
import { Button } from '../../components/Button/Button';
import { DirectionSwitch } from '../../components/DirectionSwitch/DirectionSwitch';
import { defaultPoints, pointsForSide, type RideDirection } from '../../lib/route';

import styles from './CreateTemplateDialog.module.css';

const FROM_POINTS_ID = 'create-template-from-points';
const TO_POINTS_ID = 'create-template-to-points';

type CityOption = {
  id: string;
  name: string;
};

type CreateTemplateDialogProps = {
  initialDirection: RideDirection;
  onCreate: (draft: RideTemplateInput) => void;
  onClose: () => void;
};

async function findCity(query: string): Promise<CityOption> {
  const params = new URLSearchParams({ q: query, limit: '20' });
  const response = await fetch(`/api/cities?${params}`, {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error(`Не удалось найти населённый пункт: HTTP ${response.status}`);
  }

  const data = (await response.json()) as { cities: CityOption[] };
  const expected = query.trim().toLocaleLowerCase('ru-RU');

  const city = data.cities.find((item) => item.name.trim().toLocaleLowerCase('ru-RU') === expected);

  if (!city) {
    throw new Error(`В справочнике не найден населённый пункт «${query}»`);
  }

  return city;
}

export function CreateTemplateDialog({
  initialDirection,
  onCreate,
  onClose,
}: CreateTemplateDialogProps) {
  const [direction, setDirection] = useState<RideDirection>(initialDirection);
  const initialPoints = defaultPoints(initialDirection);

  const [departureTime, setDepartureTime] = useState('08:00');
  const [from, setFrom] = useState(initialPoints.from);
  const [to, setTo] = useState(initialPoints.to);
  const [carId, setCarId] = useState('');
  const [price, setPrice] = useState('');
  const [seats, setSeats] = useState('3');
  const [description, setDescription] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);

  const carsQuery = useQuery({
    queryKey: ['cars', 'me'],
    queryFn: fetchMyCars,
    retry: false,
  });

  const fromPoints = pointsForSide(direction, 'from');
  const toPoints = pointsForSide(direction, 'to');

  const changeDirection = (nextDirection: RideDirection) => {
    const nextPoints = defaultPoints(nextDirection);
    setDirection(nextDirection);
    setFrom(nextPoints.from);
    setTo(nextPoints.to);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    if (!carId) {
      setSubmitError('Выберите автомобиль.');
      return;
    }

    try {
      const [yugoCity, permCity] = await Promise.all([findCity('Юго-Камский'), findCity('Пермь')]);

      const fromCity = direction === 'yugo-perm' ? yugoCity : permCity;
      const toCity = direction === 'yugo-perm' ? permCity : yugoCity;

      onCreate({
        fromCityId: fromCity.id,
        toCityId: toCity.id,
        carId,
        departureTime,
        fromPoint: from.trim(),
        toPoint: to.trim(),
        price: price.trim() || '0',
        seatsTotal: Number(seats),
        description: description.trim() || null,
        amenities: [],
      });

      onClose();
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Не удалось создать шаблон.');
    }
  };

  return (
    <div className={styles.overlay} role="presentation" onClick={onClose}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-template-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className={styles.title} id="create-template-title">
          Новый шаблон поездки
        </h2>
        <p className={styles.hint}>
          Укажите маршрут, автомобиль и время. Дату выберете при публикации.
        </p>

        <form className={styles.form} onSubmit={(event) => void handleSubmit(event)}>
          <div className={styles.fieldWide}>
            <DirectionSwitch value={direction} onChange={changeDirection} />
          </div>

          <div className={styles.grid}>
            <label className={styles.field}>
              <span className={styles.label}>Время отправления *</span>
              <input
                className={styles.input}
                type="time"
                required
                value={departureTime}
                onChange={(event) => setDepartureTime(event.target.value)}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Автомобиль *</span>

              <select
                className={styles.input}
                required
                value={carId}
                onChange={(event) => setCarId(event.target.value)}
              >
                <option value="">
                  {carsQuery.isLoading ? 'Загружаем автомобили…' : 'Выберите автомобиль'}
                </option>

                {(carsQuery.data ?? []).map((car) => (
                  <option key={car.id} value={car.id}>
                    {car.make} {car.model}, {car.color}
                    {car.year ? `, ${car.year}` : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Откуда *</span>
              <input
                className={styles.input}
                type="text"
                list={FROM_POINTS_ID}
                required
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Куда *</span>
              <input
                className={styles.input}
                type="text"
                list={TO_POINTS_ID}
                required
                value={to}
                onChange={(event) => setTo(event.target.value)}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Цена, ₽</span>
              <input
                className={styles.input}
                type="number"
                min="0"
                max="20000"
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Мест *</span>
              <input
                className={styles.input}
                type="number"
                min="1"
                max="6"
                required
                value={seats}
                onChange={(event) => setSeats(event.target.value)}
              />
            </label>

            <label className={`${styles.field} ${styles.fieldWide}`}>
              <span className={styles.label}>Описание</span>
              <textarea
                className={`${styles.input} ${styles.textarea}`}
                maxLength={500}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </label>
          </div>

          <datalist id={FROM_POINTS_ID}>
            {fromPoints.map((point) => (
              <option key={point} value={point} />
            ))}
          </datalist>

          <datalist id={TO_POINTS_ID}>
            {toPoints.map((point) => (
              <option key={point} value={point} />
            ))}
          </datalist>

          {carsQuery.isLoading && <p>Загружаем автомобили…</p>}

          {carsQuery.isError && (
            <p role="alert">
              {carsQuery.error instanceof Error
                ? carsQuery.error.message
                : 'Не удалось загрузить автомобили.'}
            </p>
          )}

          {carsQuery.data?.length === 0 && (
            <p role="alert">Сначала добавьте автомобиль в профиле.</p>
          )}

          {submitError && <p role="alert">{submitError}</p>}

          <div className={styles.actions}>
            <Button
              className={styles.actionButton}
              type="submit"
              disabled={carsQuery.isLoading || !carsQuery.data?.length}
            >
              Создать
            </Button>

            <Button
              className={styles.actionButton}
              variant="secondary"
              type="button"
              onClick={onClose}
            >
              Отмена
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
