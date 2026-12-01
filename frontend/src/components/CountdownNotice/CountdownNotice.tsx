import { useEffect, useState } from 'react';
import { getTimeUntilLabel } from '../../lib/ride';
import styles from './CountdownNotice.module.css';

type CountdownNoticeProps = {
  departureAt: string | null;
};

export function CountdownNotice({ departureAt }: CountdownNoticeProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  if (!departureAt) return null;

  const label = getTimeUntilLabel(departureAt, now);
  if (!label) return null;

  return <p className={styles.notice}>Ближайшая поездка · {label}</p>;
}
