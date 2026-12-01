import { PageLayout } from '../../components/PageLayout/PageLayout';
import styles from './TemplatesPage.module.css';

export function TemplatesPage() {
  return (
    <PageLayout>
      <section className={styles.content}>
        <h1>Шаблоны поездок</h1>
        <p className={styles.hint}>Слот под шаблоны поездок (в разработке).</p>
      </section>
    </PageLayout>
  );
}
