import { AccionCarroceria, HojaTrabajo, Lang } from '../types/bielify';

export interface TarifasNomina {
  pintar: number;
  reparar: number;
  sustituir: number;
  difuminar: number;
  pulir: number;
}

export interface ConfigNomina {
  defaultRates: TarifasNomina;
  byWorker: Record<string, TarifasNomina>;
}

export const DEFAULT_PAYROLL_RATES: TarifasNomina = {
  pintar: 35,
  reparar: 28,
  sustituir: 22,
  difuminar: 17.5,
  pulir: 12,
};

const STORAGE_KEY = 'bielify_payroll_config_v1';

export function loadPayrollConfig(): ConfigNomina {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { defaultRates: { ...DEFAULT_PAYROLL_RATES }, byWorker: {} };
    }
    const parsed = JSON.parse(raw);
    const d = parsed?.defaultRates || {};
    const sanitize = (obj: Partial<TarifasNomina> | undefined): TarifasNomina => ({
      pintar: Number.isFinite(Number(obj?.pintar)) ? Number(obj?.pintar) : DEFAULT_PAYROLL_RATES.pintar,
      reparar: Number.isFinite(Number(obj?.reparar)) ? Number(obj?.reparar) : DEFAULT_PAYROLL_RATES.reparar,
      sustituir: Number.isFinite(Number(obj?.sustituir)) ? Number(obj?.sustituir) : DEFAULT_PAYROLL_RATES.sustituir,
      difuminar: Number.isFinite(Number(obj?.difuminar)) ? Number(obj?.difuminar) : DEFAULT_PAYROLL_RATES.difuminar,
      pulir: Number.isFinite(Number(obj?.pulir)) ? Number(obj?.pulir) : DEFAULT_PAYROLL_RATES.pulir,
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

export function getWorkerRates(workerName: string, config: ConfigNomina): TarifasNomina {
  return config.byWorker[workerName] || config.defaultRates;
}

export interface WorkerPayrollRow {
  trabajador: string;
  hasCustomRates: boolean;
  rates: TarifasNomina;
  jobsCompleted: number;
  jobsOpen: number;
  counts: Record<AccionCarroceria, number>;
  subtotals: Record<AccionCarroceria, number>;
  totalPanels: number;
  totalEur: number;
  jobs: {
    id: string;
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

  const getOrCreate = (name: string): WorkerPayrollRow => {
    const clean = (name || '').trim() || 'Sin asignar';
    const existing = map.get(clean);
    if (existing) return existing;
    const rates = getWorkerRates(clean, config);
    const created: WorkerPayrollRow = {
      trabajador: clean,
      hasCustomRates: Boolean(config.byWorker[clean]),
      rates,
      jobsCompleted: 0,
      jobsOpen: 0,
      counts: { pintar: 0, reparar: 0, sustituir: 0, difuminar: 0, pulir: 0 },
      subtotals: { pintar: 0, reparar: 0, sustituir: 0, difuminar: 0, pulir: 0 },
      totalPanels: 0,
      totalEur: 0,
      jobs: [],
    };
    map.set(clean, created);
    return created;
  };

  for (const h of hojas) {
    if (!includeOpen && h.estado !== 'terminada') continue;
    if (monthKey !== 'all') {
      const mk = getWorkOrderMonthKey(h);
      if (mk !== monthKey) continue;
    }

    const row = getOrCreate(h.trabajador);
    if (h.estado === 'terminada') row.jobsCompleted += 1;
    else row.jobsOpen += 1;

    let jobEarned = 0;
    for (const pz of h.piezas) {
      const actions: AccionCarroceria[] =
        pz.acciones && pz.acciones.length > 0 ? pz.acciones : ['pintar'];
      const blendOnly = actions.length === 1 && actions[0] === 'difuminar';
      row.totalPanels += blendOnly ? 0.5 : 1;

      for (const act of actions) {
        const rate = row.rates[act] ?? 0;
        row.counts[act] += 1;
        row.subtotals[act] = Math.round((row.subtotals[act] + rate) * 100) / 100;
        jobEarned += rate;
      }
    }

    jobEarned = Math.round(jobEarned * 100) / 100;
    row.totalEur = Math.round((row.totalEur + jobEarned) * 100) / 100;
    row.jobs.push({
      id: h.id,
      matricula: h.matricula,
      marca: h.marca,
      fecha: h.fechaTerminada || h.fechaEntrega || h.fechaRecepcion,
      estado: h.estado,
      piezasCount: h.piezas.length,
      earnedEur: jobEarned,
    });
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

  const header =
    lang === 'en'
      ? [
          'Period',
          'Technician',
          'Completed jobs',
          'Panels',
          'Paint ops',
          'Paint (€)',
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
          'Hojas terminadas',
          'Piezas',
          'Pintar (uds)',
          'Pintar (€)',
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
    lines.push(
      [
        periodLabel,
        r.trabajador,
        r.jobsCompleted,
        lang === 'es' ? String(r.totalPanels).replace('.', ',') : String(r.totalPanels),
        r.counts.pintar,
        fmtNum(r.subtotals.pintar),
        r.counts.reparar,
        fmtNum(r.subtotals.reparar),
        r.counts.sustituir,
        fmtNum(r.subtotals.sustituir),
        r.counts.difuminar,
        fmtNum(r.subtotals.difuminar),
        r.counts.pulir,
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
      fmtNum(grandTotal),
    ]
      .map(q)
      .join(sep)
  );

  return '\uFEFF' + lines.join('\r\n');
}
