import {
  AccionCarroceria,
  ConfigTaller,
  Lang,
  RolConfigurado,
  TipoTaller,
} from '../types/bielify';

export const BUILTIN_ROLES: Record<string, RolConfigurado> = {
  chapista: {
    id: 'chapista',
    labelEs: 'Chapista',
    labelEn: 'Body tech',
    shortEs: 'Chapa',
    shortEn: 'Body',
    builtin: true,
  },
  preparador: {
    id: 'preparador',
    labelEs: 'Preparador',
    labelEn: 'Prep tech',
    shortEs: 'Prep.',
    shortEn: 'Prep',
    builtin: true,
  },
  pintor: {
    id: 'pintor',
    labelEs: 'Pintor',
    labelEn: 'Painter',
    shortEs: 'Pintor',
    shortEn: 'Paint',
    builtin: true,
  },
  pulidor: {
    id: 'pulidor',
    labelEs: 'Pulidor',
    labelEn: 'Polisher',
    shortEs: 'Pulido',
    shortEn: 'Polish',
    builtin: true,
  },
  mecanico: {
    id: 'mecanico',
    labelEs: 'Mecánico',
    labelEn: 'Mechanic',
    shortEs: 'Mecán.',
    shortEn: 'Mech.',
    builtin: true,
  },
  electricista: {
    id: 'electricista',
    labelEs: 'Electricista',
    labelEn: 'Auto electrician',
    shortEs: 'Electr.',
    shortEn: 'Elec.',
    builtin: true,
  },
  diagnosis: {
    id: 'diagnosis',
    labelEs: 'Diagnosis',
    labelEn: 'Diagnostics',
    shortEs: 'Diag.',
    shortEn: 'Diag.',
    builtin: true,
  },
};

export interface WorkTypeMeta {
  id: AccionCarroceria;
  labelEs: string;
  labelEn: string;
  shortEs: string;
  shortEn: string;
  category: 'carroceria' | 'mecanica';
}

export const ALL_WORK_TYPES: WorkTypeMeta[] = [
  {
    id: 'reparar',
    labelEs: 'Reparar chapa',
    labelEn: 'Body repair',
    shortEs: 'Reparar',
    shortEn: 'Repair',
    category: 'carroceria',
  },
  {
    id: 'sustituir',
    labelEs: 'Sustituir pieza',
    labelEn: 'Replace part',
    shortEs: 'Sustituir',
    shortEn: 'Replace',
    category: 'carroceria',
  },
  {
    id: 'pintar',
    labelEs: 'Pintar',
    labelEn: 'Paint',
    shortEs: 'Pintar',
    shortEn: 'Paint',
    category: 'carroceria',
  },
  {
    id: 'difuminar',
    labelEs: 'Difuminar (0,5)',
    labelEn: 'Blend (0.5)',
    shortEs: 'Difuminar (0,5)',
    shortEn: 'Blend (0.5)',
    category: 'carroceria',
  },
  {
    id: 'pulir',
    labelEs: 'Pulir',
    labelEn: 'Polish',
    shortEs: 'Pulir',
    shortEn: 'Polish',
    category: 'carroceria',
  },
  {
    id: 'mantenimiento',
    labelEs: 'Mantenimiento',
    labelEn: 'Service / Maint.',
    shortEs: 'Mant.',
    shortEn: 'Service',
    category: 'mecanica',
  },
  {
    id: 'diagnostico',
    labelEs: 'Diagnosis',
    labelEn: 'Diagnostics',
    shortEs: 'Diagnosis',
    shortEn: 'Diag.',
    category: 'mecanica',
  },
  {
    id: 'reparacion_mecanica',
    labelEs: 'Reparación mecánica',
    labelEn: 'Mechanical repair',
    shortEs: 'Mecánica',
    shortEn: 'Mech. repair',
    category: 'mecanica',
  },
  {
    id: 'electricidad',
    labelEs: 'Electricidad',
    labelEn: 'Electrical',
    shortEs: 'Electricidad',
    shortEn: 'Electrical',
    category: 'mecanica',
  },
  {
    id: 'frenos_neumaticos',
    labelEs: 'Frenos y neumáticos',
    labelEn: 'Brakes & tires',
    shortEs: 'Frenos/Neum.',
    shortEn: 'Brakes/Tires',
    category: 'mecanica',
  },
];

export const WORK_TYPE_MAP: Record<AccionCarroceria, WorkTypeMeta> = ALL_WORK_TYPES.reduce(
  (acc, wt) => {
    acc[wt.id] = wt;
    return acc;
  },
  {} as Record<AccionCarroceria, WorkTypeMeta>
);

export function workTypeLabel(
  action: AccionCarroceria,
  lang: Lang,
  short = true
): string {
  const meta = WORK_TYPE_MAP[action];
  if (!meta) return action;
  if (short) return lang === 'en' ? meta.shortEn : meta.shortEs;
  return lang === 'en' ? meta.labelEn : meta.labelEs;
}

export const BODYWORK_WORK_TYPES: AccionCarroceria[] = [
  'reparar',
  'sustituir',
  'pintar',
  'difuminar',
  'pulir',
];

export const MECHANICAL_WORK_TYPES: AccionCarroceria[] = [
  'mantenimiento',
  'diagnostico',
  'reparacion_mecanica',
  'electricidad',
  'frenos_neumaticos',
  'sustituir',
];

export const MECHANICAL_QUICK_JOBS: {
  labelEs: string;
  labelEn: string;
  actions: AccionCarroceria[];
}[] = [
  {
    labelEs: 'Revisión y cambio de aceite / filtros',
    labelEn: 'Oil & filter service',
    actions: ['mantenimiento'],
  },
  {
    labelEs: 'Pastillas y discos de freno',
    labelEn: 'Brake pads & discs',
    actions: ['frenos_neumaticos', 'sustituir'],
  },
  {
    labelEs: 'Diagnosis OBD / avería electrónica',
    labelEn: 'OBD diagnostics / electrical fault',
    actions: ['diagnostico', 'electricidad'],
  },
  {
    labelEs: 'Kit de distribución / embrague',
    labelEn: 'Timing belt / clutch kit',
    actions: ['reparacion_mecanica', 'sustituir'],
  },
  {
    labelEs: 'Suspensión y dirección',
    labelEn: 'Suspension & steering',
    actions: ['reparacion_mecanica'],
  },
  {
    labelEs: 'Neumáticos y alineación',
    labelEn: 'Tires & alignment',
    actions: ['frenos_neumaticos'],
  },
];

export function buildShopPreset(tipoTaller: TipoTaller): ConfigTaller {
  if (tipoTaller === 'mecanica') {
    return {
      tipoTaller: 'mecanica',
      roles: [
        BUILTIN_ROLES.mecanico,
        BUILTIN_ROLES.electricista,
        BUILTIN_ROLES.diagnosis,
      ],
      tiposTrabajo: [...MECHANICAL_WORK_TYPES],
    };
  }
  if (tipoTaller === 'mixto') {
    return {
      tipoTaller: 'mixto',
      roles: [
        BUILTIN_ROLES.chapista,
        BUILTIN_ROLES.preparador,
        BUILTIN_ROLES.pintor,
        BUILTIN_ROLES.pulidor,
        BUILTIN_ROLES.mecanico,
        BUILTIN_ROLES.electricista,
        BUILTIN_ROLES.diagnosis,
      ],
      tiposTrabajo: ALL_WORK_TYPES.map((w) => w.id),
    };
  }
  return {
    tipoTaller: 'carroceria',
    roles: [
      BUILTIN_ROLES.chapista,
      BUILTIN_ROLES.preparador,
      BUILTIN_ROLES.pintor,
      BUILTIN_ROLES.pulidor,
    ],
    tiposTrabajo: [...BODYWORK_WORK_TYPES],
  };
}

export function slugifyRoleId(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'rol';
}

export function createCustomRole(label: string): RolConfigurado {
  const clean = label.trim();
  const id = slugifyRoleId(clean);
  if (BUILTIN_ROLES[id]) return BUILTIN_ROLES[id];
  return {
    id,
    labelEs: clean,
    labelEn: clean,
    shortEs: clean.length > 10 ? clean.slice(0, 9) + '.' : clean,
    shortEn: clean.length > 10 ? clean.slice(0, 9) + '.' : clean,
    builtin: false,
  };
}

const STORAGE_KEY_PREFIX = 'bielify_workshop_config_v1';

function storageKey(scopeId?: string): string {
  return scopeId ? `${STORAGE_KEY_PREFIX}:${scopeId}` : STORAGE_KEY_PREFIX;
}

export function loadWorkshopConfig(scopeId?: string): ConfigTaller {
  try {
    const raw =
      localStorage.getItem(storageKey(scopeId)) ||
      localStorage.getItem(STORAGE_KEY_PREFIX);
    if (!raw) return buildShopPreset('carroceria');
    const parsed = JSON.parse(raw) as Partial<ConfigTaller>;
    const tipo: TipoTaller =
      parsed.tipoTaller === 'mecanica' ||
      parsed.tipoTaller === 'mixto' ||
      parsed.tipoTaller === 'carroceria'
        ? parsed.tipoTaller
        : 'carroceria';
    const fallback = buildShopPreset(tipo);
    const roles =
      Array.isArray(parsed.roles) && parsed.roles.length > 0
        ? parsed.roles.filter((r) => r && typeof r.id === 'string' && r.id.trim())
        : fallback.roles;
    const validActions = new Set<string>(ALL_WORK_TYPES.map((w) => w.id));
    const tiposTrabajo =
      Array.isArray(parsed.tiposTrabajo) && parsed.tiposTrabajo.length > 0
        ? (parsed.tiposTrabajo.filter((a) => validActions.has(a)) as AccionCarroceria[])
        : fallback.tiposTrabajo;
    return {
      tipoTaller: tipo,
      roles,
      tiposTrabajo: tiposTrabajo.length > 0 ? tiposTrabajo : fallback.tiposTrabajo,
    };
  } catch {
    return buildShopPreset('carroceria');
  }
}

export function saveWorkshopConfig(config: ConfigTaller, scopeId?: string): void {
  try {
    const serialized = JSON.stringify(config);
    localStorage.setItem(storageKey(scopeId), serialized);
    if (scopeId) {
      localStorage.setItem(STORAGE_KEY_PREFIX, serialized);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function isMechanicalAction(action: AccionCarroceria): boolean {
  return (
    action === 'mantenimiento' ||
    action === 'diagnostico' ||
    action === 'reparacion_mecanica' ||
    action === 'electricidad' ||
    action === 'frenos_neumaticos'
  );
}
