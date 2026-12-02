import styles from './DirectionSwitch.module.css';

type DirectionSwitchProps = {
  from: string;
  to: string;
  onSwap: () => void;
};

export function DirectionSwitch({ from, to, onSwap }: DirectionSwitchProps) {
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
        onClick={onSwap}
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
