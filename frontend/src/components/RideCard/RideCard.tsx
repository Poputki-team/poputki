import styles from './RideCard.module.css';

export function RideCard() {
  return (
    <article className={styles.card} aria-label="Карточка поездки (заглушка)">
      <div className={styles.line} />
      <div className={styles.line} />
      <div className={`${styles.line} ${styles.lineShort}`} />
    </article>
  );
}
