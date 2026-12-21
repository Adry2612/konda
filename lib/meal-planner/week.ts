/**
 * Cálculo de la semana del plan. Todas las fechas viajan como `YYYY-MM-DD` y
 * la aritmética se hace en UTC para no depender de la zona del servidor.
 */

export const APP_TIME_ZONE = "Europe/Madrid";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const appDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function toUtcDate(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) {
    return false;
  }

  const date = toUtcDate(value);

  return !Number.isNaN(date.getTime()) && toIsoDate(date) === value;
}

export function addDays(iso: string, days: number): string {
  const date = toUtcDate(iso);
  date.setUTCDate(date.getUTCDate() + days);

  return toIsoDate(date);
}

/** Lunes de la semana que contiene la fecha. */
export function mondayOf(iso: string): string {
  const weekday = toUtcDate(iso).getUTCDay();
  const offset = (weekday + 6) % 7;

  return addDays(iso, -offset);
}

/** Los siete días de lunes a domingo a partir del lunes indicado. */
export function weekDays(mondayIso: string): string[] {
  return Array.from({ length: 7 }, (_, index) => addDays(mondayIso, index));
}

export function shiftWeek(mondayIso: string, weeks: number): string {
  return addDays(mondayIso, weeks * 7);
}

/** Fecha de hoy en la zona de la aplicación. */
export function todayInAppZone(now: Date = new Date()): string {
  const parts = appDateFormatter.formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${value("year")}-${value("month")}-${value("day")}`;
}

/**
 * Resuelve `?week=` a un lunes. Un valor ausente o inválido cae en la semana
 * que contiene hoy.
 */
export function parseWeekParam(
  value: string | string[] | undefined,
  now: Date = new Date(),
): string {
  const raw = Array.isArray(value) ? value[0] : value;

  if (!raw || !isValidIsoDate(raw)) {
    return mondayOf(todayInAppZone(now));
  }

  return mondayOf(raw);
}

export function isToday(iso: string, today: string): boolean {
  return iso === today;
}

function localeTag(locale: string): string {
  return locale.startsWith("en") ? "en-GB" : "es-ES";
}

/** Etiqueta del día para la rejilla, sin depender de la zona del servidor. */
export function formatDayLabel(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(localeTag(locale), {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(toUtcDate(iso));
}

export function formatWeekStart(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(localeTag(locale), {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(toUtcDate(iso));
}
