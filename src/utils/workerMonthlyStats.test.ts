import test from 'node:test';
import assert from 'node:assert/strict';
import { HojaTrabajo } from '../types/bielify';
import { buildWorkerMonthlyStats } from './workerMonthlyStats';

function makeHoja(overrides: Partial<HojaTrabajo>): HojaTrabajo {
  return {
    id: 'h_1',
    matricula: '6612 HVB',
    marca: 'Cupra Formentor VZ',
    trabajador: 'Carlos',
    fechaRecepcion: '2026-10-15',
    fechaEntrega: '2026-10-18',
    estado: 'terminada',
    piezas: [
      { id: 'capo', nombre: 'Capó', acciones: ['reparar', 'pintar'] },
      { id: 'aleta-del-izq', nombre: 'Aleta del. izq.', acciones: ['sustituir', 'pintar'] },
    ],
    chapista: 'Carlos',
    preparador: 'Raúl',
    pintor: 'Miguel Ángel',
    ...overrides,
  };
}

test('buildWorkerMonthlyStats computes separate monthly statistics for every worker across months', () => {
  const hojas: HojaTrabajo[] = [
    // October: Carlos (chapista: 2 panels), Raúl (preparador: 2), Miguel Ángel (pintor: 2)
    makeHoja({
      id: 'h_oct',
      matricula: '1111 AAA',
      fechaRecepcion: '2026-10-12',
      estado: 'terminada',
    }),
    // November: Carlos (chapista: 1 panel), Raúl (preparador: 1.5 with blend), Miguel Ángel (pintor: 1.5)
    makeHoja({
      id: 'h_nov',
      matricula: '2222 BBB',
      fechaRecepcion: '2026-11-20',
      estado: 'abierta',
      piezas: [
        { id: 'puerta-del-izq', nombre: 'Puerta del. izq.', acciones: ['reparar', 'pintar'] },
        { id: 'puerta-tras-izq', nombre: 'Puerta tras. izq.', acciones: ['difuminar'] },
      ],
    }),
  ];

  const { workers, monthsWithData } = buildWorkerMonthlyStats(hojas);

  assert.deepEqual(monthsWithData, ['2026-11', '2026-10']);
  assert.equal(workers.length, 3);

  const carlos = workers.find((w) => w.nombre === 'Carlos');
  assert.ok(carlos);
  assert.equal(carlos.months.length, 2);
  // Sorted newest first: Nov then Oct
  assert.equal(carlos.months[0].ym, '2026-11');
  assert.equal(carlos.months[0].abiertas, 1);
  assert.equal(carlos.months[0].terminadas, 0);
  assert.equal(carlos.months[0].reparar, 1);
  assert.equal(carlos.months[0].sustituir, 0);
  assert.equal(carlos.months[0].paneles, 1);

  assert.equal(carlos.months[1].ym, '2026-10');
  assert.equal(carlos.months[1].abiertas, 0);
  assert.equal(carlos.months[1].terminadas, 1);
  assert.equal(carlos.months[1].reparar, 1);
  assert.equal(carlos.months[1].sustituir, 1);
  assert.equal(carlos.months[1].paneles, 2);

  // Totals across months match sum of monthly rows
  assert.equal(carlos.paneles, 3);
  assert.equal(carlos.totalSheets, 2);

  // Verify every other worker also has separate October and November stats
  const miguel = workers.find((w) => w.nombre === 'Miguel Ángel');
  assert.ok(miguel);
  assert.equal(miguel.months.length, 2);
  assert.equal(miguel.months[0].ym, '2026-11');
  assert.equal(miguel.months[0].pintar, 1);
  assert.equal(miguel.months[0].difuminar, 1);
  assert.equal(miguel.months[0].paneles, 1.5);
  assert.equal(miguel.months[1].ym, '2026-10');
  assert.equal(miguel.months[1].pintar, 2);
  assert.equal(miguel.months[1].paneles, 2);
});

test('buildWorkerMonthlyStats filters cleanly to a single monthYm while keeping monthsWithData intact', () => {
  const hojas: HojaTrabajo[] = [
    makeHoja({ id: 'h_oct', fechaRecepcion: '2026-10-12' }),
    makeHoja({
      id: 'h_nov',
      fechaRecepcion: '2026-11-20',
      chapista: 'Carlos',
      preparador: undefined,
      pintor: undefined,
      piezas: [{ id: 'capo', nombre: 'Capó', acciones: ['reparar'] }],
    }),
  ];

  const octOnly = buildWorkerMonthlyStats(hojas, { monthYm: '2026-10' });
  assert.deepEqual(octOnly.monthsWithData, ['2026-11', '2026-10']);
  assert.equal(octOnly.workers.length, 3);
  assert.equal(octOnly.workers.find((w) => w.nombre === 'Carlos')?.paneles, 2);

  const novOnly = buildWorkerMonthlyStats(hojas, { monthYm: '2026-11' });
  assert.equal(novOnly.workers.length, 1);
  assert.equal(novOnly.workers[0].nombre, 'Carlos');
  assert.equal(novOnly.workers[0].paneles, 1);
});
