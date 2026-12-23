import test from 'node:test';
import assert from 'node:assert/strict';
import { BASIC_MONTHLY_EUR, PRO_MONTHLY_EUR } from '../data/plans';
import { Inspeccion, Pedido } from '../types/bielify';
import {
  calculateOrderSavingsSummary,
  calculatePartComparisonSavings,
  calculatePlanPayback,
  calculateSupplierDiscountSaved,
  formatCompactSavingsEur,
} from './savings';

function makeInspection(overrides: Partial<Inspeccion> = {}): Inspeccion {
  return {
    id: 'insp_1',
    matricula: '6612 HVB',
    marca: 'Cupra Formentor VZ',
    cliente: 'A. Ruiz',
    bastidor: 'VSSZZZKMZNR014820',
    creada: '2026-12-20',
    piezas: [],
    ...overrides,
  };
}

function makeOrder(overrides: Partial<Pedido> = {}): Pedido {
  return {
    id: 'ped_1',
    matricula: '6612 HVB',
    marca: 'Cupra Formentor VZ',
    pieza: 'Paragolpes delantero',
    proveedor: 'Recambios Levante',
    precio: 345,
    descuento: 20,
    fechaPedido: '2026-12-20',
    estado: 'pedido',
    inspId: 'insp_1',
    piezaId: 'pz_1',
    ...overrides,
  };
}

test('calculatePartComparisonSavings returns 0 when part has 0 or 1 quote', () => {
  assert.equal(calculatePartComparisonSavings([]), 0);
  assert.equal(
    calculatePartComparisonSavings([{ precio: 345, descuento: 20 }], 276),
    0
  );
  // Ignores 0-price draft quotes so only 1 valid quote remains
  assert.equal(
    calculatePartComparisonSavings(
      [
        { precio: 345, descuento: 20 },
        { precio: 0, descuento: 0 },
      ],
      276
    ),
    0
  );
});

test('calculatePartComparisonSavings computes highest minus chosen without IVA', () => {
  // Bumper quotes: 276.00 (Levante), 301.00 (AutoParts), 315.00 (VAG) excl. VAT
  const bumperQuotes = [
    { proveedor: 'Recambios Levante', precio: 345, descuento: 20 }, // 276.00 net
    { proveedor: 'AutoParts Iberia', precio: 350, descuento: 14 }, // 301.00 net
    { proveedor: 'Recambios Oficial VAG', precio: 350, descuento: 10 }, // 315.00 net
  ];

  // Choosing cheapest (276): 315 - 276 = 39.00 (NOT 47.19 with IVA!)
  assert.equal(calculatePartComparisonSavings(bumperQuotes, 276), 39);

  // Choosing middle supplier (301): 315 - 301 = 14.00
  assert.equal(calculatePartComparisonSavings(bumperQuotes, 301), 14);

  // Choosing highest supplier (315): 315 - 315 = 0
  assert.equal(calculatePartComparisonSavings(bumperQuotes, 315), 0);

  // Choosing above highest quote never yields negative savings
  assert.equal(calculatePartComparisonSavings(bumperQuotes, 350), 0);

  // Headlight quotes: 357.00 vs 411.84 excl. VAT -> 54.84 (NOT 66.36 with IVA!)
  const headlightQuotes = [
    { proveedor: 'Recambios Levante', precio: 420, descuento: 15 }, // 357.00 net
    { proveedor: 'Recambios Oficial VAG', precio: 468, descuento: 12 }, // 411.84 net
  ];
  assert.equal(calculatePartComparisonSavings(headlightQuotes, 357), 54.84);
});

test('calculateOrderSavingsSummary ignores unordered inspection parts completely', () => {
  const insp = makeInspection({
    piezas: [
      {
        id: 'pz_unordered',
        nombre: 'Paragolpes delantero',
        estado: 'pendiente',
        precios: [
          { id: 'q1', proveedor: 'Recambios Levante', precio: 345, descuento: 20 },
          { id: 'q2', proveedor: 'Recambios Oficial VAG', precio: 350, descuento: 10 },
        ],
      },
    ],
  });

  // Only an unrelated manual order with a supplier discount exists
  const manualOrder = makeOrder({
    id: 'ped_manual',
    pieza: 'Aleta delantera izquierda',
    proveedor: 'Recambios Oficial VAG',
    precio: 268,
    descuento: 15, // discount = 40.20 net
    inspId: undefined,
    piezaId: undefined,
  });

  const summary = calculateOrderSavingsSummary({
    inspecciones: [insp],
    pedidos: [manualOrder],
    planPriceNet: PRO_MONTHLY_EUR,
  });

  assert.equal(summary.orderedMultiQuoteCount, 0);
  assert.equal(summary.comparisonSavingsNet, 0);
  assert.equal(summary.supplierDiscountSavedNet, 40.2);
  assert.equal(summary.planPaybackMultiplier, 0);
  assert.equal(summary.topWinner, null);
});

test('calculateOrderSavingsSummary keeps supplier discounts separate from comparison savings and payback', () => {
  const insp = makeInspection({
    piezas: [
      {
        id: 'pz_1',
        nombre: 'Paragolpes delantero',
        estado: 'pedido',
        precios: [
          { id: 'q1', proveedor: 'Recambios Levante', precio: 345, descuento: 20 }, // 276 net (PVP disc 69)
          { id: 'q2', proveedor: 'AutoParts Iberia', precio: 350, descuento: 14 }, // 301 net
          { id: 'q3', proveedor: 'Recambios Oficial VAG', precio: 350, descuento: 10 }, // 315 net
        ],
      },
      {
        id: 'pz_2',
        nombre: 'Faro delantero derecho',
        estado: 'pedido',
        precios: [
          { id: 'q4', proveedor: 'Recambios Levante', precio: 420, descuento: 15 }, // 357 net (PVP disc 63)
          { id: 'q5', proveedor: 'Recambios Oficial VAG', precio: 468, descuento: 12 }, // 411.84 net
        ],
      },
      {
        id: 'pz_single',
        nombre: 'Rejilla inferior',
        estado: 'pedido',
        precios: [
          { id: 'q6', proveedor: 'Recambios Levante', precio: 100, descuento: 25 }, // 75 net (PVP disc 25), single quote -> 0 comparison savings
        ],
      },
    ],
  });

  const pedidos = [
    makeOrder({ id: 'ped_1', piezaId: 'pz_1', precio: 345, descuento: 20 }),
    makeOrder({
      id: 'ped_2',
      piezaId: 'pz_2',
      pieza: 'Faro delantero derecho',
      precio: 420,
      descuento: 15,
    }),
    makeOrder({
      id: 'ped_3',
      piezaId: 'pz_single',
      pieza: 'Rejilla inferior',
      precio: 100,
      descuento: 25,
    }),
  ];

  const proSummary = calculateOrderSavingsSummary({
    inspecciones: [insp],
    pedidos,
    planPriceNet: PRO_MONTHLY_EUR,
  });

  // Comparison savings: 39 + 54.84 + 0 = 93.84 (excl. VAT)
  assert.equal(proSummary.orderedMultiQuoteCount, 2);
  assert.equal(proSummary.comparisonSavingsNet, 93.84);

  // Supplier discounts off PVP (separate): 69 + 63 + 25 = 157.00 (NEVER added to 93.84!)
  assert.equal(proSummary.supplierDiscountSavedNet, 157);

  // Plan payback uses strictly comparisonSavingsNet / planPriceNet (excl. VAT)
  assert.ok(Math.abs(proSummary.planPaybackMultiplier - 93.84 / 39) < 1e-9);

  // Top winner uses the exact same ordered-only excl.-VAT formula
  assert.ok(proSummary.topWinner);
  assert.equal(proSummary.topWinner.nombre, 'Recambios Levante');
  assert.equal(proSummary.topWinner.wins, 2);
  assert.equal(proSummary.topWinner.comparisons, 2);
  assert.equal(proSummary.topWinner.winRate, 100);
  assert.equal(proSummary.topWinner.savedNet, 93.84);

  // Basic plan (19 EUR excl. VAT) payback multiplier
  const basicSummary = calculateOrderSavingsSummary({
    inspecciones: [insp],
    pedidos,
    planPriceNet: BASIC_MONTHLY_EUR,
  });
  assert.ok(Math.abs(basicSummary.planPaybackMultiplier - 93.84 / 19) < 1e-9);
});

test('calculateOrderSavingsSummary uses actual chosen supplier price when non-cheapest quote is ordered', () => {
  const insp = makeInspection({
    piezas: [
      {
        id: 'pz_1',
        nombre: 'Paragolpes delantero',
        estado: 'pedido',
        precios: [
          { id: 'q1', proveedor: 'Recambios Levante', precio: 345, descuento: 20 }, // 276 net (best)
          { id: 'q2', proveedor: 'AutoParts Iberia', precio: 350, descuento: 14 }, // 301 net (chosen)
          { id: 'q3', proveedor: 'Recambios Oficial VAG', precio: 350, descuento: 10 }, // 315 net (highest)
        ],
      },
    ],
  });

  const order = makeOrder({
    proveedor: 'AutoParts Iberia',
    precio: 350,
    descuento: 14,
  });

  const summary = calculateOrderSavingsSummary({
    inspecciones: [insp],
    pedidos: [order],
    planPriceNet: BASIC_MONTHLY_EUR,
  });

  // 315 - 301 = 14.00 (NOT 39.00)
  assert.equal(summary.comparisonSavingsNet, 14);
  assert.equal(summary.orderedMultiQuoteCount, 1);
  // Recambios Levante had lowest quote (1 win), but was not chosen so savedNet for it is 0
  assert.equal(summary.topWinner?.nombre, 'Recambios Levante');
  assert.equal(summary.topWinner?.wins, 1);
  assert.equal(summary.topWinner?.savedNet, 0);
});

test('calculateOrderSavingsSummary supports fallback matching by plate + part name for legacy orders', () => {
  const insp = makeInspection({
    matricula: '6612HVB',
    piezas: [
      {
        id: 'pz_legacy',
        nombre: 'Paragolpes delantero',
        estado: 'pedido',
        precios: [
          { id: 'q1', proveedor: 'Recambios Levante', precio: 345, descuento: 20 }, // 276
          { id: 'q2', proveedor: 'Recambios Oficial VAG', precio: 350, descuento: 10 }, // 315
        ],
      },
    ],
  });

  const legacyOrder = makeOrder({
    matricula: '6612 HVB',
    pieza: 'Paragolpes delantero',
    inspId: undefined,
    piezaId: undefined,
  });

  const summary = calculateOrderSavingsSummary({
    inspecciones: [insp],
    pedidos: [legacyOrder],
    planPriceNet: PRO_MONTHLY_EUR,
  });

  assert.equal(summary.comparisonSavingsNet, 39);
  assert.equal(summary.orderedMultiQuoteCount, 1);
});

test('calculateOrderSavingsSummary matches legacy en-pedido status, accents, spaces, plate hyphens, and referencia', () => {
  const insp = makeInspection({
    matricula: '6612-HVB',
    piezas: [
      {
        id: 'pz_en_pedido',
        nombre: 'Paragólpes   delantero',
        estado: 'en-pedido' as unknown as 'pedido',
        precios: [
          { id: 'q1', proveedor: 'Recambios Levante', precio: 345, descuento: 20 }, // 276
          { id: 'q2', proveedor: 'Recambios Oficial VAG', precio: 350, descuento: 10 }, // 315
        ],
      },
      {
        id: 'pz_by_ref',
        nombre: 'Óptica LED derecha',
        referencia: '5FA-941-006B',
        estado: 'pedido',
        precios: [
          { id: 'q3', proveedor: 'Recambios Levante', precio: 420, descuento: 15 }, // 357
          { id: 'q4', proveedor: 'Recambios Oficial VAG', precio: 468, descuento: 12 }, // 411.84
        ],
      },
    ],
  });

  const orders = [
    makeOrder({
      id: 'ped_legacy_status',
      matricula: '6612 hvb',
      pieza: 'paragolpes delantero',
      inspId: undefined,
      piezaId: undefined,
    }),
    makeOrder({
      id: 'ped_ref_only',
      matricula: '6612HVB',
      pieza: 'Faro derecho completo',
      referencia: '5fa 941 006b',
      proveedor: 'Recambios Levante',
      precio: 420,
      descuento: 15,
      inspId: undefined,
      piezaId: undefined,
    }),
  ];

  const summary = calculateOrderSavingsSummary({
    inspecciones: [insp],
    pedidos: orders,
    planPriceNet: PRO_MONTHLY_EUR,
  });

  assert.equal(summary.orderedMultiQuoteCount, 2);
  assert.equal(summary.comparisonSavingsNet, 93.84);
  assert.equal(summary.topWinner?.nombre, 'Recambios Levante');
  assert.equal(summary.topWinner?.wins, 2);
});

test('calculateOrderSavingsSummary matches manual order against quoted pendiente inspection part without double-counting', () => {
  const insp = makeInspection({
    matricula: '7390 JTR',
    piezas: [
      {
        id: 'pz_manual_match',
        nombre: 'Radiador motor',
        estado: 'pendiente',
        precios: [
          { id: 'q1', proveedor: 'AutoParts Iberia', precio: 200, descuento: 10 }, // 180
          { id: 'q2', proveedor: 'Recambios Oficial VAG', precio: 250, descuento: 0 }, // 250
        ],
      },
    ],
  });

  const manualOrder = makeOrder({
    id: 'ped_manual_match',
    matricula: '7390-JTR',
    pieza: 'Radiador motor',
    proveedor: 'AutoParts Iberia',
    precio: 200,
    descuento: 10,
    inspId: undefined,
    piezaId: undefined,
  });

  const duplicateOrder = makeOrder({
    id: 'ped_dup',
    matricula: '7390 JTR',
    pieza: 'Radiador motor',
    proveedor: 'AutoParts Iberia',
    precio: 200,
    descuento: 10,
    inspId: undefined,
    piezaId: undefined,
  });

  const summary = calculateOrderSavingsSummary({
    inspecciones: [insp],
    pedidos: [manualOrder, duplicateOrder],
    planPriceNet: BASIC_MONTHLY_EUR,
  });

  // Matched once (250 - 180 = 70), not double-counted by duplicateOrder
  assert.equal(summary.orderedMultiQuoteCount, 1);
  assert.equal(summary.comparisonSavingsNet, 70);
  assert.equal(summary.topWinner?.nombre, 'AutoParts Iberia');
  assert.equal(summary.topWinner?.wins, 1);
});

test('helper functions handle edge cases and formatting cleanly', () => {
  assert.equal(calculateSupplierDiscountSaved([]), 0);
  assert.equal(calculatePlanPayback(0, 39), 0);
  assert.equal(calculatePlanPayback(39, 0), 0);
  assert.equal(calculatePlanPayback(78, 39), 2);
  assert.equal(formatCompactSavingsEur(39, 'es'), '39 €');
  assert.equal(formatCompactSavingsEur(39, 'en'), '€39');
  assert.equal(formatCompactSavingsEur(54.84, 'es'), '54,84 €');
  assert.equal(formatCompactSavingsEur(54.84, 'en'), '€54.84');
});
