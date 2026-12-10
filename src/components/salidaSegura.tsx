import React, { useEffect, useState } from 'react';

// Cerrar un formulario sin perder lo escrito por un clic sin querer.
// Si ya se ha tocado algo, cerrar con ✕, clic fuera o Escape pregunta antes.
// Los botones «Cancelar» del propio formulario siguen cerrando sin preguntar.
// `hayCambios` permite avisar aunque no se haya tecleado (p. ej. un PDF ya leído).
export function useSalidaSegura(onClose: () => void, hayCambios = false) {
  const [cambios, setCambios] = useState(false);
  const [preguntando, setPreguntando] = useState(false);
  const en = typeof document !== 'undefined' && document.documentElement.lang === 'en';

  const pedirCierre = () => {
    if (cambios || hayCambios) setPreguntando(true);
    else onClose();
  };

  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (preguntando) setPreguntando(false);
      else pedirCierre();
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  });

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
      <span className="flex gap-2">
        <button
          type="button"
          autoFocus
          onClick={() => setPreguntando(false)}
          className="px-3 py-1 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[12px] font-semibold"
        >
          {en ? 'Keep editing' : 'Seguir editando'}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-3 py-1 rounded-full border border-[var(--field-border)] bg-[var(--surface)] text-[12px] font-semibold text-[var(--ink)]"
        >
          {en ? 'Leave without saving' : 'Salir sin guardar'}
        </button>
      </span>
    </div>
  ) : null;

  return { pedirCierre, marcar, aviso };
}
