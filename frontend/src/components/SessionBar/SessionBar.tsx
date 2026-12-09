import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Button } from '../Button/Button';
import styles from './SessionBar.module.css';

export function SessionBar() {
  const { user, logout, isLoggingOut } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = async () => {
    // Сессия хранится в httpOnly-cookie, поэтому выйти можно только через бэкенд.
    await logout().catch(() => undefined);
    navigate('/login', { replace: true });
  };

  return (
    <div className={styles.bar}>
      <span className={styles.user}>
        {user.firstName} {user.lastName}
      </span>
      <Button
        variant="secondary"
        className={styles.button}
        onClick={handleLogout}
        disabled={isLoggingOut}
      >
        {isLoggingOut ? 'Выходим…' : 'Выйти'}
      </Button>
    </div>
  );
}
