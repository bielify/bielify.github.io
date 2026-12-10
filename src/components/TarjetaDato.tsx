import React from 'react';
import { formatEur } from '../data/seedData';

// ============================================================
//  Tarjeta de cifra (resúmenes de Inicio, Pedidos y Análisis).
//  Etiqueta pequeña en mayúsculas y en color, cifra grande y una
//  línea gris de contexto. Los importes van con los céntimos en
//  pequeño: «451,51 €» → 451 grande + «,51 €» en gris.
// ============================================================

export type TonoDato = 'normal' | 'retraso' | 'ok';

const COLOR_ETIQUETA: Record<TonoDato, string> = {
  normal: 'text-[var(--accent-ink)]',
  retraso: 'text-[var(--st-late)]',
  ok: 'text-[var(--st-ok)]',
};

const COLOR_CIFRA: Record<TonoDato, string> = {
  normal: 'text-[var(--ink)]',
  retraso: 'text-[var(--st-late)]',
  ok: 'text-[var(--st-ok)]',
};

interface TarjetaDatoProps {
  etiqueta: React.ReactNode;
  /** Número o texto ya formateado. Si se pasa `importe`, se ignora. */
  valor?: React.ReactNode;
  /** Importe en euros: se pinta con los céntimos en pequeño. */
  importe?: number;
  /** Unidad pequeña detrás de la cifra (p. ej. «piezas»). */
  unidad?: React.ReactNode;
  nota?: React.ReactNode;
  tono?: TonoDato;
  onClick?: () => void;
}

const Importe: React.FC<{ cantidad: number }> = ({ cantidad }) => {
  const texto = formatEur(cantidad);
  const coma = texto.lastIndexOf(',');
  if (coma < 0) return <>{texto}</>;
  return (
    <>
      {texto.slice(0, coma)}
      <small className="text-[16px] sm:text-[18px] font-semibold tracking-normal text-[var(--faint)]">
        {texto.slice(coma)}
      </small>
    </>
  );
};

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
      <div
        className={`text-[10px] sm:text-[12px] font-bold uppercase tracking-[0.02em] sm:tracking-[0.04em] leading-tight ${COLOR_ETIQUETA[tono]}`}
      >
        {etiqueta}
      </div>
      <div
        className={`mt-2 font-data text-[28px] sm:text-[46px] font-bold leading-none tracking-[-0.02em] tabular whitespace-nowrap ${COLOR_CIFRA[tono]}`}
      >
        {importe !== undefined ? <Importe cantidad={importe} /> : valor}
        {unidad && (
          <span className="ml-1.5 text-[14px] sm:text-[16px] font-medium tracking-normal text-[var(--muted)]">
            {unidad}
          </span>
        )}
      </div>
      {nota && (
        <div className="mt-2 text-[12px] sm:text-[14px] leading-snug text-[var(--muted)]">{nota}</div>
      )}
    </>
  );

  const clase =
    'min-w-0 text-left bg-[var(--surface)] rounded-2xl sm:rounded-3xl px-3 pt-4 pb-3 sm:p-6 shadow-[0_2px_14px_rgba(19,20,16,0.06)]';

  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={`${clase} transition-shadow hover:shadow-[0_4px_20px_rgba(19,20,16,0.10)] focus-visible:outline-2 focus-visible:outline-[var(--ink)]`}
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
