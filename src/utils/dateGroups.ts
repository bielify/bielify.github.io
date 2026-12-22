import { formatIsoDayHeading } from './madridDate';
import { Lang } from '../types/bielify';

export type DateSortOrder = 'desc' | 'asc';

/**
 * Encabezado de cada día: «Hoy», «Ayer», «Mañana» o «Jueves, 10 de diciembre»
 * (incluye año solo si no es el actual en Europe/Madrid).
 * Mismo formato en Pedidos, Inspecciones y Área de trabajo.
 */
export function etiquetaDia(iso: string, lang: Lang): string {
  return formatIsoDayHeading(iso, lang);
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
