import React from 'react';
import { BODY_PANELS } from '../data/seedData';
import { Lang } from '../types/bielify';
import { DIB, DIB_H, DIB_W, P, ZONAS_DIBUJO } from './dibujoCoche';

interface CarDiagramProps {
  selectedIds: string[];
  onToggle?: (panelId: string) => void;
  readOnly?: boolean;
  lang?: Lang;
  /** Render in horizontal orientation instead of the default vertical orientation. */
  horizontal?: boolean;
  /** Ancho máximo del dibujo (clase de Tailwind). */
  anchoMax?: string;
  /** Papel (hoja A4 / PDF): el dibujo lleva sus propios estilos dentro, en claro,
   *  para que salga igual al convertirlo en imagen o PDF. */
  papel?: boolean;
  /** Oculta el marco exterior cuando el dibujo ya va integrado dentro de un contenedor único. */
  sinBorde?: boolean;
}

// Estilos del dibujo en papel (colores invariantes de .hoja-a4), metidos dentro del propio SVG
const ESTILO_PAPEL = `
.car-papel path, .car-papel circle { vector-effect: non-scaling-stroke; stroke-linejoin: round; }
.car-papel .z-fill { fill: #ffffff; stroke: #16181d; stroke-width: 1.2px; }
.car-papel .z-deco { fill: none; stroke: #595959; stroke-width: 0.8px; }
.car-papel .zsel .z-fill { fill: #16181d; stroke: #ffffff; }
.car-papel .zsel .z-deco { stroke: rgba(255, 255, 255, 0.55); }
.car-papel .d-linea { fill: none; stroke: #16181d; stroke-width: 1.1px; }
.car-papel .d-suave { fill: none; stroke: #666666; stroke-width: 0.8px; }
.car-papel .d-rueda { fill: #ffffff; stroke: #16181d; stroke-width: 1.1px; }
.car-papel .d-rotulo { fill: #666666; font-weight: 600; letter-spacing: 0.08em; }
.car-papel .d-num { fill: #16181d; stroke: #ffffff; stroke-width: 1.5px; }
.car-papel .d-num-t { fill: #ffffff; font-weight: 700; text-anchor: middle; }
`;

const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Dibujo del coche con las piezas de carrocería: por defecto en vertical
 * (delante arriba, detrás abajo, lado izquierdo a la izquierda y lado derecho
 * a la derecha) para que la orientación sea inmediata al marcar piezas.
 */
export const CarDiagram: React.FC<CarDiagramProps> = ({
  selectedIds,
  onToggle,
  readOnly = false,
  lang = 'es',
  horizontal = false,
  anchoMax,
  papel = false,
  sinBorde = false,
}) => {
  const vertical = !horizontal;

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
  const diagramSelectedIds = selectedIds.filter((id) => Boolean(DIB.zonas[id]));
  const fs = vertical ? 18 : 15;
  const R = vertical ? 18 : 15;

  return (
    <div className="space-y-3">
      {/* Fuera del dibujo: ayuda rápida y bajos, visibles sin bajar todo el esquema */}
      {!readOnly && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
          <span className="text-[var(--muted)]">
            {lang === 'en'
              ? 'Click the body panels on the drawing to mark them.'
              : 'Pulsa las piezas del dibujo para marcarlas.'}
          </span>
          <button
            type="button"
            onClick={() => onToggle?.('bajos')}
            aria-pressed={underbodySelected}
            className={`px-3 py-1 rounded-full border text-[12px] font-semibold transition-colors whitespace-nowrap ${
              underbodySelected
                ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                : 'border-[var(--field-border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)]'
            }`}
          >
            {underbodySelected ? '✓ ' : '+ '}
            {lang === 'en' ? 'Underbody' : 'Bajos'}
          </button>
        </div>
      )}

      <div
        className={
          sinBorde
            ? 'w-full'
            : 'w-full rounded-[var(--radius-panel)] border border-[var(--line)] bg-[var(--surface)] p-3'
        }
      >
        <svg
          viewBox={`-4 -4 ${VW + 8} ${VH + 8}`}
          className={`car-dibujo ${papel ? 'car-papel ' : ''}block w-full h-auto mx-auto select-none ${
            anchoMax ?? (vertical ? 'max-w-[440px]' : 'max-w-[720px]')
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
            {diagramSelectedIds.map((id, i) => {
              const z = DIB.zonas[id];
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
    </div>
  );
};
