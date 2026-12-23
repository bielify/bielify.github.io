import test from 'node:test';
import assert from 'node:assert/strict';
import { Inspeccion } from '../types/bielify';
import { calculateInspectionBudget } from './budget';

function makeInsp(piezas: Inspeccion['piezas']): Inspeccion {
  return {
    id: 'insp_budget_1',
    matricula: '7390 JTR',
    marca: 'Audi Q3 35 TFSI',
    cliente: 'P. Navarro',
    bastidor: 'WAUZZZF32N1019283',
    creada: '2026-12-23',
    piezas,
  };
}

test('calculateInspectionBudget defaults to cheapest valid quote per part and sums base + VAT accurately', () => {
  const insp = makeInsp([
    {
      id: 'p1',
      nombre: 'Paragolpes delantero',
      referencia: '83A807065',
      estado: 'pendiente',
      precios: [
        { id: 'q1', proveedor: 'Recambios Oficial VAG', precio: 350, descuento: 10 }, // 315 net
        { id: 'q2', proveedor: 'Recambios Levante', precio: 345, descuento: 20 }, // 276 net
      ],
    },
    {
      id: 'p2',
      nombre: 'Faro delantero derecho',
      estado: 'pendiente',
      precios: [
        { id: 'q3', proveedor: 'Recambios Levante', precio: 420, descuento: 15 }, // 357 net
        { id: 'q4', proveedor: 'AutoParts Iberia', precio: 468, descuento: 12 }, // 411.84 net
      ],
    },
    {
      id: 'p3',
      nombre: 'Sensor aparcamiento',
      estado: 'pendiente',
      precios: [],
    },
  ]);

  const budget = calculateInspectionBudget(insp);

  assert.equal(budget.totalParts, 3);
  assert.equal(budget.quotedCount, 2);
  assert.equal(budget.unquotedCount, 1);

  // Base = 276 + 357 = 633.00
  assert.equal(budget.netSubtotal, 633);
  // Gross = 345 + 420 = 765.00; Discount = 69 + 63 = 132.00
  assert.equal(budget.grossSubtotal, 765);
  assert.equal(budget.discountTotal, 132);
  // IVA 21% of 633 = 132.93; Total = 765.93
  assert.equal(budget.vatAmount, 132.93);
  assert.equal(budget.totalWithVat, 765.93);
  // Comparison savings: (315 - 276) + (411.84 - 357) = 39 + 54.84 = 93.84
  assert.equal(budget.comparisonSavingsNet, 93.84);
  assert.equal(budget.lines[0].chosenQuote?.id, 'q2');
  assert.equal(budget.lines[2].hasQuote, false);
});

test('calculateInspectionBudget respects user-selected quotes per part', () => {
  const insp = makeInsp([
    {
      id: 'p1',
      nombre: 'Paragolpes delantero',
      estado: 'pendiente',
      precios: [
        { id: 'q1', proveedor: 'Recambios Oficial VAG', precio: 350, descuento: 10 }, // 315 net
        { id: 'q2', proveedor: 'Recambios Levante', precio: 345, descuento: 20 }, // 276 net
      ],
    },
  ]);

  // Select the higher-priced quote q1
  const budget = calculateInspectionBudget(insp, { p1: 'q1' });
  assert.equal(budget.lines[0].chosenQuote?.id, 'q1');
  assert.equal(budget.netSubtotal, 315);
  assert.equal(budget.vatAmount, 66.15);
  assert.equal(budget.totalWithVat, 381.15);
  assert.equal(budget.comparisonSavingsNet, 0);
});

test('calculateInspectionBudget handles inspections with no valid quotes', () => {
  const insp = makeInsp([
    {
      id: 'p1',
      nombre: 'Rejilla inferior',
      estado: 'pendiente',
      precios: [{ id: 'q0', proveedor: 'Borrador', precio: 0, descuento: 0 }],
    },
  ]);

  const budget = calculateInspectionBudget(insp);
  assert.equal(budget.quotedCount, 0);
  assert.equal(budget.unquotedCount, 1);
  assert.equal(budget.netSubtotal, 0);
  assert.equal(budget.vatAmount, 0);
  assert.equal(budget.totalWithVat, 0);
});
