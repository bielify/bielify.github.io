import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addDaysToIso,
  daysBetweenIso,
  daysSince,
  defaultDeliveryDateIso,
  diffDaysFromToday,
  formatIsoDayHeading,
  formatMadridTodayLong,
  formatShortDate,
  getMadridHour,
  getSpanishHoliday,
  getSpanishNationalHolidayMap,
  getSpanishNationalHolidays,
  isSpanishNonWorkingDay,
  isoDaysAgo,
  isoDaysAhead,
  mondayOfIso,
  nextSpanishWorkingDay,
  todayMadridIso,
} from './madridDate';
import { agruparPorDia, contarGruposDia } from './dateGroups';

test('todayMadridIso uses Europe/Madrid rather than UTC across midnight rollover', () => {
  // 2026-12-22 23:30 UTC is 2026-12-23 00:30 in Europe/Madrid (CET, UTC+1)
  const winterRollover = new Date('2026-12-22T23:30:00Z');
  assert.equal(todayMadridIso(winterRollover), '2026-12-23');
  assert.equal(getMadridHour(winterRollover), 0);

  // 2026-07-15 22:30 UTC is 2026-07-16 00:30 in Europe/Madrid (CEST, UTC+2)
  const summerRollover = new Date('2026-07-15T22:30:00Z');
  assert.equal(todayMadridIso(summerRollover), '2026-07-16');
  assert.equal(getMadridHour(summerRollover), 0);
});

test('formatShortDate never labels future dates like +2 days as Hoy/Today', () => {
  const now = new Date('2026-12-22T12:00:00Z'); // 13:00 Europe/Madrid
  assert.equal(todayMadridIso(now), '2026-12-22');

  assert.equal(formatShortDate('2026-12-22', 'es', now), 'Hoy');
  assert.equal(formatShortDate('2026-12-22', 'en', now), 'Today');

  assert.equal(formatShortDate('2026-12-21', 'es', now), 'Ayer');
  assert.equal(formatShortDate('2026-12-21', 'en', now), 'Yesterday');

  assert.equal(formatShortDate('2026-12-23', 'es', now), 'Mañana');
  assert.equal(formatShortDate('2026-12-23', 'en', now), 'Tomorrow');

  // 24 Dec must show as 24 dic / 24 Dec — NOT Hoy!
  const esDec24 = formatShortDate('2026-12-24', 'es', now);
  const enDec24 = formatShortDate('2026-12-24', 'en', now);
  assert.notEqual(esDec24, 'Hoy');
  assert.notEqual(enDec24, 'Today');
  assert.match(esDec24, /24/);
  assert.match(enDec24, /24/);
});

test('diffDaysFromToday is signed while daysSince stays non-negative for delay checks', () => {
  const now = new Date('2026-12-22T12:00:00Z');
  assert.equal(diffDaysFromToday('2026-12-24', now), -2);
  assert.equal(diffDaysFromToday('2026-12-23', now), -1);
  assert.equal(diffDaysFromToday('2026-12-22', now), 0);
  assert.equal(diffDaysFromToday('2026-12-15', now), 7);

  assert.equal(daysSince('2026-12-24', now), 0);
  assert.equal(daysSince('2026-12-22', now), 0);
  assert.equal(daysSince('2026-12-15', now), 7);
});

test('formatIsoDayHeading handles future dates without labeling them Hoy', () => {
  const now = new Date('2026-12-22T12:00:00Z');
  assert.equal(formatIsoDayHeading('2026-12-22', 'es', now), 'Hoy');
  assert.equal(formatIsoDayHeading('2026-12-23', 'es', now), 'Mañana');
  const heading24 = formatIsoDayHeading('2026-12-24', 'es', now);
  assert.notEqual(heading24, 'Hoy');
  assert.match(heading24, /24/);
});

test('isoDaysAgo, isoDaysAhead, addDaysToIso, daysBetweenIso, mondayOfIso, and formatMadridTodayLong stay consistent', () => {
  const now = new Date('2026-12-22T12:00:00Z');
  assert.equal(isoDaysAgo(7, now), '2026-12-15');
  assert.equal(isoDaysAhead(2, now), '2026-12-24');
  assert.equal(addDaysToIso('2026-12-31', 1), '2027-01-01');
  assert.equal(daysBetweenIso('2026-12-15', '2026-12-22'), 7);
  // 2026-12-22 is Tuesday -> Monday is 2026-12-21
  assert.equal(mondayOfIso('2026-12-22'), '2026-12-21');
  assert.match(formatMadridTodayLong('es', now), /22/);
  assert.match(formatMadridTodayLong('en', now), /22/);
});

test('defaultDeliveryDateIso skips Saturday, Sunday, and Spanish national holidays', () => {
  // Verify Good Friday (Viernes Santo) across years
  assert.equal(getSpanishNationalHolidays(2025).has('2025-04-18'), true);
  assert.equal(getSpanishNationalHolidays(2026).has('2026-04-03'), true);
  assert.equal(getSpanishNationalHolidays(2027).has('2027-03-26'), true);

  // Tue 2026-12-22 + 3 days = Fri 2026-12-25 (Navidad) -> Sat 26 -> Sun 27 -> Mon 2026-12-28
  assert.equal(isSpanishNonWorkingDay('2026-12-25'), true);
  assert.equal(isSpanishNonWorkingDay('2026-12-26'), true);
  assert.equal(isSpanishNonWorkingDay('2026-12-27'), true);
  assert.equal(isSpanishNonWorkingDay('2026-12-28'), false);
  assert.equal(defaultDeliveryDateIso(3, new Date('2026-12-22T12:00:00Z')), '2026-12-28');

  // Wed 2026-04-01 + 2 days = Fri 2026-04-03 (Viernes Santo) -> Sat 4 -> Sun 5 -> Mon 2026-04-06
  assert.equal(defaultDeliveryDateIso(2, new Date('2026-04-01T12:00:00Z')), '2026-04-06');

  // Mon 2026-05-04 + 3 days = Thu 2026-05-07 (normal working day)
  assert.equal(defaultDeliveryDateIso(3, new Date('2026-05-04T12:00:00Z')), '2026-05-07');

  // Sat 2026-12-05 -> Sun 6 (Constitución) -> Mon 7 (working day)
  assert.equal(nextSpanishWorkingDay('2026-12-05'), '2026-12-07');
  // Tue 2026-12-08 (Inmaculada) -> Wed 2026-12-09
  assert.equal(nextSpanishWorkingDay('2026-12-08'), '2026-12-09');
});

test('getSpanishNationalHolidayMap returns cached bilingual metadata for all 10 national holidays', () => {
  const map2026 = getSpanishNationalHolidayMap(2026);
  const map2027 = getSpanishNationalHolidayMap(2027);

  assert.equal(map2026.size, 10);
  assert.equal(map2027.size, 10);
  // Cached per year so repeated Year-view lookups avoid reallocating
  assert.strictEqual(getSpanishNationalHolidayMap(2026), map2026);
  assert.strictEqual(getSpanishNationalHolidayMap(2027), map2027);

  // Movable holiday: Good Friday (Easter - 2d)
  assert.deepEqual(map2026.get('2026-04-03'), {
    iso: '2026-04-03',
    es: 'Viernes Santo',
    en: 'Good Friday',
  });
  assert.deepEqual(map2027.get('2027-03-26'), {
    iso: '2027-03-26',
    es: 'Viernes Santo',
    en: 'Good Friday',
  });

  // Fixed national holidays with ES & EN labels
  assert.deepEqual(map2026.get('2026-01-01'), {
    iso: '2026-01-01',
    es: 'Año Nuevo',
    en: "New Year's Day",
  });
  assert.deepEqual(map2026.get('2026-01-06'), {
    iso: '2026-01-06',
    es: 'Día de Reyes',
    en: 'Epiphany',
  });
  assert.deepEqual(map2026.get('2026-05-01'), {
    iso: '2026-05-01',
    es: 'Día del Trabajo',
    en: 'Labour Day',
  });
  assert.deepEqual(map2026.get('2026-08-15'), {
    iso: '2026-08-15',
    es: 'Asunción de la Virgen',
    en: 'Assumption Day',
  });
  assert.deepEqual(map2026.get('2026-10-12'), {
    iso: '2026-10-12',
    es: 'Fiesta Nacional de España',
    en: 'National Day of Spain',
  });
  assert.deepEqual(map2026.get('2026-11-01'), {
    iso: '2026-11-01',
    es: 'Todos los Santos',
    en: "All Saints' Day",
  });
  assert.deepEqual(map2026.get('2026-12-06'), {
    iso: '2026-12-06',
    es: 'Día de la Constitución',
    en: 'Constitution Day',
  });
  assert.deepEqual(map2026.get('2026-12-08'), {
    iso: '2026-12-08',
    es: 'Inmaculada Concepción',
    en: 'Immaculate Conception',
  });
  assert.deepEqual(map2026.get('2026-12-25'), {
    iso: '2026-12-25',
    es: 'Navidad',
    en: 'Christmas Day',
  });

  // Backward-compatible Set matches the map keys exactly
  assert.deepEqual(
    [...getSpanishNationalHolidays(2026)],
    [...map2026.keys()]
  );
});

test('getSpanishHoliday resolves cross-year ISOs and returns null for non-holidays or invalid input', () => {
  assert.deepEqual(getSpanishHoliday('2026-12-25'), {
    iso: '2026-12-25',
    es: 'Navidad',
    en: 'Christmas Day',
  });
  assert.deepEqual(getSpanishHoliday('2027-01-01'), {
    iso: '2027-01-01',
    es: 'Año Nuevo',
    en: "New Year's Day",
  });
  assert.equal(getSpanishHoliday('2026-12-24'), null);
  assert.equal(getSpanishHoliday('2027-01-02'), null);
  assert.equal(getSpanishHoliday(''), null);
  assert.equal(getSpanishHoliday('not-a-date'), null);
  assert.equal(getSpanishHoliday('2026-13-01'), null);
});

test('contarGruposDia counts all parts of a vehicle group (e.g. 6612 HVB with 2 parts across different dates)', () => {
  const groups = [
    {
      matricula: '6612 HVB',
      orders: [
        { id: '1', fecha: '2026-12-19', pieza: 'Paragolpes delantero' },
        { id: '2', fecha: '2026-12-23', pieza: 'Aleta delantera izquierda' },
      ],
    },
  ];
  const byDay = agruparPorDia(groups, (g) =>
    g.orders.reduce((max, o) => (o.fecha > max ? o.fecha : max), '')
  );
  assert.equal(byDay.length, 1);
  assert.equal(byDay[0].dia, '2026-12-23');
  const counts = contarGruposDia(byDay[0].items);
  assert.deepEqual(counts, { coches: 1, piezas: 2 });
});

