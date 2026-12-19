import { HojaTrabajo } from '../types/bielify';
import { DEFAULT_WORKSHOP_TECHS, hasMultiRoleTechnicians } from './workOrderRoles';

const STORAGE_KEY = 'bielify_workshop_technicians_v1';

export interface WorkshopTechniciansState {
  added: string[];
  removed: string[];
}

function normKey(name: string): string {
  return name.trim().toLowerCase();
}

export function sanitizeTechniciansState(raw: unknown): WorkshopTechniciansState {
  const parsed = raw && typeof raw === 'object' ? (raw as any) : {};
  const added = Array.isArray(parsed?.added)
    ? parsed.added.map((x: unknown) => String(x || '').trim()).filter(Boolean)
    : [];
  const removed = Array.isArray(parsed?.removed)
    ? parsed.removed.map((x: unknown) => String(x || '').trim()).filter(Boolean)
    : [];
  return { added, removed };
}

export function loadWorkshopTechniciansState(): WorkshopTechniciansState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { added: [], removed: [] };
    return sanitizeTechniciansState(JSON.parse(raw));
  } catch {
    return { added: [], removed: [] };
  }
}

export function saveWorkshopTechniciansState(state: WorkshopTechniciansState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearWorkshopTechniciansState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function addTechnicianToState(
  prev: WorkshopTechniciansState,
  rawName: string
): WorkshopTechniciansState {
  const clean = rawName.trim();
  if (!clean) return prev;
  const key = normKey(clean);
  const removed = prev.removed.filter((r) => normKey(r) !== key);
  const alreadyAdded = prev.added.some((a) => normKey(a) === key);
  const added = alreadyAdded ? prev.added : [...prev.added, clean];
  const next = { added, removed };
  saveWorkshopTechniciansState(next);
  return next;
}

export function removeTechnicianFromState(
  prev: WorkshopTechniciansState,
  rawName: string
): WorkshopTechniciansState {
  const clean = rawName.trim();
  if (!clean) return prev;
  const key = normKey(clean);
  const added = prev.added.filter((a) => normKey(a) !== key);
  const alreadyRemoved = prev.removed.some((r) => normKey(r) === key);
  const removed = alreadyRemoved ? prev.removed : [...prev.removed, clean];
  const next = { added, removed };
  saveWorkshopTechniciansState(next);
  return next;
}

/**
 * Returns the active workshop technician roster for selectors & team management:
 * merges default techs, techs seen in existing work orders, and manually added techs,
 * while excluding any technician the owner has explicitly removed.
 */
export function getActiveWorkshopTechnicians(
  hojas: HojaTrabajo[],
  state: WorkshopTechniciansState
): string[] {
  const removedKeys = new Set(state.removed.map(normKey));
  const map = new Map<string, string>();

  const consider = (raw?: string) => {
    const clean = (raw || '').trim();
    if (!clean) return;
    const key = normKey(clean);
    if (removedKeys.has(key)) return;
    if (!map.has(key)) map.set(key, clean);
  };

  for (const name of state.added) consider(name);

  for (const h of hojas) {
    if (hasMultiRoleTechnicians(h)) {
      consider(h.chapista);
      consider(h.preparador);
      consider(h.pintor);
      consider(h.pulidor);
      if (h.rolesAsignados) {
        Object.values(h.rolesAsignados).forEach((v) => consider(v));
      }
    } else {
      consider(h.trabajador);
    }
  }

  for (const def of DEFAULT_WORKSHOP_TECHS) consider(def);

  return Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'es'));
}
