import React, { createContext, useContext } from 'react';
import { ChevronLeft, Plus } from 'lucide-react';
import { Lang } from '../types/bielify';

// ============================================================
//  Cabecera común de todas las secciones (una sola regla):
//    1) Título (con «<» inline a su izquierda fuera de Inicio) y descripción.
//    2) Fila de herramientas: a la izquierda los controles de la
//       sección (pestañas, filtros) y acciones secundarias (CSV,
//       importar PDF); a la derecha el botón principal negro.
//    Si la sección no tiene herramientas, el botón va a la derecha
//    del título (sin fila vacía).
// ============================================================

interface CabeceraBackContextValue {
  onBack?: () => void;
  backLabel?: string;
  lang?: Lang;
}

const CabeceraBackContext = createContext<CabeceraBackContextValue>({});

export const CabeceraBackProvider: React.FC<{
  onBack?: () => void;
  backLabel?: string;
  lang?: Lang;
  children: React.ReactNode;
}> = ({ onBack, backLabel, lang = 'es', children }) => (
  <CabeceraBackContext.Provider value={{ onBack, backLabel, lang }}>
    {children}
  </CabeceraBackContext.Provider>
);

interface AccionPrincipal {
  etiqueta: string;
  onClick: () => void;
  icono?: React.ReactNode;
  dataTour?: string;
}

interface CabeceraPaginaProps {
  titulo: React.ReactNode;
  descripcion?: React.ReactNode;
  herramientas?: React.ReactNode;
  accionesExtra?: React.ReactNode;
  accion?: AccionPrincipal;
}

export const CabeceraPagina: React.FC<CabeceraPaginaProps> = ({
  titulo,
  descripcion,
  herramientas,
  accionesExtra,
  accion,
}) => {
  const { onBack, backLabel, lang = 'es' } = useContext(CabeceraBackContext);
  const resolvedBackLabel = backLabel || (lang === 'en' ? 'Back' : 'Atrás');

  const boton = accion && (
    <button
      type="button"
      data-tour={accion.dataTour}
      onClick={accion.onClick}
      className="ml-auto inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      {accion.icono ?? <Plus className="w-4 h-4 shrink-0" strokeWidth={2.2} />}
      <span>{accion.etiqueta}</span>
    </button>
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Sin herramientas, el botón sube a la fila del título alineado en un solo nivel */}
      <div className={herramientas ? '' : 'flex flex-wrap items-center justify-between gap-x-6 gap-y-3'}>
        <div className="min-w-0">
          <div className="flex items-center gap-0 md:gap-0.5">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label={resolvedBackLabel}
                title={resolvedBackLabel}
                className="no-print -ml-3 md:-ml-2 inline-flex items-center justify-center w-8 h-8 rounded-full text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-[22px] h-[22px]" strokeWidth={2.25} />
              </button>
            )}
            <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[var(--ink)] leading-tight balance">
              {titulo}
            </h1>
          </div>
          {descripcion && <p className="text-[13px] text-[var(--muted)] mt-0.5">{descripcion}</p>}
        </div>
        {!herramientas && (accionesExtra || boton) && (
          <div className="ml-auto flex items-center gap-2.5 flex-wrap">
            {accionesExtra}
            {boton}
          </div>
        )}
      </div>

      {herramientas && (
        // Herramientas y botón son hermanos en la misma fila (display: contents): si no caben,
        // las pestañas bajan solas y el botón principal sigue a la derecha de la última línea.
        <div className="flex flex-wrap items-center gap-3 min-h-11">
          <div className="contents">{herramientas}</div>
          {boton}
        </div>
      )}
    </div>
  );
};

// Botón secundario de la fila de herramientas (CSV, importar PDF…): mismo aspecto en todas las secciones
export const claseBotonSecundario =
  'inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer';
