import { Eye, EyeOff, KeyRound, MessageSquareLock, Search } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Alert } from '../../components/common/Alert';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { FormField } from '../../components/forms/FormField';
import fieldStyles from '../../components/forms/FormField.module.css';
import { PublicLayout } from '../../components/layout/PublicLayout';
import styles from './TrackReportPage.module.css';

interface TrackErrors {
  trackingCode?: string;
  secretCredential?: string;
}

export function TrackReportPage() {
  const [trackingCode, setTrackingCode] = useState('');
  const [secretCredential, setSecretCredential] = useState('');
  const [showSecret, setShowSecret] = useState(false);

  const [errors, setErrors] = useState<TrackErrors>({});
  const [isChecking, setIsChecking] = useState(false);
  const [backendNotice, setBackendNotice] = useState(false);

  const validate = (): boolean => {
    const nextErrors: TrackErrors = {};
    if (!trackingCode.trim()) {
      nextErrors.trackingCode = 'Ingresa el código de denuncia asignado al enviar tu reporte.';
    }
    if (!secretCredential.trim()) {
      nextErrors.secretCredential = 'Ingresa tu credencial privada para verificar el acceso.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBackendNotice(false);

    if (!validate()) {
      return;
    }

    setIsChecking(true);
    window.setTimeout(() => {
      setIsChecking(false);
      setBackendNotice(true);
    }, 350);
  };

  return (
    <PublicLayout>
      <div className={styles.container}>
        <header className={styles.header}>
          <Badge variant="info">Acceso confidencial al seguimiento</Badge>
          <h1 className={styles.title}>Consultar estado y canal de seguimiento</h1>
          <p className={styles.lead}>
            Ingresa el código de denuncia y la credencial privada generados al registrar tu reporte.
            Por seguridad, la información del caso solo se muestra tras validar ambas credenciales en
            el servidor.
          </p>
        </header>

        <Card>
          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <FormField
              id="trackingCode"
              label="Código de denuncia"
              required
              helpText="Ejemplo de formato: DEN-2026-XXXXXX"
              error={errors.trackingCode}
            >
              <input
                id="trackingCode"
                type="text"
                className={`${fieldStyles.input} ${errors.trackingCode ? fieldStyles.inputError : ''}`.trim()}
                value={trackingCode}
                onChange={(e) => setTrackingCode(e.target.value.toUpperCase())}
                placeholder="DEN-2026-XXXXXX"
                autoComplete="off"
                aria-invalid={Boolean(errors.trackingCode)}
              />
            </FormField>

            <FormField
              id="secretCredential"
              label="Credencial privada"
              required
              helpText="Clave única entregada al finalizar el registro de tu denuncia."
              error={errors.secretCredential}
            >
              <div className={styles.passwordWrap}>
                <input
                  id="secretCredential"
                  type={showSecret ? 'text' : 'password'}
                  className={`${fieldStyles.input} ${styles.passwordInput} ${errors.secretCredential ? fieldStyles.inputError : ''}`.trim()}
                  value={secretCredential}
                  onChange={(e) => setSecretCredential(e.target.value)}
                  placeholder="Ingresa tu credencial privada"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.secretCredential)}
                />
                <button
                  type="button"
                  className={styles.toggleBtn}
                  onClick={() => setShowSecret((prev) => !prev)}
                  aria-label={showSecret ? 'Ocultar credencial' : 'Mostrar credencial'}
                >
                  {showSecret ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
            </FormField>

            <div className={styles.actions}>
              <Button type="submit" isLoading={isChecking}>
                <Search size={17} aria-hidden="true" />
                Consultar estado
              </Button>
            </div>
          </form>
        </Card>

        {backendNotice && (
          <Alert
            variant="info"
            title="Validación de credenciales pendiente de conexión con el backend"
          >
            Por políticas de seguridad, esta vista previa no muestra información de expedientes sin
            verificar primero el código y la credencial privada contra el servidor y la base de
            datos. Una vez conectado el backend, aquí se habilitará el estado actual del caso y el
            canal de comunicación anónimo.
          </Alert>
        )}

        <Card subtle>
          <h2 className={styles.infoTitle}>
            <MessageSquareLock size={18} aria-hidden="true" />
            ¿Qué podrás hacer tras validar tus credenciales?
          </h2>
          <ul className={styles.infoList}>
            <li>Visualizar el estado actual del caso y la fecha de última actualización.</li>
            <li>
              Acceder al canal de mensajería anónima para responder consultas del personal asignado o
              aportar información adicional.
            </li>
            <li>
              Consultar de forma segura sin exponer tu identidad ni datos de navegación.
            </li>
          </ul>
          <p style={{ margin: '0.85rem 0 0 0', fontSize: '0.88rem', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <KeyRound size={15} aria-hidden="true" />
            Si extraviaste tu código o credencial privada, acude al canal presencial institucional
            correspondiente.
          </p>
        </Card>
      </div>
    </PublicLayout>
  );
}
