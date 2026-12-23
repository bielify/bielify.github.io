import { BODY_PANELS } from '../data/seedData';
import {
  CitaCalendario,
  HojaTrabajo,
  Inspeccion,
  Lang,
  Pedido,
  PiezaInspeccion,
  PiezaTrabajo,
  UbicacionVehiculo,
} from '../types/bielify';
import { normalizePlate, plateKey } from './companion';

export interface KnownVehicle {
  key: string; // compact key, e.g. '6612HVB'
  matricula: string; // canonical formatted plate, e.g. '6612 HVB'
  marca: string;
  cliente: string;
  telefono: string;
  bastidor?: string;
  ubicacion?: string;
  llave?: string;
  latestInspection?: Inspeccion;
}

export interface DuplicateCarGroup {
  key: string;
  canonicalPlate: string;
  rawPlates: string[];
  inspectionCount: number;
  orderCount: number;
  hojaCount: number;
  citaCount: number;
  models: string[];
  clients: string[];
  reason: 'plate_variants' | 'multiple_inspections' | 'both';
}

function cleanText(v?: string): string {
  const s = (v || '').trim();
  return s === '—' || s === '-' ? '' : s;
}

function foldText(s: string): string {
  return (s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Aggregates all known vehicles across Inspecciones, Pedidos, Hojas, Citas, and Ubicaciones
 * keyed by `plateKey` (ignoring spaces, hyphens, and case).
 */
export function buildKnownVehicles(
  inspecciones: Inspeccion[],
  pedidos: Pedido[],
  hojas: HojaTrabajo[],
  citas: CitaCalendario[],
  ubicaciones: Record<string, UbicacionVehiculo>
): KnownVehicle[] {
  const map = new Map<string, KnownVehicle>();

  const ensure = (rawPlate: string): KnownVehicle | null => {
    const key = plateKey(rawPlate);
    if (!key) return null;
    let entry = map.get(key);
    if (!entry) {
      entry = {
        key,
        matricula: normalizePlate(rawPlate),
        marca: '',
        cliente: '',
        telefono: '',
      };
      map.set(key, entry);
    }
    return entry;
  };

  // 1. Ubicaciones (most up-to-date saved contact/phone/location)
  for (const [rawKey, ubi] of Object.entries(ubicaciones || {})) {
    const v = ensure(ubi?.matricula || rawKey);
    if (!v) continue;
    if (!v.cliente && cleanText(ubi?.cliente)) v.cliente = cleanText(ubi.cliente);
    if (!v.telefono && cleanText(ubi?.telefonoCliente)) {
      v.telefono = cleanText(ubi.telefonoCliente);
    }
    if (!v.ubicacion && cleanText(ubi?.ubicacion)) v.ubicacion = cleanText(ubi.ubicacion);
    if (!v.llave && cleanText(ubi?.llave)) v.llave = cleanText(ubi.llave);
  }

  // 2. Inspecciones (sorted newest first, preferring inspections that have parts)
  const sortedInsps = [...inspecciones].sort((a, b) =>
    (b.creada || '').localeCompare(a.creada || '')
  );
  for (const insp of sortedInsps) {
    const v = ensure(insp.matricula);
    if (!v) continue;
    if (!v.marca && cleanText(insp.marca)) v.marca = cleanText(insp.marca);
    if (!v.cliente && cleanText(insp.cliente)) v.cliente = cleanText(insp.cliente);
    if (!v.bastidor && cleanText(insp.bastidor)) v.bastidor = cleanText(insp.bastidor);
    if (!v.latestInspection) {
      v.latestInspection = insp;
    } else if (v.latestInspection.piezas.length === 0 && insp.piezas.length > 0) {
      v.latestInspection = insp;
    }
  }

  // 3. Citas (often contain phone numbers and client names)
  const sortedCitas = [...citas].sort((a, b) =>
    (b.fecha || '').localeCompare(a.fecha || '')
  );
  for (const c of sortedCitas) {
    if (!cleanText(c.matricula)) continue;
    const v = ensure(c.matricula);
    if (!v) continue;
    if (!v.marca && cleanText(c.marca)) v.marca = cleanText(c.marca);
    if (!v.cliente && cleanText(c.cliente)) v.cliente = cleanText(c.cliente);
    if (!v.telefono && cleanText(c.telefono)) v.telefono = cleanText(c.telefono);
  }

  // 4. Hojas de trabajo
  for (const h of hojas) {
    const v = ensure(h.matricula);
    if (!v) continue;
    if (!v.marca && cleanText(h.marca)) v.marca = cleanText(h.marca);
    if (!v.ubicacion && cleanText(h.ubicacion)) v.ubicacion = cleanText(h.ubicacion);
    if (!v.llave && cleanText(h.llave)) v.llave = cleanText(h.llave);
  }

  // 5. Pedidos
  for (const p of pedidos) {
    const v = ensure(p.matricula);
    if (!v) continue;
    if (!v.marca && cleanText(p.marca)) v.marca = cleanText(p.marca);
  }

  return Array.from(map.values()).sort((a, b) => a.matricula.localeCompare(b.matricula));
}

export function findKnownVehicleByPlate(
  vehicles: KnownVehicle[],
  rawPlate: string
): KnownVehicle | undefined {
  const key = plateKey(rawPlate);
  if (!key) return undefined;
  return vehicles.find((v) => v.key === key);
}

export function searchKnownVehicles(
  vehicles: KnownVehicle[],
  query: string,
  limit = 7
): KnownVehicle[] {
  const raw = (query || '').trim();
  if (!raw) return vehicles.slice(0, limit);
  const qKey = plateKey(raw);
  const qFold = foldText(raw);

  const exact: KnownVehicle[] = [];
  const prefix: KnownVehicle[] = [];
  const contains: KnownVehicle[] = [];

  for (const v of vehicles) {
    if (qKey && v.key === qKey) {
      exact.push(v);
    } else if (qKey && v.key.startsWith(qKey)) {
      prefix.push(v);
    } else if (
      (qKey && v.key.includes(qKey)) ||
      (qFold && (foldText(v.marca).includes(qFold) || foldText(v.cliente).includes(qFold)))
    ) {
      contains.push(v);
    }
  }

  return [...exact, ...prefix, ...contains].slice(0, limit);
}

/**
 * Looks up a UbicacionVehiculo entry ignoring spaces, hyphens, and case in the plate key.
 */
export function findUbicacionByPlate(
  ubicaciones: Record<string, UbicacionVehiculo> | undefined,
  rawPlate: string
): UbicacionVehiculo | undefined {
  if (!ubicaciones) return undefined;
  const direct = ubicaciones[normalizePlate(rawPlate)];
  if (direct) return direct;
  const targetKey = plateKey(rawPlate);
  if (!targetKey) return undefined;
  for (const [k, v] of Object.entries(ubicaciones)) {
    if (plateKey(v?.matricula || k) === targetKey) return v;
  }
  return undefined;
}

/**
 * Updates or inserts a UbicacionVehiculo entry under the canonical plate key
 * without creating duplicate keys when an older unnormalized spelling (e.g. "6612HVB") exists.
 */
export function upsertUbicacionByPlate(
  ubicaciones: Record<string, UbicacionVehiculo>,
  rawPlate: string,
  entry: UbicacionVehiculo
): Record<string, UbicacionVehiculo> {
  const normPlate = normalizePlate(rawPlate);
  const targetKey = plateKey(normPlate);
  if (!targetKey) return ubicaciones;

  const next: Record<string, UbicacionVehiculo> = {};
  for (const [k, v] of Object.entries(ubicaciones)) {
    if (plateKey(v?.matricula || k) === targetKey && k !== normPlate) {
      continue;
    }
    next[k] = v;
  }
  next[normPlate] = {
    ...entry,
    matricula: normPlate,
  };
  return next;
}

function expandPanelTokens(s: string): string {
  return foldText(s)
    .replace(/\bdel\b/g, 'delantera')
    .replace(/\bdelantero\b/g, 'delantera')
    .replace(/\btras\b/g, 'trasera')
    .replace(/\btrasero\b/g, 'trasera')
    .replace(/\bizq\b/g, 'izquierda')
    .replace(/\bizquierdo\b/g, 'izquierda')
    .replace(/\bder\b/g, 'derecha')
    .replace(/\bderecho\b/g, 'derecha');
}

/**
 * Maps parts from a vehicle's inspection into Work Order parts (PiezaTrabajo).
 * Matches standard 18 body panels automatically (defaulting to replace + paint),
 * and maps other/mechanical parts cleanly as custom work-order items.
 */
export function mapInspectionPartsToWorkOrderParts(
  inspPiezas: PiezaInspeccion[],
  lang: Lang,
  isMechOrder = false
): PiezaTrabajo[] {
  const panelLookup = BODY_PANELS.map((panel) => ({
    panel,
    esNorm: expandPanelTokens(panel.labelEs),
    enNorm: foldText(panel.labelEn),
  }));

  const out: PiezaTrabajo[] = [];
  const seenIds = new Set<string>();

  for (let idx = 0; idx < inspPiezas.length; idx++) {
    const pz = inspPiezas[idx];
    const cleanName = (pz.nombre || '').trim();
    if (!cleanName) continue;
    const folded = foldText(cleanName);
    const expanded = expandPanelTokens(cleanName);

    const matched = !isMechOrder
      ? panelLookup.find(
          (entry) =>
            expanded === entry.esNorm ||
            folded === entry.enNorm ||
            (entry.esNorm.length >= 6 && expanded.includes(entry.esNorm)) ||
            (entry.enNorm.length >= 6 && folded.includes(entry.enNorm))
        )
      : undefined;

    if (matched) {
      if (seenIds.has(matched.panel.id)) continue;
      seenIds.add(matched.panel.id);
      out.push({
        id: matched.panel.id,
        nombre: lang === 'en' ? matched.panel.labelEn : matched.panel.labelEs,
        acciones: ['sustituir', 'pintar'],
        nota: pz.referencia ? `Ref. ${pz.referencia}` : pz.nota,
      });
    } else {
      const customKey = `insp_${folded.replace(/\s+/g, '_')}`;
      if (seenIds.has(customKey)) continue;
      seenIds.add(customKey);
      out.push({
        id: `custom_insp_${pz.id || idx}`,
        nombre: cleanName,
        acciones: isMechOrder ? ['reparacion_mecanica'] : ['sustituir'],
        nota: pz.referencia ? `Ref. ${pz.referencia}` : pz.nota,
        esPersonalizada: true,
      });
    }
  }

  return out;
}

/**
 * Merges imported inspection parts into an existing work-order parts list without duplicating
 * parts that are already present (by panel id or folded part name).
 */
export function mergeWorkOrderParts(
  current: PiezaTrabajo[],
  incoming: PiezaTrabajo[]
): { merged: PiezaTrabajo[]; addedCount: number } {
  const existingIds = new Set(current.map((p) => p.id));
  const existingNames = new Set(current.map((p) => foldText(p.nombre)));
  const toAdd: PiezaTrabajo[] = [];

  for (const part of incoming) {
    if (existingIds.has(part.id) || existingNames.has(foldText(part.nombre))) {
      continue;
    }
    existingIds.add(part.id);
    existingNames.add(foldText(part.nombre));
    toAdd.push(part);
  }

  return {
    merged: [...current, ...toAdd],
    addedCount: toAdd.length,
  };
}

/**
 * Detects duplicate cars without ever modifying or merging user records:
 * 1. Different raw plate spellings that normalize to the same plateKey (e.g. "6612HVB" vs "6612 HVB"), OR
 * 2. Multiple inspection records for the same car plateKey.
 */
export function findDuplicateCars(
  inspecciones: Inspeccion[],
  pedidos: Pedido[],
  hojas: HojaTrabajo[],
  citas: CitaCalendario[],
  ubicaciones: Record<string, UbicacionVehiculo>
): DuplicateCarGroup[] {
  const groups = new Map<
    string,
    {
      rawPlates: Set<string>;
      inspectionCount: number;
      orderCount: number;
      hojaCount: number;
      citaCount: number;
      models: Set<string>;
      clients: Set<string>;
    }
  >();

  const touch = (rawPlate: string, model?: string, client?: string) => {
    const key = plateKey(rawPlate);
    if (!key) return null;
    let g = groups.get(key);
    if (!g) {
      g = {
        rawPlates: new Set(),
        inspectionCount: 0,
        orderCount: 0,
        hojaCount: 0,
        citaCount: 0,
        models: new Set(),
        clients: new Set(),
      };
      groups.set(key, g);
    }
    const trimmed = (rawPlate || '').trim();
    if (trimmed) g.rawPlates.add(trimmed);
    const cleanModel = cleanText(model);
    if (cleanModel) g.models.add(cleanModel);
    const cleanClient = cleanText(client);
    if (cleanClient) g.clients.add(cleanClient);
    return g;
  };

  for (const i of inspecciones) {
    const g = touch(i.matricula, i.marca, i.cliente);
    if (g) g.inspectionCount += 1;
  }
  for (const p of pedidos) {
    const g = touch(p.matricula, p.marca);
    if (g) g.orderCount += 1;
  }
  for (const h of hojas) {
    const g = touch(h.matricula, h.marca);
    if (g) g.hojaCount += 1;
  }
  for (const c of citas) {
    if (!cleanText(c.matricula)) continue;
    const g = touch(c.matricula, c.marca, c.cliente);
    if (g) g.citaCount += 1;
  }
  for (const [k, u] of Object.entries(ubicaciones || {})) {
    touch(u?.matricula || k, undefined, u?.cliente);
  }

  const duplicates: DuplicateCarGroup[] = [];
  for (const [key, g] of groups.entries()) {
    const hasVariants = g.rawPlates.size > 1;
    const hasMultiInsp = g.inspectionCount > 1;
    if (!hasVariants && !hasMultiInsp) continue;
    const rawPlates = Array.from(g.rawPlates).sort();
    duplicates.push({
      key,
      canonicalPlate: normalizePlate(rawPlates[0] || key),
      rawPlates,
      inspectionCount: g.inspectionCount,
      orderCount: g.orderCount,
      hojaCount: g.hojaCount,
      citaCount: g.citaCount,
      models: Array.from(g.models),
      clients: Array.from(g.clients),
      reason:
        hasVariants && hasMultiInsp
          ? 'both'
          : hasVariants
          ? 'plate_variants'
          : 'multiple_inspections',
    });
  }

  return duplicates.sort((a, b) => a.canonicalPlate.localeCompare(b.canonicalPlate));
}
