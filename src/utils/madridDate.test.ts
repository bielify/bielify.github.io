import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addDaysToIso,
  daysBetweenIso,
  daysSince,
  diffDaysFromToday,
  formatIsoDayHeading,
  formatMadridTodayLong,
  formatShortDate,
  getMadridHour,
  isoDaysAgo,
  isoDaysAhead,
  mondayOfIso,
  todayMadridIso,
} from './madridDate';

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
