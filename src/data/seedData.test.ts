import assert from 'node:assert/strict';
import test from 'node:test';
import { createDemoWorkshopData } from './seedData';
import { daysSince, formatShortDate, isoDaysAhead, isoDaysAgo } from '../utils/madridDate';

test('createDemoWorkshopData produces 7 cars covering all 7 required workshop stages', () => {
  const now = new Date('2026-12-22T12:00:00Z');
  const demo = createDemoWorkshopData(now);

  // 7 distinct vehicles
  const plates = new Set(demo.inspecciones.map((i) => i.matricula));
  assert.equal(plates.size, 7);

  // Stage 1: Just received (0 parts, no orders, reception appointment today)
  const justReceived = demo.inspecciones.find((i) => i.matricula === '2156 KLP');
  assert.ok(justReceived);
  assert.equal(justReceived.piezas.length, 0);
  assert.equal(justReceived.creada, isoDaysAgo(0, now));

  // Stage 2: No prices (parts with 0 quotes)
  const noPrices = demo.inspecciones.find((i) => i.matricula === '5834 LVR');
  assert.ok(noPrices);
  assert.ok(noPrices.piezas.length > 0);
  assert.ok(noPrices.piezas.every((p) => p.estado === 'pendiente' && p.precios.length === 0));

  // Stage 3: Ready to order (parts with compared quotes, not ordered yet)
  const readyToOrder = demo.inspecciones.find((i) => i.matricula === '7390 JTR');
  assert.ok(readyToOrder);
  assert.ok(readyToOrder.piezas.every((p) => p.estado === 'pendiente' && p.precios.length >= 2));

  // Stage 4: Parts on the way (ordered < 5 days ago)
  const onTheWayOrders = demo.pedidos.filter((p) => p.matricula === '4821 MKL');
  assert.ok(onTheWayOrders.length > 0);
  assert.ok(
    onTheWayOrders.every((p) => p.estado === 'pedido' && daysSince(p.fechaPedido, now) < 5)
  );

  // Stage 5: Delayed > 5 days
  const delayedOrders = demo.pedidos.filter((p) => p.matricula === '9043 LMN');
  assert.ok(delayedOrders.length > 0);
  assert.ok(
    delayedOrders.every((p) => p.estado === 'pedido' && daysSince(p.fechaPedido, now) > 5)
  );

  // Stage 6: In progress (6612 HVB — parts received, open work order)
  const inProgressOrders = demo.pedidos.filter((p) => p.matricula === '6612 HVB');
  assert.ok(inProgressOrders.length === 2);
  assert.ok(inProgressOrders.every((p) => p.estado === 'recibido'));
  const inProgressSheet = demo.hojas.find((h) => h.matricula === '6612 HVB');
  assert.ok(inProgressSheet);
  assert.equal(inProgressSheet.estado, 'abierta');

  // Stage 7: Ready for delivery (3318 LDK — parts received, finished work order, delivery today)
  const readySheet = demo.hojas.find((h) => h.matricula === '3318 LDK');
  assert.ok(readySheet);
  assert.equal(readySheet.estado, 'terminada');
  assert.equal(demo.ubicaciones['3318 LDK']?.ubicacion, 'Listo entrega');
});

test('every demo car matches consistently across Inspecciones, Pedidos, Área de trabajo, and Calendario', () => {
  const now = new Date('2026-12-22T12:00:00Z');
  const demo = createDemoWorkshopData(now);

  // Every order links to a matching inspection part with identical plate, model, name, ref, and quote
  for (const ped of demo.pedidos) {
    const insp = demo.inspecciones.find((i) => i.id === ped.inspId);
    assert.ok(insp, `Missing inspection for order ${ped.id}`);
    assert.equal(insp.matricula, ped.matricula);
    assert.equal(insp.marca, ped.marca);
    const part = insp.piezas.find((pz) => pz.id === ped.piezaId);
    assert.ok(part, `Missing part for order ${ped.id}`);
    assert.equal(part.estado, 'pedido');
    assert.equal(part.nombre, ped.pieza);
    assert.equal(part.referencia, ped.referencia);
    const matchingQuote = part.precios.find(
      (q) =>
        q.proveedor === ped.proveedor &&
        q.precio === ped.precio &&
        q.descuento === ped.descuento
    );
    assert.ok(matchingQuote, `Order ${ped.id} quote does not match inspection quotes`);
  }

  // 6612 HVB front bumper & left fender are REPLACED (sustituir), NOT repaired, matching inspection & orders
  const sheet6612 = demo.hojas.find((h) => h.matricula === '6612 HVB');
  assert.ok(sheet6612);
  const bumper = sheet6612.piezas.find((pz) => pz.id === 'paragolpes-del');
  const fender = sheet6612.piezas.find((pz) => pz.id === 'aleta-del-izq');
  assert.ok(bumper?.acciones.includes('sustituir'));
  assert.ok(!bumper?.acciones.includes('reparar'));
  assert.ok(fender?.acciones.includes('sustituir'));

  // 6612 HVB delivery date matches Calendario appointment date and is NOT labeled "Hoy"
  const cita6612 = demo.citas.find((c) => c.matricula === '6612 HVB');
  assert.ok(cita6612);
  assert.equal(cita6612.fecha, sheet6612.fechaEntrega);
  assert.equal(cita6612.fecha, isoDaysAhead(2, now));
  assert.notEqual(formatShortDate(cita6612.fecha, 'es', now), 'Hoy');

  // Dynamic dates shift cleanly when current day changes
  const later = new Date('2027-03-10T12:00:00Z');
  const demoLater = createDemoWorkshopData(later);
  const cita6612Later = demoLater.citas.find((c) => c.matricula === '6612 HVB');
  assert.equal(cita6612Later?.fecha, '2027-03-12');
});
