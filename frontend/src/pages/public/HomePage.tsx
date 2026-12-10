import { FileText, Lock, Search, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Alert } from '../../components/common/Alert';
import { Badge } from '../../components/common/Badge';
import { Card } from '../../components/common/Card';
import { PublicLayout } from '../../components/layout/PublicLayout';
import styles from './HomePage.module.css';

const STEPS = [
  {
    number: '1',
    title: 'Registro anónimo',
    description:
      'Completa el formulario describiendo los hechos. No se solicita tu nombre, correo ni número de documento.',
  },
  {
    number: '2',
    title: 'Código y credencial',
    description:
      'Al finalizar, el sistema genera un código de denuncia y una credencial privada única para tu seguimiento.',
  },
  {
    number: '3',
    title: 'Revisión autorizada',
    description:
      'Únicamente el personal institucional autorizado para el caso accede al expediente y registra actuaciones.',
  },
  {
    number: '4',
    title: 'Seguimiento confidencial',
    description:
      'Consulta el estado de tu caso e intercambia mensajes de forma anónima utilizando tus credenciales.',
  },
];

export function HomePage() {
  return (
    <PublicLayout>
      <section className={styles.hero} aria-labelledby="hero-title">
        <div className={styles.heroHeader}>
          <Badge variant="info">Canal Confidencial Institucional</Badge>
        </div>
        <h1 id="hero-title" className={styles.title}>
          Canal seguro de denuncias y seguimiento de casos en la institución educativa
        </h1>
        <p className={styles.subtitle}>
          Un espacio diseñado para que estudiantes puedan reportar situaciones de abuso, acoso o
          violencia de manera anónima, segura y con trazabilidad institucional.
        </p>
        <div className={styles.actions}>
          <Link to="/denunciar" className={`${styles.actionLink} ${styles.actionPrimary}`}>
            <FileText size={18} aria-hidden="true" />
            Registrar una denuncia
          </Link>
          <Link to="/seguimiento" className={`${styles.actionLink} ${styles.actionSecondary}`}>
            <Search size={18} aria-hidden="true" />
            Consultar seguimiento
          </Link>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="purpose-title">
        <div className={styles.sectionHeader}>
          <h2 id="purpose-title" className={styles.sectionTitle}>
            Propósito y alcance del sistema
          </h2>
        </div>
        <div className={styles.gridTwo}>
          <Card>
            <h3 className={styles.cardTitle}>¿Para qué sirve esta plataforma?</h3>
            <ul className={styles.list}>
              <li>Facilitar el registro confidencial y temprano de situaciones de abuso o acoso.</li>
              <li>Canalizar cada reporte hacia el personal institucional autorizado y capacitado.</li>
              <li>Mantener un historial verificable de actuaciones, derivaciones y seguimiento.</li>
            </ul>
          </Card>
          <Card subtle>
            <h3 className={styles.cardTitle}>Límites del sistema</h3>
            <ul className={styles.list}>
              <li>No determina culpabilidad ni impone sanciones de forma automática.</li>
              <li>No verifica automáticamente la veracidad de los hechos reportados.</li>
              <li>
                No sustituye los protocolos oficiales de atención ni las denuncias ante autoridades
                competentes.
              </li>
            </ul>
          </Card>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="how-it-works-title">
        <div className={styles.sectionHeader}>
          <h2 id="how-it-works-title" className={styles.sectionTitle}>
            ¿Cómo funciona?
          </h2>
        </div>
        <div className={styles.stepsGrid}>
          {STEPS.map((step) => (
            <Card key={step.number}>
              <span className={styles.stepNumber} aria-hidden="true">
                {step.number}
              </span>
              <h3 className={styles.cardTitle}>{step.title}</h3>
              <p className={styles.mutedText}>{step.description}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="confidentiality-title">
        <div className={styles.sectionHeader}>
          <h2 id="confidentiality-title" className={styles.sectionTitle}>
            Compromiso de confidencialidad
          </h2>
        </div>
        <Card>
          <h3 className={styles.cardTitle}>
            <Lock size={18} aria-hidden="true" />
            Protección de tu identidad e información
          </h3>
          <ul className={styles.list}>
            <li>
              <strong>Sin registro de identidad:</strong> No solicitamos cuenta, correo ni datos
              personales para enviar una denuncia.
            </li>
            <li>
              <strong>Acceso restringido por caso:</strong> Los usuarios internos no tienen acceso
              automático a todas las denuncias; solo el personal asignado o autorizado puede
              revisar el expediente.
            </li>
            <li>
              <strong>Resguardo privado de evidencias:</strong> Los archivos adjuntos se almacenan
              en un entorno privado separado del portal público.
            </li>
          </ul>
        </Card>
      </section>

      <section className={styles.section} aria-labelledby="emergency-title">
        <Card className={styles.emergencyCard}>
          <div className={styles.sectionHeader}>
            <h2 id="emergency-title" className={styles.cardTitle}>
              <ShieldAlert size={20} aria-hidden="true" />
              Situaciones de emergencia y rutas oficiales de atención
            </h2>
            <Badge variant="warning">Pendiente de validación institucional</Badge>
          </div>

          <Alert variant="warning" title="Importante ante riesgo inmediato">
            Si tú o alguien más se encuentra en peligro físico inmediato, no esperes la respuesta
            de este portal. Comunícate de inmediato con los servicios de emergencia o acude a un
            adulto de confianza dentro de la institución.
          </Alert>

          <div className={styles.emergencyGrid}>
            <div className={styles.routeBox}>
              <p className={styles.routeTitle}>Atención interna (DECE / Bienestar Estudiantil)</p>
              <p className={styles.mutedText}>
                [Espacio reservado para ubicación, horario y extensión oficial validada por la
                institución].
              </p>
            </div>
            <div className={styles.routeBox}>
              <p className={styles.routeTitle}>Autoridad institucional / Rectorado</p>
              <p className={styles.mutedText}>
                [Espacio reservado para canal directo y protocolo oficial validado por la
                institución].
              </p>
            </div>
            <div className={styles.routeBox}>
              <p className={styles.routeTitle}>Líneas de emergencia y protección externa</p>
              <p className={styles.mutedText}>
                [Espacio reservado para números de emergencia nacionales y entidades de protección
                vigentes].
              </p>
            </div>
          </div>
        </Card>
      </section>
    </PublicLayout>
  );
}
