import { useMemo, useState } from 'react';
import { FormField } from './FormField';
import fieldStyles from './FormField.module.css';
import styles from './DateTimeSelector.module.css';

type DateOption =
  | ''
  | 'hoy'
  | 'ayer'
  | 'esta-semana'
  | 'este-mes'
  | 'fecha-exacta'
  | 'texto-aproximado'
  | 'no-recuerdo';

type TimeOption = '' | 'manana' | 'tarde' | 'noche' | 'hora-exacta' | 'no-recuerdo';

interface DateTimeSelectorProps {
  value: string;
  onChange: (formattedValue: string) => void;
}

function getTodayIso(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

function formatDateLabel(
  dateOption: DateOption,
  exactDate: string,
  approxText: string,
): string {
  switch (dateOption) {
    case 'hoy':
      return `Hoy (${getTodayIso()})`;
    case 'ayer': {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      const offsetMs = d.getTimezoneOffset() * 60_000;
      return `Ayer (${new Date(d.getTime() - offsetMs).toISOString().slice(0, 10)})`;
    }
    case 'esta-semana':
      return 'En los últimos días (esta semana)';
    case 'este-mes':
      return 'Durante este mes';
    case 'fecha-exacta':
      return exactDate ? `Fecha: ${exactDate}` : '';
    case 'texto-aproximado':
      return approxText.trim();
    case 'no-recuerdo':
      return 'No recuerda la fecha exacta';
    default:
      return '';
  }
}

function formatTimeLabel(timeOption: TimeOption, exactTime: string): string {
  switch (timeOption) {
    case 'manana':
      return 'Mañana (06:00 - 12:00)';
    case 'tarde':
      return 'Tarde (12:00 - 18:00)';
    case 'noche':
      return 'Noche (18:00 - 00:00)';
    case 'hora-exacta':
      return exactTime ? `Hora: ${exactTime}` : '';
    case 'no-recuerdo':
      return 'Hora no precisada';
    default:
      return '';
  }
}

export function DateTimeSelector({ value, onChange }: DateTimeSelectorProps) {
  const [dateOption, setDateOption] = useState<DateOption>('');
  const [exactDate, setExactDate] = useState('');
  const [approxText, setApproxText] = useState('');
  const [timeOption, setTimeOption] = useState<TimeOption>('');
  const [exactTime, setExactTime] = useState('');

  const todayIso = useMemo(() => getTodayIso(), []);

  const syncCombined = (
    nextDateOpt: DateOption,
    nextExactDate: string,
    nextApproxText: string,
    nextTimeOpt: TimeOption,
    nextExactTime: string,
  ) => {
    const dLabel = formatDateLabel(nextDateOpt, nextExactDate, nextApproxText);
    const tLabel = formatTimeLabel(nextTimeOpt, nextExactTime);
    const combined = [dLabel, tLabel].filter(Boolean).join(' — ');
    onChange(combined);
  };

  return (
    <div className={styles.wrapper}>
      <FormField
        id="datePreset"
        label="¿Cuándo ocurrió?"
        helpText="Elige una opción rápida o abre el calendario si conoces el día exacto."
      >
        <select
          id="datePreset"
          className={fieldStyles.select}
          value={dateOption}
          onChange={(e) => {
            const next = e.target.value as DateOption;
            setDateOption(next);
            syncCombined(next, exactDate, approxText, timeOption, exactTime);
          }}
        >
          <option value="">Selecciona una referencia de fecha...</option>
          <option value="hoy">Hoy</option>
          <option value="ayer">Ayer</option>
          <option value="esta-semana">En los últimos días (esta semana)</option>
          <option value="este-mes">Durante este mes</option>
          <option value="fecha-exacta">Elegir fecha exacta en calendario...</option>
          <option value="texto-aproximado">Escribir referencia aproximada...</option>
          <option value="no-recuerdo">No recuerdo la fecha exacta</option>
        </select>

        {dateOption === 'fecha-exacta' && (
          <div className={styles.subControl}>
            <label htmlFor="exactDateInput" className="srOnly">
              Fecha exacta del incidente
            </label>
            <input
              id="exactDateInput"
              type="date"
              max={todayIso}
              className={fieldStyles.input}
              value={exactDate}
              onChange={(e) => {
                const nextDate = e.target.value;
                setExactDate(nextDate);
                syncCombined(dateOption, nextDate, approxText, timeOption, exactTime);
              }}
            />
          </div>
        )}

        {dateOption === 'texto-aproximado' && (
          <div className={styles.subControl}>
            <label htmlFor="approxDateText" className="srOnly">
              Referencia aproximada de fecha
            </label>
            <input
              id="approxDateText"
              type="text"
              className={fieldStyles.input}
              value={approxText}
              onChange={(e) => {
                const nextText = e.target.value;
                setApproxText(nextText);
                syncCombined(dateOption, exactDate, nextText, timeOption, exactTime);
              }}
              placeholder="Ej. A inicios del mes pasado"
            />
          </div>
        )}
      </FormField>

      <FormField
        id="timePreset"
        label="Franja u hora aproximada"
        helpText="Selecciona una franja horaria o una hora específica."
      >
        <select
          id="timePreset"
          className={fieldStyles.select}
          value={timeOption}
          onChange={(e) => {
            const next = e.target.value as TimeOption;
            setTimeOption(next);
            syncCombined(dateOption, exactDate, approxText, next, exactTime);
          }}
        >
          <option value="">Selecciona una hora o franja...</option>
          <option value="manana">En la mañana (06:00 - 12:00)</option>
          <option value="tarde">En la tarde (12:00 - 18:00)</option>
          <option value="noche">En la noche (18:00 - 00:00)</option>
          <option value="hora-exacta">Elegir hora exacta...</option>
          <option value="no-recuerdo">No recuerdo la hora</option>
        </select>

        {timeOption === 'hora-exacta' && (
          <div className={styles.subControl}>
            <label htmlFor="exactTimeInput" className="srOnly">
              Hora exacta del incidente
            </label>
            <input
              id="exactTimeInput"
              type="time"
              className={fieldStyles.input}
              value={exactTime}
              onChange={(e) => {
                const nextTime = e.target.value;
                setExactTime(nextTime);
                syncCombined(dateOption, exactDate, approxText, timeOption, nextTime);
              }}
            />
          </div>
        )}
      </FormField>

      {value && (
        <div className={styles.preview} aria-live="polite">
          <strong>Referencia seleccionada:</strong> {value}
        </div>
      )}
    </div>
  );
}
