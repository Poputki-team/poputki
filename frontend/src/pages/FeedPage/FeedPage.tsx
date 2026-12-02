import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button/Button';
import { DirectionSwitch } from '../../components/DirectionSwitch/DirectionSwitch';
import { PageLayout } from '../../components/PageLayout/PageLayout';
import { RideCard } from '../../components/RideCard/RideCard';
import { RoleSwitch } from '../../components/RoleSwitch/RoleSwitch';
import { parseRole, type RideRole } from '../../lib/role';
import styles from './FeedPage.module.css';

export function FeedPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const role = parseRole(searchParams.get('role'));
  const [direction, setDirection] = useState({ from: 'Пермь', to: 'Юго-Камский' });

  const swapDirection = () => {
    setDirection((current) => ({ from: current.to, to: current.from }));
  };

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
          <DirectionSwitch from={direction.from} to={direction.to} onSwap={swapDirection} />
        </>
      }
    >
      <div className={styles.cards}>
        <RideCard />
        <RideCard />
      </div>
    </PageLayout>
  );
}
