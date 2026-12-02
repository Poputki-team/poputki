import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { Button } from '../../components/Button/Button';
import { LinkButton } from '../../components/LinkButton/LinkButton';
import { PageLayout } from '../../components/PageLayout/PageLayout';
import { RoleSwitch } from '../../components/RoleSwitch/RoleSwitch';
import {
  formatPhone,
  fullName,
  isValidPhone,
  loadProfile,
  saveProfile,
  toTelHref,
  type Profile,
} from '../../lib/profile';
import { buildRoleSearch, parseRole, type RideRole } from '../../lib/role';
import styles from './ProfilePage.module.css';

const FALLBACK_AVATAR = '/avatar.svg';

export function ProfilePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const role = parseRole(searchParams.get('role'));

  const [profile, setProfile] = useState<Profile>(loadProfile);
  const [draft, setDraft] = useState<Profile>(profile);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const avatarUrl = user?.avatarUrl || FALLBACK_AVATAR;

  const changeRole = (nextRole: RideRole) => {
    navigate(`/${buildRoleSearch(nextRole)}`);
  };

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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const phone = draft.phone.trim();
    if (!isValidPhone(phone)) {
      setError('Укажите номер телефона в формате +7 (992) 237-87-45');
      return;
    }

    const nextProfile: Profile = {
      ...profile,
      phone,
      about: draft.about.trim(),
    };

    saveProfile(nextProfile);
    setProfile(nextProfile);
    setDraft(nextProfile);
    setError(null);
    setIsEditing(false);
  };

  return (
    <PageLayout top={<RoleSwitch value={role} onChange={changeRole} />}>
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
            <h1 className={styles.name}>{fullName(profile)}</h1>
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
              <Button type="submit">Сохранить</Button>
              <Button variant="secondary" onClick={cancelEditing}>
                Отмена
              </Button>
            </div>
          </form>
        ) : (
          <>
            <div className={styles.contacts}>
              <p className={styles.phone}>{formatPhone(profile.phone)}</p>
              <div className={styles.actions}>
                <LinkButton href={toTelHref(profile.phone)} variant="secondary">
                  Позвонить
                </LinkButton>
                <LinkButton href={profile.vkUrl} target="_blank" rel="noopener noreferrer">
                  Написать в ВК
                </LinkButton>
              </div>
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
