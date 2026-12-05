import { PageLayout } from '../../components/PageLayout/PageLayout';
import { RideCard } from '../../components/RideCard/RideCard';
import type { RideCardAction, RideCardData } from '../../components/RideCard/types';
import { copyToClipboard } from '../../lib/clipboard';
import { useRides } from '../../rides/RidesContext';
import { buildRideClipboardText } from '../../rides/templateRides';
import { useQuery } from '@tanstack/react-query';
import { fetchMyRides } from '../../api/myRides';
import styles from './MyRidesPage.module.css';

export function MyRidesPage() {
  const ridesQuery = useQuery({
    queryKey: ['my-rides'],
    queryFn: fetchMyRides,
  });

  const rides = ridesQuery.data ?? [];

  const handleAction = async (action: RideCardAction, ride: RideCardData) => {
    if (action === 'delete') {
      deleteFeedRide(ride.id);
      return;
    }
    if (action === 'copy') {
      return copyToClipboard(buildRideClipboardText(ride));
    }
  };

  return (
    <PageLayout>
      <section className={styles.content}>
        <h1>Мои поездки</h1>

        {ridesQuery.isLoading ? (
          <p>Загружаем поездки…</p>
        ) : ridesQuery.isError ? (
          <p role="alert">Не удалось загрузить поездки.</p>
        ) : rides.length > 0 ? (
          <div className={styles.cards}>
            {rides.map((ride) => (
              <RideCard
                key={ride.id}
                ride={ride}
                variant="my-rides"
                onAction={handleAction}
                onSave={updateFeedRide}
              />
            ))}
          </div>
        ) : (
          <p className={styles.hint}>Поездок пока нет.</p>
        )}
      </section>
    </PageLayout>
  );
}