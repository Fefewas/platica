/** Fechas de calendario locales como texto "AAAA-MM-DD" (sin hora ni zona horaria). */
export type ISODate = string;

export const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const WEEKDAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

const pad = (value: number) => String(value).padStart(2, '0');

export function toISODate(date: Date): ISODate {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromISODate(value: ISODate): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(value: ISODate, days: number): ISODate {
  const date = fromISODate(value);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function daysInMonth(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

/** Mes de calendario: year y month (0 = enero), como en Date. */
export type Month = { year: number; month: number };

export function monthOf(date: Date): Month {
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function shiftMonth({ year, month }: Month, delta: number): Month {
  const date = new Date(year, month + delta, 1);
  return monthOf(date);
}

export function isSameMonth(a: Month, b: Month): boolean {
  return a.year === b.year && a.month === b.month;
}

/** Rango [desde, hasta) del mes, para consultas por fecha. */
export function monthRange({ year, month }: Month): { from: ISODate; to: ISODate } {
  return { from: toISODate(new Date(year, month, 1)), to: toISODate(new Date(year, month + 1, 1)) };
}

export function formatMonth({ year, month }: Month): string {
  return `${MONTH_NAMES[month]} ${year}`;
}

/** "Hoy", "Ayer" o "Lunes 28 de noviembre". */
export function formatDayLabel(value: ISODate, today: ISODate = toISODate(new Date())): string {
  if (value === today) return 'Hoy';
  if (value === addDays(today, -1)) return 'Ayer';
  const date = fromISODate(value);
  return `${WEEKDAY_NAMES[date.getDay()]} ${date.getDate()} de ${MONTH_NAMES[date.getMonth()].toLowerCase()}`;
}
