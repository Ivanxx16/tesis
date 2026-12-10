import { Menu, ShieldCheck, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import styles from './PublicLayout.module.css';

interface PublicLayoutProps {
  children: ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `${styles.navLink} ${isActive ? styles.navLinkActive : ''}`.trim();

  return (
    <div className={styles.wrapper}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand}>
            <ShieldCheck size={22} className={styles.brandIcon} aria-hidden="true" />
            <span>Canal Institucional de Denuncias</span>
          </Link>

          <button
            type="button"
            className={styles.menuButton}
            aria-expanded={menuOpen}
            aria-controls="public-nav"
            aria-label={menuOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>

          <nav
            id="public-nav"
            className={`${styles.nav} ${menuOpen ? styles.navOpen : ''}`.trim()}
            aria-label="Navegación principal"
          >
            <NavLink to="/" end className={linkClass} onClick={() => setMenuOpen(false)}>
              Inicio
            </NavLink>
            <NavLink to="/denunciar" className={linkClass} onClick={() => setMenuOpen(false)}>
              Registrar denuncia
            </NavLink>
            <NavLink to="/seguimiento" className={linkClass} onClick={() => setMenuOpen(false)}>
              Consultar seguimiento
            </NavLink>
          </nav>
        </div>
      </header>

      <main className={styles.main}>{children}</main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <p style={{ margin: 0 }}>
            Sistema web de denuncias y gestión de casos — Entorno educativo. Confidencialidad y
            trazabilidad institucional.
          </p>
          <div className={styles.footerLinks}>
            <Link to="/">Inicio</Link>
            <Link to="/denunciar">Registrar denuncia</Link>
            <Link to="/seguimiento">Consultar seguimiento</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
