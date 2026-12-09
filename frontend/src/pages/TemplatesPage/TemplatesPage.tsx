import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { fetchMyRides } from '../../api/myRides';
import {
  createRideTemplate,
  deleteRideTemplate,
  fetchMyRideTemplates,
  publishRideTemplate,
  updateRideTemplate,
  type RideTemplate,
  type RideTemplateInput,
  type RideTemplatePatch,
} from '../../api/rideTemplates';
import { Button } from '../../components/Button/Button';
import { DirectionSwitch } from '../../components/DirectionSwitch/DirectionSwitch';
import { PageLayout } from '../../components/PageLayout/PageLayout';
import { RideCard } from '../../components/RideCard/RideCard';
import { RoleSwitch } from '../../components/RoleSwitch/RoleSwitch';
import type { RideCardAction, RideCardData } from '../../components/RideCard/types';
import { copyToClipboard } from '../../lib/clipboard';
import { parseRole, type RideRole } from '../../lib/role';
import { parseDirection, type RideDirection } from '../../lib/route';
import { buildRideClipboardText, todayDate } from '../../rides/templateRides';
import { CreateTemplateDialog } from './CreateTemplateDialog';
import { CreatePassengerRequestDialog } from './CreatePassengerRequestDialog';
import styles from './TemplatesPage.module.css';

type TemplatesView = 'rides' | 'templates';

function templateToCard(template: RideTemplate): RideCardData {
  const direction: RideDirection =
    template.fromCity.name.trim().toLocaleLowerCase('ru-RU') === 'юго-камский'
      ? 'yugo-perm'
      : 'perm-yugo';

  const date = todayDate();

  return {
    id: template.id,
    author: template.driver,
    role: 'driver',
    direction,
    date,
    departureAt: `${date}T${template.departureTime}:00`,
    arrivalAt: null,
    from: template.fromPoint,
    to: template.toPoint,
    price: Number(template.price),
    seats: template.seatsTotal,
    description: template.description,
  };
}

function getLocalTime(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '08:00';

  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(
    2,
    '0'
  )}`;
}

export function TemplatesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const role = parseRole(searchParams.get('role'));
  const direction = parseDirection(searchParams.get('direction'));

  const [view, setView] = useState<TemplatesView>('templates');
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isPassengerRequestOpen, setPassengerRequestOpen] = useState(false);

  const templatesQuery = useQuery({
    queryKey: ['ride-templates', 'me'],
    queryFn: fetchMyRideTemplates,
    retry: false,
  });

  const ridesQuery = useQuery({
    queryKey: ['my-rides'],
    queryFn: fetchMyRides,
    enabled: view === 'rides',
    retry: false,
  });

  const createMutation = useMutation({
    mutationFn: (input: RideTemplateInput) => createRideTemplate(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['ride-templates', 'me'],
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, input }: { id: string; input: RideTemplatePatch }) =>
      updateRideTemplate(id, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['ride-templates', 'me'],
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteRideTemplate(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['ride-templates', 'me'],
      });
    },
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, departureAt }: { id: string; departureAt: string }) =>
      publishRideTemplate(id, departureAt),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['my-rides'] });
      await queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });

  const changeRole = (nextRole: RideRole) => {
    const params = new URLSearchParams(searchParams);
    params.set('role', nextRole);
    setSearchParams(params, { replace: true });
  };

  const changeDirection = (nextDirection: RideDirection) => {
    const params = new URLSearchParams(searchParams);
    params.set('direction', nextDirection);
    setSearchParams(params, { replace: true });
  };

  const templates = templatesQuery.data ?? [];
  const visibleTemplates = useMemo(
    () =>
      templates
        .filter((template) => {
          const isYugo = template.fromCity.name.trim().toLocaleLowerCase('ru-RU') === 'юго-камский';

          return (direction === 'yugo-perm') === isYugo;
        })
        .map(templateToCard),
    [templates, direction]
  );

  const rides = role === 'driver' ? (ridesQuery.data ?? []) : [];

  const handleTemplateAction = async (action: RideCardAction, card: RideCardData) => {
    const template = templates.find((item) => item.id === card.id);
    if (!template) return;

    if (action === 'copy') {
      return copyToClipboard(buildRideClipboardText(card));
    }

    if (action === 'delete') {
      await deleteMutation.mutateAsync(template.id);
      return;
    }

    if (action === 'publish') {
      const localDateTime = `${card.date}T${template.departureTime}:00`;
      const departureAt = new Date(localDateTime);

      if (Number.isNaN(departureAt.getTime())) {
        throw new Error('Некорректная дата или время отправления');
      }

      await publishMutation.mutateAsync({
        id: template.id,
        departureAt: departureAt.toISOString(),
      });
    }
  };

  const handleTemplateSave = async (card: RideCardData) => {
    const template = templates.find((item) => item.id === card.id);
    if (!template) return;

    const fromIsYugo = card.direction === 'yugo-perm';

    await updateMutation.mutateAsync({
      id: template.id,
      input: {
        fromCityId: fromIsYugo ? template.fromCityId : template.toCityId,
        toCityId: fromIsYugo ? template.toCityId : template.fromCityId,
        departureTime: getLocalTime(card.departureAt),
        fromPoint: card.from.trim(),
        toPoint: card.to.trim(),
        ...(card.price != null ? { price: card.price.toFixed(2) } : {}),
        ...(card.seats != null ? { seatsTotal: card.seats } : {}),
        description: card.description ?? null,
      },
    });
  };

  const handleRideAction = async (action: RideCardAction, ride: RideCardData) => {
    if (action === 'copy') {
      return copyToClipboard(buildRideClipboardText(ride));
    }
  };

  const handleCreate = (input: RideTemplateInput) => {
    createMutation.mutate(input);
    setCreateOpen(false);
  };

  const pageError =
    createMutation.error ?? updateMutation.error ?? deleteMutation.error ?? publishMutation.error;

  return (
    <>
      <PageLayout
        top={
          <>
            <Button variant="secondary" onClick={() => navigate('/')}>
              На главную
            </Button>
            <RoleSwitch value={role} onChange={changeRole} />
          </>
        }
        controls={
          <div className={styles.controls}>
            <div className={styles.viewSwitch} role="group" aria-label="Мои поездки или шаблоны">
              <button
                type="button"
                className={
                  view === 'rides'
                    ? `${styles.viewOption} ${styles.viewOptionActive}`
                    : styles.viewOption
                }
                aria-pressed={view === 'rides'}
                onClick={() => setView('rides')}
              >
                Мои поездки
              </button>

              {role === 'driver' && (
                <button
                  type="button"
                  className={
                    view === 'templates'
                      ? `${styles.viewOption} ${styles.viewOptionActive}`
                      : styles.viewOption
                  }
                  aria-pressed={view === 'templates'}
                  onClick={() => setView('templates')}
                >
                  Шаблоны
                </button>
              )}
            </div>

            <DirectionSwitch value={direction} onChange={changeDirection} />

            <div className={styles.actionButtons}>
              <Button
                variant="secondary"
                onClick={() => navigate(`/search?role=${role}&direction=${direction}`)}
              >
                Найти поездку
              </Button>

              {role === 'driver' && view === 'templates' && (
                <Button onClick={() => setCreateOpen(true)}>Создать шаблон</Button>
              )}

              {role === 'passenger' && (
                <Button onClick={() => setPassengerRequestOpen(true)}>Создать объявление</Button>
              )}
            </div>
          </div>
        }
      >
        <section className={styles.content}>
          <h1>{view === 'templates' && role === 'driver' ? 'Шаблоны поездок' : 'Мои поездки'}</h1>

          {pageError && (
            <p className={styles.hint} role="alert">
              {pageError instanceof Error ? pageError.message : 'Не удалось выполнить операцию.'}
            </p>
          )}

          {view === 'templates' && role === 'driver' ? (
            templatesQuery.isLoading ? (
              <p className={styles.hint}>Загружаем шаблоны…</p>
            ) : templatesQuery.isError ? (
              <p className={styles.hint} role="alert">
                {templatesQuery.error instanceof Error
                  ? templatesQuery.error.message
                  : 'Не удалось загрузить шаблоны.'}
              </p>
            ) : visibleTemplates.length > 0 ? (
              <div className={styles.cards}>
                {visibleTemplates.map((template) => (
                  <RideCard
                    key={template.id}
                    ride={template}
                    variant="templates"
                    onAction={handleTemplateAction}
                    onSave={handleTemplateSave}
                  />
                ))}
              </div>
            ) : (
              <p className={styles.hint}>Шаблонов пока нет.</p>
            )
          ) : ridesQuery.isLoading ? (
            <p className={styles.hint}>Загружаем поездки…</p>
          ) : ridesQuery.isError ? (
            <p className={styles.hint} role="alert">
              {ridesQuery.error instanceof Error
                ? ridesQuery.error.message
                : 'Не удалось загрузить поездки.'}
            </p>
          ) : rides.length > 0 ? (
            <div className={styles.cards}>
              {rides
                .filter((ride) => ride.direction === direction)
                .map((ride) => (
                  <RideCard
                    key={ride.id}
                    ride={ride}
                    variant="my-rides"
                    onAction={handleRideAction}
                  />
                ))}
            </div>
          ) : (
            <p className={styles.hint}>Опубликованных поездок пока нет.</p>
          )}
        </section>
      </PageLayout>

      {isCreateOpen && role === 'driver' && (
        <CreateTemplateDialog
          initialDirection={direction}
          onCreate={handleCreate}
          onClose={() => setCreateOpen(false)}
        />
      )}

      {isPassengerRequestOpen && role === 'passenger' && (
        <CreatePassengerRequestDialog
          initialDirection={direction}
          onClose={() => setPassengerRequestOpen(false)}
          onCreated={async () => {
            setPassengerRequestOpen(false);
            await queryClient.invalidateQueries({ queryKey: ['feed'] });
          }}
        />
      )}
    </>
  );
}
