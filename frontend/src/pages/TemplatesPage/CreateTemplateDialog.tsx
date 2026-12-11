import { useEffect, useState, type FormEvent } from 'react';

import type { RideTemplateInput } from '../../api/rideTemplates';
import { Button } from '../../components/Button/Button';
import { DirectionSwitch } from '../../components/DirectionSwitch/DirectionSwitch';
import { defaultPoints, pointsForSide, type RideDirection } from '../../lib/route';

import styles from './CreateTemplateDialog.module.css';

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
  const [price, setPrice] = useState('');
  const [seats, setSeats] = useState('3');
  const [description, setDescription] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fromPoints = pointsForSide(direction, 'from');
  const toPoints = pointsForSide(direction, 'to');

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const changeDirection = (nextDirection: RideDirection) => {
    const nextPoints = defaultPoints(nextDirection);
    setDirection(nextDirection);
    setFrom(nextPoints.from);
    setTo(nextPoints.to);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    if (!departureTime || !from.trim() || !to.trim() || !seats || !price.trim()) {
      setSubmitError('Заполните обязательные поля');
      return;
    }

    const seatsNumber = Number(seats);
    if (!Number.isInteger(seatsNumber) || seatsNumber < 1 || seatsNumber > 6) {
      setSubmitError('Количество мест должно быть от 1 до 6');
      return;
    }

    try {
      const [yugoCity, permCity] = await Promise.all([findCity('Юго-Камский'), findCity('Пермь')]);

      const fromCity = direction === 'yugo-perm' ? yugoCity : permCity;
      const toCity = direction === 'yugo-perm' ? permCity : yugoCity;

      const priceValue = price.trim();
      if (priceValue === '' || Number.isNaN(Number(priceValue)) || Number(priceValue) < 0) {
        setSubmitError('Укажите корректную цену');
        return;
      }

      onCreate({
        fromCityId: fromCity.id,
        toCityId: toCity.id,
        departureTime,
        fromPoint: from.trim(),
        toPoint: to.trim(),
        price: priceValue,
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
          Укажите маршрут и время. Дату выберете при публикации.
        </p>

        <form className={styles.form} onSubmit={(event) => void handleSubmit(event)}>
          <div className={styles.fieldWide}>
            <DirectionSwitch value={direction} onChange={changeDirection} />
          </div>

          <div className={styles.grid}>
            <label className={styles.field}>
              <span className={styles.label}>Время отправления *</span>
              <input
                className={`${styles.input} ${submitError && !departureTime ? styles.inputError : ''}`.trim()}
                type="time"
                required
                value={departureTime}
                onChange={(event) => setDepartureTime(event.target.value)}
                aria-invalid={submitError && !departureTime ? true : undefined}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Откуда *</span>
              <select
                className={styles.input}
                required
                value={from}
                onChange={(event) => setFrom(event.target.value)}
              >
                {fromPoints.map((point) => (
                  <option key={point} value={point}>
                    {point}
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Куда *</span>
              <select
                className={styles.input}
                required
                value={to}
                onChange={(event) => setTo(event.target.value)}
              >
                {toPoints.map((point) => (
                  <option key={point} value={point}>
                    {point}
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Цена, ₽ *</span>
              <input
                className={`${styles.input} ${submitError && !price.trim() ? styles.inputError : ''}`.trim()}
                type="number"
                min="0"
                max="20000"
                step="0.01"
                required
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                aria-invalid={submitError && !price.trim() ? true : undefined}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Мест *</span>
              <input
                className={`${styles.input} ${submitError && !seats ? styles.inputError : ''}`.trim()}
                type="number"
                min="1"
                max="6"
                required
                value={seats}
                onChange={(event) => setSeats(event.target.value)}
                aria-invalid={submitError && !seats ? true : undefined}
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

          {submitError && <p className={styles.error} role="alert">{submitError}</p>}

          <div className={styles.actions}>
            <Button
              className={styles.actionButton}
              type="submit"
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
