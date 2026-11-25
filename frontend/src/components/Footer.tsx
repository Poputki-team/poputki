import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="footer-brand">
          <strong>Попутки</strong>
          <p>Междугородние поездки с попутчиками. Прототип интерфейса.</p>
        </div>
        <div className="footer-links">
          <Link to="/search">Найти поездку</Link>
          <Link to="/rides/new">Создать поездку</Link>
          <Link to="/profile">Мои поездки</Link>
        </div>
        <p className="footer-note">© {new Date().getFullYear()} Попутки. Демо-данные.</p>
      </div>
    </footer>
  );
}
