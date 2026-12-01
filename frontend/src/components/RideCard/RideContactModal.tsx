import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { formatPhone, toTelHref } from '../../lib/profile';
import { LinkButton } from '../LinkButton/LinkButton';
import type { RideAuthor } from './types';
import styles from './RideContactModal.module.css';

type RideContactModalProps = {
  author: RideAuthor;
  onClose: () => void;
};

export function RideContactModal({ author, onClose }: RideContactModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const name = `${author.firstName} ${author.lastName}`.trim();
  const hasContacts = Boolean(author.phone || author.vkUrl);

  useEffect(() => {
    closeButtonRef.current?.focus();

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return createPortal(
    <div className={styles.overlay} role="presentation" onClick={() => onCloseRef.current()}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ride-contact-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          ref={closeButtonRef}
          type="button"
          className={styles.close}
          aria-label="Закрыть"
          onClick={() => onCloseRef.current()}
        >
          ×
        </button>

        <h2 className={styles.title} id="ride-contact-title">
          {name}
        </h2>

        {author.phone && <p className={styles.phone}>{formatPhone(author.phone)}</p>}

        {hasContacts ? (
          <div className={styles.actions}>
            {author.phone && (
              <LinkButton className={styles.action} href={toTelHref(author.phone)}>
                Позвонить
              </LinkButton>
            )}
            {author.vkUrl && (
              <LinkButton
                className={styles.action}
                href={author.vkUrl}
                variant="secondary"
                target="_blank"
                rel="noopener noreferrer"
              >
                Написать в ВК
              </LinkButton>
            )}
          </div>
        ) : (
          <p className={styles.empty}>Контакты не указаны.</p>
        )}
      </div>
    </div>,
    document.body
  );
}
