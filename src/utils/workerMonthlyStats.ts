import { HojaTrabajo, RolTecnico } from '../types/bielify';
import { attributeHojaWork } from './workOrderRoles';

export interface SheetRoleCredit {
  role: RolTecnico | 'general';
  panels: number;
  polish: number;
}

export interface WorkerMonthSummary {
  /** 'YYYY-MM' from fechaRecepcion (or 'sin-fecha' if missing) */
  ym: string;
  sheets: HojaTrabajo[];
  sheetRoles: Map<string, SheetRoleCredit[]>;
  abiertas: number;
  terminadas: number;
  totalSheets: number;
  paneles: number;
  reparar: number;
  sustituir: number;
  preparar: number;
  pintar: number;
  difuminar: number;
  pulir: number;
}

export interface WorkerStatsRow {
  nombre: string;
  roles: RolTecnico[];
  sheets: HojaTrabajo[];
  sheetRoles: Map<string, SheetRoleCredit[]>;
  /** Per-month breakdown for this worker, sorted newest month first. */
  months: WorkerMonthSummary[];
  abiertas: number;
  terminadas: number;
  totalSheets: number;
  paneles: number;
  avgPanelsPerSheet: number;
  reparar: number;
  sustituir: number;
  preparar: number;
  pintar: number;
  difuminar: number;
  pulir: number;
}

export interface WorkerStatsResult {
  workers: WorkerStatsRow[];
  /** Unique 'YYYY-MM' keys found in the input sheets, sorted newest first. */
  monthsWithData: string[];
  /** Number of sheets per 'YYYY-MM' key. */
  sheetCountByMonth: Map<string, number>;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

interface MutableBucket {
  sheets: HojaTrabajo[];
  sheetPanels: Map<string, number>;
  sheetRoles: Map<string, SheetRoleCredit[]>;
  abiertas: number;
  terminadas: number;
  paneles: number;
  reparar: number;
  sustituir: number;
  preparar: number;
  pintar: number;
  difuminar: number;
  pulir: number;
}

function createMutableBucket(): MutableBucket {
  return {
    sheets: [],
    sheetPanels: new Map<string, number>(),
    sheetRoles: new Map<string, SheetRoleCredit[]>(),
    abiertas: 0,
    terminadas: 0,
    paneles: 0,
    reparar: 0,
    sustituir: 0,
    preparar: 0,
    pintar: 0,
    difuminar: 0,
    pulir: 0,
  };
}

function accumulateAttribution(
  bucket: MutableBucket,
  hoja: HojaTrabajo,
  attr: ReturnType<typeof attributeHojaWork>[number]
) {
  if (!bucket.sheetPanels.has(hoja.id)) {
    bucket.sheetPanels.set(hoja.id, attr.panels);
    bucket.sheets.push(hoja);
    if (hoja.estado === 'abierta') bucket.abiertas += 1;
    else bucket.terminadas += 1;
    bucket.paneles = round2(bucket.paneles + attr.panels);
  } else {
    const prevMax = bucket.sheetPanels.get(hoja.id)!;
    if (attr.panels > prevMax) {
      bucket.sheetPanels.set(hoja.id, attr.panels);
      bucket.paneles = round2(bucket.paneles + (attr.panels - prevMax));
    }
  }

  const roleList = bucket.sheetRoles.get(hoja.id) || [];
  roleList.push({
    role: attr.role,
    panels: attr.panels,
    polish: attr.actions.pulir,
  });
  bucket.sheetRoles.set(hoja.id, roleList);

  bucket.reparar = round2(bucket.reparar + attr.actions.reparar);
  bucket.sustituir = round2(bucket.sustituir + attr.actions.sustituir);
  bucket.preparar = round2(bucket.preparar + attr.prepOps + attr.prepBlendOps * 0.5);
  bucket.pintar = round2(bucket.pintar + attr.actions.pintar);
  bucket.difuminar = round2(bucket.difuminar + attr.actions.difuminar);
  bucket.pulir = round2(bucket.pulir + attr.actions.pulir);
}

/**
 * Computes per-worker totals AND separate per-month statistics for every worker
 * from work orders (hojas), using fechaRecepcion (YYYY-MM) as the month key.
 */
export function buildWorkerMonthlyStats(
  hojas: readonly HojaTrabajo[],
  options?: {
    monthYm?: string;
    searchQuery?: string;
  }
): WorkerStatsResult {
  const monthFilter = (options?.monthYm || '').trim();
  const q = (options?.searchQuery || '').trim().toLowerCase();

  const sheetCountByMonth = new Map<string, number>();
  for (const h of hojas) {
    const ym = (h.fechaRecepcion || '').slice(0, 7);
    if (ym && /^\d{4}-\d{2}$/.test(ym)) {
      sheetCountByMonth.set(ym, (sheetCountByMonth.get(ym) || 0) + 1);
    }
  }
  const monthsWithData = [...sheetCountByMonth.keys()].sort((a, b) => b.localeCompare(a));

  const scoped = monthFilter
    ? hojas.filter((h) => (h.fechaRecepcion || '').slice(0, 7) === monthFilter)
    : hojas;

  const workerMap = new Map<
    string,
    {
      nombre: string;
      roles: RolTecnico[];
      total: MutableBucket;
      byMonth: Map<string, MutableBucket>;
    }
  >();

  for (const h of scoped) {
    const ym = (h.fechaRecepcion || '').slice(0, 7) || 'sin-fecha';
    for (const attr of attributeHojaWork(h)) {
      let entry = workerMap.get(attr.name);
      if (!entry) {
        entry = {
          nombre: attr.name,
          roles: [],
          total: createMutableBucket(),
          byMonth: new Map<string, MutableBucket>(),
        };
        workerMap.set(attr.name, entry);
      }

      if (attr.role !== 'general' && !entry.roles.includes(attr.role)) {
        entry.roles.push(attr.role);
      }

      accumulateAttribution(entry.total, h, attr);

      let monthBucket = entry.byMonth.get(ym);
      if (!monthBucket) {
        monthBucket = createMutableBucket();
        entry.byMonth.set(ym, monthBucket);
      }
      accumulateAttribution(monthBucket, h, attr);
    }
  }

  const workers: WorkerStatsRow[] = [...workerMap.values()]
    .map((entry) => {
      const months: WorkerMonthSummary[] = [...entry.byMonth.entries()]
        .sort((a, b) => b[0].localeCompare(a[0]))
        .map(([ym, b]) => ({
          ym,
          sheets: [...b.sheets].sort((a, c) =>
            (c.fechaRecepcion || '').localeCompare(a.fechaRecepcion || '')
          ),
          sheetRoles: b.sheetRoles,
          abiertas: b.abiertas,
          terminadas: b.terminadas,
          totalSheets: b.abiertas + b.terminadas,
          paneles: b.paneles,
          reparar: b.reparar,
          sustituir: b.sustituir,
          preparar: b.preparar,
          pintar: b.pintar,
          difuminar: b.difuminar,
          pulir: b.pulir,
        }));

      const totalSheets = entry.total.abiertas + entry.total.terminadas;
      return {
        nombre: entry.nombre,
        roles: entry.roles,
        sheets: [...entry.total.sheets].sort((a, c) =>
          (c.fechaRecepcion || '').localeCompare(a.fechaRecepcion || '')
        ),
        sheetRoles: entry.total.sheetRoles,
        months,
        abiertas: entry.total.abiertas,
        terminadas: entry.total.terminadas,
        totalSheets,
        paneles: entry.total.paneles,
        avgPanelsPerSheet: entry.total.sheets.length
          ? entry.total.paneles / entry.total.sheets.length
          : 0,
        reparar: entry.total.reparar,
        sustituir: entry.total.sustituir,
        preparar: entry.total.preparar,
        pintar: entry.total.pintar,
        difuminar: entry.total.difuminar,
        pulir: entry.total.pulir,
      };
    })
    .filter(
      (w) =>
        !q ||
        w.nombre.toLowerCase().includes(q) ||
        w.sheets.some(
          (s) => s.matricula.toLowerCase().includes(q) || s.marca.toLowerCase().includes(q)
        )
    )
    .sort((a, b) => b.paneles - a.paneles || a.nombre.localeCompare(b.nombre));

  return {
    workers,
    monthsWithData,
    sheetCountByMonth,
  };
}
