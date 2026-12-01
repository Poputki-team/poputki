import { useState } from 'react';
import { PageLayout } from '../../components/PageLayout/PageLayout';
import { RideCard } from '../../components/RideCard/RideCard';
import type { RideCardAction, RideCardData } from '../../components/RideCard/types';
import { DEMO_TEMPLATES } from '../../lib/demoRides';
import styles from './TemplatesPage.module.css';

export function TemplatesPage() {
  const [templates, setTemplates] = useState<RideCardData[]>(DEMO_TEMPLATES);

  const handleAction = (action: RideCardAction, template: RideCardData) => {
    if (action === 'delete') {
      setTemplates((previous) => previous.filter((item) => item.id !== template.id));
    }
    if (action === 'copy') {
      setTemplates((previous) => [
        ...previous,
        { ...template, id: `${template.id}-copy-${previous.length}` },
      ]);
    }
  };

  return (
    <PageLayout>
      <section className={styles.content}>
        <h1>Шаблоны поездок</h1>
        {templates.length > 0 ? (
          <div className={styles.cards}>
            {templates.map((template) => (
              <RideCard
                key={template.id}
                ride={template}
                variant="templates"
                onAction={handleAction}
              />
            ))}
          </div>
        ) : (
          <p className={styles.hint}>Шаблонов пока нет.</p>
        )}
      </section>
    </PageLayout>
  );
}
