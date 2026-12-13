import React from 'react';
import { HelpCircle } from 'lucide-react';
import { formatEur } from '../data/seedData';

// ============================================================
//  Tarjeta de cifra (resúmenes de Hoy, Pedidos y Análisis).
//  Misma letra y tamaños que el resto de datos de la app; la
//  tarjeta usa el estilo común (.tarjeta: 14 px y sombra suave)
//  y admite una pista contextual al pasar el cursor (`pista`).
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
  /** Pista contextual que aparece al pasar el cursor por encima de la tarjeta. */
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
  const contenido = (
    <>
      <div className="flex items-center justify-between gap-2">
        <div className="text-[13px] text-[var(--muted)] font-medium truncate">{etiqueta}</div>
        {pista && (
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
      {(nota || pista) && (
        <div className="relative mt-2 min-h-[34px]">
          {nota && (
            <div
              className={`text-[12px] leading-snug text-[var(--faint)] transition-opacity duration-150 ${
                pista ? 'group-hover:opacity-0 group-focus-visible:opacity-0' : ''
              }`}
            >
              {nota}
            </div>
          )}
          {pista && (
            <div
              role="note"
              className="absolute inset-0 text-[11.5px] leading-[1.35] font-medium text-[var(--accent-ink)] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 line-clamp-2"
            >
              {pista}
            </div>
          )}
        </div>
      )}
    </>
  );

  const clase = 'tarjeta group relative min-w-0 text-left p-4 sm:p-5';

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
