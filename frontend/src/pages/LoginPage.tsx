import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { CheckIcon, RouteIcon, ShieldIcon, UserIcon } from '../components/Icons';

function safeNext(value: string | null): string {
  if (!value) return '/profile';
  return value.startsWith('/') && !value.startsWith('//') ? value : '/profile';
}

export function LoginPage() {
  const { user, isLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get('next'));
  const failed = searchParams.get('auth') === 'error';

  if (isLoading) {
    return (
      <div className="container page-loading">
        <div className="skeleton-block skeleton-block-short" />
      </div>
    );
  }

  if (user) {
    return <Navigate to={next} replace />;
  }

  return (
    <div className="container login-page">
      <div className="login-layout">
        <div className="login-copy">
          <span className="eyebrow">
            <RouteIcon size={16} /> Вход в Попутки
          </span>
          <h1>Больше не нужно искать попутчиков в чатах</h1>
          <p>
            Войдите через VK ID — профиль, рейтинг и поездки сохранятся в вашем аккаунте.
          </p>

          <ul className="benefits">
            <li>
              <span className="benefit-icon">
                <ShieldIcon size={20} />
              </span>
              <div>
                <strong>Проверенные попутчики</strong>
                <p>Видите рейтинг, отзывы и профиль ВКонтакте.</p>
              </div>
            </li>
            <li>
              <span className="benefit-icon">
                <UserIcon size={20} />
              </span>
              <div>
                <strong>Один аккаунт для поездок</strong>
                <p>Бронирования и созданные маршруты всегда под рукой.</p>
              </div>
            </li>
            <li>
              <span className="benefit-icon">
                <CheckIcon size={20} />
              </span>
              <div>
                <strong>Без комиссии</strong>
                <p>Вы платите только водителю за место в машине.</p>
              </div>
            </li>
          </ul>
        </div>

        <div className="panel login-card">
          <h2>Войти в аккаунт</h2>
          <p className="login-sub">Авторизация через VK ID — без паролей и SMS.</p>

          {failed && (
            <p className="form-error form-error-block">
              VK не смог авторизовать пользователя. Попробуйте ещё раз.
            </p>
          )}

          <a className="vk-login-button" href={`/api/auth/vk/start?next=${encodeURIComponent(next)}`}>
            <span className="vk-logo">VK</span>
            Войти через VK ID
          </a>

          <p className="login-note">
            Нажимая кнопку, вы соглашаетесь с условиями сервиса и обработкой данных.
            Мы получаем имя, фото и email из вашего профиля VK.
          </p>

          <div className="login-divider" />

          <Link to="/" className="text-link login-back">
            ← Вернуться на главную
          </Link>
        </div>
      </div>
    </div>
  );
}
