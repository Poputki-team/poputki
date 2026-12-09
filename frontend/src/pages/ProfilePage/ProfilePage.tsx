import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Button } from '../../components/Button/Button';
import { PageLayout } from '../../components/PageLayout/PageLayout';
import styles from './ProfilePage.module.css';
import { formatPhone, fullName, isValidPhone, type Profile } from '../../lib/profile';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createCar, deleteCar, fetchMyCars, type CarInput } from '../../api/cars';

const FALLBACK_AVATAR = '/avatar.svg';

export function ProfilePage() {
  const { user, updateProfile, isUpdatingProfile } = useAuth();
  const navigate = useNavigate();

  const profile: Profile = {
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    vkUrl: user?.vkUrl ?? '',
    phone: user?.phone ?? '',
    about: user?.bank ?? '',
  };

  const [draft, setDraft] = useState<Profile>(profile);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const avatarUrl = user?.avatarUrl || FALLBACK_AVATAR;

  const startEditing = () => {
    setDraft(profile);
    setError(null);
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setDraft(profile);
    setError(null);
    setIsEditing(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const phone = draft.phone.trim();
    if (!isValidPhone(phone)) {
      setError('Укажите номер телефона в формате +7 (992) 237-87-45');
      return;
    }

    try {
      await updateProfile({
        phone,
        bank: draft.about.trim() || null,
      });
      setError(null);
      setIsEditing(false);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Не удалось сохранить профиль'
      );
    }
  };

  return (
    <PageLayout top={<Button variant="secondary" onClick={() => navigate('/')}>На главную</Button>}>
      <section className={styles.card}>
        <header className={styles.header}>
          <img
            className={styles.avatar}
            src={avatarUrl}
            width={88}
            height={88}
            alt={`Аватар ${fullName(profile)}`}
          />
          <div className={styles.identity}>
            <h1 className={styles.name}>{fullName(profile) || 'Профиль'}</h1>
            <p className={styles.caption}>Профиль</p>
          </div>
        </header>

        {isEditing ? (
          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="profile-first-name">
                Имя
              </label>
              <input
                id="profile-first-name"
                className={styles.input}
                value={profile.firstName}
                disabled
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="profile-last-name">
                Фамилия
              </label>
              <input
                id="profile-last-name"
                className={styles.input}
                value={profile.lastName}
                disabled
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="profile-phone">
                Телефон
              </label>
              <input
                id="profile-phone"
                className={styles.input}
                type="tel"
                autoComplete="tel"
                value={draft.phone}
                onChange={(event) =>
                  setDraft((previous) => ({ ...previous, phone: event.target.value }))
                }
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="profile-about">
                О себе
              </label>
              <textarea
                id="profile-about"
                className={styles.textarea}
                value={draft.about}
                onChange={(event) =>
                  setDraft((previous) => ({ ...previous, about: event.target.value }))
                }
              />
            </div>

            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}

            <div className={styles.actions}>
              <Button type="submit" disabled={isUpdatingProfile}>
                {isUpdatingProfile ? 'Сохраняем…' : 'Сохранить'}
              </Button>
              <Button variant="secondary" onClick={cancelEditing}>
                Отмена
              </Button>
            </div>
          </form>
        ) : (
          <>
            <div className={styles.contacts}>
              <p className={styles.phone}>
                {profile.phone ? formatPhone(profile.phone) : 'Телефон не указан'}
              </p>
            </div>

            <section className={styles.about}>
              <h2 className={styles.aboutTitle}>О себе</h2>
              <p className={styles.aboutText}>{profile.about || '—'}</p>
            </section>

            <div className={styles.actions}>
              <Button variant="secondary" onClick={startEditing}>
                Изменить данные
              </Button>
              <Button onClick={() => navigate('/templates')}>Создать поездку</Button>
            </div>
          </>
        )}
      </section>
      <CarsSection />
    </PageLayout>
  );
}

function CarsSection() {
  const queryClient = useQueryClient();

  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [color, setColor] = useState('');
  const [year, setYear] = useState('');

  const carsQuery = useQuery({
    queryKey: ['cars', 'me'],
    queryFn: fetchMyCars,
    retry: false,
  });

  const createMutation = useMutation({
    mutationFn: createCar,
    onSuccess: async () => {
      setMake('');
      setModel('');
      setColor('');
      setYear('');
      await queryClient.invalidateQueries({ queryKey: ['cars', 'me'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteCar,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['cars', 'me'] });
    },
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const input: CarInput = {
      make: make.trim(),
      model: model.trim(),
      color: color.trim(),
      ...(year.trim() ? { year: Number(year) } : {}),
    };

    createMutation.mutate(input);
  }

  return (
    <section className={styles.carsSection}>
      <h2>Мои автомобили</h2>

      {carsQuery.isLoading ? (
        <p>Загружаем автомобили…</p>
      ) : carsQuery.isError ? (
        <p role="alert">
          {carsQuery.error instanceof Error
            ? carsQuery.error.message
            : 'Не удалось загрузить автомобили.'}
        </p>
      ) : carsQuery?.data.length > 0 ? (
        <ul className={styles.carsList}>
          {carsQuery?.data.map((car) => (
            <li key={car.id} className={styles.carItem}>
              <span>
                {car.make} {car.model}, {car.color}
                {car.year ? `, ${car.year}` : ''}
              </span>
              <Button
                variant="secondary"
                onClick={() => deleteMutation.mutate(car.id)}
                disabled={deleteMutation.isPending}
              >
                Удалить
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p>Автомобилей пока нет.</p>
      )}

      <form className={styles.form} onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="car-make">
            Марка
          </label>
          <input
            id="car-make"
            className={styles.input}
            required
            value={make}
            onChange={(event) => setMake(event.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="car-model">
            Модель
          </label>
          <input
            id="car-model"
            className={styles.input}
            required
            value={model}
            onChange={(event) => setModel(event.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="car-color">
            Цвет
          </label>
          <input
            id="car-color"
            className={styles.input}
            required
            value={color}
            onChange={(event) => setColor(event.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="car-year">
            Год выпуска
          </label>
          <input
            id="car-year"
            className={styles.input}
            type="number"
            min="1900"
            max="2100"
            value={year}
            onChange={(event) => setYear(event.target.value)}
          />
        </div>

        {createMutation.isError && (
          <p className={styles.error} role="alert">
            {createMutation.error instanceof Error
              ? createMutation.error.message
              : 'Не удалось добавить автомобиль.'}
          </p>
        )}

        {deleteMutation.isError && (
          <p className={styles.error} role="alert">
            {deleteMutation.error instanceof Error
              ? deleteMutation.error.message
              : 'Не удалось удалить автомобиль.'}
          </p>
        )}

        <Button
          type="submit"
          disabled={createMutation.isPending}
        >
          {createMutation.isPending ? 'Добавляем…' : 'Добавить автомобиль'}
        </Button>
      </form>
    </section>
  );
}
