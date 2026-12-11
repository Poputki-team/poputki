import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Button } from '../../components/Button/Button';
import { PageLayout } from '../../components/PageLayout/PageLayout';
import styles from './LoginPage.module.css';

function safeNext(value: string | null): string {
  // После входа пользователь попадает на ленту, откуда может перейти в профиль.
  if (!value) return '/';
  return value.startsWith('/') && !value.startsWith('//') ? value : '/templates?role=driver';
}

export function LoginPage() {
  const { user, isLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get('next'));
  const [failed, setFailed] = useState(searchParams.get('auth') === 'error');
  const [isPending, setIsPending] = useState(false);

  if (isLoading) {
    return (
      <PageLayout>
        <p className={styles.loading}>Загрузка…</p>
      </PageLayout>
    );
  }

  if (user) {
    return <Navigate to={next} replace />;
  }

  const handleLogin = () => {
    setIsPending(true);
    setFailed(false);

    window.location.assign(`/api/auth/vk/start?next=${encodeURIComponent(next)}`);
  };

  return (
    <PageLayout>
      <div className={styles.cardWrapper}>
        <section className={styles.card}>
        <h1>ЮК Попутки</h1>
        <p>Поездки между Юго-Камским и Пермью. Войдите через VK ID, чтобы продолжить.</p>

        {failed && (
          <p className={styles.error} role="alert">
            Не удалось войти через VK ID. Попробуйте ещё раз.
          </p>
        )}

        <Button className={styles.vkButton} onClick={handleLogin} disabled={isPending}>
          {isPending ? 'Переходим…' : 'Войти через VK ID'}
        </Button>
        </section>
      </div>
    </PageLayout>
  );
}
