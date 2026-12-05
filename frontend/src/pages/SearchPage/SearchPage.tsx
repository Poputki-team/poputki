import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button/Button';
import { DirectionSwitch } from '../../components/DirectionSwitch/DirectionSwitch';
import { PageLayout } from '../../components/PageLayout/PageLayout';
import { RideCard } from '../../components/RideCard/RideCard';
import { RoleSwitch } from '../../components/RoleSwitch/RoleSwitch';
import { parseRole, type RideRole } from '../../lib/role';
import { useQuery } from '@tanstack/react-query';
import { fetchFeed } from '../../api/feed';
import styles from './SearchPage.module.css';

export function SearchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const role = parseRole(searchParams.get('role'));
  const direction = parseDirection(searchParams.get('direction'));

  const ridesQuery = useQuery({
    queryKey: ['feed', role, direction],
    queryFn: () => fetchFeed(role, direction),
  });

  const results = ridesQuery.data ?? [];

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
          {ridesQuery.isLoading
            ? 'Загружаем поездки…'
            : ridesQuery.isError
              ? 'Не удалось загрузить поездки. Попробуйте обновить страницу.'
              : results.length > 0
                ? `Найдено поездок: ${results.length}`
                : 'По этому направлению поездок пока нет.'}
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
