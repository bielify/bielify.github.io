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

/**
 * Gregorian Easter Sunday (YYYY-MM-DD) via the Meeus/Jones/Butcher algorithm.
 * Used to compute Viernes Santo (Good Friday), a fixed national holiday across all of Spain.
 */
function easterSundayIso(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export interface SpanishHoliday {
  iso: string;
  es: string;
  en: string;
}

const spanishHolidayCache = new Map<number, Map<string, SpanishHoliday>>();

/**
 * Returns a cached map of Spain's 10 official national public holidays
 * (festivos nacionales comunes en toda España) for `year`, keyed by YYYY-MM-DD.
 */
export function getSpanishNationalHolidayMap(year: number): Map<string, SpanishHoliday> {
  const cached = spanishHolidayCache.get(year);
  if (cached) return cached;

  const y = String(year);
  const goodFriday = addDaysToIso(easterSundayIso(year), -2);
  const entries: SpanishHoliday[] = [
    { iso: `${y}-01-01`, es: 'Año Nuevo', en: "New Year's Day" },
    { iso: `${y}-01-06`, es: 'Día de Reyes', en: 'Epiphany' },
    { iso: goodFriday, es: 'Viernes Santo', en: 'Good Friday' },
    { iso: `${y}-05-01`, es: 'Día del Trabajo', en: 'Labour Day' },
    { iso: `${y}-08-15`, es: 'Asunción de la Virgen', en: 'Assumption Day' },
    { iso: `${y}-10-12`, es: 'Fiesta Nacional de España', en: 'National Day of Spain' },
    { iso: `${y}-11-01`, es: 'Todos los Santos', en: "All Saints' Day" },
    { iso: `${y}-12-06`, es: 'Día de la Constitución', en: 'Constitution Day' },
    { iso: `${y}-12-08`, es: 'Inmaculada Concepción', en: 'Immaculate Conception' },
    { iso: `${y}-12-25`, es: 'Navidad', en: 'Christmas Day' },
  ];

  const map = new Map<string, SpanishHoliday>(entries.map((h) => [h.iso, h]));
  spanishHolidayCache.set(year, map);
  return map;
}

/**
 * Returns bilingual metadata if `iso` (YYYY-MM-DD) is one of Spain's 10 national
 * public holidays, or `null` otherwise. Resolves the year from `iso` directly so
 * multi-year calendar grids (e.g. Dec 2026 + Jan 2027) always match accurately.
 */
export function getSpanishHoliday(iso: string): SpanishHoliday | null {
  const parsed = parseIsoParts(iso);
  if (!parsed) return null;
  const normalized = `${parsed.year}-${String(parsed.month).padStart(2, '0')}-${String(parsed.day).padStart(2, '0')}`;
  return getSpanishNationalHolidayMap(parsed.year).get(normalized) ?? null;
}

/**
 * Returns all official Spanish national holidays (festivos nacionales comunes en toda España)
 * for a given year as YYYY-MM-DD strings.
 */
export function getSpanishNationalHolidays(year: number): Set<string> {
  return new Set(getSpanishNationalHolidayMap(year).keys());
}

/**
 * True if `iso` (YYYY-MM-DD) falls on a Saturday, Sunday, or Spanish national holiday.
 */
export function isSpanishNonWorkingDay(iso: string): boolean {
  const parsed = parseIsoParts(iso);
  if (!parsed) return false;
  const dayOfWeek = new Date(Date.UTC(parsed.year, parsed.month - 1, parsed.day)).getUTCDay();
  if (dayOfWeek === 0 || dayOfWeek === 6) return true;
  return getSpanishNationalHolidayMap(parsed.year).has(
    `${parsed.year}-${String(parsed.month).padStart(2, '0')}-${String(parsed.day).padStart(2, '0')}`
  );
}

/**
 * Returns `iso` if it is a Spanish working day; otherwise advances to the next non-weekend,
 * non-holiday working day.
 */
export function nextSpanishWorkingDay(iso: string): string {
  let cursor = iso.slice(0, 10);
  for (let guard = 0; guard < 14; guard++) {
    if (!isSpanishNonWorkingDay(cursor)) return cursor;
    cursor = addDaysToIso(cursor, 1);
  }
  return cursor;
}

/**
 * Default delivery date `daysAhead` calendar days from today in Europe/Madrid,
 * shifted forward if it lands on a Saturday, Sunday, or Spanish national holiday.
 */
export function defaultDeliveryDateIso(
  daysAhead = 3,
  now: Date = new Date()
): string {
  return nextSpanishWorkingDay(isoDaysAhead(daysAhead, now));
}
