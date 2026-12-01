import type { AnchorHTMLAttributes } from 'react';
import type { ButtonVariant } from '../Button/Button';
import styles from './LinkButton.module.css';

type LinkButtonProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: ButtonVariant;
};

export function LinkButton({ variant = 'primary', className, ...props }: LinkButtonProps) {
  const classes = [styles.linkButton, styles[variant], className].filter(Boolean).join(' ');

  return <a className={classes} {...props} />;
}
