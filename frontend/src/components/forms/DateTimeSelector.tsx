import { useMemo, useState } from 'react';
import { FormField } from './FormField';
import fieldStyles from './FormField.module.css';
import styles from './DateTimeSelector.module.css';

interface DateTimeSelectorProps {
  value: string;
  onChange: (formattedValue: string) => void;
}

const MONTHS = [
  { value: '01', label: 'Enero' },
  { value: '02', label: 'Febrero' },
  { value: '03', label: 'Marzo' },
  { value: '04', label: 'Abril' },
  { value: '05', label: 'Mayo' },
  { value: '06', label: 'Junio' },
  { value: '07', label: 'Julio' },
  { value: '08', label: 'Agosto' },
  { value: '09', label: 'Septiembre' },
  { value: '10', label: 'Octubre' },
  { value: '11', label: 'Noviembre' },
  { value: '12', label: 'Diciembre' },
];

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = ['00', '15', '30', '45'];

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function DateTimeSelector({ value, onChange }: DateTimeSelectorProps) {
  const currentYear = new Date().getFullYear();
  const years = useMemo(
    () => Array.from({ length: 6 }, (_, i) => String(currentYear - i)),
    [currentYear],
  );

  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [hour, setHour] = useState('');
  const [minute, setMinute] = useState('');

  const maxDays = useMemo(() => {
    const y = year ? Number(year) : currentYear;
    const m = month ? Number(month) : 1;
    return month ? daysInMonth(y, m) : 31;
  }, [year, month, currentYear]);

  const days = useMemo(
    () => Array.from({ length: maxDays }, (_, i) => String(i + 1).padStart(2, '0')),
    [maxDays],
  );

  const syncValue = (
    nextDay: string,
    nextMonth: string,
    nextYear: string,
    nextHour: string,
    nextMinute: string,
  ) => {
    const datePart =
      nextYear && nextMonth && nextDay ? `${nextYear}-${nextMonth}-${nextDay}` : '';
    const timePart = nextHour && nextMinute ? `${nextHour}:${nextMinute}` : '';
    const combined = [datePart, timePart].filter(Boolean).join(' ');
    onChange(combined);
  };

  return (
    <div className={styles.wrapper}>
      <FormField
        id="exactDay"
        label="Fecha exacta del incidente"
        helpText="Selecciona día, mes y año en los menús desplegables."
      >
        <div className={styles.selectGroup}>
          <select
            id="exactDay"
            aria-label="Día"
            className={fieldStyles.select}
            value={day}
            onChange={(e) => {
              const nextDay = e.target.value;
              setDay(nextDay);
              syncValue(nextDay, month, year, hour, minute);
            }}
          >
            <option value="">Día</option>
            {days.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            id="exactMonth"
            aria-label="Mes"
            className={fieldStyles.select}
            value={month}
            onChange={(e) => {
              const nextMonth = e.target.value;
              const nextMax =
                nextMonth
                  ? daysInMonth(year ? Number(year) : currentYear, Number(nextMonth))
                  : 31;
              const clampedDay = day && Number(day) > nextMax ? String(nextMax).padStart(2, '0') : day;
              setMonth(nextMonth);
              setDay(clampedDay);
              syncValue(clampedDay, nextMonth, year, hour, minute);
            }}
          >
            <option value="">Mes</option>
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            id="exactYear"
            aria-label="Año"
            className={fieldStyles.select}
            value={year}
            onChange={(e) => {
              const nextYear = e.target.value;
              const nextMax =
                month && nextYear ? daysInMonth(Number(nextYear), Number(month)) : maxDays;
              const clampedDay = day && Number(day) > nextMax ? String(nextMax).padStart(2, '0') : day;
              setYear(nextYear);
              setDay(clampedDay);
              syncValue(clampedDay, month, nextYear, hour, minute);
            }}
          >
            <option value="">Año</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </FormField>

      <FormField
        id="exactHour"
        label="Hora exacta"
        helpText="Selecciona hora y minutos (formato 24 h)."
      >
        <div className={styles.timeGroup}>
          <select
            id="exactHour"
            aria-label="Hora"
            className={fieldStyles.select}
            value={hour}
            onChange={(e) => {
              const nextHour = e.target.value;
              const nextMinute = minute || (nextHour ? '00' : '');
              setHour(nextHour);
              setMinute(nextMinute);
              syncValue(day, month, year, nextHour, nextMinute);
            }}
          >
            <option value="">Hora</option>
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {h} h
              </option>
            ))}
          </select>

          <select
            id="exactMinute"
            aria-label="Minutos"
            className={fieldStyles.select}
            value={minute}
            onChange={(e) => {
              const nextMinute = e.target.value;
              setMinute(nextMinute);
              syncValue(day, month, year, hour, nextMinute);
            }}
          >
            <option value="">Min</option>
            {MINUTES.map((m) => (
              <option key={m} value={m}>
                :{m}
              </option>
            ))}
          </select>
        </div>
      </FormField>

      {value && (
        <div className={styles.preview} aria-live="polite">
          <strong>Registro de fecha y hora:</strong> {value}
        </div>
      )}
    </div>
  );
}
