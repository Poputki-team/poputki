import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button/Button';
import { DirectionSwitch } from '../../components/DirectionSwitch/DirectionSwitch';
import { defaultPoints, pointsForSide, type RideDirection } from '../../lib/route';
import type { RideRole } from '../../lib/role';
import type { TemplateDraft } from '../../rides/RidesContext';
import { todayDate } from '../../rides/templateRides';
import styles from './CreateTemplateDialog.module.css';

const FROM_POINTS_ID = 'create-template-from-points';
const TO_POINTS_ID = 'create-template-to-points';

type CreateTemplateDialogProps = {
  role: RideRole;
  initialDirection: RideDirection;
  onCreate: (draft: TemplateDraft) => void;
  onClose: () => void;
};

export function CreateTemplateDialog({
  role,
  initialDirection,
  onCreate,
  onClose,
}: CreateTemplateDialogProps) {
  const isDriver = role === 'driver';
  const [direction, setDirection] = useState<RideDirection>(initialDirection);
  const initialPoints = defaultPoints(initialDirection);
  const [departureTime, setDepartureTime] = useState('08:00');
  const [arrivalTime, setArrivalTime] = useState('');
  const [from, setFrom] = useState(initialPoints.from);
  const [to, setTo] = useState(initialPoints.to);
  const [price, setPrice] = useState('');
  const [seats, setSeats] = useState(isDriver ? '3' : '');
  const [description, setDescription] = useState('');

  const fromPoints = pointsForSide(direction, 'from');
  const toPoints = pointsForSide(direction, 'to');

  const changeDirection = (nextDirection: RideDirection) => {
    const nextPoints = defaultPoints(nextDirection);
    setDirection(nextDirection);
    setFrom(nextPoints.from);
    setTo(nextPoints.to);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const date = todayDate();

    onCreate({
      role,
      direction,
      departureAt: `${date}T${departureTime}:00`,
      arrivalAt: arrivalTime ? `${date}T${arrivalTime}:00` : null,
      from: from.trim(),
      to: to.trim(),
      price: price === '' ? null : Number(price),
      seats: isDriver && seats !== '' ? Number(seats) : null,
      description: description.trim() || null,
    });
    onClose();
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
          Новый шаблон
        </h2>
        <p className={styles.hint}>Дата поездки подставится сегодняшняя.</p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.fieldWide}>
            <DirectionSwitch value={direction} onChange={changeDirection} />
          </div>

          <div className={styles.grid}>
            {isDriver ? (
              <>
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
                  <span className={styles.label}>Время прибытия</span>
                  <input
                    className={styles.input}
                    type="time"
                    value={arrivalTime}
                    onChange={(event) => setArrivalTime(event.target.value)}
                  />
                </label>
              </>
            ) : (
              <>
                <label className={styles.field}>
                  <span className={styles.label}>Время отправления с *</span>
                  <input
                    className={styles.input}
                    type="time"
                    required
                    value={departureTime}
                    onChange={(event) => setDepartureTime(event.target.value)}
                  />
                </label>

                <label className={styles.field}>
                  <span className={styles.label}>Время отправления до *</span>
                  <input
                    className={styles.input}
                    type="time"
                    required
                    value={arrivalTime}
                    onChange={(event) => setArrivalTime(event.target.value)}
                  />
                </label>
              </>
            )}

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
                value={price}
                onChange={(event) => setPrice(event.target.value)}
              />
            </label>

            {isDriver && (
              <label className={styles.field}>
                <span className={styles.label}>Мест</span>
                <input
                  className={styles.input}
                  type="number"
                  min="0"
                  value={seats}
                  onChange={(event) => setSeats(event.target.value)}
                />
              </label>
            )}

            <label className={`${styles.field} ${styles.fieldWide}`}>
              <span className={styles.label}>Описание</span>
              <textarea
                className={`${styles.input} ${styles.textarea}`}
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

          <div className={styles.actions}>
            <Button className={styles.actionButton} type="submit">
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
