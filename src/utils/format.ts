import { Lang } from '../types/bielify';

export interface PluralForms {
  es: readonly [singular: string, plural: string];
  en: readonly [singular: string, plural: string];
}

export const PLURAL_UNITS = {
  inspeccion: { es: ['inspección', 'inspecciones'], en: ['inspection', 'inspections'] },
  inspeccionRegistrada: {
    es: ['inspección registrada', 'inspecciones registradas'],
    en: ['active inspection', 'active inspections'],
  },
  vehiculo: { es: ['vehículo', 'vehículos'], en: ['vehicle', 'vehicles'] },
  coche: { es: ['coche', 'coches'], en: ['car', 'cars'] },
  pieza: { es: ['pieza', 'piezas'], en: ['part', 'parts'] },
  piezaCarroceria: { es: ['pieza', 'piezas'], en: ['panel', 'panels'] },
  piezaCarroceriaAsignada: {
    es: ['pieza de carrocería en curso', 'piezas de carrocería en curso'],
    en: ['active body panel', 'active body panels'],
  },
  piezaDistinta: {
    es: ['pieza distinta', 'piezas distintas'],
    en: ['distinct part', 'distinct parts'],
  },
  piezaPedida: {
    es: ['pieza pedida', 'piezas pedidas'],
    en: ['ordered part', 'ordered parts'],
  },
  piezaLista: {
    es: ['pieza lista', 'piezas listas'],
    en: ['quoted part', 'quoted parts'],
  },
  piezaPendienteEnviar: {
    es: ['pieza pendiente de enviar', 'piezas pendientes de enviar'],
    en: ['part pending to send', 'parts pending to send'],
  },
  pedida: { es: ['pedida', 'pedidas'], en: ['ordered', 'ordered'] },
  pendienteEnviar: {
    es: ['pendiente de enviar', 'pendientes de enviar'],
    en: ['pending to send', 'pending to send'],
  },
  hoja: { es: ['hoja', 'hojas'], en: ['work order', 'work orders'] },
  hojaCorta: { es: ['hoja', 'hojas'], en: ['sheet', 'sheets'] },
  hojaAbierta: {
    es: ['hoja abierta', 'hojas abiertas'],
    en: ['open work order', 'open work orders'],
  },
  hojaTerminada: {
    es: ['terminada', 'terminadas'],
    en: ['completed', 'completed'],
  },
  pedido: { es: ['pedido', 'pedidos'], en: ['order', 'orders'] },
  retraso: { es: ['retraso', 'retrasos'], en: ['delay', 'delays'] },
  cita: { es: ['cita', 'citas'], en: ['appointment', 'appointments'] },
  nota: { es: ['nota', 'notas'], en: ['note', 'notes'] },
  dia: { es: ['día', 'días'], en: ['day', 'days'] },
  mes: { es: ['mes', 'meses'], en: ['month', 'months'] },
  proveedor: { es: ['proveedor', 'proveedores'], en: ['supplier', 'suppliers'] },
  tecnico: { es: ['técnico', 'técnicos'], en: ['worker', 'workers'] },
  pulido: { es: ['pulido', 'pulidos'], en: ['polish', 'polishes'] },
  vez: { es: ['vez', 'veces'], en: ['time', 'times'] },
  comparativa: {
    es: ['comparativa pedida', 'comparativas pedidas'],
    en: ['ordered comparison', 'ordered comparisons'],
  },
  avisoPospuesto: {
    es: ['aviso pospuesto', 'avisos pospuestos'],
    en: ['alert snoozed', 'alerts snoozed'],
  },
  panelCarroceriaDetectado: {
    es: ['panel de carrocería detectado', 'paneles de carrocería detectados'],
    en: ['bodywork panel detected', 'bodywork panels detected'],
  },
  mensajeProveedor: {
    es: ['mensaje por proveedor agrupado', 'mensajes por proveedor agrupados'],
    en: ['supplier message grouped', 'supplier messages grouped'],
  },
  pintada: { es: ['pintada', 'pintadas'], en: ['painted', 'painted'] },
  preparada: { es: ['preparada', 'preparadas'], en: ['prepped', 'prepped'] },
} as const satisfies Record<string, PluralForms>;

export type PluralUnitKey = keyof typeof PLURAL_UNITS;

export function getLocale(lang: Lang = 'es'): 'es-ES' | 'en-GB' {
  return lang === 'en' ? 'en-GB' : 'es-ES';
}

/**
 * Formats a number using Intl.NumberFormat for the active interface language.
 * Uses `es-ES` in Spanish (comma decimal separator) and `en-GB` in English.
 */
export function formatNumber(
  value: number,
  lang: Lang = 'es',
  options?: Intl.NumberFormatOptions
): string {
  const n = Number(value);
  const safe = Number.isFinite(n) ? n : 0;
  return new Intl.NumberFormat(getLocale(lang), options).format(safe);
}

/**
 * Formats a percentage value (where 17.8 represents 17.8%) via Intl.NumberFormat.
 * In `es-ES` produces "17,8 %"; in `en-GB` produces "17.8%".
 */
export function formatPct(
  value: number,
  lang: Lang = 'es',
  options: { minimumFractionDigits?: number; maximumFractionDigits?: number } = {}
): string {
  const n = Number(value);
  const safe = Number.isFinite(n) ? n : 0;
  const minimumFractionDigits = options.minimumFractionDigits ?? 0;
  const maximumFractionDigits =
    options.maximumFractionDigits ?? Math.max(minimumFractionDigits, 2);
  return new Intl.NumberFormat(getLocale(lang), {
    style: 'percent',
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(safe / 100);
}

/**
 * Formats a euro amount via Intl.NumberFormat for the active interface language.
 */
export function formatEur(
  amount: number,
  lang: Lang = 'es',
  options: { minimumFractionDigits?: number; maximumFractionDigits?: number } = {}
): string {
  const n = Number(amount);
  const safe = Number.isFinite(n) ? n : 0;
  const minimumFractionDigits = options.minimumFractionDigits ?? 2;
  const maximumFractionDigits = options.maximumFractionDigits ?? 2;
  return new Intl.NumberFormat(getLocale(lang), {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(safe);
}

/**
 * Formats bodywork panel counts rounded to nearest 0.5 using Intl.NumberFormat.
 */
export function formatPanelCount(n: number, lang: Lang = 'es'): string {
  const rounded = Math.round((Number(n) || 0) * 2) / 2;
  if (Number.isInteger(rounded)) {
    return formatNumber(rounded, lang, { maximumFractionDigits: 0 });
  }
  return formatNumber(rounded, lang, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

/**
 * One shared singular/plural word selector for ES and EN.
 * Exact ±1 selects singular; 0, fractional values (0.5, 1.5, 2.5), and >= 2 select plural.
 */
export function pluralize(
  count: number,
  unit: PluralUnitKey | PluralForms,
  lang: Lang = 'es'
): string {
  const forms = typeof unit === 'string' ? PLURAL_UNITS[unit] : unit;
  const n = Number(count);
  const isSingular = Number.isFinite(n) && Math.abs(n) === 1;
  return lang === 'en'
    ? isSingular
      ? forms.en[0]
      : forms.en[1]
    : isSingular
    ? forms.es[0]
    : forms.es[1];
}

/**
 * Formats a count together with its localized singular/plural label using Intl.NumberFormat.
 * Examples:
 * - formatCount(1, 'inspeccion', 'es') -> "1 inspección"
 * - formatCount(2, 'inspeccion', 'es') -> "2 inspecciones"
 * - formatCount(1, 'vehiculo', 'es') -> "1 vehículo"
 * - formatCount(1, 'pieza', 'es') -> "1 pieza"
 * - formatCount(1, 'hoja', 'es') -> "1 hoja"
 * - formatCount(1, 'pedida', 'es') -> "1 pedida"
 */
export function formatCount(
  count: number,
  unit: PluralUnitKey | PluralForms,
  lang: Lang = 'es',
  numberOptions?: Intl.NumberFormatOptions
): string {
  return `${formatNumber(count, lang, numberOptions)} ${pluralize(count, unit, lang)}`;
}

function normalizeLabelToken(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

/**
 * Removes a duplicated insurer name from a vehicle's client display string when
 * `seguro.compania` is also displayed in the same row (e.g. "Mutua Madrileña · A. Ruiz"
 * alongside insurer "Mutua Madrileña" -> "A. Ruiz"). Never mutates stored user data.
 */
export function formatClientWithoutDuplicateInsurer(
  cliente?: string | null,
  compania?: string | null
): string {
  const rawClient = (cliente || '').trim();
  if (!rawClient || rawClient === '—') return '';
  const rawInsurer = (compania || '').trim();
  if (!rawInsurer) return rawClient;

  const normInsurer = normalizeLabelToken(rawInsurer);
  if (!normInsurer) return rawClient;

  if (normalizeLabelToken(rawClient) === normInsurer) {
    return '';
  }

  const parts = rawClient
    .split(/\s*[·•|/-]\s*/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length > 1) {
    const filtered = parts.filter((p) => normalizeLabelToken(p) !== normInsurer);
    if (filtered.length !== parts.length) {
      return filtered.join(' · ');
    }
  }

  return rawClient;
}
