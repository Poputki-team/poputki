import { PageLayout } from '../../components/PageLayout/PageLayout';
import styles from './MyRidesPage.module.css';

export function MyRidesPage() {
  return (
    <PageLayout>
      <section className={styles.content}>
        <h1>Мои поездки</h1>
        <p className={styles.hint}>Слот под поездки пользователя (в разработке).</p>
      </section>
    </PageLayout>
  );
}
