import {
  isBlendOnly,
  isMirrorPanel,
  isPolishCounted,
  isPolishOnly,
  panelWeight,
} from '../data/seedData';
import {
  AccionCarroceria,
  HojaTrabajo,
  Lang,
  PiezaTrabajo,
  RolConfigurado,
  RolTecnico,
} from '../types/bielify';
import {
  BUILTIN_ROLES,
  isMechanicalAction,
  slugifyRoleId,
} from './workshopConfig';

export const DEFAULT_WORKSHOP_TECHS = ['Carlos', 'Raúl', 'Miguel Ángel'];

export const ROLE_META: Record<
  string,
  { es: string; en: string; shortEs: string; shortEn: string }
> = Object.fromEntries(
  Object.values(BUILTIN_ROLES).map((r) => [
    r.id,
    { es: r.labelEs, en: r.labelEn, shortEs: r.shortEs, shortEn: r.shortEn },
  ])
);

const LABEL_TO_CANONICAL_ROLE: Record<string, string> = {
  chapista: 'chapista',
  'body tech': 'chapista',
  preparador: 'preparador',
  'prep tech': 'preparador',
  pintor: 'pintor',
  painter: 'pintor',
  pulidor: 'pulidor',
  polisher: 'pulidor',
  mecanico: 'mecanico',
  'mecánico': 'mecanico',
  mechanic: 'mecanico',
  electricista: 'electricista',
  'auto electrician': 'electricista',
  diagnosis: 'diagnosis',
  diagnostics: 'diagnosis',
  diagnostico: 'diagnosis',
  'diagnóstico': 'diagnosis',
};

export function roleLabel(
  role: RolTecnico,
  lang: Lang,
  configuredRoles?: RolConfigurado[]
): string {
  const custom = configuredRoles?.find((r) => r.id === role);
  if (custom) return lang === 'en' ? custom.labelEn : custom.labelEs;
  const builtin = ROLE_META[role];
  if (builtin) return lang === 'en' ? builtin.en : builtin.es;
  // Pretty fallback for custom slugs
  const readable = String(role).replace(/_/g, ' ').trim();
  return readable ? readable.charAt(0).toUpperCase() + readable.slice(1) : String(role);
}

export function hasBodyRepairWork(piezas: PiezaTrabajo[]): boolean {
  return piezas.some((p) =>
    p.acciones.some((a) => a === 'reparar' || a === 'sustituir')
  );
}

export function hasPaintWork(piezas: PiezaTrabajo[]): boolean {
  return piezas.some(
    (p) =>
      p.acciones.length === 0 ||
      p.acciones.some((a) => a === 'pintar' || a === 'difuminar')
  );
}

export function hasAnyPolishWork(piezas: PiezaTrabajo[]): boolean {
  return piezas.some((p) => p.acciones.includes('pulir'));
}

export function hasCountedPolishWork(piezas: PiezaTrabajo[]): boolean {
  return piezas.some((p) => isPolishCounted(p));
}

export function hasMechanicalWork(piezas: PiezaTrabajo[]): boolean {
  return piezas.some((p) => p.acciones.some((a) => isMechanicalAction(a)));
}

export function getHojaDepartment(
  h: Pick<
    HojaTrabajo,
    'departamento' | 'chapista' | 'preparador' | 'pintor' | 'pulidor' | 'rolesAsignados' | 'piezas'
  >
): 'carroceria' | 'mecanica' {
  if (h.departamento === 'mecanica' || h.departamento === 'carroceria') {
    return h.departamento;
  }
  const roleMap = getNormalizedRoleMap(h);
  const hasMechRole = Boolean(
    roleMap.mecanico || roleMap.electricista || roleMap.diagnosis
  );
  const hasBodyRole = Boolean(
    roleMap.chapista || roleMap.preparador || roleMap.pintor || roleMap.pulidor
  );
  if (hasMechRole && !hasBodyRole) return 'mecanica';
  if (hasMechanicalWork(h.piezas) && !hasBodyRole) return 'mecanica';
  return 'carroceria';
}

export function getNormalizedRoleMap(
  h: Pick<
    HojaTrabajo,
    'chapista' | 'preparador' | 'pintor' | 'pulidor' | 'rolesAsignados'
  >
): Record<string, string> {
  const map: Record<string, string> = {};
  if (h.chapista?.trim()) map.chapista = h.chapista.trim();
  if (h.preparador?.trim()) map.preparador = h.preparador.trim();
  if (h.pintor?.trim()) map.pintor = h.pintor.trim();
  if (h.pulidor?.trim()) map.pulidor = h.pulidor.trim();
  if (h.rolesAsignados) {
    for (const [k, v] of Object.entries(h.rolesAsignados)) {
      const cleanKey = k.trim();
      const cleanVal = (v || '').trim();
      if (cleanKey && cleanVal) {
        map[cleanKey] = cleanVal;
      }
    }
  }
  return map;
}

export function hasMultiRoleTechnicians(
  h: Pick<
    HojaTrabajo,
    'chapista' | 'preparador' | 'pintor' | 'pulidor' | 'rolesAsignados'
  >
): boolean {
  return Object.keys(getNormalizedRoleMap(h)).length > 0;
}

export function getHojaRoleEntries(
  h: Pick<
    HojaTrabajo,
    'chapista' | 'preparador' | 'pintor' | 'pulidor' | 'rolesAsignados'
  >
): { role: RolTecnico; name: string }[] {
  const map = getNormalizedRoleMap(h);
  const preferredOrder = [
    'chapista',
    'preparador',
    'pintor',
    'pulidor',
    'mecanico',
    'electricista',
    'diagnosis',
  ];
  const out: { role: RolTecnico; name: string }[] = [];
  const seen = new Set<string>();
  for (const key of preferredOrder) {
    if (map[key]) {
      out.push({ role: key, name: map[key] });
      seen.add(key);
    }
  }
  for (const [key, val] of Object.entries(map)) {
    if (!seen.has(key) && val) {
      out.push({ role: key, name: val });
    }
  }
  return out;
}

/**
 * Clean human-readable summary of all technicians assigned to a work order.
 * Used as fallback display and compact lists.
 */
export function formatHojaTechnicians(
  h: Pick<
    HojaTrabajo,
    'trabajador' | 'chapista' | 'preparador' | 'pintor' | 'pulidor' | 'rolesAsignados'
  >
): string {
  const entries = getHojaRoleEntries(h);
  if (entries.length === 0) return (h.trabajador || '').trim() || '—';
  const unique: string[] = [];
  for (const e of entries) {
    if (!unique.includes(e.name)) unique.push(e.name);
  }
  return unique.join(' · ');
}

/**
 * Encodes per-role assignments cleanly into the `trabajador` TEXT column so
 * Supabase persists all bodywork, mechanical, and custom roles with zero DB migrations.
 */
export function encodeHojaTrabajadorForDb(
  h: HojaTrabajo,
  configuredRoles?: RolConfigurado[]
): string | null {
  const entries = getHojaRoleEntries(h);
  if (entries.length > 0) {
    return entries
      .map((e) => `${roleLabel(e.role, 'es', configuredRoles)}: ${e.name}`)
      .join(' | ');
  }
  return h.trabajador?.trim() || null;
}

/**
 * Restores per-role assignments from either dedicated DB columns or the encoded
 * `trabajador` column, staying 100% compatible with legacy single-tech rows
 * and any configurable mechanical or custom roles.
 */
export function parseHojaRolesFromRow(r: {
  trabajador?: string | null;
  chapista?: string | null;
  preparador?: string | null;
  pintor?: string | null;
  pulidor?: string | null;
  rolesAsignados?: Record<string, string> | null;
}): {
  trabajador: string;
  chapista?: string;
  preparador?: string;
  pintor?: string;
  pulidor?: string;
  rolesAsignados?: Record<string, string>;
} {
  let chapista = r.chapista?.trim() || undefined;
  let preparador = r.preparador?.trim() || undefined;
  let pintor = r.pintor?.trim() || undefined;
  let pulidor = r.pulidor?.trim() || undefined;
  const rolesAsignados: Record<string, string> = {};

  if (r.rolesAsignados && typeof r.rolesAsignados === 'object') {
    for (const [k, v] of Object.entries(r.rolesAsignados)) {
      if (k.trim() && v?.trim()) rolesAsignados[k.trim()] = v.trim();
    }
  }
  if (chapista) rolesAsignados.chapista = chapista;
  if (preparador) rolesAsignados.preparador = preparador;
  if (pintor) rolesAsignados.pintor = pintor;
  if (pulidor) rolesAsignados.pulidor = pulidor;

  const raw = (r.trabajador || '').trim();

  if (raw.includes(':')) {
    const segs = raw.split('|');
    let parsedAny = false;
    for (const seg of segs) {
      const m = seg.trim().match(/^([^:|]{2,32})\s*:\s*(.+)$/);
      if (!m) continue;
      const rawRole = m[1].trim();
      const val = m[2].trim();
      if (!val) continue;
      const normalizedKey =
        LABEL_TO_CANONICAL_ROLE[rawRole.toLowerCase()] || slugifyRoleId(rawRole);
      if (!rolesAsignados[normalizedKey]) {
        rolesAsignados[normalizedKey] = val;
      }
      if (normalizedKey === 'chapista' && !chapista) chapista = val;
      else if (normalizedKey === 'preparador' && !preparador) preparador = val;
      else if (normalizedKey === 'pintor' && !pintor) pintor = val;
      else if (normalizedKey === 'pulidor' && !pulidor) pulidor = val;
      parsedAny = true;
    }
    if (!parsedAny && Object.keys(rolesAsignados).length === 0) {
      return { trabajador: raw };
    }
  }

  const hasRoles = Object.keys(rolesAsignados).length > 0;
  const trabajador = hasRoles
    ? formatHojaTechnicians({
        trabajador: raw,
        chapista,
        preparador,
        pintor,
        pulidor,
        rolesAsignados,
      })
    : raw;

  return {
    trabajador,
    chapista,
    preparador,
    pintor,
    pulidor,
    rolesAsignados: hasRoles ? rolesAsignados : undefined,
  };
}

export function hojaMatchesTechnicianQuery(h: HojaTrabajo, q: string): boolean {
  if (!q) return true;
  const fields = [
    h.trabajador,
    ...getHojaRoleEntries(h).map((e) => e.name),
  ];
  return fields.some((v) => (v || '').toLowerCase().includes(q));
}

export function getDistinctTechnicians(hojas: HojaTrabajo[]): string[] {
  const set = new Set<string>();
  for (const h of hojas) {
    const entries = getHojaRoleEntries(h);
    if (entries.length > 0) {
      for (const e of entries) {
        if (e.name) set.add(e.name);
      }
    } else if (h.trabajador?.trim()) {
      set.add(h.trabajador.trim());
    }
  }
  for (const def of DEFAULT_WORKSHOP_TECHS) {
    if (set.size === 0) set.add(def);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
}

export interface RoleWorkAttribution {
  name: string;
  role: RolTecnico | 'general';
  panels: number;
  actions: Record<AccionCarroceria, number>;
  prepOps: number;
  prepBlendOps: number;
}

export function emptyActionsRecord(): Record<AccionCarroceria, number> {
  return {
    pintar: 0,
    reparar: 0,
    sustituir: 0,
    difuminar: 0,
    pulir: 0,
    mantenimiento: 0,
    diagnostico: 0,
    reparacion_mecanica: 0,
    electricidad: 0,
    frenos_neumaticos: 0,
  };
}

/**
 * Splits a work order's panels and operations cleanly across each assigned role
 * (bodywork, mechanical, and custom roles) so Analytics and Monthly Payroll
 * credit every technician separately.
 */
export function attributeHojaWork(h: HojaTrabajo): RoleWorkAttribution[] {
  const roundHalf = (n: number) => Math.round(n * 2) / 2;

  // Separate counted polish calculation (always separate from bodywork/paint)
  let countedPolishUnits = 0;
  for (const pz of h.piezas) {
    if (isPolishCounted(pz)) {
      countedPolishUnits += isMirrorPanel(pz) ? 0.5 : 1;
    }
  }
  countedPolishUnits = roundHalf(countedPolishUnits);

  const roleMap = getNormalizedRoleMap(h);
  const roleKeys = Object.keys(roleMap);

  if (roleKeys.length === 0) {
    const out: RoleWorkAttribution[] = [];
    const actions = emptyActionsRecord();
    let panels = 0;
    for (const pz of h.piezas) {
      if (isPolishOnly(pz)) continue;
      const list: AccionCarroceria[] =
        pz.acciones && pz.acciones.length > 0 ? pz.acciones : ['pintar'];
      const w = panelWeight(pz);
      panels += w;
      const opWeight = isMirrorPanel(pz) ? 0.5 : 1;
      for (const a of list) {
        if (a === 'pulir') continue;
        actions[a] = roundHalf((actions[a] || 0) + opWeight);
      }
    }
    const baseName = (h.trabajador || '').trim() || 'Sin asignar';
    if (panels > 0) {
      out.push({
        name: baseName,
        role: 'general',
        panels: roundHalf(panels),
        actions,
        prepOps: 0,
        prepBlendOps: 0,
      });
    }
    if (countedPolishUnits > 0) {
      const polActions = emptyActionsRecord();
      polActions.pulir = countedPolishUnits;
      out.push({
        name: baseName,
        role: 'pulidor',
        panels: 0,
        actions: polActions,
        prepOps: 0,
        prepBlendOps: 0,
      });
    }
    return out;
  }

  const out: RoleWorkAttribution[] = [];
  const hasChapista = Boolean(roleMap.chapista);
  const hasPreparador = Boolean(roleMap.preparador);
  const hasPintor = Boolean(roleMap.pintor);
  const hasElectricista = Boolean(roleMap.electricista);
  const hasDiagnosis = Boolean(roleMap.diagnosis);
  const hasMecanico = Boolean(roleMap.mecanico);

  // 1. Chapista: body repair & part replacement panels/actions (mirrors = 0.5)
  if (hasChapista) {
    const actions = emptyActionsRecord();
    let panels = 0;
    for (const pz of h.piezas) {
      const hasRep = pz.acciones.includes('reparar');
      const hasSust =
        pz.acciones.includes('sustituir') &&
        (!hasMecanico || !pz.acciones.some((a) => isMechanicalAction(a)));
      if (hasRep || hasSust) {
        const w = isMirrorPanel(pz) ? 0.5 : 1;
        panels += w;
        if (hasRep) actions.reparar = roundHalf(actions.reparar + w);
        if (hasSust) actions.sustituir = roundHalf(actions.sustituir + w);
      }
    }
    if (panels > 0) {
      out.push({
        name: roleMap.chapista,
        role: 'chapista',
        panels: roundHalf(panels),
        actions,
        prepOps: 0,
        prepBlendOps: 0,
      });
    }
  }

  // 2. Preparador: preparation work on paint/blend panels (mirrors = 0.5)
  if (hasPreparador) {
    const actions = emptyActionsRecord();
    let panels = 0;
    let prepOps = 0;
    let prepBlendOps = 0;
    for (const pz of h.piezas) {
      if (isPolishOnly(pz)) continue;
      const list: AccionCarroceria[] =
        pz.acciones && pz.acciones.length > 0 ? pz.acciones : ['pintar'];
      const hasPaint = list.some((a) => a === 'pintar' || a === 'difuminar');
      if (!hasPaint) continue;
      const mirror = isMirrorPanel(pz);
      const blendOnly = isBlendOnly(pz);
      const w = mirror ? 0.5 : blendOnly ? 0.5 : 1;
      panels += w;
      if (blendOnly && !mirror) prepBlendOps += 1;
      else prepOps += mirror ? 0.5 : 1;
    }
    if (panels > 0) {
      out.push({
        name: roleMap.preparador,
        role: 'preparador',
        panels: roundHalf(panels),
        actions,
        prepOps: roundHalf(prepOps),
        prepBlendOps: roundHalf(prepBlendOps),
      });
    }
  }

  // 3. Pintor: painting & blending panels (mirrors = 0.5; polish tracked separately)
  if (hasPintor) {
    const actions = emptyActionsRecord();
    let panels = 0;
    for (const pz of h.piezas) {
      if (isPolishOnly(pz)) continue;
      const list: AccionCarroceria[] =
        pz.acciones && pz.acciones.length > 0 ? pz.acciones : ['pintar'];
      const hasPaint = list.some((a) => a === 'pintar' || a === 'difuminar');
      if (!hasPaint) continue;
      const mirror = isMirrorPanel(pz);
      const blendOnly = isBlendOnly(pz);
      const w = mirror ? 0.5 : blendOnly ? 0.5 : 1;
      panels += w;
      const opW = mirror ? 0.5 : 1;
      if (list.includes('pintar')) actions.pintar = roundHalf(actions.pintar + opW);
      if (list.includes('difuminar')) actions.difuminar = roundHalf(actions.difuminar + opW);
    }
    if (panels > 0) {
      out.push({
        name: roleMap.pintor,
        role: 'pintor',
        panels: roundHalf(panels),
        actions,
        prepOps: 0,
        prepBlendOps: 0,
      });
    }
  }

  // 4. Mecánico: mechanical repair, maintenance, brakes/tires, and mechanical part replacement
  if (hasMecanico) {
    const actions = emptyActionsRecord();
    let items = 0;
    const mechOwned: AccionCarroceria[] = [
      'mantenimiento',
      'reparacion_mecanica',
      'frenos_neumaticos',
    ];
    if (!hasChapista) mechOwned.push('sustituir', 'reparar');
    if (!hasElectricista) mechOwned.push('electricidad');
    if (!hasDiagnosis) mechOwned.push('diagnostico');

    for (const pz of h.piezas) {
      if (isPolishOnly(pz)) continue;
      const list = pz.acciones || [];
      const matched = list.filter((a) => mechOwned.includes(a));
      if (matched.length > 0) {
        items += 1;
        for (const a of matched) {
          actions[a] = roundHalf(actions[a] + 1);
        }
      } else if (
        list.includes('sustituir') &&
        list.some((a) => isMechanicalAction(a))
      ) {
        items += 1;
        actions.sustituir = roundHalf(actions.sustituir + 1);
      }
    }
    // If a mechanic is assigned to a work order whose items had no explicit mechanical tags and no bodywork techs exist, credit all non-polish items
    if (items === 0 && !hasChapista && !hasPreparador && !hasPintor && !hasElectricista && !hasDiagnosis) {
      for (const pz of h.piezas) {
        if (isPolishOnly(pz)) continue;
        items += 1;
        const list = pz.acciones && pz.acciones.length > 0 ? pz.acciones : ['reparacion_mecanica' as AccionCarroceria];
        for (const a of list) {
          if (a === 'pulir') continue;
          actions[a] = roundHalf(actions[a] + 1);
        }
      }
    }
    if (items > 0) {
      out.push({
        name: roleMap.mecanico,
        role: 'mecanico',
        panels: roundHalf(items),
        actions,
        prepOps: 0,
        prepBlendOps: 0,
      });
    }
  }

  // 5. Electricista: electrical work (and diagnostics if no separate Diagnosis tech is assigned)
  if (hasElectricista) {
    const actions = emptyActionsRecord();
    let items = 0;
    const owned: AccionCarroceria[] = ['electricidad'];
    if (!hasDiagnosis) owned.push('diagnostico');
    for (const pz of h.piezas) {
      const matched = (pz.acciones || []).filter((a) => owned.includes(a));
      if (matched.length > 0) {
        items += 1;
        for (const a of matched) {
          actions[a] = roundHalf(actions[a] + 1);
        }
      }
    }
    if (items > 0) {
      out.push({
        name: roleMap.electricista,
        role: 'electricista',
        panels: roundHalf(items),
        actions,
        prepOps: 0,
        prepBlendOps: 0,
      });
    }
  }

  // 6. Diagnosis: diagnostic work
  if (hasDiagnosis) {
    const actions = emptyActionsRecord();
    let items = 0;
    for (const pz of h.piezas) {
      if ((pz.acciones || []).includes('diagnostico')) {
        items += 1;
        actions.diagnostico = roundHalf(actions.diagnostico + 1);
      }
    }
    if (items > 0) {
      out.push({
        name: roleMap.diagnosis,
        role: 'diagnosis',
        panels: roundHalf(items),
        actions,
        prepOps: 0,
        prepBlendOps: 0,
      });
    }
  }

  // 7. Custom user-configured roles (e.g. Instalador, Wrapping, Lunas)
  const builtinHandled = new Set([
    'chapista',
    'preparador',
    'pintor',
    'pulidor',
    'mecanico',
    'electricista',
    'diagnosis',
  ]);
  for (const [roleId, techName] of Object.entries(roleMap)) {
    if (builtinHandled.has(roleId) || !techName) continue;
    const actions = emptyActionsRecord();
    let items = 0;
    for (const pz of h.piezas) {
      if (isPolishOnly(pz)) continue;
      items += panelWeight(pz);
      const list = pz.acciones && pz.acciones.length > 0 ? pz.acciones : ['reparacion_mecanica' as AccionCarroceria];
      for (const a of list) {
        if (a === 'pulir') continue;
        actions[a] = roundHalf(actions[a] + (isMirrorPanel(pz) ? 0.5 : 1));
      }
    }
    if (items > 0) {
      out.push({
        name: techName,
        role: roleId,
        panels: roundHalf(items),
        actions,
        prepOps: 0,
        prepBlendOps: 0,
      });
    }
  }

  // 8. Pulidor: separate job for counted polishes (even when performed by same technician)
  if (countedPolishUnits > 0) {
    const polishTech =
      roleMap.pulidor ||
      roleMap.pintor ||
      roleMap.preparador ||
      roleMap.chapista ||
      roleMap.mecanico ||
      Object.values(roleMap)[0] ||
      (h.trabajador || '').trim() ||
      'Sin asignar';
    const polActions = emptyActionsRecord();
    polActions.pulir = countedPolishUnits;
    out.push({
      name: polishTech,
      role: 'pulidor',
      panels: 0,
      actions: polActions,
      prepOps: 0,
      prepBlendOps: 0,
    });
  }

  return out;
}
