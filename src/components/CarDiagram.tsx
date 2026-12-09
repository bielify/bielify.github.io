import React from 'react';
import { BODY_PANELS } from '../data/seedData';
import { Lang } from '../types/bielify';

interface CarDiagramProps {
  selectedIds: string[];
  onToggle?: (panelId: string) => void;
  readOnly?: boolean;
  lang?: Lang;
}

/**
 * Clean interactive unfolded-car bodywork schematic matching Bielify's 17 body zones + underbody.
 * Top: Right side profile · Center: Top-down plan · Bottom: Left side profile
 */
export const CarDiagram: React.FC<CarDiagramProps> = ({
  selectedIds,
  onToggle,
  readOnly = false,
  lang = 'es',
}) => {
  const indexOf = (id: string) => {
    const i = selectedIds.indexOf(id);
    return i >= 0 ? i + 1 : 0;
  };

  const labelFor = (id: string) => {
    const p = BODY_PANELS.find((x) => x.id === id);
    if (!p) return id;
    return lang === 'en' ? p.labelEn : p.labelEs;
  };

  const zoneProps = (id: string) => {
    const active = selectedIds.includes(id);
    return {
      onClick: () => !readOnly && onToggle?.(id),
      role: readOnly ? undefined : ('button' as const),
      tabIndex: readOnly ? undefined : 0,
      onKeyDown: readOnly
        ? undefined
        : (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onToggle?.(id);
            }
          },
      style: {
        cursor: readOnly ? 'default' : 'pointer',
        fill: active ? 'var(--accent-soft)' : 'var(--surface)',
        stroke: active ? 'var(--accent)' : 'var(--ink-secondary)',
        strokeWidth: active ? 2.2 : 1.4,
        transition: 'fill 140ms ease, stroke 140ms ease',
      },
      'aria-label': labelFor(id),
      'aria-pressed': readOnly ? undefined : active,
    };
  };

  const renderBadge = (id: string, x: number, y: number) => {
    const n = indexOf(id);
    if (!n) return null;
    return (
      <g pointerEvents="none">
        <circle cx={x} cy={y} r={11} fill="var(--brand)" />
        <text
          x={x}
          y={y + 4}
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="var(--on-brand)"
          fontFamily="JetBrains Mono, monospace"
        >
          {n}
        </text>
      </g>
    );
  };

  const underbodySelected = selectedIds.includes('bajos');

  return (
    <div className="space-y-3">
      <div className="w-full rounded-lg border border-[var(--line)] bg-[var(--bg)] p-3 overflow-x-auto">
        <svg
          viewBox="0 0 680 420"
          className="w-full h-auto max-w-[640px] mx-auto select-none block"
          aria-label={
            lang === 'en' ? 'Vehicle body panels diagram' : 'Esquema de carrocería del vehículo'
          }
        >
          {/* Subtle orientation labels */}
          <text
            x="340"
            y="18"
            textAnchor="middle"
            fontSize="11"
            fill="var(--faint)"
            fontWeight="600"
          >
            {lang === 'en' ? 'Right side' : 'Lateral derecho'}
          </text>
          <text
            x="340"
            y="412"
            textAnchor="middle"
            fontSize="11"
            fill="var(--faint)"
            fontWeight="600"
          >
            {lang === 'en' ? 'Left side' : 'Lateral izquierdo'}
          </text>
          <text
            x="26"
            y="214"
            textAnchor="middle"
            fontSize="11"
            fill="var(--faint)"
            fontWeight="600"
            transform="rotate(-90 26 214)"
          >
            {lang === 'en' ? 'FRONT' : 'DELANTE'}
          </text>
          <text
            x="654"
            y="214"
            textAnchor="middle"
            fontSize="11"
            fill="var(--faint)"
            fontWeight="600"
            transform="rotate(90 654 214)"
          >
            {lang === 'en' ? 'REAR' : 'DETRÁS'}
          </text>

          {/* ================= TOP: RIGHT SIDE PROFILE ================= */}
          <g>
            {/* Front right fender */}
            <path
              d="M 105 98 L 118 58 L 210 52 L 210 98 Z"
              {...zoneProps('aleta-del-der')}
            />
            {renderBadge('aleta-del-der', 162, 76)}

            {/* Front right door */}
            <path
              d="M 214 50 L 346 42 L 346 98 L 214 98 Z"
              {...zoneProps('puerta-del-der')}
            />
            {renderBadge('puerta-del-der', 280, 72)}

            {/* Rear right door */}
            <path
              d="M 350 42 L 468 48 L 468 98 L 350 98 Z"
              {...zoneProps('puerta-tras-der')}
            />
            {renderBadge('puerta-tras-der', 409, 72)}

            {/* Rear right quarter */}
            <path
              d="M 472 50 L 566 60 L 575 98 L 472 98 Z"
              {...zoneProps('aleta-tras-der')}
            />
            {renderBadge('aleta-tras-der', 522, 76)}

            {/* Right sill (Estribo derecho) */}
            <rect
              x="214"
              y="102"
              width="254"
              height="16"
              rx="4"
              {...zoneProps('estribo-der')}
            />
            {renderBadge('estribo-der', 341, 110)}

            {/* Right mirror */}
            <rect
              x="228"
              y="32"
              width="26"
              height="14"
              rx="5"
              {...zoneProps('retrovisor-der')}
            />
            {renderBadge('retrovisor-der', 241, 39)}

            {/* Wheels (decorative outline) */}
            <circle cx="164" cy="104" r="18" fill="var(--bg)" stroke="var(--faint)" strokeWidth="1.5" />
            <circle cx="516" cy="104" r="18" fill="var(--bg)" stroke="var(--faint)" strokeWidth="1.5" />
          </g>

          {/* ================= CENTER: TOP-DOWN PLAN VIEW ================= */}
          <g>
            {/* Front bumper */}
            <path
              d="M 60 166 Q 52 210 60 254 L 106 266 L 106 154 Z"
              {...zoneProps('paragolpes-del')}
            />
            {renderBadge('paragolpes-del', 82, 210)}

            {/* Hood / Capó */}
            <path
              d="M 110 152 L 226 146 L 226 274 L 110 268 Z"
              {...zoneProps('capo')}
            />
            {renderBadge('capo', 168, 210)}

            {/* Windshield (non-selectable glass reference) */}
            <path
              d="M 230 150 L 284 158 L 284 262 L 230 270 Z"
              fill="var(--surface-subtle)"
              stroke="var(--field-border)"
              strokeWidth="1.2"
            />

            {/* Roof / Techo */}
            <rect
              x="288"
              y="158"
              width="174"
              height="104"
              rx="8"
              {...zoneProps('techo')}
            />
            {renderBadge('techo', 375, 210)}

            {/* Rear glass reference */}
            <path
              d="M 466 158 L 510 152 L 510 268 L 466 262 Z"
              fill="var(--surface-subtle)"
              stroke="var(--field-border)"
              strokeWidth="1.2"
            />

            {/* Tailgate / Portón */}
            <path
              d="M 514 152 L 574 156 L 574 264 L 514 268 Z"
              {...zoneProps('porton')}
            />
            {renderBadge('porton', 544, 210)}

            {/* Rear bumper */}
            <path
              d="M 578 156 L 616 168 Q 624 210 616 252 L 578 264 Z"
              {...zoneProps('paragolpes-tras')}
            />
            {renderBadge('paragolpes-tras', 598, 210)}

            {/* Side mirrors on top view */}
            <rect
              x="228"
              y="134"
              width="24"
              height="12"
              rx="4"
              {...zoneProps('retrovisor-der')}
            />
            <rect
              x="228"
              y="274"
              width="24"
              height="12"
              rx="4"
              {...zoneProps('retrovisor-izq')}
            />
          </g>

          {/* ================= BOTTOM: LEFT SIDE PROFILE ================= */}
          <g>
            {/* Left sill (Estribo izquierdo) */}
            <rect
              x="214"
              y="302"
              width="254"
              height="16"
              rx="4"
              {...zoneProps('estribo-izq')}
            />
            {renderBadge('estribo-izq', 341, 310)}

            {/* Front left fender */}
            <path
              d="M 105 322 L 210 322 L 210 368 L 118 362 Z"
              {...zoneProps('aleta-del-izq')}
            />
            {renderBadge('aleta-del-izq', 162, 344)}

            {/* Front left door */}
            <path
              d="M 214 322 L 346 322 L 346 378 L 214 370 Z"
              {...zoneProps('puerta-del-izq')}
            />
            {renderBadge('puerta-del-izq', 280, 348)}

            {/* Rear left door */}
            <path
              d="M 350 322 L 468 322 L 468 372 L 350 378 Z"
              {...zoneProps('puerta-tras-izq')}
            />
            {renderBadge('puerta-tras-izq', 409, 348)}

            {/* Rear left quarter */}
            <path
              d="M 472 322 L 575 322 L 566 360 L 472 370 Z"
              {...zoneProps('aleta-tras-izq')}
            />
            {renderBadge('aleta-tras-izq', 522, 344)}

            {/* Left mirror */}
            <rect
              x="228"
              y="374"
              width="26"
              height="14"
              rx="5"
              {...zoneProps('retrovisor-izq')}
            />
            {renderBadge('retrovisor-izq', 241, 381)}

            {/* Wheels */}
            <circle cx="164" cy="316" r="18" fill="var(--bg)" stroke="var(--faint)" strokeWidth="1.5" />
            <circle cx="516" cy="316" r="18" fill="var(--bg)" stroke="var(--faint)" strokeWidth="1.5" />
          </g>
        </svg>
      </div>

      {/* Extra non-visual zone: Underbody / Bajos */}
      {!readOnly && (
        <div className="flex items-center justify-between gap-2 text-caption">
          <span className="text-[var(--muted)]">
            {lang === 'en'
              ? 'Click any body panel on the schematic to toggle it.'
              : 'Pulsa cualquier zona de la carrocería para marcarla.'}
          </span>
          <button
            type="button"
            onClick={() => onToggle?.('bajos')}
            className={`px-3 py-1 rounded-md border text-caption font-semibold transition-colors ${
              underbodySelected
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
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
