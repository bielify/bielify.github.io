import React from 'react';
import { Info } from 'lucide-react';
import { formatEur } from '../utils/format';
import { Lang } from '../types/bielify';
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
  /** Importe en euros (formateado con Intl según idioma). */
  importe?: number;
  /** Idioma para formateo Intl del importe. */
  lang?: Lang;
  /** Unidad pequeña detrás de la cifra (p. ej. «piezas»). */
  unidad?: React.ReactNode;
  nota?: React.ReactNode;
  /** Detalle contextual revelado solo al pasar el cursor sobre la tarjeta (estilo Granola). */
  pista?: string;
  tono?: TonoDato;
  /** Disposición de la tarjeta: vertical (por defecto) u horizontal con cifra grande a la derecha. */
  disposicion?: 'vertical' | 'horizontal';
  onClick?: () => void;
}

export const TarjetaDato: React.FC<TarjetaDatoProps> = ({
  etiqueta,
  valor,
  importe,
  lang = 'es',
  unidad,
  nota,
  pista,
  tono = 'normal',
  disposicion = 'vertical',
  onClick,
}) => {
  const tipkit = useOptionalTipKit();
  const visiblePista = !tipkit || tipkit.enabled ? pista : undefined;
  const isHorizontal = disposicion === 'horizontal';
  const isCurrency = importe !== undefined;

  const contenido = (
    <>
      {isHorizontal ? (
        <div className="p-4 sm:p-5 h-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
          <div className="min-w-0 flex-1 flex flex-col justify-between gap-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="text-[13px] text-[var(--muted)] font-medium leading-snug">
                {etiqueta}
              </div>
              {visiblePista && (
                <Info
                  className="w-3.5 h-3.5 text-[var(--accent)] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 shrink-0"
                  aria-hidden="true"
                />
              )}
            </div>
            {nota && (
              <div className="text-[12px] leading-snug text-[var(--faint)]">{nota}</div>
            )}
          </div>
          <div
            className={`font-data font-semibold leading-none tabular whitespace-nowrap shrink-0 sm:text-right tracking-[-0.02em] ${
              isCurrency
                ? 'text-[22px] sm:text-[24px] xl:text-[28px]'
                : 'text-[28px] sm:text-[34px] xl:text-[40px]'
            } ${COLOR_CIFRA[tono]}`}
          >
            {isCurrency ? formatEur(importe, lang) : valor}
            {unidad && (
              <span className="ml-1.5 text-[14px] font-normal text-[var(--muted)]">{unidad}</span>
            )}
          </div>
        </div>
      ) : (
        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[13px] text-[var(--muted)] font-medium truncate">{etiqueta}</div>
            {visiblePista && (
              <Info
                className="w-3.5 h-3.5 text-[var(--accent)] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 shrink-0"
                aria-hidden="true"
              />
            )}
          </div>
          <div
            className={`mt-2 font-data text-[22px] sm:text-[26px] font-semibold leading-none tabular whitespace-nowrap ${COLOR_CIFRA[tono]}`}
          >
            {isCurrency ? formatEur(importe, lang) : valor}
            {unidad && (
              <span className="ml-1.5 text-[14px] font-normal text-[var(--muted)]">{unidad}</span>
            )}
          </div>
          {nota && <div className="mt-2 text-[12px] leading-snug text-[var(--faint)]">{nota}</div>}
        </div>
      )}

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

export interface BloqueDatoUnificadoProps {
  etiqueta: React.ReactNode;
  valor?: React.ReactNode;
  importe?: number;
  lang?: Lang;
  unidad?: React.ReactNode;
  nota?: React.ReactNode;
  pista?: string;
  tono?: TonoDato;
  onClick?: () => void;
  /** 0-based position inside the 4-section unified bar for responsive divider placement. */
  indice: number;
}

/** Sección individual dentro de una barra unificada dividida por líneas verticales finas. */
export const BloqueDatoUnificado: React.FC<BloqueDatoUnificadoProps> = ({
  etiqueta,
  valor,
  importe,
  lang = 'es',
  unidad,
  nota,
  pista,
  tono = 'normal',
  onClick,
  indice,
}) => {
  const tipkit = useOptionalTipKit();
  const visiblePista = !tipkit || tipkit.enabled ? pista : undefined;
  const isCurrency = importe !== undefined;

  // Dividers stay cleanly inset inside the parent .tarjeta p-4 sm:p-6 padding,
  // matching SupplierSavingsCard (seamless 2x2 cross on <lg, 4 columns with vertical lines on lg+).
  // Use max-lg:border-t (not bare border-t) so .tarjeta > .border-t::before never draws a top rule on desktop.
  const dividerClasses =
    indice === 0
      ? 'pb-4 pr-4 sm:pb-5 sm:pr-5 lg:pb-0 lg:pr-6'
      : indice === 1
      ? 'border-l border-[var(--line-soft)] pb-4 pl-4 sm:pb-5 sm:pl-5 lg:pb-0 lg:px-6'
      : indice === 2
      ? 'max-lg:border-t lg:border-l border-[var(--line-soft)] pt-4 pr-4 sm:pt-5 sm:pr-5 lg:pt-0 lg:px-6'
      : 'max-lg:border-t border-l border-[var(--line-soft)] pt-4 pl-4 sm:pt-5 sm:pl-5 lg:pt-0 lg:pl-6';

  const contenido = (
    <>
      <div className="space-y-2.5 w-full">
        <div className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)] group-hover:text-[var(--ink)] transition-colors leading-snug">
          {etiqueta}
        </div>

        <div
          className={`font-data text-[24px] sm:text-[26px] font-bold tracking-tight leading-none tabular whitespace-nowrap ${COLOR_CIFRA[tono]}`}
        >
          {isCurrency ? formatEur(importe, lang) : valor}
          {unidad && (
            <span className="ml-1.5 text-[13px] font-normal text-[var(--muted)]">{unidad}</span>
          )}
        </div>

        {nota && (
          <p className="text-[12.5px] sm:text-[13px] text-[var(--muted)] leading-snug">{nota}</p>
        )}
      </div>

      {visiblePista && (
        <span
          role="note"
          className="no-print pointer-events-none absolute left-0 right-0 top-full mt-3 z-30 rounded-[12px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_12px_28px_rgba(13,15,18,0.14)] px-3 py-2.5 flex items-start gap-2 text-[12px] leading-snug text-[var(--ink-secondary)] opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-150 whitespace-normal"
        >
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--accent)]" aria-hidden="true" />
          <span>{visiblePista}</span>
        </span>
      )}
    </>
  );

  const clase = `group relative min-w-0 text-left flex flex-col justify-between ${dividerClasses}`;

  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={`${clase} cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]`}
    >
      {contenido}
    </button>
  ) : (
    <div className={clase}>{contenido}</div>
  );
};

/** Contenedor único con 4 secciones separadas por líneas verticales finas (estilo tarjeta de ahorro). */
export const BarraDatosUnificada: React.FC<{ etiqueta: string; children: React.ReactNode }> = ({
  etiqueta,
  children,
}) => (
  <section aria-label={etiqueta} className="tarjeta p-4 sm:p-6 grid grid-cols-2 lg:grid-cols-4">
    {children}
  </section>
);

