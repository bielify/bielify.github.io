import {
  CitaCalendario,
  HojaTrabajo,
  Inspeccion,
  Lang,
  NavSection,
  Pedido,
  UbicacionVehiculo,
} from '../types/bielify';
import { normalizePlate } from './companion';
import { findUbicacionByPlate } from './vehicles';

export type PendingPartReason =
  | 'sin_precio'
  | 'sin_pedir'
  | 'pendiente_enviar'
  | 'en_camino';

export interface PendingWorkOrderPart {
  id: string;
  nombre: string;
  referencia?: string;
  proveedor?: string;
  reason: PendingPartReason;
  source: 'inspeccion' | 'pedido';
}

export interface ReadyForDeliveryCar {
  matricula: string;
  marca: string;
  cliente: string;
  telefono?: string;
  fechaListo: string;
  hojaId?: string;
}

/**
 * Inspects all parts for a given vehicle across Inspecciones and Pedidos and returns
 * any part that is without a price, not ordered yet, not sent to supplier, or not received yet.
 */
export function getPendingPartsForWorkOrder(
  matricula: string,
  inspecciones: Inspeccion[],
  pedidos: Pedido[]
): PendingWorkOrderPart[] {
  const plate = normalizePlate(matricula);
  if (!plate) return [];

  const pending: PendingWorkOrderPart[] = [];

  for (const insp of inspecciones) {
    if (normalizePlate(insp.matricula) !== plate) continue;
    for (const pz of insp.piezas) {
      if (pz.estado === 'pedido') continue;
      pending.push({
        id: `insp:${insp.id}:${pz.id}`,
        nombre: pz.nombre,
        referencia: pz.referencia,
        reason: pz.precios.length === 0 ? 'sin_precio' : 'sin_pedir',
        source: 'inspeccion',
      });
    }
  }

  for (const ped of pedidos) {
    if (normalizePlate(ped.matricula) !== plate) continue;
    if (ped.estado === 'recibido') continue;
    pending.push({
      id: `ped:${ped.id}`,
      nombre: ped.pieza,
      referencia: ped.referencia,
      proveedor: ped.proveedor,
      reason: ped.estado === 'pendiente_enviar' ? 'pendiente_enviar' : 'en_camino',
      source: 'pedido',
    });
  }

  return pending;
}

export function pendingPartReasonLabel(reason: PendingPartReason, lang: Lang): string {
  if (lang === 'en') {
    if (reason === 'sin_precio') return 'No price';
    if (reason === 'sin_pedir') return 'Not ordered';
    if (reason === 'pendiente_enviar') return 'Not sent to supplier';
    return 'Not received';
  }
  if (reason === 'sin_precio') return 'Sin precio';
  if (reason === 'sin_pedir') return 'Sin pedir';
  if (reason === 'pendiente_enviar') return 'Sin enviar al proveedor';
  return 'Sin recibir';
}

export function resolveReviewPartsTarget(pendingParts: PendingWorkOrderPart[]): {
  section: NavSection;
  pedidosTab?: 'por-enviar' | 'pendientes';
} {
  if (pendingParts.some((p) => p.source === 'inspeccion')) {
    return { section: 'inspecciones' };
  }
  const hasUnsent = pendingParts.some((p) => p.reason === 'pendiente_enviar');
  return {
    section: 'pedidos',
    pedidosTab: hasUnsent ? 'por-enviar' : 'pendientes',
  };
}

/**
 * Resolves the best known customer name and phone number for a vehicle plate
 * across ubicaciones, citas, and inspecciones.
 */
export function resolveCustomerContactForPlate(
  matricula: string,
  inspecciones: Inspeccion[],
  citas: CitaCalendario[],
  ubicaciones: Record<string, UbicacionVehiculo>
): { cliente: string; telefono: string } {
  const plate = normalizePlate(matricula);
  const ubi = findUbicacionByPlate(ubicaciones, plate);

  const matchingCitas = citas
    .filter((c) => normalizePlate(c.matricula) === plate)
    .sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));
  const citaWithPhone = matchingCitas.find((c) => (c.telefono || '').trim().length > 0);
  const citaWithClient = matchingCitas.find(
    (c) => (c.cliente || '').trim() && c.cliente.trim() !== '—'
  );

  const matchingInsp = inspecciones.find(
    (i) =>
      normalizePlate(i.matricula) === plate &&
      (i.cliente || '').trim() &&
      i.cliente.trim() !== '—'
  );

  const cliente =
    (ubi?.cliente && ubi.cliente.trim() !== '—' ? ubi.cliente.trim() : '') ||
    matchingInsp?.cliente?.trim() ||
    citaWithClient?.cliente?.trim() ||
    '';

  const telefono =
    (ubi?.telefonoCliente || '').trim() || (citaWithPhone?.telefono || '').trim() || '';

  return { cliente, telefono };
}

/**
 * Returns vehicles that are finished and awaiting customer delivery until marked "Entregado".
 * Avoids flooding legacy real accounts with historical completed sheets by requiring either:
 * - explicit `listoEntregaDesde` set by finishing a work order, OR
 * - a completed sheet (with no open sheets) marked `ubicacion === 'Listo entrega'` (e.g. demo stage 7).
 */
export function getReadyForDeliveryCars(
  hojas: HojaTrabajo[],
  inspecciones: Inspeccion[],
  citas: CitaCalendario[],
  ubicaciones: Record<string, UbicacionVehiculo>
): ReadyForDeliveryCar[] {
  const plateMeta = new Map<
    string,
    {
      openCount: number;
      latestFinished?: HojaTrabajo;
      marca: string;
    }
  >();

  for (const h of hojas) {
    const plate = normalizePlate(h.matricula);
    if (!plate) continue;
    const entry = plateMeta.get(plate) || { openCount: 0, marca: '' };
    entry.marca = entry.marca || h.marca;
    if (h.estado === 'abierta') {
      entry.openCount += 1;
    } else if (h.estado === 'terminada') {
      const prevDate = entry.latestFinished?.fechaTerminada || entry.latestFinished?.fechaEntrega || '';
      const currDate = h.fechaTerminada || h.fechaEntrega || '';
      if (!entry.latestFinished || currDate >= prevDate) {
        entry.latestFinished = h;
      }
    }
    plateMeta.set(plate, entry);
  }

  const candidatePlates = new Set<string>([
    ...Object.keys(ubicaciones).map(normalizePlate),
    ...plateMeta.keys(),
  ]);

  const ready: ReadyForDeliveryCar[] = [];

  for (const plate of candidatePlates) {
    if (!plate) continue;
    const ubi = findUbicacionByPlate(ubicaciones, plate);
    if (ubi?.entregadoEn) continue;

    const meta = plateMeta.get(plate);
    const hasExplicitReady = Boolean(ubi?.listoEntregaDesde);
    const hasLegacyReadyLocation =
      Boolean(meta?.latestFinished) &&
      (meta?.openCount ?? 0) === 0 &&
      (ubi?.ubicacion === 'Listo entrega' || meta?.latestFinished?.ubicacion === 'Listo entrega');

    if (!hasExplicitReady && !hasLegacyReadyLocation) continue;

    const inspMatch = inspecciones.find((i) => normalizePlate(i.matricula) === plate);
    const citaMatch = citas.find((c) => normalizePlate(c.matricula) === plate);
    const contact = resolveCustomerContactForPlate(plate, inspecciones, citas, ubicaciones);

    const marca =
      meta?.marca ||
      meta?.latestFinished?.marca ||
      inspMatch?.marca ||
      citaMatch?.marca ||
      '';

    const fechaListo =
      ubi?.listoEntregaDesde ||
      meta?.latestFinished?.fechaTerminada ||
      ubi?.updatedAt ||
      '';

    ready.push({
      matricula: plate,
      marca,
      cliente: contact.cliente,
      telefono: contact.telefono || undefined,
      fechaListo,
      hojaId: meta?.latestFinished?.id,
    });
  }

  return ready.sort((a, b) => {
    const byDate = (b.fechaListo || '').localeCompare(a.fechaListo || '');
    return byDate !== 0 ? byDate : a.matricula.localeCompare(b.matricula);
  });
}

/**
 * Determines whether a finished work order (`estado === 'terminada'`) belongs to the
 * vehicle's current workshop visit (as opposed to an archived sheet from a past visit)
 * when the car also has recently received parts on Home.
 */
export function isFinishedHojaForCurrentVisit(
  hoja: HojaTrabajo,
  latestReceivedDate: string,
  ubi?: UbicacionVehiculo
): boolean {
  if (hoja.estado !== 'terminada') return false;
  if (ubi?.entregadoEn) return false;
  if (
    Boolean(ubi?.listoEntregaDesde) ||
    ubi?.ubicacion === 'Listo entrega' ||
    hoja.ubicacion === 'Listo entrega'
  ) {
    return true;
  }
  const hojaRef = (hoja.fechaTerminada || hoja.fechaEntrega || hoja.fechaRecepcion || '').slice(
    0,
    10
  );
  if (!latestReceivedDate || !hojaRef) return true;
  return hojaRef >= latestReceivedDate;
}
