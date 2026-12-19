import { AccionCarroceria, HojaTrabajo, Lang, RolTecnico } from '../types/bielify';
import { attributeHojaWork, roleLabel } from '../utils/workOrderRoles';

export type PayrollRateKey = AccionCarroceria | 'preparar';

export interface TarifasNomina {
  pintar: number;
  preparar: number;
  reparar: number;
  sustituir: number;
  difuminar: number;
  pulir: number;
  mantenimiento: number;
  diagnostico: number;
  reparacion_mecanica: number;
  electricidad: number;
  frenos_neumaticos: number;
}

export interface ConfigNomina {
  defaultRates: TarifasNomina;
  byWorker: Record<string, TarifasNomina>;
}

export const DEFAULT_PAYROLL_RATES: TarifasNomina = {
  pintar: 35,
  preparar: 18,
  reparar: 28,
  sustituir: 22,
  difuminar: 17.5,
  pulir: 12,
  mantenimiento: 25,
  diagnostico: 20,
  reparacion_mecanica: 35,
  electricidad: 30,
  frenos_neumaticos: 20,
};

const STORAGE_KEY = 'bielify_payroll_config_v1';

export function sanitizePayrollConfig(raw: unknown): ConfigNomina {
  const parsed = raw && typeof raw === 'object' ? (raw as any) : {};
  const d = parsed?.defaultRates || {};
  const sanitize = (obj: Partial<TarifasNomina> | undefined): TarifasNomina => ({
    pintar: Number.isFinite(Number(obj?.pintar)) ? Number(obj?.pintar) : DEFAULT_PAYROLL_RATES.pintar,
    preparar: Number.isFinite(Number(obj?.preparar)) ? Number(obj?.preparar) : DEFAULT_PAYROLL_RATES.preparar,
    reparar: Number.isFinite(Number(obj?.reparar)) ? Number(obj?.reparar) : DEFAULT_PAYROLL_RATES.reparar,
    sustituir: Number.isFinite(Number(obj?.sustituir)) ? Number(obj?.sustituir) : DEFAULT_PAYROLL_RATES.sustituir,
    difuminar: Number.isFinite(Number(obj?.difuminar)) ? Number(obj?.difuminar) : DEFAULT_PAYROLL_RATES.difuminar,
    pulir: Number.isFinite(Number(obj?.pulir)) ? Number(obj?.pulir) : DEFAULT_PAYROLL_RATES.pulir,
    mantenimiento: Number.isFinite(Number(obj?.mantenimiento))
      ? Number(obj?.mantenimiento)
      : DEFAULT_PAYROLL_RATES.mantenimiento,
    diagnostico: Number.isFinite(Number(obj?.diagnostico))
      ? Number(obj?.diagnostico)
      : DEFAULT_PAYROLL_RATES.diagnostico,
    reparacion_mecanica: Number.isFinite(Number(obj?.reparacion_mecanica))
      ? Number(obj?.reparacion_mecanica)
      : DEFAULT_PAYROLL_RATES.reparacion_mecanica,
    electricidad: Number.isFinite(Number(obj?.electricidad))
      ? Number(obj?.electricidad)
      : DEFAULT_PAYROLL_RATES.electricidad,
    frenos_neumaticos: Number.isFinite(Number(obj?.frenos_neumaticos))
      ? Number(obj?.frenos_neumaticos)
      : DEFAULT_PAYROLL_RATES.frenos_neumaticos,
  });
  const byWorker: Record<string, TarifasNomina> = {};
  if (parsed?.byWorker && typeof parsed.byWorker === 'object') {
    for (const [k, v] of Object.entries(parsed.byWorker)) {
      if (k.trim()) byWorker[k] = sanitize(v as Partial<TarifasNomina>);
    }
  }
  return {
    defaultRates: sanitize(d),
    byWorker,
  };
}

export function hasPayrollConfigData(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  return Boolean(
    (obj.defaultRates &&
      typeof obj.defaultRates === 'object' &&
      Object.keys(obj.defaultRates as object).length > 0) ||
      (obj.byWorker &&
        typeof obj.byWorker === 'object' &&
        Object.keys(obj.byWorker as object).length > 0)
  );
}

export function isDefaultPayrollConfig(config: ConfigNomina): boolean {
  if (Object.keys(config.byWorker).length > 0) return false;
  return (Object.keys(DEFAULT_PAYROLL_RATES) as PayrollRateKey[]).every(
    (k) => config.defaultRates[k] === DEFAULT_PAYROLL_RATES[k]
  );
}

export function loadPayrollConfig(): ConfigNomina {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { defaultRates: { ...DEFAULT_PAYROLL_RATES }, byWorker: {} };
    }
    return sanitizePayrollConfig(JSON.parse(raw));
  } catch {
    return { defaultRates: { ...DEFAULT_PAYROLL_RATES }, byWorker: {} };
  }
}

export function savePayrollConfig(config: ConfigNomina): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearPayrollConfig(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function getWorkerRates(workerName: string, config: ConfigNomina): TarifasNomina {
  return config.byWorker[workerName] || config.defaultRates;
}

export interface WorkerPayrollRow {
  trabajador: string;
  roles: RolTecnico[];
  hasCustomRates: boolean;
  rates: TarifasNomina;
  jobsCompleted: number;
  jobsOpen: number;
  counts: Record<PayrollRateKey, number>;
  subtotals: Record<PayrollRateKey, number>;
  totalPanels: number;
  totalEur: number;
  jobs: {
    id: string;
    hojaId: string;
    role: RolTecnico | 'general';
    matricula: string;
    marca: string;
    fecha: string;
    estado: 'abierta' | 'terminada';
    piezasCount: number;
    earnedEur: number;
  }[];
}

export function getWorkOrderMonthKey(h: HojaTrabajo): string {
  const ref = h.fechaTerminada || h.fechaEntrega || h.fechaRecepcion || '';
  return ref.length >= 7 ? ref.slice(0, 7) : '';
}

export function calculateMonthlyPayroll(
  hojas: HojaTrabajo[],
  monthKey: string, // 'YYYY-MM' or 'all'
  config: ConfigNomina,
  includeOpen = false
): WorkerPayrollRow[] {
  const map = new Map<string, WorkerPayrollRow>();
  const countedSheets = new Map<string, Map<string, number>>();

  const getOrCreate = (name: string): WorkerPayrollRow => {
    const clean = (name || '').trim() || 'Sin asignar';
    const existing = map.get(clean);
    if (existing) return existing;
    const rates = getWorkerRates(clean, config);
    const created: WorkerPayrollRow = {
      trabajador: clean,
      roles: [],
      hasCustomRates: Boolean(config.byWorker[clean]),
      rates,
      jobsCompleted: 0,
      jobsOpen: 0,
      counts: {
        pintar: 0,
        preparar: 0,
        reparar: 0,
        sustituir: 0,
        difuminar: 0,
        pulir: 0,
        mantenimiento: 0,
        diagnostico: 0,
        reparacion_mecanica: 0,
        electricidad: 0,
        frenos_neumaticos: 0,
      },
      subtotals: {
        pintar: 0,
        preparar: 0,
        reparar: 0,
        sustituir: 0,
        difuminar: 0,
        pulir: 0,
        mantenimiento: 0,
        diagnostico: 0,
        reparacion_mecanica: 0,
        electricidad: 0,
        frenos_neumaticos: 0,
      },
      totalPanels: 0,
      totalEur: 0,
      jobs: [],
    };
    map.set(clean, created);
    countedSheets.set(clean, new Map());
    return created;
  };

  for (const h of hojas) {
    if (!includeOpen && h.estado !== 'terminada') continue;
    if (monthKey !== 'all') {
      const mk = getWorkOrderMonthKey(h);
      if (mk !== monthKey) continue;
    }

    const attributions = attributeHojaWork(h);
    for (const attr of attributions) {
      const row = getOrCreate(attr.name);
      if (attr.role !== 'general' && !row.roles.includes(attr.role)) {
        row.roles.push(attr.role);
      }

      const seen = countedSheets.get(row.trabajador)!;
      if (!seen.has(h.id)) {
        seen.set(h.id, attr.panels);
        if (h.estado === 'terminada') row.jobsCompleted += 1;
        else row.jobsOpen += 1;
        row.totalPanels = Math.round((row.totalPanels + attr.panels) * 100) / 100;
      } else {
        const prevMax = seen.get(h.id)!;
        if (attr.panels > prevMax) {
          seen.set(h.id, attr.panels);
          row.totalPanels = Math.round((row.totalPanels + (attr.panels - prevMax)) * 100) / 100;
        }
      }

      let jobEarned = 0;
      const actionKeys: AccionCarroceria[] = [
        'pintar',
        'reparar',
        'sustituir',
        'difuminar',
        'pulir',
        'mantenimiento',
        'diagnostico',
        'reparacion_mecanica',
        'electricidad',
        'frenos_neumaticos',
      ];
      for (const act of actionKeys) {
        const cnt = attr.actions[act];
        if (cnt <= 0) continue;
        const rate = row.rates[act] ?? 0;
        const sub = Math.round(cnt * rate * 100) / 100;
        row.counts[act] = Math.round((row.counts[act] + cnt) * 100) / 100;
        row.subtotals[act] = Math.round((row.subtotals[act] + sub) * 100) / 100;
        jobEarned += sub;
      }

      // Preparador operations: full panels = 1x prep rate, blend-only = 0.5x prep rate
      const prepUnits = attr.prepOps + attr.prepBlendOps * 0.5;
      if (prepUnits > 0) {
        const rate = row.rates.preparar ?? 0;
        const sub = Math.round(prepUnits * rate * 100) / 100;
        row.counts.preparar = Math.round((row.counts.preparar + prepUnits) * 100) / 100;
        row.subtotals.preparar = Math.round((row.subtotals.preparar + sub) * 100) / 100;
        jobEarned += sub;
      }

      jobEarned = Math.round(jobEarned * 100) / 100;
      row.totalEur = Math.round((row.totalEur + jobEarned) * 100) / 100;
      row.jobs.push({
        id: `${h.id}_${attr.role}`,
        hojaId: h.id,
        role: attr.role,
        matricula: h.matricula,
        marca: h.marca,
        fecha: h.fechaTerminada || h.fechaEntrega || h.fechaRecepcion,
        estado: h.estado,
        piezasCount: attr.panels,
        earnedEur: jobEarned,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => b.totalEur - a.totalEur);
}

export function buildPayrollAccountantCsv(
  rows: WorkerPayrollRow[],
  periodLabel: string,
  lang: Lang
): string {
  const sep = lang === 'es' ? ';' : ',';
  const q = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
  const fmtNum = (n: number) =>
    lang === 'es' ? n.toFixed(2).replace('.', ',') : n.toFixed(2);
  const fmtCount = (n: number) =>
    lang === 'es' ? String(n).replace('.', ',') : String(n);

  const header =
    lang === 'en'
      ? [
          'Period',
          'Technician',
          'Roles',
          'Completed jobs',
          'Panels',
          'Paint ops',
          'Paint (€)',
          'Prep ops',
          'Prep (€)',
          'Repair ops',
          'Repair (€)',
          'Replace ops',
          'Replace (€)',
          'Blend ops',
          'Blend (€)',
          'Polish ops',
          'Polish (€)',
          'Total Earned (€)',
        ]
      : [
          'Periodo',
          'Técnico',
          'Funciones',
          'Hojas terminadas',
          'Piezas',
          'Pintar (uds)',
          'Pintar (€)',
          'Preparar (uds)',
          'Preparar (€)',
          'Reparar (uds)',
          'Reparar (€)',
          'Sustituir (uds)',
          'Sustituir (€)',
          'Difuminar (uds)',
          'Difuminar (€)',
          'Pulir (uds)',
          'Pulir (€)',
          'Total nómina (€)',
        ];

  const lines = [header.map(q).join(sep)];
  let grandTotal = 0;

  for (const r of rows) {
    grandTotal += r.totalEur;
    const rolesStr =
      r.roles.length > 0
        ? r.roles.map((role) => roleLabel(role, lang)).join(' / ')
        : lang === 'en'
        ? 'General'
        : 'General';
    lines.push(
      [
        periodLabel,
        r.trabajador,
        rolesStr,
        r.jobsCompleted,
        fmtCount(r.totalPanels),
        fmtCount(r.counts.pintar),
        fmtNum(r.subtotals.pintar),
        fmtCount(r.counts.preparar),
        fmtNum(r.subtotals.preparar),
        fmtCount(r.counts.reparar),
        fmtNum(r.subtotals.reparar),
        fmtCount(r.counts.sustituir),
        fmtNum(r.subtotals.sustituir),
        fmtCount(r.counts.difuminar),
        fmtNum(r.subtotals.difuminar),
        fmtCount(r.counts.pulir),
        fmtNum(r.subtotals.pulir),
        fmtNum(r.totalEur),
      ]
        .map(q)
        .join(sep)
    );
  }

  lines.push(
    [
      periodLabel,
      lang === 'en' ? 'TOTAL WORKSHOP PAYROLL' : 'TOTAL NÓMINA TALLER',
      '',
      rows.reduce((s, r) => s + r.jobsCompleted, 0),
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      fmtNum(grandTotal),
    ]
      .map(q)
      .join(sep)
  );

  return '\uFEFF' + lines.join('\n');
}
