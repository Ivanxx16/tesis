import { useEffect, useState } from 'react';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { fetchHealth } from '../../services/apiClient';
import type { HealthResponse } from '../../types/health';
import styles from './HomePage.module.css';

export function HomePage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetchHealth()
      .then((data) => {
        if (active) {
          setHealth(data);
          setError(null);
        }
      })
      .catch(() => {
        if (active) {
          setError('API no disponible');
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <PublicLayout>
      <section className={styles.hero}>
        <h1 className={styles.title}>
          Sistema de Denuncias y Gestión de Casos en el Entorno Educativo
        </h1>
        <p className={styles.subtitle}>
          Plataforma diseñada para recibir reportes anónimos sobre situaciones de abuso, acoso y
          violencia dentro de la institución educativa, garantizando confidencialidad y
          trazabilidad en la atención institucional.
        </p>
      </section>

      <div className={styles.grid}>
        <article className={styles.card}>
          <h2 className={styles.cardTitle}>Garantías del canal</h2>
          <ul className={styles.list}>
            <li>Registro anónimo sin requerir cuenta ni datos personales del reportante.</li>
            <li>Seguimiento mediante código único y credencial privada.</li>
            <li>Acceso restringido únicamente al personal autorizado para cada caso.</li>
          </ul>
        </article>

        <article className={styles.card}>
          <h2 className={styles.cardTitle}>Alcance y límites del sistema</h2>
          <ul className={styles.list}>
            <li>No determina culpabilidad ni emite sanciones automáticas.</li>
            <li>No verifica de forma automática la veracidad de los hechos.</li>
            <li>No reemplaza los protocolos oficiales de atención ni las vías legales.</li>
          </ul>
        </article>
      </div>

      <section className={styles.statusBar} aria-label="Estado de conexión con el servidor">
        <span>Estado del servicio Backend:</span>
        {error ? (
          <span className={styles.statusWarn}>{error}</span>
        ) : health ? (
          <span className={health.ok ? styles.statusOk : styles.statusWarn}>
            API activa — Base de datos: {health.database}
          </span>
        ) : (
          <span>Verificando conexión...</span>
        )}
      </section>
    </PublicLayout>
  );
}
