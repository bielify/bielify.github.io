import React from 'react';
import { ArrowUpRight, Info } from 'lucide-react';
import { formatEur } from '../data/seedData';
import { useOptionalTipKit } from '../tipkit';

// ============================================================
//  Tarjeta de cifra (resúmenes de Inicio, Pedidos y Análisis).
//  Limpia en reposo; al pasar el cursor revela un pequeño
//  detalle flotante estilo Granola (#02) sin ocupar espacio fijo.
// ============================================================

export type TonoDato = 'normal' | 'retraso' | 'ok';

const COLOR_CIFRA: Record<TonoDato, string> = {
  normal: 'text-[var(--ink)]',
  retraso: 'text-[var(--st-late)]',
  ok: 'text-[var(--st-ok)]',
};

interface TarjetaDatoProps {
  etiqueta: React.ReactNode;
  /** Número o texto ya formateado. Si se pasa `importe`, se ignora. */
  valor?: React.ReactNode;
  /** Importe en euros (formato español). */
  importe?: number;
  /** Unidad pequeña detrás de la cifra (p. ej. «piezas»). */
  unidad?: React.ReactNode;
  nota?: React.ReactNode;
  /** Detalle contextual revelado solo al pasar el cursor sobre la tarjeta (estilo Granola). */
  pista?: string;
  tono?: TonoDato;
  onClick?: () => void;
}

export const TarjetaDato: React.FC<TarjetaDatoProps> = ({
  etiqueta,
  valor,
  importe,
  unidad,
  nota,
  pista,
  tono = 'normal',
  onClick,
}) => {
  const tipkit = useOptionalTipKit();
  const visiblePista = !tipkit || tipkit.enabled ? pista : undefined;

  const contenido = (
    <>
      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[13px] text-[var(--muted)] font-medium truncate">{etiqueta}</div>
          <div className="flex items-center gap-1.5 shrink-0">
            {visiblePista && (
              <Info
                className="w-3.5 h-3.5 text-[var(--accent)] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 shrink-0"
                aria-hidden="true"
              />
            )}
            {onClick && (
              <span
                aria-hidden="true"
                className="w-6 h-6 rounded-[7px] bg-[var(--surface-subtle)] group-hover:bg-[var(--surface)] border border-transparent group-hover:border-[var(--line)] grid place-items-center text-[var(--muted)] group-hover:text-[var(--ink)] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            )}
          </div>
        </div>
        <div
          className={`mt-2 font-data text-[22px] sm:text-[26px] font-semibold leading-none tabular whitespace-nowrap ${COLOR_CIFRA[tono]}`}
        >
          {importe !== undefined ? formatEur(importe) : valor}
          {unidad && (
            <span className="ml-1.5 text-[14px] font-normal text-[var(--muted)]">{unidad}</span>
          )}
        </div>
        {nota && <div className="mt-2 text-[12px] leading-snug text-[var(--faint)]">{nota}</div>}
      </div>

      {visiblePista && (
        <span
          role="note"
          className="no-print pointer-events-none absolute left-2 right-2 top-full mt-2 z-30 rounded-[12px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_12px_28px_rgba(13,15,18,0.14)] px-3 py-2.5 flex items-start gap-2 text-[12px] leading-snug text-[var(--ink-secondary)] opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-150 whitespace-normal"
        >
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--accent)]" aria-hidden="true" />
          <span>{visiblePista}</span>
        </span>
      )}
    </>
  );

  const clase =
    'tarjeta group relative min-w-0 text-left flex flex-col justify-between';

  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={`${clase} tarjeta-pulsable cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ink)]`}
    >
      {contenido}
    </button>
  ) : (
    <div className={clase}>{contenido}</div>
  );
};

/** Rejilla de tarjetas de cifra: 2 columnas en móvil, 4 en escritorio. */
export const RejillaDatos: React.FC<{ etiqueta: string; children: React.ReactNode }> = ({
  etiqueta,
  children,
}) => (
  <section aria-label={etiqueta} className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
    {children}
  </section>
);
