import { ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import styles from './PublicLayout.module.css';

interface PublicLayoutProps {
  children: ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand}>
            <ShieldCheck size={22} aria-hidden="true" />
            <span>Canal Confidencial de Denuncias</span>
          </Link>
          <nav className={styles.nav} aria-label="Navegación principal">
            <Link to="/">Inicio</Link>
          </nav>
        </div>
      </header>

      <main className={styles.main}>{children}</main>

      <footer className={styles.footer}>
        Plataforma académica de registro y gestión de casos — Confidencialidad y trazabilidad institucional
      </footer>
    </div>
  );
}
