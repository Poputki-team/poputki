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

  return (
    <button
      type="button"
      className={styles.root}
      aria-label="Поменять направление поездки"
      onClick={() => onChange(isForward ? 'perm-yugo' : 'yugo-perm')}
    >
      <span>{from}</span>
      <span className={styles.arrow} aria-hidden="true">
        ⇄
      </span>
      <span>{to}</span>
    </button>
  );
}
