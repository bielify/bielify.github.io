import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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

interface PistaPos {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
}

function useFloatingPista(enabled: boolean) {
  const anchorRef = useRef<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<PistaPos | null>(null);

  const computePos = useCallback(() => {
    const el = anchorRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const width = Math.min(Math.max(rect.width - 16, 220), Math.min(320, vw - margin * 2));
    const left = Math.max(margin, Math.min(rect.left + (rect.width - width) / 2, vw - width - margin));
    const spaceBelow = vh - rect.bottom - margin;
    const estimatedH = 88;
    if (spaceBelow < estimatedH && rect.top - margin > spaceBelow) {
      setPos({ bottom: vh - rect.top + 8, left, width });
    } else {
      setPos({ top: rect.bottom + 8, left, width });
    }
  }, []);

  useEffect(() => {
    if (!open || !enabled) return;
    computePos();
    window.addEventListener('scroll', computePos, true);
    window.addEventListener('resize', computePos);
    return () => {
      window.removeEventListener('scroll', computePos, true);
      window.removeEventListener('resize', computePos);
    };
  }, [open, enabled, computePos]);

  const show = () => {
    if (!enabled) return;
    computePos();
    setOpen(true);
  };

  const hide = () => setOpen(false);

  return { anchorRef, open: open && enabled && pos !== null, pos, show, hide };
}

const PistaPortal: React.FC<{ visible: boolean; pos: PistaPos | null; texto?: string }> = ({
  visible,
  pos,
  texto,
}) => {
  if (!visible || !pos || !texto || typeof document === 'undefined') return null;
  return createPortal(
    <span
      role="note"
      style={{
        position: 'fixed',
        top: pos.top,
        bottom: pos.bottom,
        left: pos.left,
        width: pos.width,
      }}
      className="no-print pointer-events-none z-40 rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-popover)] px-3 py-2.5 flex items-start gap-2 text-[12px] leading-snug text-[var(--ink-secondary)] whitespace-normal animate-fade-in"
    >
      <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--accent)]" aria-hidden="true" />
      <span>{texto}</span>
    </span>,
    document.body
  );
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
  const floating = useFloatingPista(Boolean(visiblePista));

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
            className={`mt-2 font-data text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] leading-none tabular whitespace-nowrap ${COLOR_CIFRA[tono]}`}
          >
            {isCurrency ? formatEur(importe, lang) : valor}
            {unidad && (
              <span className="ml-1.5 text-[14px] font-normal text-[var(--muted)]">{unidad}</span>
            )}
          </div>
          {nota && <div className="mt-2 text-[12px] leading-snug text-[var(--faint)]">{nota}</div>}
        </div>
      )}

      <PistaPortal visible={floating.open} pos={floating.pos} texto={visiblePista} />
    </>
  );

  const clase =
    'tarjeta group relative min-w-0 text-left flex flex-col justify-between';

  return onClick ? (
    <button
      ref={(node) => {
        floating.anchorRef.current = node;
      }}
      type="button"
      onClick={onClick}
      onMouseEnter={floating.show}
      onMouseLeave={floating.hide}
      onFocus={floating.show}
      onBlur={floating.hide}
      className={`${clase} tarjeta-pulsable cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ink)]`}
    >
      {contenido}
    </button>
  ) : (
    <div
      ref={(node) => {
        floating.anchorRef.current = node;
      }}
      onMouseEnter={floating.show}
      onMouseLeave={floating.hide}
      className={clase}
    >
      {contenido}
    </div>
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
  const floating = useFloatingPista(Boolean(visiblePista));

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
      <div className="space-y-2 w-full">
        <div className="flex items-center justify-between gap-2 min-w-0">
          <div className="text-[13px] font-medium text-[var(--muted)] group-hover:text-[var(--ink)] transition-colors leading-snug truncate">
            {etiqueta}
          </div>
          {visiblePista && (
            <Info
              className="w-3.5 h-3.5 text-[var(--accent)] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 shrink-0"
              aria-hidden="true"
            />
          )}
        </div>

        <div
          className={`font-data text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] leading-none tabular whitespace-nowrap ${COLOR_CIFRA[tono]}`}
        >
          {isCurrency ? formatEur(importe, lang) : valor}
          {unidad && (
            <span className="ml-1.5 text-[14px] font-normal text-[var(--muted)]">{unidad}</span>
          )}
        </div>

        {nota && (
          <p className="text-[12px] text-[var(--faint)] leading-snug">{nota}</p>
        )}
      </div>

      <PistaPortal visible={floating.open} pos={floating.pos} texto={visiblePista} />
    </>
  );

  const clase = `group relative min-w-0 text-left flex flex-col justify-between ${dividerClasses}`;

  return onClick ? (
    <button
      ref={(node) => {
        floating.anchorRef.current = node;
      }}
      type="button"
      onClick={onClick}
      onMouseEnter={floating.show}
      onMouseLeave={floating.hide}
      onFocus={floating.show}
      onBlur={floating.hide}
      className={`${clase} cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]`}
    >
      {contenido}
    </button>
  ) : (
    <div
      ref={(node) => {
        floating.anchorRef.current = node;
      }}
      onMouseEnter={floating.show}
      onMouseLeave={floating.hide}
      className={clase}
    >
      {contenido}
    </div>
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

