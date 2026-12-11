import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { deleteMyRide, fetchMyRides } from '../../api/myRides';
import { deletePassengerRequest, fetchMyPassengerRequests } from '../../api/passengerRequests';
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

import { PageLayout } from '../../components/PageLayout/PageLayout';
import { RideCard } from '../../components/RideCard/RideCard';
import { RoleSwitch } from '../../components/RoleSwitch/RoleSwitch';
import type { RideCardAction, RideCardData } from '../../components/RideCard/types';
import { copyToClipboard } from '../../lib/clipboard';
import { resolveRole, writeStoredRole, type RideRole } from '../../lib/role';
import { parseDirection, type RideDirection } from '../../lib/route';
import { buildRideClipboardText, todayDate } from '../../rides/templateRides';
import { CreateTemplateDialog } from './CreateTemplateDialog';
import { CreatePassengerRequestDialog } from './CreatePassengerRequestDialog';
import styles from './TemplatesPage.module.css';

type TemplatesView = 'rides' | 'templates';

function templateToCard(template: RideTemplate, date: string): RideCardData {
  const direction: RideDirection =
    template.fromCity.name.trim().toLocaleLowerCase('ru-RU') === 'юго-камский'
      ? 'yugo-perm'
      : 'perm-yugo';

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

  const role = resolveRole(searchParams.get('role'));
  const direction = parseDirection(searchParams.get('direction'));
  const [view, setView] = useState<TemplatesView>('templates');
  const activeView: TemplatesView = role === 'passenger' ? 'rides' : view;
  const [isCreateOpen, setCreateOpen] = useState(false);
  const [isPassengerRequestOpen, setPassengerRequestOpen] = useState(false);
  const [templateDates, setTemplateDates] = useState<Record<string, string>>({});

  useEffect(() => {
    writeStoredRole(role);
  }, [role]);

  const templatesQuery = useQuery({
    queryKey: ['ride-templates', 'me'],
    queryFn: fetchMyRideTemplates,
    retry: false,
  });

  const ridesQuery = useQuery({
    queryKey: ['my-rides'],
    queryFn: fetchMyRides,
    enabled: role === 'driver',
    retry: false,
  });

  const passengerRequestsQuery = useQuery({
    queryKey: ['my-passenger-requests'],
    queryFn: fetchMyPassengerRequests,
    enabled: role === 'passenger',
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

  const deletePassengerRequestMutation = useMutation({
    mutationFn: (id: string) => deletePassengerRequest(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['my-passenger-requests'] });
      await queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });

  const deleteRideMutation = useMutation({
    mutationFn: (id: string) => deleteMyRide(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['my-rides'] });
      await queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });

  const publishMutation = useMutation({
    mutationFn: ({ id, departureAt }: { id: string; departureAt: string }) =>
      publishRideTemplate(id, departureAt),
    onSuccess: async () => {
      setView('rides');
      await queryClient.invalidateQueries({ queryKey: ['my-rides'] });
      await queryClient.invalidateQueries({ queryKey: ['feed'] });
    },
  });

  const changeRole = (nextRole: RideRole) => {
    const params = new URLSearchParams(searchParams);
    params.set('role', nextRole);
    setSearchParams(params, { replace: true });
  };

  const templates = useMemo(() => templatesQuery.data ?? [], [templatesQuery.data]);
  const visibleTemplates = useMemo(
    () =>
      templates.map((template) =>
        templateToCard(template, templateDates[template.id] ?? (template.departureDate || todayDate()))
      ),
    [templates, templateDates]
  );

  const rides =
    role === 'driver' ? (ridesQuery.data ?? []) : (passengerRequestsQuery.data ?? []);
  const ridesLoading =
    role === 'driver' ? ridesQuery.isLoading : passengerRequestsQuery.isLoading;
  const ridesError = role === 'driver' ? ridesQuery.error : passengerRequestsQuery.error;

  const publishedByTemplate = useMemo(() => {
    const result: Record<string, string> = {};

    for (const ride of ridesQuery.data ?? []) {
      if (!ride.templateId) continue;

      const publishedAt = ride.createdAt ?? ride.departureAt;
      const current = result[ride.templateId];
      if (!current || publishedAt > current) {
        result[ride.templateId] = publishedAt;
      }
    }

    return result;
  }, [ridesQuery.data]);

  const handleTemplateAction = async (action: RideCardAction, card: RideCardData) => {
    const template = templates.find((item) => item.id === card.id);
    if (!template) return;

    if (action === 'copy') {
      return copyToClipboard(buildRideClipboardText(card));
    }

    if (action === 'delete') {
      setTemplateDates((previous) => {
        if (!(template.id in previous)) return previous;
        const next = { ...previous };
        delete next[template.id];
        return next;
      });
      await deleteMutation.mutateAsync(template.id);
      return;
    }

    if (action === 'publish') {
      const base = new Date(`${card.date}T${template.departureTime}:00`);

      if (Number.isNaN(base.getTime())) {
        throw new Error('Некорректная дата или время отправления');
      }

      // Если время сегодня уже прошло — публикуем на тот же час, но на завтра.
      const departureAt =
        base.getTime() > Date.now()
          ? base
          : new Date(base.getTime() + 24 * 60 * 60 * 1000);

      await publishMutation.mutateAsync({
        id: template.id,
        departureAt: departureAt.toISOString(),
      });
    }
  };

  const handleTemplateSave = async (card: RideCardData): Promise<boolean> => {
    const template = templates.find((item) => item.id === card.id);
    if (!template) return false;

    const departureTime = getLocalTime(card.departureAt);
    const fromIsYugo = card.direction === 'yugo-perm';

    try {
      await updateMutation.mutateAsync({
        id: template.id,
        input: {
          fromCityId: fromIsYugo ? template.fromCityId : template.toCityId,
          toCityId: fromIsYugo ? template.toCityId : template.fromCityId,
          departureTime,
          departureDate: card.date,
          fromPoint: card.from.trim(),
          toPoint: card.to.trim(),
          ...(card.price != null ? { price: card.price.toFixed(2) } : {}),
          ...(card.seats != null ? { seatsTotal: card.seats } : {}),
          description: card.description ?? null,
        },
      });
    } catch {
      return false;
    }

    setTemplateDates((previous) => ({ ...previous, [template.id]: card.date }));

    return true;
  };

  const handleRideAction = async (action: RideCardAction, ride: RideCardData) => {
    if (action === 'copy') {
      return copyToClipboard(buildRideClipboardText(ride));
    }

    if (action === 'delete' && role === 'passenger') {
      await deletePassengerRequestMutation.mutateAsync(ride.id);
      return;
    }

    if (action === 'delete' && role === 'driver') {
      await deleteRideMutation.mutateAsync(ride.id);
    }
  };

  const handleCreate = (input: RideTemplateInput) => {
    createMutation.mutate(input);
    setCreateOpen(false);
  };

  const pageError =
    createMutation.error ??
    updateMutation.error ??
    deleteMutation.error ??
    deletePassengerRequestMutation.error ??
    deleteRideMutation.error ??
    publishMutation.error;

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
                  activeView === 'rides'
                    ? `${styles.viewOption} ${styles.viewOptionActive}`
                    : styles.viewOption
                }
                aria-pressed={activeView === 'rides'}
                onClick={() => setView('rides')}
              >
                Мои поездки
              </button>

              {role === 'driver' && (
                <button
                  type="button"
                  className={
                    activeView === 'templates'
                      ? `${styles.viewOption} ${styles.viewOptionActive}`
                      : styles.viewOption
                  }
                  aria-pressed={activeView === 'templates'}
                  onClick={() => setView('templates')}
                >
                  Шаблоны
                </button>
              )}
            </div>

            <div className={styles.actionButtons}>
              {role === 'driver' && activeView === 'templates' && (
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
          <h1>{activeView === 'templates' && role === 'driver' ? 'Шаблоны поездок' : 'Мои поездки'}</h1>

          {pageError && (
            <p className={styles.hint} role="alert">
              {pageError instanceof Error ? pageError.message : 'Не удалось выполнить операцию.'}
            </p>
          )}

          {activeView === 'templates' && role === 'driver' ? (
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
                    publishedAt={publishedByTemplate[template.id] ?? null}
                    onAction={handleTemplateAction}
                    onSave={handleTemplateSave}
                  />
                ))}
              </div>
            ) : (
              <p className={styles.hint}>Шаблонов пока нет.</p>
            )
          ) : ridesLoading ? (
            <p className={styles.hint}>Загружаем поездки…</p>
          ) : ridesError ? (
            <p className={styles.hint} role="alert">
              {ridesError instanceof Error
                ? ridesError.message
                : 'Не удалось загрузить поездки.'}
            </p>
          ) : rides.length > 0 ? (
            <div className={styles.cards}>
              {rides.map((ride) => (
                <RideCard
                  key={ride.id}
                  ride={ride}
                  variant="my-rides"
                  onAction={handleRideAction}
                />
              ))}
            </div>
          ) : (
            <p className={styles.hint}>
              {role === 'passenger'
                ? 'Вы ещё не создавали объявлений.'
                : 'Опубликованных поездок пока нет.'}
            </p>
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
            await queryClient.invalidateQueries({ queryKey: ['my-passenger-requests'] });
            await queryClient.invalidateQueries({ queryKey: ['feed'] });
          }}
        />
      )}
    </>
  );
}
