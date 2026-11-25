import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="container page-empty">
      <h1>Страница не найдена</h1>
      <p>Возможно, ссылка устарела или страница была удалена.</p>
      <Link to="/" className="button">
        На главную
      </Link>
    </div>
  );
}
