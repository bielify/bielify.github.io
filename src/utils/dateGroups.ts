import { daysSince } from '../data/seedData';
import { Lang } from '../types/bielify';

export type DateSortOrder = 'desc' | 'asc';

/**
 * Encabezado de cada día: «Hoy», «Ayer» o «Jueves, 10 de diciembre»
 * (incluye año solo si no es el actual). Mismo formato en Pedidos, Inspecciones y Área de trabajo.
 */
export function etiquetaDia(iso: string, lang: Lang): string {
  const clean = (iso || '').slice(0, 10);
  if (!clean) return lang === 'en' ? 'No date' : 'Sin fecha';
  const diff = daysSince(clean);
  if (diff === 0) return lang === 'en' ? 'Today' : 'Hoy';
  if (diff === 1) return lang === 'en' ? 'Yesterday' : 'Ayer';
  const [y, m, d] = clean.split('-').map(Number);
  if (!y || !m || !d) return clean;
  const texto = new Date(y, m - 1, d).toLocaleDateString(
    lang === 'en' ? 'en-GB' : 'es-ES',
    {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      ...(y !== new Date().getFullYear() ? { year: 'numeric' as const } : {}),
    }
  );
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * Agrupa elementos por día (YYYY-MM-DD) y ordena los días según `order`
 * ('desc' = más recientes primero, 'asc' = más antiguos primero).
 * Mantiene el orden relativo dentro de cada día.
 */
export function agruparPorDia<T>(
  items: T[],
  fecha: (x: T) => string,
  order: DateSortOrder = 'desc'
): { dia: string; items: T[] }[] {
  const mapa = new Map<string, T[]>();
  for (const x of items) {
    const k = (fecha(x) || '').slice(0, 10);
    const lista = mapa.get(k);
    if (lista) lista.push(x);
    else mapa.set(k, [x]);
  }
  return [...mapa.entries()]
    .sort((a, b) => {
      if (!a[0] && !b[0]) return 0;
      if (!a[0]) return 1;
      if (!b[0]) return -1;
      return order === 'desc' ? b[0].localeCompare(a[0]) : a[0].localeCompare(b[0]);
    })
    .map(([dia, lista]) => ({ dia, items: lista }));
}
