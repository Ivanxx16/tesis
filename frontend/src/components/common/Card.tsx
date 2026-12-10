import type { ReactNode } from 'react';
import styles from './Card.module.css';

interface CardProps {
  subtle?: boolean;
  className?: string;
  children: ReactNode;
}

export function Card({ subtle = false, className = '', children }: CardProps) {
  return (
    <div className={`${styles.card} ${subtle ? styles.subtle : ''} ${className}`.trim()}>
      {children}
    </div>
  );
}
