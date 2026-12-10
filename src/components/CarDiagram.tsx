import React, { useEffect, useRef, useState } from 'react';
import { BODY_PANELS } from '../data/seedData';
import { Lang } from '../types/bielify';
import { DIB, DIB_H, DIB_W, P, ZONAS_DIBUJO } from './dibujoCoche';

interface CarDiagramProps {
  selectedIds: string[];
  onToggle?: (panelId: string) => void;
  readOnly?: boolean;
  lang?: Lang;
  /** Siempre en horizontal (p. ej. en la hoja impresa), aunque el hueco sea estrecho. */
  horizontal?: boolean;
  /** Ancho máximo del dibujo (clase de Tailwind). */
  anchoMax?: string;
  /** Papel (hoja A4 / PDF): el dibujo lleva sus propios estilos dentro, en claro,
   *  para que salga igual al convertirlo en imagen o PDF. */
  papel?: boolean;
}

// Estilos del dibujo en papel (colores fijos en claro), metidos dentro del propio SVG
const ESTILO_PAPEL = `
.car-papel path, .car-papel circle { vector-effect: non-scaling-stroke; stroke-linejoin: round; }
.car-papel .z-fill { fill: #ffffff; stroke: #141512; stroke-width: 1.2px; }
.car-papel .z-deco { fill: none; stroke: #5c5e57; stroke-width: 0.8px; }
.car-papel .zsel .z-fill { fill: #141512; stroke: #ffffff; }
.car-papel .zsel .z-deco { stroke: rgba(255, 255, 255, 0.5); }
.car-papel .d-linea { fill: none; stroke: #141512; stroke-width: 1.1px; }
.car-papel .d-suave { fill: none; stroke: #8f9188; stroke-width: 0.8px; }
.car-papel .d-rueda { fill: #ffffff; stroke: #141512; stroke-width: 1.1px; }
.car-papel .d-rotulo { fill: #8f9188; font-weight: 600; letter-spacing: 0.08em; }
.car-papel .d-num { fill: #d98a1c; stroke: #ffffff; stroke-width: 1.5px; }
.car-papel .d-num-t { fill: #141512; font-weight: 700; text-anchor: middle; }
`;

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Dibujo del coche con las piezas de carrocería (el de la primera versión de
 * Bielify): contorno de cada pieza; al pasar el cursor cambia de tono y al
 * marcarla se rellena con su número. Si el hueco es estrecho (móvil) el coche
 * se pone en vertical, con el morro arriba.
 */
export const CarDiagram: React.FC<CarDiagramProps> = ({
  selectedIds,
  onToggle,
  readOnly = false,
  lang = 'es',
  horizontal = false,
  anchoMax,
  papel = false,
}) => {
  const cajaRef = useRef<HTMLDivElement>(null);
  const [vertical, setVertical] = useState(false);

  useEffect(() => {
    const el = cajaRef.current;
    if (horizontal || !el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setVertical(e.contentRect.width < 480));
    ro.observe(el);
    return () => ro.disconnect();
  }, [horizontal]);

  const labelFor = (id: string) => {
    const p = BODY_PANELS.find((x) => x.id === id);
    if (!p) return id;
    return lang === 'en' ? p.labelEn : p.labelEs;
  };

  const T = vertical ? (p: P): P => ({ x: DIB_H - p.y, y: p.x }) : (p: P): P => p;
  const VW = vertical ? DIB_H : DIB_W;
  const VH = vertical ? DIB_W : DIB_H;
  const ruta = (pts: P[], cerrado: boolean) =>
    'M' +
    pts
      .map((p) => {
        const q = T(p);
        return `${r1(q.x)} ${r1(q.y)}`;
      })
      .join('L') +
    (cerrado ? 'Z' : '');

  const marcar = (id: string) => {
    if (!readOnly) onToggle?.(id);
  };

  const underbodySelected = selectedIds.includes('bajos');
  const fs = vertical ? 19 : 15;
  const R = vertical ? 19 : 15;

  return (
    <div className="space-y-3">
      <div
        ref={cajaRef}
        className="w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3"
      >
        <svg
          viewBox={`-4 -4 ${VW + 8} ${VH + 8}`}
          className={`car-dibujo ${papel ? 'car-papel ' : ''}block w-full h-auto mx-auto select-none ${
            anchoMax ?? (vertical ? 'max-w-[360px]' : 'max-w-[720px]')
          }`}
          role="group"
          aria-label={
            lang === 'en' ? 'Vehicle body panels diagram' : 'Dibujo de la carrocería del vehículo'
          }
          fontFamily="Barlow, system-ui, sans-serif"
        >
          {papel && <style>{ESTILO_PAPEL}</style>}
          {ZONAS_DIBUJO.map((id) => {
            const z = DIB.zonas[id];
            const on = selectedIds.includes(id);
            return (
              <g
                key={id}
                className={`${readOnly ? 'zona-ro' : 'zona'}${on ? ' zsel' : ''}`}
                role={readOnly ? undefined : 'button'}
                tabIndex={readOnly ? undefined : 0}
                aria-pressed={readOnly ? undefined : on}
                aria-label={readOnly ? undefined : labelFor(id)}
                onClick={() => marcar(id)}
                onKeyDown={
                  readOnly
                    ? undefined
                    : (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          marcar(id);
                        }
                      }
                }
              >
                {!readOnly && <title>{labelFor(id)}</title>}
                {z.formas.map((f, i) => (
                  <path key={`f${i}`} className="z-fill" d={ruta(f, true)} />
                ))}
                {z.deco.map((f, i) => (
                  <path key={`d${i}`} className="z-deco" d={ruta(f.pts, f.cerrado)} />
                ))}
              </g>
            );
          })}

          <g pointerEvents="none">
            {DIB.deco.map((d, i) => {
              if ('c' in d) {
                const c = T(d.c);
                return <circle key={i} className="d-rueda" cx={r1(c.x)} cy={r1(c.y)} r={d.r} />;
              }
              return (
                <path key={i} className={d.suave ? 'd-suave' : 'd-linea'} d={ruta(d.pts, d.cerrado)} />
              );
            })}
            {DIB.rotulos.map((r) => {
              const p = vertical ? r.v : r.h;
              return (
                <text key={r.es} className="d-rotulo" x={p.x} y={p.y} textAnchor={p.a} fontSize={fs}>
                  {lang === 'en' ? r.en : r.es}
                </text>
              );
            })}
            {selectedIds.map((id, i) => {
              const z = DIB.zonas[id];
              if (!z) return null;
              const c = T(z.num);
              return (
                <g key={id}>
                  <circle className="d-num" cx={r1(c.x)} cy={r1(c.y)} r={R} />
                  <text
                    className="d-num-t"
                    x={r1(c.x)}
                    y={r1(c.y + R * 0.42)}
                    fontSize={r1(R * 1.15)}
                  >
                    {i + 1}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Fuera del dibujo: bajos */}
      {!readOnly && (
        <div className="flex items-center justify-between gap-2 text-[12px]">
          <span className="text-[var(--muted)]">
            {lang === 'en'
              ? 'Click the body panels on the drawing to mark them.'
              : 'Pulsa las piezas del dibujo para marcarlas.'}
          </span>
          <button
            type="button"
            onClick={() => onToggle?.('bajos')}
            aria-pressed={underbodySelected}
            className={`px-3 py-1 rounded-full border text-[12px] font-semibold transition-colors ${
              underbodySelected
                ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--surface)]'
                : 'border-[var(--field-border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
            }`}
          >
            {underbodySelected ? '✓ ' : '+ '}
            {lang === 'en' ? 'Underbody' : 'Bajos'}
          </button>
        </div>
      )}
    </div>
  );
};
