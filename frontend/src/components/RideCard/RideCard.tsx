import { useState, type KeyboardEvent } from 'react';
import { formatPhone } from '../../lib/profile';
import { formatRideDate, formatRideTime } from '../../lib/ride';
import { Button } from '../Button/Button';
import { RideContactModal } from './RideContactModal';
import type { RideCardAction, RideCardData, RideCardVariant } from './types';
import styles from './RideCard.module.css';

type RideCardProps = {
  ride: RideCardData;
  variant?: RideCardVariant;
  onAction?: (action: RideCardAction, ride: RideCardData) => void;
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

function formatPrice(price: number): string {
  return `${new Intl.NumberFormat('ru-RU').format(price)} ₽`;
}

function initials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

export function RideCard({ ride, variant = 'feed', onAction }: RideCardProps) {
  const [isContactOpen, setContactOpen] = useState(false);

  const { author } = ride;
  const name = `${author.firstName} ${author.lastName}`.trim();
  const isFeed = variant === 'feed';
  const isDriver = ride.role === 'driver';
  const time = formatRideTime(ride.departureAt, ride.arrivalAt);

  const rows: Array<{ icon: string; text: string }> = [
    { icon: '📅', text: formatRideDate(ride.date) },
  ];
  if (time) rows.push({ icon: '⏰', text: time });
  if (ride.from) rows.push({ icon: '📍', text: `с: ${ride.from}` });
  if (ride.to) rows.push({ icon: '🏁', text: `до: ${ride.to}` });
  if (ride.price != null) rows.push({ icon: '💰', text: formatPrice(ride.price) });
  if (isDriver && ride.seats != null) rows.push({ icon: '💺', text: String(ride.seats) });
  if (ride.description) rows.push({ icon: '💬', text: ride.description });

  const handleAction = (action: RideCardAction) => {
    onAction?.(action, ride);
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
        {variant !== 'feed' && (
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.iconButton}
              aria-label={variant === 'templates' ? 'Применить' : 'Копировать'}
              title={variant === 'templates' ? 'Применить' : 'Копировать'}
              onClick={() => handleAction('copy')}
            >
              <CopyIcon />
            </button>
            <button
              type="button"
              className={styles.iconButton}
              aria-label="Редактировать"
              title="Редактировать"
              onClick={() => handleAction('edit')}
            >
              <EditIcon />
            </button>
            <button
              type="button"
              className={styles.iconButton}
              aria-label="Удалить"
              title="Удалить"
              onClick={() => handleAction('delete')}
            >
              <TrashIcon />
            </button>
          </div>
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

        {variant !== 'feed' && (
          <div className={styles.footer}>
            <Button
              className={styles.footerButton}
              variant="secondary"
              onClick={() => handleAction(variant === 'templates' ? 'publish' : 'template')}
            >
              {variant === 'templates' ? 'Опубликовать' : 'Сделать шаблоном'}
            </Button>
          </div>
        )}
      </article>

      {isFeed && isContactOpen && (
        <RideContactModal author={author} onClose={() => setContactOpen(false)} />
      )}
    </>
  );
}
