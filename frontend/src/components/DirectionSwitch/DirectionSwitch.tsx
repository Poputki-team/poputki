import { useState } from 'react';
import styles from './DirectionSwitch.module.css';

export function DirectionSwitch() {
  const [isReversed, setIsReversed] = useState(false);
  const from = isReversed ? 'Юго-Камский' : 'Пермь';
  const to = isReversed ? 'Пермь' : 'Юго-Камский';

  return (
    <button
      type="button"
      className={styles.root}
      aria-label="Поменять направление поездки"
      onClick={() => setIsReversed((value) => !value)}
    >
      <span>{from}</span>
      <span className={styles.arrow} aria-hidden="true">
        ⇄
      </span>
      <span>{to}</span>
    </button>
  );
}
