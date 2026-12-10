import React from 'react';
import { Plus } from 'lucide-react';

// ============================================================
//  Cabecera común de todas las secciones (una sola regla):
//    1) Título y descripción.
//    2) Fila de herramientas: a la izquierda los controles de la
//       sección (pestañas, filtros) y acciones secundarias (CSV,
//       importar PDF); a la derecha, siempre en el mismo sitio, el
//       botón principal negro («Nuevo…»).
// ============================================================

interface AccionPrincipal {
  etiqueta: string;
  onClick: () => void;
  icono?: React.ReactNode;
}

interface CabeceraPaginaProps {
  titulo: React.ReactNode;
  descripcion?: React.ReactNode;
  herramientas?: React.ReactNode;
  accion?: AccionPrincipal;
}

export const CabeceraPagina: React.FC<CabeceraPaginaProps> = ({
  titulo,
  descripcion,
  herramientas,
  accion,
}) => (
  <div className="flex flex-col gap-4">
    <div>
      <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[var(--ink)] leading-tight balance">
        {titulo}
      </h1>
      {descripcion && <p className="text-[13px] text-[var(--muted)] mt-1">{descripcion}</p>}
    </div>

    {(herramientas || accion) && (
      // Herramientas y botón son hermanos en la misma fila (display: contents): si no caben,
      // las pestañas bajan solas y el botón principal sigue a la derecha de la última línea.
      <div className="flex flex-wrap items-center gap-3 min-h-11">
        <div className="contents">{herramientas}</div>
        {accion && (
          <button
            type="button"
            onClick={accion.onClick}
            className="ml-auto inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            {accion.icono ?? <Plus className="w-4 h-4 shrink-0" strokeWidth={2.2} />}
            <span>{accion.etiqueta}</span>
          </button>
        )}
      </div>
    )}
  </div>
);

// Botón secundario de la fila de herramientas (CSV, importar PDF…): mismo aspecto en todas las secciones
export const claseBotonSecundario =
  'inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[13px] font-medium text-[var(--ink-secondary)] transition-colors whitespace-nowrap shrink-0';
