import { useLayoutEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../components/Button/Button';
import { DirectionSwitch } from '../../components/DirectionSwitch/DirectionSwitch';
import { PageLayout } from '../../components/PageLayout/PageLayout';
import { RideCard } from '../../components/RideCard/RideCard';
import { RoleSwitch } from '../../components/RoleSwitch/RoleSwitch';
import type { RideCardAction, RideCardData } from '../../components/RideCard/types';
import { copyToClipboard } from '../../lib/clipboard';
import { parseRole, type RideRole } from '../../lib/role';
import { parseDirection, type RideDirection } from '../../lib/route';
import { useRides, type TemplateDraft } from '../../rides/RidesContext';
import { buildRideClipboardText } from '../../rides/templateRides';
import { CreateTemplateDialog } from './CreateTemplateDialog';
import styles from './TemplatesPage.module.css';

type TemplatesView = 'rides' | 'templates';

export function TemplatesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const role = parseRole(searchParams.get('role'));
  const direction = parseDirection(searchParams.get('direction'));
  const [view, setView] = useState<TemplatesView>('templates');
  const [isCreateOpen, setCreateOpen] = useState(false);

  const {
    feed,
    templates,
    publishTemplate,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    resetTemplateDates,
    updateFeedRide,
    deleteFeedRide,
  } = useRides();

  // При каждом открытии страницы дата шаблонов снова становится сегодняшней.
  useLayoutEffect(() => {
    resetTemplateDates();
  }, [resetTemplateDates]);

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

  const handleTemplateAction = async (action: RideCardAction, template: RideCardData) => {
    if (action === 'publish') {
      publishTemplate(template);
      return;
    }
    if (action === 'delete') {
      deleteTemplate(template.id);
      return;
    }
    if (action === 'copy') {
      return copyToClipboard(buildRideClipboardText(template));
    }
  };

  const handleRideAction = async (action: RideCardAction, ride: RideCardData) => {
    if (action === 'delete') {
      deleteFeedRide(ride.id);
      return;
    }
    if (action === 'copy') {
      return copyToClipboard(buildRideClipboardText(ride));
    }
  };

  const handleCreate = (draft: TemplateDraft) => {
    createTemplate(draft);
    const params = new URLSearchParams(searchParams);
    params.set('role', draft.role);
    params.set('direction', draft.direction);
    setSearchParams(params, { replace: true });
    setView('templates');
  };

  const visibleTemplates = templates.filter(
    (template) => template.role === role && template.direction === direction
  );
  // TODO(backend): «Мои поездки» должны фильтроваться ещё и по автору пользователя.
  const publishedRides = feed.filter((ride) => ride.role === role && ride.direction === direction);

  return (
    <>
      <PageLayout
        top={<RoleSwitch value={role} onChange={changeRole} />}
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
            </div>

            <DirectionSwitch value={direction} onChange={changeDirection} />

            <div className={styles.actionButtons}>
              <Button
                variant="secondary"
                onClick={() => navigate(`/search?role=${role}&direction=${direction}`)}
              >
                Найти поездку
              </Button>
              <Button onClick={() => setCreateOpen(true)}>Создать шаблон</Button>
            </div>
          </div>
        }
      >
        <section className={styles.content}>
          <h1>{view === 'templates' ? 'Шаблоны поездок' : 'Мои поездки'}</h1>

          {view === 'templates' ? (
            visibleTemplates.length > 0 ? (
              <div className={styles.cards}>
                {visibleTemplates.map((template) => (
                  <RideCard
                    key={template.id}
                    ride={template}
                    variant="templates"
                    onAction={handleTemplateAction}
                    onSave={updateTemplate}
                  />
                ))}
              </div>
            ) : (
              <p className={styles.hint}>Шаблонов пока нет.</p>
            )
          ) : publishedRides.length > 0 ? (
            <div className={styles.cards}>
              {publishedRides.map((ride) => (
                <RideCard
                  key={ride.id}
                  ride={ride}
                  variant="my-rides"
                  onAction={handleRideAction}
                  onSave={updateFeedRide}
                />
              ))}
            </div>
          ) : (
            <p className={styles.hint}>Опубликованных поездок пока нет.</p>
          )}
        </section>
      </PageLayout>

      {isCreateOpen && (
        <CreateTemplateDialog
          role={role}
          initialDirection={direction}
          onCreate={handleCreate}
          onClose={() => setCreateOpen(false)}
        />
      )}
    </>
  );
}
