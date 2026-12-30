import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Lang } from '../types/bielify';

// Cerrar un formulario sin perder lo escrito por un clic sin querer.
// Si ya se ha tocado algo, cerrar con ✕, clic fuera o Escape pregunta antes.
// Los botones «Cancelar» del propio formulario siguen cerrando sin preguntar.
// `hayCambios` permite avisar aunque no se haya tecleado (p. ej. un PDF ya leído).
export function useSalidaSegura(onClose: () => void, hayCambios = false, lang?: Lang) {
  const [cambios, setCambios] = useState(false);
  const [preguntando, setPreguntando] = useState(false);
  const resolvedLang: Lang =
    lang ?? (typeof document !== 'undefined' && document.documentElement.lang === 'en' ? 'en' : 'es');
  const en = resolvedLang === 'en';

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const stateRef = useRef({ cambios, hayCambios, preguntando });
  stateRef.current = { cambios, hayCambios, preguntando };

  const pedirCierre = useCallback(() => {
    if (stateRef.current.cambios || stateRef.current.hayCambios) {
      setPreguntando(true);
    } else {
      onCloseRef.current();
    }
  }, []);

  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (stateRef.current.preguntando) setPreguntando(false);
      else pedirCierre();
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [pedirCierre]);

  // Se pone en el contenido del formulario para saber si se ha tocado algo
  const marcar = {
    onInput: () => setCambios(true),
    onClickCapture: (e: React.MouseEvent) => {
      if ((e.target as Element).closest('button,[role=button],input,select,textarea,label')) {
        setCambios(true);
      }
    },
  };

  const aviso = preguntando ? (
    <div
      role="alertdialog"
      aria-live="assertive"
      className="px-6 py-3 border-b border-[var(--line)] bg-[var(--st-warn-bg)] flex flex-wrap items-center justify-between gap-3 text-[13px] shrink-0"
    >
      <span className="font-medium text-[var(--ink)]">
        {en
          ? 'You have unsaved changes. Leave anyway?'
          : 'Tienes cambios sin guardar. ¿Salir igualmente?'}
      </span>
      <span className="flex flex-wrap gap-2">
        <button
          type="button"
          autoFocus
          onClick={() => setPreguntando(false)}
          className="inline-flex items-center h-8 px-3.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[13px] font-semibold transition-colors cursor-pointer"
        >
          {en ? 'Keep editing' : 'Seguir editando'}
        </button>
        <button
          type="button"
          onClick={() => onCloseRef.current()}
          className="inline-flex items-center h-8 px-3.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[13px] font-medium text-[var(--ink)] transition-colors cursor-pointer"
        >
          {en ? 'Leave without saving' : 'Salir sin guardar'}
        </button>
      </span>
    </div>
  ) : null;

  return { pedirCierre, marcar, aviso };
}
