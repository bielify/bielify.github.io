import assert from 'node:assert/strict';
import test from 'node:test';
import { createDemoWorkshopData } from '../data/seedData';
import { HojaTrabajo, Inspeccion, Pedido, UbicacionVehiculo } from '../types/bielify';
import {
  getPendingPartsForWorkOrder,
  getReadyForDeliveryCars,
  isFinishedHojaForCurrentVisit,
  resolveCustomerContactForPlate,
  resolveReviewPartsTarget,
} from './workOrderFinish';

test('getPendingPartsForWorkOrder returns empty when all parts are received', () => {
  const demo = createDemoWorkshopData(new Date('2026-12-22T12:00:00Z'));
  const pending6612 = getPendingPartsForWorkOrder('6612 HVB', demo.inspecciones, demo.pedidos);
  assert.equal(pending6612.length, 0);
});

test('getPendingPartsForWorkOrder detects parts without price, not ordered, not sent, and not received', () => {
  const inspecciones: Inspeccion[] = [
    {
      id: 'i1',
      matricula: '1234 ABC',
      marca: 'Seat León',
      cliente: 'Ana Ruiz',
      bastidor: '',
      creada: '2026-12-22',
      piezas: [
        { id: 'p1', nombre: 'Faro izquierdo', estado: 'pendiente', precios: [] },
        {
          id: 'p2',
          nombre: 'Paragolpes',
          estado: 'pendiente',
          precios: [{ id: 'q1', proveedor: 'Levante', precio: 200, descuento: 10 }],
        },
        {
          id: 'p3',
          nombre: 'Aleta derecha',
          estado: 'pedido',
          precios: [{ id: 'q2', proveedor: 'Levante', precio: 150, descuento: 10 }],
        },
      ],
    },
  ];
  const pedidos: Pedido[] = [
    {
      id: 'o1',
      matricula: '1234 ABC',
      marca: 'Seat León',
      pieza: 'Aleta derecha',
      proveedor: 'Levante',
      precio: 150,
      descuento: 10,
      fechaPedido: '2026-12-22',
      estado: 'pendiente_enviar',
    },
    {
      id: 'o2',
      matricula: '1234 ABC',
      marca: 'Seat León',
      pieza: 'Piloto trasero',
      proveedor: 'Iberia',
      precio: 90,
      descuento: 5,
      fechaPedido: '2026-12-20',
      estado: 'pedido',
    },
    {
      id: 'o3',
      matricula: '1234 ABC',
      marca: 'Seat León',
      pieza: 'Rejilla',
      proveedor: 'Iberia',
      precio: 40,
      descuento: 0,
      fechaPedido: '2026-12-18',
      estado: 'recibido',
      fechaRecibido: '2026-12-21',
    },
  ];

  const pending = getPendingPartsForWorkOrder('1234 abc', inspecciones, pedidos);
  assert.equal(pending.length, 4);
  assert.deepEqual(
    pending.map((p) => [p.nombre, p.reason]),
    [
      ['Faro izquierdo', 'sin_precio'],
      ['Paragolpes', 'sin_pedir'],
      ['Aleta derecha', 'pendiente_enviar'],
      ['Piloto trasero', 'en_camino'],
    ]
  );

  // Target resolves to inspecciones when inspection parts are pending
  assert.deepEqual(resolveReviewPartsTarget(pending), { section: 'inspecciones' });

  // Target resolves to pedidos por-enviar when only unsent/in-transit orders remain
  assert.deepEqual(
    resolveReviewPartsTarget(pending.filter((p) => p.source === 'pedido')),
    { section: 'pedidos', pedidosTab: 'por-enviar' }
  );

  // Target resolves to pedidos pendientes when only in-transit orders remain
  assert.deepEqual(
    resolveReviewPartsTarget(pending.filter((p) => p.reason === 'en_camino')),
    { section: 'pedidos', pedidosTab: 'pendientes' }
  );
});

test('getReadyForDeliveryCars includes finished cars until marked entregado and excludes historical delivered cars', () => {
  const demo = createDemoWorkshopData(new Date('2026-12-22T12:00:00Z'));

  // Initially demo has 3318 LDK ready for delivery
  const initialReady = getReadyForDeliveryCars(
    demo.hojas,
    demo.inspecciones,
    demo.citas,
    demo.ubicaciones
  );
  assert.deepEqual(
    initialReady.map((c) => c.matricula),
    ['3318 LDK']
  );

  // Finishing 6612 HVB adds it to Ready for delivery
  const hojasAfterFinish: HojaTrabajo[] = demo.hojas.map((h) =>
    h.matricula === '6612 HVB'
      ? { ...h, estado: 'terminada', fechaTerminada: '2026-12-22', ubicacion: 'Listo entrega' }
      : h
  );
  const ubiAfterFinish: Record<string, UbicacionVehiculo> = {
    ...demo.ubicaciones,
    '6612 HVB': {
      ...(demo.ubicaciones['6612 HVB'] || { matricula: '6612 HVB', ubicacion: '', llave: '' }),
      ubicacion: 'Listo entrega',
      listoEntregaDesde: '2026-12-22',
      entregadoEn: undefined,
      updatedAt: '2026-12-22',
    },
  };
  const readyAfterFinish = getReadyForDeliveryCars(
    hojasAfterFinish,
    demo.inspecciones,
    demo.citas,
    ubiAfterFinish
  );
  assert.deepEqual(
    readyAfterFinish.map((c) => c.matricula),
    ['3318 LDK', '6612 HVB']
  );

  // Marking 6612 HVB as delivered removes it immediately
  const ubiAfterDelivered: Record<string, UbicacionVehiculo> = {
    ...ubiAfterFinish,
    '6612 HVB': {
      ...ubiAfterFinish['6612 HVB'],
      ubicacion: '',
      listoEntregaDesde: undefined,
      entregadoEn: '2026-12-22',
      updatedAt: '2026-12-22',
    },
  };
  const readyAfterDelivered = getReadyForDeliveryCars(
    hojasAfterFinish,
    demo.inspecciones,
    demo.citas,
    ubiAfterDelivered
  );
  assert.deepEqual(
    readyAfterDelivered.map((c) => c.matricula),
    ['3318 LDK']
  );

  // Historical completed work order without listoEntregaDesde or 'Listo entrega' is not added
  const legacyHoja: HojaTrabajo = {
    id: 'legacy-1',
    matricula: '9999 ZZZ',
    marca: 'Ford Focus',
    trabajador: 'Carlos',
    fechaRecepcion: '2026-06-01',
    fechaEntrega: '2026-06-03',
    piezas: [],
    estado: 'terminada',
    fechaTerminada: '2026-06-03',
  };
  const readyWithLegacy = getReadyForDeliveryCars(
    [...demo.hojas, legacyHoja],
    demo.inspecciones,
    demo.citas,
    demo.ubicaciones
  );
  assert.deepEqual(
    readyWithLegacy.map((c) => c.matricula),
    ['3318 LDK']
  );
});

test('resolveCustomerContactForPlate finds phone from ubicaciones or citas and falls back cleanly', () => {
  const demo = createDemoWorkshopData(new Date('2026-12-22T12:00:00Z'));
  const contact6612 = resolveCustomerContactForPlate(
    '6612 HVB',
    demo.inspecciones,
    demo.citas,
    demo.ubicaciones
  );
  assert.ok(contact6612.cliente.length > 0);
  assert.ok(contact6612.telefono.length > 0);

  const contactMissing = resolveCustomerContactForPlate('0000 XXX', [], [], {});
  assert.equal(contactMissing.telefono, '');
});

test('getReadyForDeliveryCars matches ubicaciones stored without spaces and excludes delivered variants', () => {
  const hoja: HojaTrabajo = {
    id: 'h-nospace',
    matricula: '4455 BCD',
    marca: 'Seat Ibiza',
    trabajador: 'Carlos',
    fechaRecepcion: '2026-12-20',
    fechaEntrega: '2026-12-22',
    piezas: [],
    estado: 'terminada',
    fechaTerminada: '2026-12-22',
  };
  const ubiNoSpace: Record<string, UbicacionVehiculo> = {
    '4455BCD': {
      matricula: '4455BCD',
      ubicacion: 'Listo entrega',
      llave: 'L3',
      listoEntregaDesde: '2026-12-22',
      updatedAt: '2026-12-22',
    },
  };
  const ready = getReadyForDeliveryCars([hoja], [], [], ubiNoSpace);
  assert.deepEqual(
    ready.map((c) => c.matricula),
    ['4455 BCD']
  );

  const delivered = getReadyForDeliveryCars([hoja], [], [], {
    '4455BCD': {
      ...ubiNoSpace['4455BCD'],
      entregadoEn: '2026-12-23',
    },
  });
  assert.equal(delivered.length, 0);
});

test('isFinishedHojaForCurrentVisit distinguishes current completed repair from past visit or delivered car', () => {
  const finishedNow: HojaTrabajo = {
    id: 'h-done',
    matricula: '7788 KLM',
    marca: 'Peugeot 208',
    trabajador: 'Raúl',
    fechaRecepcion: '2026-12-21',
    fechaEntrega: '2026-12-24',
    piezas: [],
    estado: 'terminada',
  };
  // Finished work order without fechaTerminada whose delivery date >= part received date -> Ready for delivery
  assert.equal(isFinishedHojaForCurrentVisit(finishedNow, '2026-12-23'), true);

  // Archived work order from 6 months ago before a new visit's received parts -> NOT covering current visit
  const oldVisit: HojaTrabajo = {
    ...finishedNow,
    id: 'h-old',
    fechaRecepcion: '2026-06-01',
    fechaEntrega: '2026-06-03',
    fechaTerminada: '2026-06-03',
  };
  assert.equal(isFinishedHojaForCurrentVisit(oldVisit, '2026-12-23'), false);

  // Delivered car -> false
  assert.equal(
    isFinishedHojaForCurrentVisit(finishedNow, '2026-12-23', {
      matricula: '7788 KLM',
      ubicacion: 'Listo entrega',
      llave: '',
      entregadoEn: '2026-12-24',
      updatedAt: '2026-12-24',
    }),
    false
  );
});

