import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { formatPhone } from '../../lib/profile';
import {
  formatRideDate,
  formatRidePrice,
  formatRideTime,
  formatRideTimeRange,
} from '../../lib/ride';
import { defaultPoints, pointsForSide, type RideDirection } from '../../lib/route';
import { combineDateAndTime, formatTimeInput, todayDate } from '../../rides/templateRides';
import { Button } from '../Button/Button';
import { DirectionSwitch } from '../DirectionSwitch/DirectionSwitch';
import { RideContactModal } from './RideContactModal';
import type { RideCardAction, RideCardData, RideCardVariant } from './types';
import styles from './RideCard.module.css';

type RideCardProps = {
  ride: RideCardData;
  variant?: RideCardVariant;
  /** ISO-дата последней публикации шаблона, если он уже публиковался. */
  publishedAt?: string | null;
  onAction?: (
    action: RideCardAction,
    ride: RideCardData
  ) => void | boolean | Promise<void | boolean>;
  onSave?: (ride: RideCardData) => void | boolean | Promise<void | boolean>;
};

function CopyIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M15 5H7a2 2 0 0 0-2 2v8" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M4 20h4l10-10a2.8 2.8 0 0 0-4-4L4 16v4Z" />
      <path d="m13.5 6.5 4 4" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M5 7h14" />
      <path d="M9 7V5h6v2" />
      <path d="m7 7 1 12h8l1-12" />
    </svg>
  );
}

function initials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

export function RideCard({
  ride,
  variant = 'feed',
  publishedAt,
  onAction,
  onSave,
}: RideCardProps) {
  const [isContactOpen, setContactOpen] = useState(false);
  const [isEditing, setEditing] = useState(false);
  const [draft, setDraft] = useState<RideCardData>(ride);
  const [isDeleteOpen, setDeleteOpen] = useState(false);
  const [isCopied, setCopied] = useState(false);
  const copiedTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copiedTimer.current !== null) window.clearTimeout(copiedTimer.current);
    };
  }, []);

  const { author } = ride;
  const name = `${author.firstName} ${author.lastName}`.trim();
  const isFeed = variant === 'feed';
  const hasControls = variant !== 'feed' && variant !== 'published';
  const isTemplateLike = variant === 'templates' || variant === 'my-rides';
  const isDriver = ride.role === 'driver';
  const time = isDriver
    ? formatRideTime(ride.departureAt, ride.arrivalAt)
    : formatRideTimeRange(ride.departureAt, ride.arrivalAt);

  const rows: Array<{ icon: string; text: string }> = [];
  if (variant === 'templates' || (variant === 'my-rides' && ride.role === 'driver')) {
    rows.push({
      icon: '🛣️',
      text: ride.direction === 'yugo-perm' ? 'Юго-Камский → Пермь' : 'Пермь → Юго-Камский',
    });
  }
  rows.push({ icon: '📅', text: formatRideDate(ride.date) });
  if (time) rows.push({ icon: '⏰', text: isDriver ? time : `Отправление: ${time}` });
  if (ride.from) rows.push({ icon: '📍', text: `с: ${ride.from}` });
  if (ride.to) rows.push({ icon: '🏁', text: `до: ${ride.to}` });
  if (ride.price != null) rows.push({ icon: '💰', text: formatRidePrice(ride.price) });
  if (isDriver && ride.seats != null) rows.push({ icon: '💺', text: String(ride.seats) });
  if (ride.description) rows.push({ icon: '💬', text: ride.description });

  const handleAction = async (action: RideCardAction) => {
    const result = await onAction?.(action, ride);
    if (action === 'copy' && isTemplateLike && result !== false) {
      setCopied(true);
      if (copiedTimer.current !== null) window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const startEdit = () => {
    setDraft(ride);
    setEditing(true);
    void handleAction('edit');
  };

  const cancelEdit = () => {
    setDraft(ride);
    setEditing(false);
  };

  const handleDateChange = (event: ChangeEvent<HTMLInputElement>) => {
    const date = event.target.value;
    if (!date) return;

    setDraft((previous) => ({
      ...previous,
      date,
      departureAt: combineDateAndTime(date, previous.departureAt) ?? previous.departureAt,
      arrivalAt: previous.arrivalAt
        ? combineDateAndTime(date, previous.arrivalAt)
        : previous.arrivalAt,
    }));
  };

  const handleDepartureTimeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setDraft((previous) => ({
      ...previous,
      departureAt:
        combineDateAndTime(previous.date, value ? `${previous.date}T${value}:00` : null) ??
        previous.departureAt,
    }));
  };

  const handleDepartureDateTimeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    if (!value) return;

    const [date, time = '00:00'] = value.split('T');

    setDraft((previous) => ({
      ...previous,
      date,
      departureAt:
        combineDateAndTime(date, `${date}T${time}:00`) ?? previous.departureAt,
    }));
  };

  const handleArrivalTimeChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setDraft((previous) => ({
      ...previous,
      arrivalAt: value ? combineDateAndTime(previous.date, `${previous.date}T${value}:00`) : null,
    }));
  };

  const handlePriceChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setDraft((previous) => ({ ...previous, price: value === '' ? null : Number(value) }));
  };

  const handleSeatsChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    setDraft((previous) => ({ ...previous, seats: value === '' ? null : Number(value) }));
  };

  const changeDirection = (direction: RideDirection) => {
    const points = defaultPoints(direction);
    setDraft((previous) => ({ ...previous, direction, ...points }));
  };

  const fromPoints = pointsForSide(draft.direction, 'from');
  const toPoints = pointsForSide(draft.direction, 'to');
  const fromPointsId = `ride-from-points-${ride.id}`;
  const toPointsId = `ride-to-points-${ride.id}`;

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const updated: RideCardData = {
      ...draft,
      from: draft.from.trim(),
      to: draft.to.trim(),
      description: draft.description?.trim() || null,
    };
    const result = await onSave?.(updated);
    if (result === false) return;
    setEditing(false);
  };

  const confirmDelete = () => {
    setDeleteOpen(false);
    void handleAction('delete');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setContactOpen(true);
    }
  };

  return (
    <>
      <article
        className={`${styles.card} ${isFeed ? styles.cardFeed : ''}`}
        role={isFeed ? 'button' : undefined}
        tabIndex={isFeed ? 0 : undefined}
        aria-haspopup={isFeed ? 'dialog' : undefined}
        aria-label={isFeed ? `Открыть контакты: ${name}` : undefined}
        onClick={isFeed ? () => setContactOpen(true) : undefined}
        onKeyDown={isFeed ? handleKeyDown : undefined}
      >
        {hasControls && !isEditing && (
          <div className={styles.actions}>
            {!(isTemplateLike && ride.role === 'passenger') && (
              <button
                type="button"
                className={styles.iconButton}
                aria-label={isTemplateLike ? 'Скопировать текст' : 'Копировать'}
                title={isTemplateLike ? 'Скопировать текст' : 'Копировать'}
                onClick={() => void handleAction('copy')}
              >
                <CopyIcon />
              </button>
            )}
            {onSave && (
              <button
                type="button"
                className={styles.iconButton}
                aria-label="Редактировать"
                title="Редактировать"
                onClick={startEdit}
              >
                <EditIcon />
              </button>
            )}
            <button
              type="button"
              className={styles.iconButton}
              aria-label="Удалить"
              title="Удалить"
              onClick={() => (isTemplateLike ? setDeleteOpen(true) : void handleAction('delete'))}
            >
              <TrashIcon />
            </button>
          </div>
        )}

        {isTemplateLike && isCopied && (
          <span className={styles.copied} role="status">
            Скопировано
          </span>
        )}

        <div className={styles.person}>
          {author.avatarUrl ? (
            <img
              className={styles.avatar}
              src={author.avatarUrl}
              width={64}
              height={64}
              alt={`Аватар ${name}`}
            />
          ) : (
            <span className={`${styles.avatar} ${styles.avatarFallback}`} aria-hidden="true">
              {initials(author.firstName, author.lastName)}
            </span>
          )}
          <p className={styles.name}>
            {name}
            {isDriver && (
              <span className={styles.roleBadge} role="img" title="Водитель" aria-label="Водитель">
                ?
              </span>
            )}
          </p>
          {author.phone && <p className={styles.phone}>{formatPhone(author.phone)}</p>}
        </div>

        {isEditing ? (
          <form className={styles.editForm} onSubmit={handleSave} data-testid="ride-edit-form">
            <DirectionSwitch value={draft.direction} onChange={changeDirection} />

            <div className={styles.editGrid}>
              {variant === 'templates' ? (
                <label className={`${styles.field} ${styles.fieldWide}`}>
                  <span className={styles.label}>Дата и время *</span>
                  <input
                    className={styles.input}
                    type="datetime-local"
                    required
                    min={`${todayDate()}T00:00`}
                    value={`${draft.date}T${formatTimeInput(draft.departureAt)}`}
                    onChange={handleDepartureDateTimeChange}
                  />
                </label>
              ) : (
                <>
                  <label className={styles.field}>
                    <span className={styles.label}>Дата *</span>
                    <input
                      className={styles.input}
                      type="date"
                      required
                      min={todayDate()}
                      value={draft.date}
                      onChange={handleDateChange}
                    />
                  </label>

                  {isDriver ? (
                    <>
                      <label className={styles.field}>
                        <span className={styles.label}>Время отправления *</span>
                        <input
                          className={styles.input}
                          type="time"
                          required
                          value={formatTimeInput(draft.departureAt)}
                          onChange={handleDepartureTimeChange}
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
                          value={formatTimeInput(draft.departureAt)}
                          onChange={handleDepartureTimeChange}
                        />
                      </label>

                      <label className={styles.field}>
                        <span className={styles.label}>Время отправления до *</span>
                        <input
                          className={styles.input}
                          type="time"
                          required
                          value={formatTimeInput(draft.arrivalAt)}
                          onChange={handleArrivalTimeChange}
                        />
                      </label>
                    </>
                  )}
                </>
              )}

              <label className={styles.field}>
                <span className={styles.label}>Откуда *</span>
                <input
                  className={styles.input}
                  type="text"
                  list={fromPointsId}
                  required
                  value={draft.from}
                  onChange={(event) =>
                    setDraft((previous) => ({ ...previous, from: event.target.value }))
                  }
                />
              </label>

              <label className={styles.field}>
                <span className={styles.label}>Куда *</span>
                <input
                  className={styles.input}
                  type="text"
                  list={toPointsId}
                  required
                  value={draft.to}
                  onChange={(event) =>
                    setDraft((previous) => ({ ...previous, to: event.target.value }))
                  }
                />
              </label>

              <label className={styles.field}>
                <span className={styles.label}>Цена, ₽</span>
                <input
                  className={styles.input}
                  type="number"
                  min="0"
                  value={draft.price ?? ''}
                  onChange={handlePriceChange}
                />
              </label>

              {isDriver && (
                <label className={styles.field}>
                  <span className={styles.label}>Мест</span>
                  <input
                    className={styles.input}
                    type="number"
                    min="0"
                    value={draft.seats ?? ''}
                    onChange={handleSeatsChange}
                  />
                </label>
              )}

              <label className={`${styles.field} ${styles.fieldWide}`}>
                <span className={styles.label}>Описание</span>
                <textarea
                  className={`${styles.input} ${styles.textarea}`}
                  value={draft.description ?? ''}
                  onChange={(event) =>
                    setDraft((previous) => ({
                      ...previous,
                      description: event.target.value || null,
                    }))
                  }
                />
              </label>
            </div>

            <datalist id={fromPointsId}>
              {fromPoints.map((point) => (
                <option key={point} value={point} />
              ))}
            </datalist>
            <datalist id={toPointsId}>
              {toPoints.map((point) => (
                <option key={point} value={point} />
              ))}
            </datalist>

            <div className={styles.editActions}>
              <Button className={styles.footerButton} type="submit">
                Сохранить
              </Button>
              <Button
                className={styles.footerButton}
                variant="secondary"
                type="button"
                onClick={cancelEdit}
              >
                Отмена
              </Button>
            </div>
          </form>
        ) : (
          <ul className={styles.details}>
            {rows.map((row) => (
              <li className={styles.detail} key={row.icon}>
                <span className={styles.detailIcon} aria-hidden="true">
                  {row.icon}
                </span>
                <span className={styles.detailText}>{row.text}</span>
              </li>
            ))}
          </ul>
        )}

        {variant === 'templates' && !isEditing && (
          <div className={styles.footer}>
            <Button
              className={styles.footerButton}
              variant="secondary"
              onClick={() => void handleAction('publish')}
            >
              Опубликовать
            </Button>

            {publishedAt && (
              <p
                className={styles.published}
                role="status"
                title={`Последняя публикация: ${formatRideDate(todayDate(new Date(publishedAt)))}, ${formatRideTime(publishedAt)}`}
              >
                В ленте · {formatRideDate(todayDate(new Date(publishedAt)))},{' '}
                {formatRideTime(publishedAt)}
              </p>
            )}
          </div>
        )}
      </article>

      {isTemplateLike && isDeleteOpen && (
        <div className={styles.overlay} role="presentation" onClick={() => setDeleteOpen(false)}>
          <div
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`delete-title-${ride.id}`}
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className={styles.dialogTitle} id={`delete-title-${ride.id}`}>
              {variant === 'templates' ? 'Удалить шаблон?' : 'Удалить поездку?'}
            </h2>
            <div className={styles.dialogActions}>
              <Button className={styles.footerButton} type="button" onClick={confirmDelete}>
                Удалить
              </Button>
              <Button
                className={styles.footerButton}
                variant="secondary"
                type="button"
                onClick={() => setDeleteOpen(false)}
              >
                Отмена
              </Button>
            </div>
          </div>
        </div>
      )}

      {isFeed && isContactOpen && (
        <RideContactModal author={author} onClose={() => setContactOpen(false)} />
      )}
    </>
  );
}
