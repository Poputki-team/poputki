import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button/Button';
import { CountdownNotice } from '../../components/CountdownNotice/CountdownNotice';
import { DirectionSwitch } from '../../components/DirectionSwitch/DirectionSwitch';
import { PageLayout } from '../../components/PageLayout/PageLayout';
import { RideCard } from '../../components/RideCard/RideCard';
import { RoleSwitch } from '../../components/RoleSwitch/RoleSwitch';
import { DEMO_FEED_RIDES } from '../../lib/demoRides';
import { parseRole, type RideRole } from '../../lib/role';
import styles from './FeedPage.module.css';

export function FeedPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const role = parseRole(searchParams.get('role'));

  const nearestDeparture =
    DEMO_FEED_RIDES.map((ride) => ride.departureAt)
      .filter((departureAt) => new Date(departureAt).getTime() > Date.now())
      .sort((first, second) => new Date(first).getTime() - new Date(second).getTime())[0] ?? null;

  const changeRole = (nextRole: RideRole) => {
    const params = new URLSearchParams(searchParams);
    params.set('role', nextRole);
    setSearchParams(params, { replace: true });
  };

  return (
    <PageLayout
      top={
        <>
          <Button variant="secondary" onClick={() => navigate('/profile')}>
            Мой профиль
          </Button>
          <RoleSwitch value={role} onChange={changeRole} />
        </>
      }
      controls={
        <>
          <Button onClick={() => navigate('/templates')}>Предложить поездку</Button>
          <DirectionSwitch />
        </>
      }
    >
      <div className={styles.cards}>
        <CountdownNotice departureAt={nearestDeparture} />
        {DEMO_FEED_RIDES.map((ride) => (
          <RideCard key={ride.id} ride={ride} variant="feed" />
        ))}
      </div>
    </PageLayout>
  );
}
