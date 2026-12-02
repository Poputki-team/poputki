import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button/Button';
import { DirectionSwitch } from '../../components/DirectionSwitch/DirectionSwitch';
import { PageLayout } from '../../components/PageLayout/PageLayout';
import { RideCard } from '../../components/RideCard/RideCard';
import { RoleSwitch } from '../../components/RoleSwitch/RoleSwitch';
import { parseRole, type RideRole } from '../../lib/role';
import { parseDirection, pointsForSide, type RideDirection } from '../../lib/route';
import { useRides } from '../../rides/RidesContext';
import styles from './SearchPage.module.css';

export function SearchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const role = parseRole(searchParams.get('role'));
  const direction = parseDirection(searchParams.get('direction'));
  const from = searchParams.get('from') ?? '';
  const to = searchParams.get('to') ?? '';

  const { feed } = useRides();
  const fromPoints = pointsForSide(direction, 'from');
  const toPoints = pointsForSide(direction, 'to');

  const updateParams = (patch: Record<string, string>) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([key, value]) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
    setSearchParams(params, { replace: true });
  };

  const changeRole = (nextRole: RideRole) => updateParams({ role: nextRole });

  const changeDirection = (nextDirection: RideDirection) =>
    updateParams({ direction: nextDirection, from: '', to: '' });

  const results = feed.filter(
    (ride) =>
      ride.role !== role &&
      ride.direction === direction &&
      (!from || ride.from === from) &&
      (!to || ride.to === to)
  );

  return (
    <PageLayout
      top={
        <>
          <Button
            variant="secondary"
            onClick={() => navigate(`/templates?role=${role}&direction=${direction}`)}
          >
            К шаблонам
          </Button>
          <RoleSwitch value={role} onChange={changeRole} />
        </>
      }
      controls={
        <div className={styles.controls}>
          <DirectionSwitch value={direction} onChange={changeDirection} />

          <div className={styles.filters}>
            <label className={styles.field}>
              <span className={styles.label}>Откуда</span>
              <select
                className={styles.select}
                value={from}
                onChange={(event) => updateParams({ from: event.target.value })}
              >
                <option value="">Любая точка</option>
                {fromPoints.map((point) => (
                  <option key={point} value={point}>
                    {point}
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.field}>
              <span className={styles.label}>Куда</span>
              <select
                className={styles.select}
                value={to}
                onChange={(event) => updateParams({ to: event.target.value })}
              >
                <option value="">Любая точка</option>
                {toPoints.map((point) => (
                  <option key={point} value={point}>
                    {point}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {(from || to) && (
            <Button variant="secondary" onClick={() => updateParams({ from: '', to: '' })}>
              Сбросить фильтры
            </Button>
          )}
        </div>
      }
    >
      <section className={styles.content}>
        <h1>Поиск поездки</h1>
        <p className={styles.caption}>
          {results.length > 0
            ? `Найдено поездок: ${results.length}`
            : 'По выбранным точкам поездок пока нет.'}
        </p>

        {results.length > 0 && (
          <div className={styles.cards}>
            {results.map((ride) => (
              <RideCard key={ride.id} ride={ride} variant="feed" />
            ))}
          </div>
        )}
      </section>
    </PageLayout>
  );
}
