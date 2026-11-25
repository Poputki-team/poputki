import { NavLink, Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { Avatar } from './Avatar';
import { LogoutIcon, PlusIcon, RouteIcon, SearchIcon } from './Icons';

export function Header() {
  const { user, isLoading, logout, isLoggingOut } = useAuth();

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="logo" aria-label="Попутки — на главную">
          <span className="logo-mark">
            <RouteIcon size={22} />
          </span>
          <span className="logo-text">
            Попутки
            <small>между городами</small>
          </span>
        </Link>

        <nav className="main-nav" aria-label="Основная навигация">
          <NavLink
            to="/search"
            className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
          >
            <SearchIcon size={18} />
            <span>Найти поездку</span>
          </NavLink>
          <NavLink
            to="/rides/new"
            className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}
          >
            <PlusIcon size={18} />
            <span>Создать поездку</span>
          </NavLink>
        </nav>

        <div className="header-auth">
          {isLoading ? (
            <span className="header-skeleton" aria-label="Загрузка профиля" />
          ) : user ? (
            <>
              <Link to="/profile" className="user-chip">
                <Avatar
                  firstName={user.firstName}
                  lastName={user.lastName}
                  src={user.avatarUrl}
                  size={34}
                />
                <span>{user.firstName}</span>
              </Link>
              <button
                type="button"
                className="icon-button"
                onClick={() => void logout()}
                disabled={isLoggingOut}
                title="Выйти"
                aria-label="Выйти"
              >
                <LogoutIcon size={18} />
              </button>
            </>
          ) : (
            <Link to="/login" className="button button-small">
              Войти
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
