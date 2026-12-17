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
  RolTecnico,
} from '../types/bielify';

export const DEFAULT_WORKSHOP_TECHS = ['Carlos', 'Raúl', 'Miguel Ángel'];

export const ROLE_META: Record<
  RolTecnico,
  { es: string; en: string; shortEs: string; shortEn: string }
> = {
  chapista: {
    es: 'Chapista',
    en: 'Body tech',
    shortEs: 'Chapa',
    shortEn: 'Body',
  },
  preparador: {
    es: 'Preparador',
    en: 'Prep tech',
    shortEs: 'Prep.',
    shortEn: 'Prep',
  },
  pintor: {
    es: 'Pintor',
    en: 'Painter',
    shortEs: 'Pintor',
    shortEn: 'Paint',
  },
  pulidor: {
    es: 'Pulidor',
    en: 'Polisher',
    shortEs: 'Pulido',
    shortEn: 'Polish',
  },
};

export function roleLabel(role: RolTecnico, lang: Lang): string {
  return lang === 'en' ? ROLE_META[role].en : ROLE_META[role].es;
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

export function hasMultiRoleTechnicians(
  h: Pick<HojaTrabajo, 'chapista' | 'preparador' | 'pintor' | 'pulidor'>
): boolean {
  return Boolean(
    (h.chapista && h.chapista.trim()) ||
      (h.preparador && h.preparador.trim()) ||
      (h.pintor && h.pintor.trim()) ||
      (h.pulidor && h.pulidor.trim())
  );
}

export function getHojaRoleEntries(
  h: Pick<HojaTrabajo, 'chapista' | 'preparador' | 'pintor' | 'pulidor'>
): { role: RolTecnico; name: string }[] {
  const out: { role: RolTecnico; name: string }[] = [];
  if (h.chapista?.trim()) out.push({ role: 'chapista', name: h.chapista.trim() });
  if (h.preparador?.trim()) out.push({ role: 'preparador', name: h.preparador.trim() });
  if (h.pintor?.trim()) out.push({ role: 'pintor', name: h.pintor.trim() });
  if (h.pulidor?.trim()) out.push({ role: 'pulidor', name: h.pulidor.trim() });
  return out;
}

/**
 * Clean human-readable summary of all technicians assigned to a work order.
 * Used as fallback display and compact lists.
 */
export function formatHojaTechnicians(
  h: Pick<HojaTrabajo, 'trabajador' | 'chapista' | 'preparador' | 'pintor' | 'pulidor'>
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
 * Supabase persists all roles even before dedicated DB columns are added.
 */
export function encodeHojaTrabajadorForDb(h: HojaTrabajo): string | null {
  const parts: string[] = [];
  if (h.chapista?.trim()) parts.push(`Chapista: ${h.chapista.trim()}`);
  if (h.preparador?.trim()) parts.push(`Preparador: ${h.preparador.trim()}`);
  if (h.pintor?.trim()) parts.push(`Pintor: ${h.pintor.trim()}`);
  if (h.pulidor?.trim()) parts.push(`Pulidor: ${h.pulidor.trim()}`);
  if (parts.length > 0) return parts.join(' | ');
  return h.trabajador?.trim() || null;
}

/**
 * Restores per-role assignments from either dedicated DB columns or the encoded
 * `trabajador` column, staying 100% compatible with legacy single-tech rows.
 */
export function parseHojaRolesFromRow(r: {
  trabajador?: string | null;
  chapista?: string | null;
  preparador?: string | null;
  pintor?: string | null;
  pulidor?: string | null;
}): {
  trabajador: string;
  chapista?: string;
  preparador?: string;
  pintor?: string;
  pulidor?: string;
} {
  let chapista = r.chapista?.trim() || undefined;
  let preparador = r.preparador?.trim() || undefined;
  let pintor = r.pintor?.trim() || undefined;
  let pulidor = r.pulidor?.trim() || undefined;
  const raw = (r.trabajador || '').trim();

  if (
    !chapista &&
    !preparador &&
    !pintor &&
    !pulidor &&
    /\b(Chapista|Preparador|Pintor|Pulidor):/i.test(raw)
  ) {
    for (const seg of raw.split('|')) {
      const m = seg.trim().match(/^(Chapista|Preparador|Pintor|Pulidor)\s*:\s*(.+)$/i);
      if (!m) continue;
      const key = m[1].toLowerCase();
      const val = m[2].trim();
      if (!val) continue;
      if (key === 'chapista') chapista = val;
      else if (key === 'preparador') preparador = val;
      else if (key === 'pintor') pintor = val;
      else if (key === 'pulidor') pulidor = val;
    }
  }

  const trabajador =
    chapista || preparador || pintor || pulidor
      ? formatHojaTechnicians({ trabajador: raw, chapista, preparador, pintor, pulidor })
      : raw;

  return { trabajador, chapista, preparador, pintor, pulidor };
}

export function hojaMatchesTechnicianQuery(h: HojaTrabajo, q: string): boolean {
  if (!q) return true;
  const fields = [h.trabajador, h.chapista, h.preparador, h.pintor, h.pulidor];
  return fields.some((v) => (v || '').toLowerCase().includes(q));
}

export function getDistinctTechnicians(hojas: HojaTrabajo[]): string[] {
  const set = new Set<string>();
  for (const h of hojas) {
    if (hasMultiRoleTechnicians(h)) {
      if (h.chapista?.trim()) set.add(h.chapista.trim());
      if (h.preparador?.trim()) set.add(h.preparador.trim());
      if (h.pintor?.trim()) set.add(h.pintor.trim());
      if (h.pulidor?.trim()) set.add(h.pulidor.trim());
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

/**
 * Splits a work order's panels and operations cleanly across each assigned role
 * so Analytics and Monthly Payroll credit every technician separately.
 *
 * Rules:
 * - Mirrors (retrovisores) ALWAYS count as 0.5 panel.
 * - Polishing (pulir) is tracked separately (role: 'pulidor'), even when done by
 *   the same person; if marked uncounted (`contarPulido === false`), it is excluded.
 */
export function attributeHojaWork(h: HojaTrabajo): RoleWorkAttribution[] {
  const emptyActions = (): Record<AccionCarroceria, number> => ({
    pintar: 0,
    reparar: 0,
    sustituir: 0,
    difuminar: 0,
    pulir: 0,
  });

  const roundHalf = (n: number) => Math.round(n * 2) / 2;

  // Separate counted polish calculation (always separate from bodywork/paint)
  let countedPolishUnits = 0;
  for (const pz of h.piezas) {
    if (isPolishCounted(pz)) {
      countedPolishUnits += isMirrorPanel(pz) ? 0.5 : 1;
    }
  }
  countedPolishUnits = roundHalf(countedPolishUnits);

  if (!hasMultiRoleTechnicians(h)) {
    const out: RoleWorkAttribution[] = [];
    const actions = emptyActions();
    let panels = 0;
    for (const pz of h.piezas) {
      if (isPolishOnly(pz)) continue;
      const list: AccionCarroceria[] =
        pz.acciones && pz.acciones.length > 0 ? pz.acciones : ['pintar'];
      const w = panelWeight(pz);
      panels += w;
      const opWeight = isMirrorPanel(pz) ? 0.5 : 1;
      for (const a of list) {
        if (a === 'pulir') continue; // counted separately below
        actions[a] = roundHalf(actions[a] + opWeight);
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
      const polActions = emptyActions();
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

  // 1. Chapista: body repair & part replacement panels/actions (mirrors = 0.5)
  if (h.chapista?.trim()) {
    const actions = emptyActions();
    let panels = 0;
    for (const pz of h.piezas) {
      const hasRep = pz.acciones.includes('reparar');
      const hasSust = pz.acciones.includes('sustituir');
      if (hasRep || hasSust) {
        const w = isMirrorPanel(pz) ? 0.5 : 1;
        panels += w;
        if (hasRep) actions.reparar = roundHalf(actions.reparar + w);
        if (hasSust) actions.sustituir = roundHalf(actions.sustituir + w);
      }
    }
    if (panels > 0) {
      out.push({
        name: h.chapista.trim(),
        role: 'chapista',
        panels: roundHalf(panels),
        actions,
        prepOps: 0,
        prepBlendOps: 0,
      });
    }
  }

  // 2. Preparador: preparation work on paint/blend panels (mirrors = 0.5)
  if (h.preparador?.trim()) {
    const actions = emptyActions();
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
        name: h.preparador.trim(),
        role: 'preparador',
        panels: roundHalf(panels),
        actions,
        prepOps: roundHalf(prepOps),
        prepBlendOps: roundHalf(prepBlendOps),
      });
    }
  }

  // 3. Pintor: painting & blending panels (mirrors = 0.5; polish tracked separately)
  if (h.pintor?.trim()) {
    const actions = emptyActions();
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
        name: h.pintor.trim(),
        role: 'pintor',
        panels: roundHalf(panels),
        actions,
        prepOps: 0,
        prepBlendOps: 0,
      });
    }
  }

  // 4. Pulidor: separate job for counted polishes (even when performed by same technician)
  if (countedPolishUnits > 0) {
    const polishTech =
      h.pulidor?.trim() ||
      h.pintor?.trim() ||
      h.preparador?.trim() ||
      h.chapista?.trim() ||
      (h.trabajador || '').trim() ||
      'Sin asignar';
    const polActions = emptyActions();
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
