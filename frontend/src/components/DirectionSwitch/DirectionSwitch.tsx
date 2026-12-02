import type { RideDirection } from '../../lib/route';
import styles from './DirectionSwitch.module.css';

type DirectionSwitchProps = {
  value: RideDirection;
  onChange: (direction: RideDirection) => void;
};

export function DirectionSwitch({ value, onChange }: DirectionSwitchProps) {
  const isForward = value === 'yugo-perm';
  const from = isForward ? 'Юго-Камский' : 'Пермь';
  const to = isForward ? 'Пермь' : 'Юго-Камский';

  const handleSwap = () => {
    onChange(isForward ? 'perm-yugo' : 'yugo-perm');
  };

  return (
    <div className={styles.root}>
      <span className={styles.city} title={from}>
        {from}
      </span>
      <button
        type="button"
        className={styles.swap}
        aria-label={`Поменять направление: ${from} — ${to}`}
        title="Поменять направление"
        onClick={handleSwap}
      >
        <svg
          className={styles.icon}
          viewBox="0 0 24 24"
          width="20"
          height="20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M4 7h13" />
          <path d="m14 4 3 3-3 3" />
          <path d="M20 17H7" />
          <path d="m10 20-3-3 3-3" />
        </svg>
      </button>
      <span className={`${styles.city} ${styles.cityEnd}`} title={to}>
        {to}
      </span>
    </div>
  );
}
