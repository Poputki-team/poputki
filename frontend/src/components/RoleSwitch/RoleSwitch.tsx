import type { RideRole } from '../../lib/role';
import styles from './RoleSwitch.module.css';

type RoleSwitchProps = {
  value: RideRole;
  onChange: (role: RideRole) => void;
};

const OPTIONS: ReadonlyArray<{ value: RideRole; label: string }> = [
  { value: 'passenger', label: 'Я попутчик' },
  { value: 'driver', label: 'Я водитель' },
];

export function RoleSwitch({ value, onChange }: RoleSwitchProps) {
  return (
    <div className={styles.root} role="group" aria-label="Режим поездки">
      {OPTIONS.map((option) => {
        const isActive = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            className={isActive ? `${styles.option} ${styles.optionActive}` : styles.option}
            aria-pressed={isActive}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
