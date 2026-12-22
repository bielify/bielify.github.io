import { Lang } from '../types/bielify';

export const MADRID_TIME_ZONE = 'Europe/Madrid';

export interface MadridNowParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  iso: string;
  monthKey: string;
}

const madridPartsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: MADRID_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/**
 * Single source of truth for current date and time in Europe/Madrid.
 */
export function getMadridNowParts(now: Date = new Date()): MadridNowParts {
  const parts = madridPartsFormatter.formatToParts(now);
  const pick = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);

  const year = pick('year');
  const month = pick('month');
  const day = pick('day');
  // Some runtimes emit "24" for midnight even with h23
  const rawHour = pick('hour');
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = pick('minute');

  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');

  return {
    year,
    month,
    day,
    hour,
    minute,
    iso: `${year}-${mm}-${dd}`,
    monthKey: `${year}-${mm}`,
  };
}

export function todayMadridIso(now: Date = new Date()): string {
  return getMadridNowParts(now).iso;
}

export function getMadridHour(now: Date = new Date()): number {
  return getMadridNowParts(now).hour;
}

export function getMadridYear(now: Date = new Date()): number {
  return getMadridNowParts(now).year;
}

export function getMadridMonthKey(now: Date = new Date()): string {
  return getMadridNowParts(now).monthKey;
}

export function parseIsoParts(
  iso?: string
): { year: number; month: number; day: number } | null {
  if (!iso) return null;
  const clean = iso.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function isoToUtcEpochDay(iso?: string): number | null {
  const parsed = parseIsoParts(iso);
  if (!parsed) return null;
  return Math.floor(Date.UTC(parsed.year, parsed.month - 1, parsed.day) / 86400000);
}

/**
 * Pure calendar-day arithmetic on YYYY-MM-DD (no browser timezone or DST drift).
 */
export function addDaysToIso(iso: string, deltaDays: number): string {
  const parsed = parseIsoParts(iso);
  if (!parsed) return todayMadridIso();
  const dt = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day + deltaDays));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isoDaysAgo(daysAgo: number, now: Date = new Date()): string {
  return addDaysToIso(todayMadridIso(now), -daysAgo);
}

export function isoDaysAhead(daysAhead: number, now: Date = new Date()): string {
  return addDaysToIso(todayMadridIso(now), daysAhead);
}

/**
 * Signed difference in calendar days relative to today in Europe/Madrid:
 *   0  -> today
 *  +1  -> yesterday (1 day in the past)
 *  -1  -> tomorrow (1 day in the future)
 *  -2  -> 2 days in the future
 */
export function diffDaysFromToday(iso?: string, now: Date = new Date()): number | null {
  const targetDay = isoToUtcEpochDay(iso);
  if (targetDay === null) return null;
  const todayDay = isoToUtcEpochDay(todayMadridIso(now));
  if (todayDay === null) return null;
  return todayDay - targetDay;
}

/**
 * Elapsed days since an ISO date in Europe/Madrid (clamped at 0 for future dates).
 */
export function daysSince(iso?: string, now: Date = new Date()): number {
  const diff = diffDaysFromToday(iso, now);
  if (diff === null) return 0;
  return Math.max(0, diff);
}

/**
 * Whole calendar days between two YYYY-MM-DD strings (end - start, clamped at 0).
 */
export function daysBetweenIso(startIso?: string, endIso?: string): number {
  const startDay = isoToUtcEpochDay(startIso);
  const endDay = isoToUtcEpochDay(endIso);
  if (startDay === null || endDay === null) return 0;
  return Math.max(0, endDay - startDay);
}

/**
 * Short relative/calendar date label in Europe/Madrid:
 *   0 -> Hoy / Today
 *  +1 -> Ayer / Yesterday
 *  -1 -> Mañana / Tomorrow
 * other past or future dates -> "24 dic" / "24 Dec"
 */
export function formatShortDate(
  iso?: string,
  lang: Lang = 'es',
  now: Date = new Date()
): string {
  if (!iso) return '—';
  const diff = diffDaysFromToday(iso, now);
  if (diff === 0) return lang === 'en' ? 'Today' : 'Hoy';
  if (diff === 1) return lang === 'en' ? 'Yesterday' : 'Ayer';
  if (diff === -1) return lang === 'en' ? 'Tomorrow' : 'Mañana';
  const parsed = parseIsoParts(iso);
  if (!parsed) return iso;
  return new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).toLocaleDateString(
    lang === 'en' ? 'en-GB' : 'es-ES',
    {
      day: '2-digit',
      month: 'short',
      timeZone: 'UTC',
    }
  );
}

/**
 * Day group heading: "Hoy", "Ayer", "Mañana", or "Jueves, 24 de diciembre"
 * (includes year only if different from the current Europe/Madrid year).
 */
export function formatIsoDayHeading(
  iso: string,
  lang: Lang,
  now: Date = new Date()
): string {
  const clean = (iso || '').slice(0, 10);
  if (!clean) return lang === 'en' ? 'No date' : 'Sin fecha';
  const diff = diffDaysFromToday(clean, now);
  if (diff === 0) return lang === 'en' ? 'Today' : 'Hoy';
  if (diff === 1) return lang === 'en' ? 'Yesterday' : 'Ayer';
  if (diff === -1) return lang === 'en' ? 'Tomorrow' : 'Mañana';
  const parsed = parseIsoParts(clean);
  if (!parsed) return clean;
  const currentYear = getMadridYear(now);
  const texto = new Date(
    Date.UTC(parsed.year, parsed.month - 1, parsed.day)
  ).toLocaleDateString(lang === 'en' ? 'en-GB' : 'es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(parsed.year !== currentYear ? { year: 'numeric' as const } : {}),
    timeZone: 'UTC',
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * Long heading for today's date in Europe/Madrid (e.g. "Martes, 22 de diciembre").
 */
export function formatMadridTodayLong(lang: Lang, now: Date = new Date()): string {
  const { year, month, day } = getMadridNowParts(now);
  const str = new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(
    lang === 'en' ? 'en-GB' : 'es-ES',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'UTC',
    }
  );
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Format a YYYY-MM-DD date with Intl options safely in UTC (no timezone day shift).
 */
export function formatIsoCalendar(
  iso: string,
  lang: Lang,
  options: Intl.DateTimeFormatOptions
): string {
  const parsed = parseIsoParts(iso);
  if (!parsed) return iso;
  return new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).toLocaleDateString(
    lang === 'en' ? 'en-GB' : 'es-ES',
    {
      ...options,
      timeZone: 'UTC',
    }
  );
}

/**
 * Returns Monday (YYYY-MM-DD) of the ISO week containing `iso`.
 */
export function mondayOfIso(iso: string): string {
  const parsed = parseIsoParts(iso);
  if (!parsed) return todayMadridIso();
  const utcDay = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).getUTCDay();
  const offsetToMonday = (utcDay + 6) % 7;
  return addDaysToIso(iso, -offsetToMonday);
}
