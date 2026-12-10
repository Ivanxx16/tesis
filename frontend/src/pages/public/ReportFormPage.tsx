import { FileUp, Paperclip, Send } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Alert } from '../../components/common/Alert';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { FormField } from '../../components/forms/FormField';
import fieldStyles from '../../components/forms/FormField.module.css';
import { PublicLayout } from '../../components/layout/PublicLayout';
import styles from './ReportFormPage.module.css';

const DEMO_CATEGORIES = [
  { value: 'acoso-escolar', label: 'Acoso escolar o intimidación (categoría de demostración)' },
  { value: 'ciberacoso', label: 'Ciberacoso o violencia digital (categoría de demostración)' },
  { value: 'abuso-verbal', label: 'Maltrato verbal o psicológico (categoría de demostración)' },
  { value: 'abuso-fisico', label: 'Agresión física (categoría de demostración)' },
  { value: 'acoso-sexual', label: 'Acoso o violencia sexual (categoría de demostración)' },
  { value: 'otro', label: 'Otra situación que afecta la integridad (categoría de demostración)' },
];

const FREQUENCY_OPTIONS = [
  { value: 'unica', label: 'Ocurrió una sola vez' },
  { value: 'ocasional', label: 'Ocurrió en algunas ocasiones' },
  { value: 'recurrente', label: 'Ocurre de forma frecuente o continua' },
  { value: 'no-seguro', label: 'No estoy seguro / Prefiero no precisar' },
];

interface FormErrors {
  category?: string;
  description?: string;
  acceptedTerms?: string;
}

export function ReportFormPage() {
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [approximateDate, setApproximateDate] = useState('');
  const [location, setLocation] = useState('');
  const [frequency, setFrequency] = useState('');
  const [involvedRole, setInvolvedRole] = useState('');
  const [involvedDetails, setInvolvedDetails] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [demoSubmitted, setDemoSubmitted] = useState(false);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files ? Array.from(event.target.files) : [];
    if (selected.length > 0) {
      setFiles((prev) => [...prev, ...selected].slice(0, 5));
    }
    event.target.value = '';
  };

  const removeFile = (indexToRemove: number) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const validate = (): boolean => {
    const nextErrors: FormErrors = {};

    if (!category) {
      nextErrors.category = 'Selecciona una categoría para orientar la atención del caso.';
    }
    if (description.trim().length < 20) {
      nextErrors.description =
        'Describe lo ocurrido con al menos 20 caracteres para que el equipo pueda comprender la situación.';
    }
    if (!acceptedTerms) {
      nextErrors.acceptedTerms =
        'Debes confirmar que comprendes cómo se utilizará la información antes de enviar.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setDemoSubmitted(false);

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    window.setTimeout(() => {
      setIsSubmitting(false);
      setDemoSubmitted(true);
    }, 450);
  };

  return (
    <PublicLayout>
      <div className={styles.pageHeader}>
        <Badge variant="info">Formulario anónimo — Vista previa de interfaz</Badge>
        <h1 className={styles.title} style={{ marginTop: '0.65rem' }}>
          Registrar denuncia confidencial
        </h1>
        <p className={styles.lead}>
          No necesitas ingresar tu nombre ni crear una cuenta. Completa la información que conozcas;
          los campos opcionales pueden quedar en blanco si no dispones del dato exacto.
        </p>
      </div>

      {demoSubmitted && (
        <div style={{ marginBottom: '1.5rem' }}>
          <Alert variant="success" title="Vista previa de envío validada (datos ficticios de demostración)">
            El formulario pasó las validaciones de interfaz. En la siguiente fase, al conectar con la
            API REST, aquí se generará tu código único de denuncia y tu credencial privada real.
          </Alert>
        </div>
      )}

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>1. Categoría del reporte</legend>
          <div className={styles.sectionBody}>
            <FormField
              id="category"
              label="Tipo de situación"
              required
              helpText="Catálogo preliminar de demostración (sujeto a validación institucional)."
              error={errors.category}
            >
              <select
                id="category"
                className={`${fieldStyles.select} ${errors.category ? fieldStyles.inputError : ''}`.trim()}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-invalid={Boolean(errors.category)}
              >
                <option value="">Selecciona una categoría...</option>
                {DEMO_CATEGORIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        </fieldset>

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>2. Descripción de los hechos</legend>
          <div className={styles.sectionBody}>
            <FormField
              id="description"
              label="Relato de lo sucedido"
              required
              helpText="Describe qué ocurrió, cómo sucedió y cualquier contexto relevante. Evita incluir tus propios datos personales si deseas mantener el anonimato."
              error={errors.description}
            >
              <textarea
                id="description"
                className={`${fieldStyles.textarea} ${errors.description ? fieldStyles.inputError : ''}`.trim()}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe los hechos de forma clara y respetuosa..."
                aria-invalid={Boolean(errors.description)}
              />
            </FormField>
          </div>
        </fieldset>

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>3. Tiempo, lugar y frecuencia</legend>
          <div className={styles.sectionBody}>
            <div className={styles.rowTwo}>
              <FormField
                id="approximateDate"
                label="Fecha aproximada"
                helpText="Si no recuerdas el día exacto, indica mes o referencia aproximada."
              >
                <input
                  id="approximateDate"
                  type="text"
                  className={fieldStyles.input}
                  value={approximateDate}
                  onChange={(e) => setApproximateDate(e.target.value)}
                  placeholder="Ej. Primera semana de noviembre"
                />
              </FormField>

              <FormField
                id="frequency"
                label="Frecuencia"
                helpText="Indica si fue un hecho aislado o reiterado."
              >
                <select
                  id="frequency"
                  className={fieldStyles.select}
                  value={frequency}
                  onChange={(e) => setFrequency(e.target.value)}
                >
                  <option value="">Selecciona una opción...</option>
                  {FREQUENCY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField
              id="location"
              label="Lugar donde ocurrió"
              helpText="Espacio físico o entorno digital (ej. patio, aula, pasillo, red social)."
            >
              <input
                id="location"
                type="text"
                className={fieldStyles.input}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Ej. Bloque B, segundo piso o plataforma de mensajería"
              />
            </FormField>
          </div>
        </fieldset>

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>4. Personas involucradas (sin datos innecesarios)</legend>
          <div className={styles.sectionBody}>
            <FormField
              id="involvedRole"
              label="Relación institucional aproximada de la persona señalada"
              helpText="No solicitamos cédulas, teléfonos ni domicilios."
            >
              <select
                id="involvedRole"
                className={fieldStyles.select}
                value={involvedRole}
                onChange={(e) => setInvolvedRole(e.target.value)}
              >
                <option value="">Prefiero no precisar / No aplica</option>
                <option value="estudiante">Estudiante</option>
                <option value="docente">Docente</option>
                <option value="personal-administrativo">Personal administrativo o de servicio</option>
                <option value="externo">Persona externa a la institución</option>
              </select>
            </FormField>

            <FormField
              id="involvedDetails"
              label="Referencia o identificación mínima (opcional)"
              helpText="Solo si es necesario para ubicar el caso (ej. nombre conocido, curso o área). Esta información se usa únicamente para canalizar la atención y evitar conflictos de interés."
            >
              <input
                id="involvedDetails"
                type="text"
                className={fieldStyles.input}
                value={involvedDetails}
                onChange={(e) => setInvolvedDetails(e.target.value)}
                placeholder="Ej. Área o curso aproximado"
              />
            </FormField>
          </div>
        </fieldset>

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>5. Evidencias opcionales</legend>
          <div className={styles.sectionBody}>
            <div className={styles.fileDrop}>
              <label htmlFor="evidenceFiles" style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileUp size={18} aria-hidden="true" />
                Adjuntar archivos de respaldo (opcional, máx. 5 archivos)
              </label>
              <input
                id="evidenceFiles"
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                onChange={handleFileChange}
              />
              <p className={fieldStyles.help}>
                Formatos sugeridos: PDF, JPG, PNG o WEBP. Los archivos se resguardarán en un
                almacenamiento privado accesible únicamente para personal autorizado del caso.
              </p>

              {files.length > 0 && (
                <ul className={styles.fileList} aria-label="Archivos seleccionados">
                  {files.map((file, idx) => (
                    <li key={`${file.name}-${idx}`} className={styles.fileItem}>
                      <span className={styles.fileName}>
                        <Paperclip size={15} aria-hidden="true" />
                        {file.name} ({Math.max(1, Math.round(file.size / 1024))} KB)
                      </span>
                      <button
                        type="button"
                        className={styles.removeFileBtn}
                        onClick={() => removeFile(idx)}
                      >
                        Quitar
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </fieldset>

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>6. Uso de la información y confirmación</legend>
          <div className={styles.sectionBody}>
            <div className={styles.usageBox}>
              <strong>¿Cómo se utilizará esta información?</strong>
              <ul>
                <li>
                  Tu reporte será revisado únicamente por personal institucional autorizado y sin
                  conflicto de interés en el caso.
                </li>
                <li>
                  No se recopila tu dirección IP ni identidad personal en el expediente.
                </li>
                <li>
                  Este registro activa la gestión y trazabilidad interna, pero no constituye un
                  fallo de culpabilidad ni reemplaza los protocolos oficiales.
                </li>
              </ul>
            </div>

            <div>
              <label className={styles.checkboxRow}>
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                />
                <span>
                  Comprendo cómo se utilizará la información y deseo registrar este reporte de forma
                  confidencial.
                </span>
              </label>
              {errors.acceptedTerms && (
                <p className={fieldStyles.error} role="alert" style={{ marginTop: '0.4rem' }}>
                  {errors.acceptedTerms}
                </p>
              )}
            </div>

            <div className={styles.submitRow}>
              <Button type="submit" size="lg" isLoading={isSubmitting}>
                <Send size={17} aria-hidden="true" />
                Enviar denuncia (Vista previa)
              </Button>
            </div>
          </div>
        </fieldset>
      </form>
    </PublicLayout>
  );
}
