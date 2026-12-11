import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button/Button';
import { CountdownNotice } from '../../components/CountdownNotice/CountdownNotice';
import { DirectionSwitch } from '../../components/DirectionSwitch/DirectionSwitch';
import { PageLayout } from '../../components/PageLayout/PageLayout';
import { RideCard } from '../../components/RideCard/RideCard';
import { RoleSwitch } from '../../components/RoleSwitch/RoleSwitch';
import { resolveRole, writeStoredRole, type RideRole } from '../../lib/role';
import { parseDirection, type RideDirection } from '../../lib/route';
import { useQuery } from '@tanstack/react-query';
import { fetchFeed } from '../../api/feed';
import styles from './FeedPage.module.css';

export function FeedPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const role = resolveRole(searchParams.get('role'));
  const direction = parseDirection(searchParams.get('direction'));

  useEffect(() => {
    writeStoredRole(role);
  }, [role]);
  const feedQuery = useQuery({
    queryKey: ['feed', role, direction],
    queryFn: () => fetchFeed(role, direction),
  });

  const visibleFeed = feedQuery.data ?? [];

  const nearestDeparture =
    visibleFeed
      .map((ride) => ride.departureAt)
      .filter((departureAt) => new Date(departureAt).getTime() > Date.now())
      .sort((first, second) => new Date(first).getTime() - new Date(second).getTime())[0] ?? null;

  const changeRole = (nextRole: RideRole) => {
    const params = new URLSearchParams(searchParams);
    params.set('role', nextRole);
    setSearchParams(params, { replace: true });
  };

  const changeDirection = (nextDirection: RideDirection) => {
    const params = new URLSearchParams(searchParams);
    params.set('direction', nextDirection);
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
        <div className={styles.controls}>
          <Button onClick={() => navigate(`/templates?role=${role}&direction=${direction}`)}>
            Предложить поездку
          </Button>
          <DirectionSwitch value={direction} onChange={changeDirection} />
        </div>
      }
    >
      <div className={styles.cards}>
        <CountdownNotice departureAt={nearestDeparture} />
        {feedQuery.isLoading ? (
          <p className={styles.hint}>Загружаем поездки…</p>
        ) : feedQuery.isError ? (
          <p className={styles.hint} role="alert">
            Не удалось загрузить ленту. Попробуйте обновить страницу.
          </p>
        ) : visibleFeed.length > 0 ? (
          visibleFeed.map((ride) => <RideCard key={ride.id} ride={ride} variant="feed" />)
        ) : (
          <p className={styles.hint}>Пока нет поездок для этой роли.</p>
        )}
      </div>
    </PageLayout>
  );
}
