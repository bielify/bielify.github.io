import assert from 'node:assert/strict';
import test from 'node:test';
import { createDemoWorkshopData } from '../data/seedData';
import {
  formatPlateWhileTyping,
  normalizePlate,
  plateKey,
  plateMatchesQuery,
  platesEqual,
  validateSpanishPlate,
} from './companion';
import {
  buildKnownVehicles,
  findDuplicateCars,
  findKnownVehicleByPlate,
  mapInspectionPartsToWorkOrderParts,
  mergeWorkOrderParts,
  searchKnownVehicles,
  upsertUbicacionByPlate,
} from './vehicles';

test('plate comparison ignores spaces, hyphens, and case (6612HVB = 6612 HVB)', () => {
  assert.equal(plateKey('6612HVB'), '6612HVB');
  assert.equal(plateKey('6612 HVB'), '6612HVB');
  assert.equal(plateKey('6612-hvb'), '6612HVB');
  assert.equal(plateKey(' 66-12 hvb '), '6612HVB');
  assert.equal(platesEqual('6612HVB', '6612 HVB'), true);
  assert.equal(platesEqual('6612-hvb', '6612 HVB'), true);
  assert.equal(platesEqual('6612 HVB', '3318 LDK'), false);
  assert.equal(normalizePlate('6612hvb'), '6612 HVB');
  assert.equal(normalizePlate('6612-HVB'), '6612 HVB');
  assert.equal(plateMatchesQuery('6612 HVB', '6612hvb'), true);
  assert.equal(plateMatchesQuery('6612 HVB', '6612-h'), true);
});

test('validateSpanishPlate and formatPlateWhileTyping handle modern, provincial, and foreign plates', () => {
  // Modern format: 1234 ABC
  assert.equal(formatPlateWhileTyping('6612h'), '6612 H');
  assert.equal(formatPlateWhileTyping('6612hvb'), '6612 HVB');
  assert.deepEqual(validateSpanishPlate('1234ABC'), {
    valid: true,
    kind: 'modern',
    formatted: '1234 ABC',
  });

  // Old provincial formats: M 1234 AB, PM 1234 A, M 123456
  assert.equal(formatPlateWhileTyping('m1234ab'), 'M 1234 AB');
  assert.equal(normalizePlate('m-1234-ab'), 'M 1234 AB');
  assert.deepEqual(validateSpanishPlate('M1234AB'), {
    valid: true,
    kind: 'provincial',
    formatted: 'M 1234 AB',
  });
  assert.deepEqual(validateSpanishPlate('PM1234A'), {
    valid: true,
    kind: 'provincial',
    formatted: 'PM 1234 A',
  });
  assert.deepEqual(validateSpanishPlate('B123456'), {
    valid: true,
    kind: 'provincial',
    formatted: 'B 123456',
  });

  // Foreign / temporary / special plates -> unknown (soft warning, still allowed to save)
  const fr = validateSpanishPlate('AB-123-CD');
  assert.equal(fr.valid, false);
  assert.equal(fr.kind, 'unknown');
  const temp = validateSpanishPlate('P 1234 BBB');
  assert.equal(temp.valid, false);
  assert.equal(temp.kind, 'unknown');
});

test('buildKnownVehicles and searchKnownVehicles resolve model, client, phone, and inspection across formats', () => {
  const demo = createDemoWorkshopData(new Date('2026-12-22T12:00:00Z'));
  const vehicles = buildKnownVehicles(
    demo.inspecciones,
    demo.pedidos,
    demo.hojas,
    demo.citas,
    demo.ubicaciones
  );

  assert.equal(vehicles.length, 7);

  const hit = findKnownVehicleByPlate(vehicles, '6612hvb');
  assert.ok(hit);
  assert.equal(hit.matricula, '6612 HVB');
  assert.equal(hit.marca, 'Cupra Formentor VZ');
  assert.ok(hit.cliente.includes('Ruiz'));
  assert.ok(hit.telefono.length > 0);
  assert.ok(hit.latestInspection && hit.latestInspection.piezas.length === 2);

  const searchHits = searchKnownVehicles(vehicles, '6612-h');
  assert.equal(searchHits.length, 1);
  assert.equal(searchHits[0].matricula, '6612 HVB');
});

test('mapInspectionPartsToWorkOrderParts maps body panels and custom parts cleanly without duplicates', () => {
  const demo = createDemoWorkshopData(new Date('2026-12-22T12:00:00Z'));
  const insp6612 = demo.inspecciones.find((i) => i.matricula === '6612 HVB');
  assert.ok(insp6612);

  const mapped = mapInspectionPartsToWorkOrderParts(insp6612.piezas, 'es', false);
  assert.equal(mapped.length, 2);
  assert.equal(mapped[0].id, 'paragolpes-del');
  assert.deepEqual(mapped[0].acciones, ['sustituir', 'pintar']);
  assert.equal(mapped[1].id, 'aleta-del-izq');

  // Merging again adds 0 duplicates
  const secondMerge = mergeWorkOrderParts(mapped, mapped);
  assert.equal(secondMerge.addedCount, 0);
  assert.equal(secondMerge.merged.length, 2);

  // Mechanical inspection parts map cleanly as custom parts
  const insp5834 = demo.inspecciones.find((i) => i.matricula === '5834 LVR');
  assert.ok(insp5834);
  const mechMapped = mapInspectionPartsToWorkOrderParts(insp5834.piezas, 'es', true);
  assert.equal(mechMapped.length, 2);
  assert.equal(mechMapped[0].esPersonalizada, true);
  assert.deepEqual(mechMapped[0].acciones, ['reparacion_mecanica']);
});

test('findDuplicateCars reports 0 duplicates in demo and detects plate variants + duplicate inspections without merging', () => {
  const demo = createDemoWorkshopData(new Date('2026-12-22T12:00:00Z'));
  const demoDupes = findDuplicateCars(
    demo.inspecciones,
    demo.pedidos,
    demo.hojas,
    demo.citas,
    demo.ubicaciones
  );
  assert.equal(demoDupes.length, 0);

  // Inject duplicate plate spelling (6612HVB) + second inspection for 5834 LVR
  const dupes = findDuplicateCars(
    [
      ...demo.inspecciones,
      { ...demo.inspecciones[0], id: 'dup_insp_1', matricula: '6612HVB' },
      { ...demo.inspecciones[1], id: 'dup_insp_2', matricula: '5834-LVR' },
    ],
    demo.pedidos,
    demo.hojas,
    demo.citas,
    demo.ubicaciones
  );

  assert.equal(dupes.length, 2);
  const dup5834 = dupes.find((d) => d.key === '5834LVR');
  assert.ok(dup5834);
  assert.equal(dup5834.canonicalPlate, '5834 LVR');
  assert.deepEqual(dup5834.rawPlates, ['5834 LVR', '5834-LVR']);
  assert.equal(dup5834.reason, 'both');
});

test('upsertUbicacionByPlate updates canonical key without creating duplicate plate variant keys', () => {
  const existing = {
    '6612HVB': {
      matricula: '6612HVB',
      ubicacion: 'Cabina',
      llave: '#04',
      updatedAt: '2026-12-20',
    },
    '4821 MKL': {
      matricula: '4821 MKL',
      ubicacion: 'Campa',
      llave: '#05',
      updatedAt: '2026-12-20',
    },
  };

  const next = upsertUbicacionByPlate(existing, '6612-hvb', {
    matricula: '6612-hvb',
    ubicacion: 'Preparación',
    llave: '#04',
    telefonoCliente: '+34 600 111 222',
    updatedAt: '2026-12-23',
  });

  assert.deepEqual(Object.keys(next).sort(), ['4821 MKL', '6612 HVB']);
  assert.equal(next['6612 HVB'].ubicacion, 'Preparación');
  assert.equal(next['6612 HVB'].telefonoCliente, '+34 600 111 222');
  assert.equal(next['4821 MKL'].ubicacion, 'Campa');
});
