import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Button } from '../../components/Button/Button';
import { PageLayout } from '../../components/PageLayout/PageLayout';
import styles from './ProfilePage.module.css';
import { formatPhone, fullName, isValidPhone, type Profile } from '../../lib/profile';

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
    </PageLayout>
  );
}
