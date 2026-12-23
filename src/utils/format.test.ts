import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatClientWithoutDuplicateInsurer,
  formatCount,
  formatEur,
  formatNumber,
  formatPanelCount,
  formatPct,
  pluralize,
} from './format';

test('pluralize and formatCount handle required Spanish and English singular/plural forms', () => {
  assert.equal(formatCount(1, 'inspeccion', 'es'), '1 inspección');
  assert.equal(formatCount(2, 'inspeccion', 'es'), '2 inspecciones');
  assert.equal(formatCount(0, 'inspeccion', 'es'), '0 inspecciones');
  assert.equal(formatCount(1, 'inspeccion', 'en'), '1 inspection');
  assert.equal(formatCount(2, 'inspeccion', 'en'), '2 inspections');

  assert.equal(formatCount(1, 'vehiculo', 'es'), '1 vehículo');
  assert.equal(formatCount(7, 'vehiculo', 'es'), '7 vehículos');
  assert.equal(formatCount(1, 'vehiculo', 'en'), '1 vehicle');
  assert.equal(formatCount(7, 'vehiculo', 'en'), '7 vehicles');

  assert.equal(formatCount(1, 'pieza', 'es'), '1 pieza');
  assert.equal(formatCount(3, 'pieza', 'es'), '3 piezas');
  assert.equal(formatCount(1, 'pieza', 'en'), '1 part');
  assert.equal(formatCount(3, 'pieza', 'en'), '3 parts');

  assert.equal(formatCount(1, 'hoja', 'es'), '1 hoja');
  assert.equal(formatCount(2, 'hoja', 'es'), '2 hojas');
  assert.equal(formatCount(1, 'hoja', 'en'), '1 work order');
  assert.equal(formatCount(2, 'hoja', 'en'), '2 work orders');

  assert.equal(formatCount(1, 'pedida', 'es'), '1 pedida');
  assert.equal(formatCount(2, 'pedida', 'es'), '2 pedidas');
  assert.equal(formatCount(0, 'pedida', 'es'), '0 pedidas');

  // Fractional panel counts use plural and es-ES comma
  assert.equal(
    formatCount(2.5, 'piezaCarroceria', 'es', { maximumFractionDigits: 1 }),
    '2,5 piezas'
  );
  assert.equal(
    formatCount(2.5, 'piezaCarroceria', 'en', { maximumFractionDigits: 1 }),
    '2.5 panels'
  );
  assert.equal(
    formatCount(5.7, 'vez', 'es', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    '5,7 veces'
  );
  assert.equal(
    formatCount(1, 'vez', 'es'),
    '1 vez'
  );
  assert.equal(
    formatCount(5.7, 'vez', 'en', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    '5.7 times'
  );
  assert.equal(pluralize(1, 'dia', 'es'), 'día');
  assert.equal(pluralize(5, 'dia', 'es'), 'días');
});

test('formatPct uses Intl es-ES ("17,8 %") and en-GB ("17.8%")', () => {
  const esOneDec = formatPct(17.8, 'es', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  // Normalize NBSP to regular space for assertion, verifying space exists before %
  assert.equal(esOneDec.replace(/\u00a0/g, ' '), '17,8 %');
  assert.equal(
    formatPct(17.8, 'en', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    '17.8%'
  );

  assert.equal(formatPct(20, 'es').replace(/\u00a0/g, ' '), '20 %');
  assert.equal(formatPct(20, 'en'), '20%');
});

test('formatEur and formatNumber format cleanly with Intl per language', () => {
  assert.equal(formatEur(345.5, 'es').replace(/\u00a0/g, ' '), '345,50 €');
  assert.equal(formatEur(345.5, 'en'), '€345.50');
  assert.equal(
    formatNumber(12.5, 'es', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    '12,5'
  );
  assert.equal(
    formatNumber(12.5, 'en', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
    '12.5'
  );
  assert.equal(formatPanelCount(2.5, 'es'), '2,5');
  assert.equal(formatPanelCount(2.5, 'en'), '2.5');
  assert.equal(formatPanelCount(2, 'es'), '2');
});

test('formatClientWithoutDuplicateInsurer strips insurer prefix/match without losing client name', () => {
  assert.equal(
    formatClientWithoutDuplicateInsurer('Mutua Madrileña · A. Ruiz', 'Mutua Madrileña'),
    'A. Ruiz'
  );
  assert.equal(
    formatClientWithoutDuplicateInsurer('Mapfre · Laura Sanz', 'Mapfre'),
    'Laura Sanz'
  );
  assert.equal(
    formatClientWithoutDuplicateInsurer('Mapfre', 'Mapfre'),
    ''
  );
  assert.equal(
    formatClientWithoutDuplicateInsurer('mutua madrilena - A. Ruiz', 'Mutua Madrileña'),
    'A. Ruiz'
  );
  assert.equal(
    formatClientWithoutDuplicateInsurer('Carlos Mendoza', 'Mapfre'),
    'Carlos Mendoza'
  );
  assert.equal(formatClientWithoutDuplicateInsurer('Carlos Mendoza', ''), 'Carlos Mendoza');
  assert.equal(formatClientWithoutDuplicateInsurer('—', 'Mapfre'), '');
});
