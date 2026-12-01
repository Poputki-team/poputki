import { useState } from 'react';
import { PageLayout } from '../../components/PageLayout/PageLayout';
import { RideCard } from '../../components/RideCard/RideCard';
import type { RideCardAction, RideCardData } from '../../components/RideCard/types';
import { DEMO_MY_RIDES } from '../../lib/demoRides';
import styles from './MyRidesPage.module.css';

export function MyRidesPage() {
  const [rides, setRides] = useState<RideCardData[]>(DEMO_MY_RIDES);

  const handleAction = (action: RideCardAction, ride: RideCardData) => {
    if (action === 'delete') {
      setRides((previous) => previous.filter((item) => item.id !== ride.id));
    }
    if (action === 'copy') {
      setRides((previous) => [...previous, { ...ride, id: `${ride.id}-copy-${previous.length}` }]);
    }
  };

  return (
    <PageLayout>
      <section className={styles.content}>
        <h1>Мои поездки</h1>
        {rides.length > 0 ? (
          <div className={styles.cards}>
            {rides.map((ride) => (
              <RideCard key={ride.id} ride={ride} variant="my-rides" onAction={handleAction} />
            ))}
          </div>
        ) : (
          <p className={styles.hint}>Поездок пока нет.</p>
        )}
      </section>
    </PageLayout>
  );
}
