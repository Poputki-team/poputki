import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Button } from '../../components/Button/Button';
import { PageLayout } from '../../components/PageLayout/PageLayout';
import styles from './LoginPage.module.css';

function safeNext(value: string | null): string {
  // После входа пользователь попадает в шаблоны в роли водителя.
  if (!value) return '/templates?role=driver';
  return value.startsWith('/') && !value.startsWith('//') ? value : '/templates?role=driver';
}

async function isBackendAvailable(): Promise<boolean> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 2500);

  try {
    const response = await fetch('/api/auth/me', {
      credentials: 'include',
      signal: controller.signal,
    });
    // 200 — сессия есть, 401 — бэкенд жив, но пользователь не авторизован.
    return response.ok || response.status === 401;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timer);
  }
}

export function LoginPage() {
  const { user, isLoading, signInLocally } = useAuth();
  const navigate = useNavigate();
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

  const handleLogin = async () => {
    setIsPending(true);
    setFailed(false);

    const backendAvailable = await isBackendAvailable();

    if (!backendAvailable) {
      // Бэкенд недоступен — входим в демо-режиме и сохраняем пользователя локально.
      signInLocally();
      navigate(next, { replace: true });
      return;
    }

    window.location.assign(`/api/auth/vk/start?next=${encodeURIComponent(next)}`);
  };

  return (
    <PageLayout>
      <section className={styles.card}>
        <h1>ЮК Попутки</h1>
        <p>Поездки между Юго-Камским и Пермью. Войдите через VK ID, чтобы продолжить.</p>

        {failed && (
          <p className={styles.error} role="alert">
            Не удалось войти через VK ID. Попробуйте ещё раз.
          </p>
        )}

        <Button className={styles.vkButton} onClick={handleLogin} disabled={isPending}>
          {isPending ? 'Проверяем соединение…' : 'Войти через VK ID'}
        </Button>
      </section>
    </PageLayout>
  );
}
