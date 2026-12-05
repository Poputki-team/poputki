import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';

import { createPassengerRequest, type PassengerRequestInput } from '../../api/passengerRequests';
import { Button } from '../../components/Button/Button';
import { DirectionSwitch } from '../../components/DirectionSwitch/DirectionSwitch';
import { defaultPoints, type RideDirection } from '../../lib/route';
import styles from './CreateTemplateDialog.module.css';

type CityOption = {
  id: string;
  name: string;
};

type Props = {
  initialDirection: RideDirection;
  onClose: () => void;
  onCreated: () => void;
};

async function findCity(query: string): Promise<CityOption> {
  const params = new URLSearchParams({ q: query, limit: '20' });
  const response = await fetch(`/api/cities?${params}`);

  if (!response.ok) {
    throw new Error(`Не удалось найти населённый пункт: HTTP ${response.status}`);
  }

  const data = (await response.json()) as { cities: CityOption[] };
  const expected = query.toLocaleLowerCase('ru-RU');
  const city = data.cities.find((item) => item.name.trim().toLocaleLowerCase('ru-RU') === expected);

  if (!city) throw new Error(`В справочнике не найдено: ${query}`);
  return city;
}

function localDateTimeToIso(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error('Проверьте дату и время отправления');
  }
  return date.toISOString();
}

export function CreatePassengerRequestDialog({ initialDirection, onClose, onCreated }: Props) {
  const [direction, setDirection] = useState(initialDirection);
  const points = defaultPoints(initialDirection);
  const [fromPoint, setFromPoint] = useState(points.from);
  const [toPoint, setToPoint] = useState(points.to);
  const [departureFrom, setDepartureFrom] = useState('');
  const [departureTo, setDepartureTo] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: createPassengerRequest,
    onSuccess: onCreated,
  });

  function changeDirection(nextDirection: RideDirection) {
    const nextPoints = defaultPoints(nextDirection);
    setDirection(nextDirection);
    setFromPoint(nextPoints.from);
    setToPoint(nextPoints.to);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    try {
      const [yugo, perm] = await Promise.all([findCity('Юго-Камский'), findCity('Пермь')]);

      const fromCity = direction === 'yugo-perm' ? yugo : perm;
      const toCity = direction === 'yugo-perm' ? perm : yugo;

      const input: PassengerRequestInput = {
        fromCityId: fromCity.id,
        toCityId: toCity.id,
        departureFrom: localDateTimeToIso(departureFrom),
        ...(departureTo ? { departureTo: localDateTimeToIso(departureTo) } : {}),
        ...(price.trim() ? { price: price.trim() } : {}),
        description:
          [fromPoint.trim(), toPoint.trim(), description.trim()].filter(Boolean).join(' — ') ||
          null,
      };

      await mutation.mutateAsync(input);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Не удалось создать объявление.');
    }
  }

  return (
    <div className={styles.overlay} role="presentation" onClick={onClose}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-passenger-request-title"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className={styles.title} id="create-passenger-request-title">
          Ищу поездку
        </h2>

        <form className={styles.form} onSubmit={(event) => void submit(event)}>
          <DirectionSwitch value={direction} onChange={changeDirection} />

          <label className={styles.field}>
            <span className={styles.label}>Откуда</span>
            <input
              className={styles.input}
              required
              value={fromPoint}
              onChange={(event) => setFromPoint(event.target.value)}
            />
          </label>

          <label className={styles.field}>
            <span className={styles.label}>Куда</span>
            <input
              className={styles.input}
              required
              value={toPoint}
              onChange={(event) => setToPoint(event.target.value)}
            />
          </label>

          <label className={styles.field}>
            <span className={styles.label}>Отправление не раньше *</span>
            <input
              className={styles.input}
              type="datetime-local"
              required
              value={departureFrom}
              onChange={(event) => setDepartureFrom(event.target.value)}
            />
          </label>

          <label className={styles.field}>
            <span className={styles.label}>Отправление не позже</span>
            <input
              className={styles.input}
              type="datetime-local"
              value={departureTo}
              onChange={(event) => setDepartureTo(event.target.value)}
            />
          </label>

          <label className={styles.field}>
            <span className={styles.label}>Желаемая цена, ₽</span>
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
            <span className={styles.label}>Комментарий</span>
            <textarea
              className={`${styles.input} ${styles.textarea}`}
              maxLength={500}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>

          {formError && <p role="alert">{formError}</p>}

          <div className={styles.actions}>
            <Button className={styles.actionButton} type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Публикуем…' : 'Опубликовать объявление'}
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
