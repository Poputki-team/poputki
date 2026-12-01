import type { ReactNode } from 'react';
import styles from './PageLayout.module.css';

type PageLayoutProps = {
  top?: ReactNode;
  controls?: ReactNode;
  children: ReactNode;
};

export function PageLayout({ top, controls, children }: PageLayoutProps) {
  const hasHeader = Boolean(top || controls);

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {hasHeader && (
          <header className={styles.header}>
            {top && <div className={styles.top}>{top}</div>}
            {controls && <div className={styles.controls}>{controls}</div>}
          </header>
        )}
        <main className={styles.main}>{children}</main>
      </div>
    </div>
  );
}
