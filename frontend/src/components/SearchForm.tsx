import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CITIES } from '../lib/cities';
import { todayInputValue } from '../lib/format';
import { SearchIcon, SwapIcon } from './Icons';

type SearchFormProps = {
  initialFrom?: string;
  initialTo?: string;
  initialDate?: string;
  compact?: boolean;
};

export function SearchForm({ initialFrom = '', initialTo = '', initialDate = '', compact }: SearchFormProps) {
  const navigate = useNavigate();
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [date, setDate] = useState(initialDate);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setFrom(initialFrom);
    setTo(initialTo);
    setDate(initialDate);
  }, [initialFrom, initialTo, initialDate]);

  function swap() {
    setFrom(to);
    setTo(from);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (from && to && from === to) {
      setError('Города отправления и прибытия не должны совпадать.');
      return;
    }
    setError(null);
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (date) params.set('date', date);
    navigate(`/search${params.size ? `?${params.toString()}` : ''}`);
  }

  return (
    <form className={`search-form ${compact ? 'search-form-compact' : ''}`} onSubmit={submit}>
      <div className="search-fields">
        <label className="field">
          <span className="field-label">Откуда</span>
          <select value={from} onChange={(event) => setFrom(event.target.value)}>
            <option value="">Любой город</option>
            {CITIES.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </label>

        <button type="button" className="swap-button" onClick={swap} aria-label="Поменять города местами">
          <SwapIcon size={18} />
        </button>

        <label className="field">
          <span className="field-label">Куда</span>
          <select value={to} onChange={(event) => setTo(event.target.value)}>
            <option value="">Любой город</option>
            {CITIES.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field field-date">
          <span className="field-label">Когда</span>
          <input
            type="date"
            value={date}
            min={todayInputValue()}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
      </div>

      <button type="submit" className="button search-submit">
        <SearchIcon size={19} />
        Найти
      </button>

      {error && <p className="form-error search-error">{error}</p>}
    </form>
  );
}
