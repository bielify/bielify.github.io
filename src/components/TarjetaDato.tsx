import React from 'react';
import { formatEur } from '../data/seedData';

// ============================================================
//  Tarjeta de cifra (resúmenes de Inicio, Pedidos y Análisis).
//  Misma letra y tamaños que el resto de datos de la app; la
//  tarjeta usa el estilo común (.tarjeta: 24 px y sombra suave).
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
  tono?: TonoDato;
  onClick?: () => void;
}

export const TarjetaDato: React.FC<TarjetaDatoProps> = ({
  etiqueta,
  valor,
  importe,
  unidad,
  nota,
  tono = 'normal',
  onClick,
}) => {
  const contenido = (
    <>
      <div className="text-[13px] text-[var(--muted)] font-medium">{etiqueta}</div>
      <div
        className={`mt-2 font-data text-[22px] sm:text-[26px] font-semibold leading-none tabular whitespace-nowrap ${COLOR_CIFRA[tono]}`}
      >
        {importe !== undefined ? formatEur(importe) : valor}
        {unidad && (
          <span className="ml-1.5 text-[14px] font-normal text-[var(--muted)]">{unidad}</span>
        )}
      </div>
      {nota && <div className="mt-2 text-[12px] leading-snug text-[var(--faint)]">{nota}</div>}
    </>
  );

  const clase = 'tarjeta min-w-0 text-left p-4 sm:p-5';

  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={`${clase} tarjeta-pulsable focus-visible:outline-2 focus-visible:outline-[var(--ink)]`}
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
