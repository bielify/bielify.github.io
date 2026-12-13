import React from 'react';
import { HelpCircle, Info } from 'lucide-react';
import { formatEur } from '../data/seedData';
import { useShowHints } from './HintTooltip';

// ============================================================
//  Tarjeta de cifra (resúmenes de Inicio, Pedidos y Análisis).
//  Misma letra y tamaños que el resto de datos de la app; la
//  tarjeta usa el estilo común (.tarjeta: 16 px y sombra suave)
//  y muestra su pista completa en el pie sin recortar texto.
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
  /** Pista contextual completa en el pie de la tarjeta (se ilumina al pasar el cursor). */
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
  const showHints = useShowHints();
  const visiblePista = showHints ? pista : undefined;

  const contenido = (
    <>
      <div className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="text-[13px] text-[var(--muted)] font-medium truncate">{etiqueta}</div>
          {visiblePista && (
            <HelpCircle
              className="w-3.5 h-3.5 text-[var(--faint)] group-hover:text-[var(--accent)] transition-colors shrink-0"
              aria-hidden="true"
            />
          )}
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
        <div
          role="note"
          className="px-4 sm:px-5 py-2 border-t border-[var(--line-soft)] bg-[var(--surface-subtle)]/40 group-hover:bg-[var(--accent-soft)]/70 group-focus-visible:bg-[var(--accent-soft)]/70 flex items-start gap-1.5 text-[11.5px] leading-snug text-[var(--faint)] group-hover:text-[var(--accent-ink)] group-focus-visible:text-[var(--accent-ink)] transition-colors duration-200 whitespace-normal"
        >
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--faint)] group-hover:text-[var(--accent)] group-focus-visible:text-[var(--accent)] transition-colors duration-200" />
          <span>{visiblePista}</span>
        </div>
      )}
    </>
  );

  const clase =
    'tarjeta group relative overflow-hidden min-w-0 text-left flex flex-col justify-between';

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
