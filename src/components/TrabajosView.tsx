import { createPortal } from 'react-dom';
import React, { useEffect, useMemo, useState } from 'react';
import { CabeceraPagina } from './CabeceraPagina';
import {
  CheckCircle2,
  Edit3,
  FileText,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { COPY, formatShortDate } from '../data/seedData';
import { AccionCarroceria, HojaTrabajo, Lang } from '../types/bielify';
import { CarDiagram } from './CarDiagram';
import { Matricula } from './Matricula';

interface TrabajosViewProps {
  hojas: HojaTrabajo[];
  searchQuery: string;
  lang: Lang;
  onOpenNewHoja: () => void;
  onEditHoja: (hoja: HojaTrabajo) => void;
  onToggleComplete: (id: string) => void;
  onDeleteHoja: (id: string) => void;
}

const ACTION_SHORT: Record<AccionCarroceria, string> = {
  reparar: 'REP',
  sustituir: 'SUST',
  pintar: 'PINT',
};

// «2026-12-06» → «06/12/2026» (sin pasar por Date, para no cambiar de día por la zona horaria)
// «1234ABC» → «1234 ABC» (en la hoja impresa la matrícula va como texto, sin placa)
const formatoMatricula = (valor: string) => {
  const limpio = valor.trim().toUpperCase();
  const m = limpio.match(/^(\d{4})[\s-]*([A-Z]{3})$/);
  return m ? `${m[1]} ${m[2]}` : limpio;
};

const fechaHoja = (iso?: string) => {
  const m = (iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso || '—';
};

export const TrabajosView: React.FC<TrabajosViewProps> = ({
  hojas,
  searchQuery,
  lang,
  onOpenNewHoja,
  onEditHoja,
  onToggleComplete,
  onDeleteHoja,
}) => {
  const t = COPY[lang];
  const [filter, setFilter] = useState<'abierta' | 'terminada'>('abierta');
  const [previewHoja, setPreviewHoja] = useState<HojaTrabajo | null>(null);
  // Escape cierra la hoja abierta (solo se está viendo, no se pierde nada)
  useEffect(() => {
    if (!previewHoja) return;
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewHoja(null);
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [previewHoja]);
  const q = searchQuery.trim().toLowerCase();

  const openCount = hojas.filter((h) => h.estado === 'abierta').length;
  const doneCount = hojas.filter((h) => h.estado === 'terminada').length;

  const filtered = useMemo(() => {
    return hojas.filter((h) => {
      if (h.estado !== filter) return false;
      if (!q) return true;
      return (
        h.matricula.toLowerCase().includes(q) ||
        h.marca.toLowerCase().includes(q) ||
        h.trabajador.toLowerCase().includes(q) ||
        h.piezas.some((p) => p.nombre.toLowerCase().includes(q))
      );
    });
  }, [hojas, filter, q]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabecera común: título; debajo pestañas a la izquierda y «Nueva hoja» a la derecha */}
      <CabeceraPagina
        titulo={t.nav.trabajos}
        descripcion={
          lang === 'en'
            ? 'Mark bodywork panels on the schematic, assign technicians, and print shop-floor sheets.'
            : 'Marca las piezas de carrocería en el esquema, asigna técnico e imprime la hoja para el taller.'
        }
        accion={{ etiqueta: t.cta.trabajos, onClick: onOpenNewHoja }}
        herramientas={
            <div
              className="inline-flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'abierta'}
                onClick={() => setFilter('abierta')}
                className={`px-3 py-1.5 rounded-full text-[13px] transition-colors whitespace-nowrap flex items-baseline gap-1.5 ${
                  filter === 'abierta'
                    ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                }`}
              >
                <span>{lang === 'en' ? 'Open' : 'Abiertas'}</span>
                <span className="font-data text-[13px] opacity-60 tabular">{openCount}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'terminada'}
                onClick={() => setFilter('terminada')}
                className={`px-3 py-1.5 rounded-full text-[13px] transition-colors whitespace-nowrap flex items-baseline gap-1.5 ${
                  filter === 'terminada'
                    ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                }`}
              >
                <span>{lang === 'en' ? 'Completed' : 'Terminadas'}</span>
                <span className="font-data text-[13px] opacity-60 tabular">{doneCount}</span>
              </button>
            </div>
        }
      />

      {/* Work Orders List */}
      <section className="tarjeta overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-[14px] text-[var(--muted)]">
              {q
                ? t.emptySearch
                : lang === 'en'
                ? 'No work orders here.'
                : 'No hay hojas de trabajo en esta vista.'}
            </p>
            {!q && filter === 'abierta' && (
              <button
                type="button"
                onClick={onOpenNewHoja}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>{t.cta.trabajos}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[var(--line)]">
            {filtered.map((h) => (
              <div
                key={h.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[var(--surface-hover)] transition-colors"
              >
                <div className="min-w-0 space-y-2 flex-1">
                  <div className="flex items-center gap-3 flex-wrap">
                    <Matricula valor={h.matricula} tamano="lg" />
                    <span className="text-[15px] font-semibold text-[var(--ink)]">
                      {h.marca}
                    </span>
                    <span className="text-[13px] text-[var(--muted)]">
                      · {lang === 'en' ? 'Tech:' : 'Técnico:'}{' '}
                      <strong className="font-medium text-[var(--ink-secondary)]">
                        {h.trabajador}
                      </strong>
                    </span>
                  </div>

                  <div className="text-[12px] text-[var(--muted)] flex items-center gap-2 flex-wrap">
                    <span>
                      {lang === 'en' ? 'Received' : 'Recepción'}{' '}
                      {formatShortDate(h.fechaRecepcion, lang)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {lang === 'en' ? 'Target delivery' : 'Entrega'}{' '}
                      <strong className="font-medium text-[var(--ink-secondary)]">
                        {formatShortDate(h.fechaEntrega, lang)}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-data">
                      {h.piezas.length} {lang === 'en' ? 'panels' : 'piezas'}
                    </span>
                  </div>

                  {/* Clean inline panels summary (no pill stacks) */}
                  <div className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                    {h.piezas.map((pz, idx) => (
                      <span key={pz.id}>
                        {idx > 0 && <span className="text-[var(--faint)]"> · </span>}
                        <span>{pz.nombre}</span>{' '}
                        <span className="font-data text-[11px] text-[var(--accent-ink)] font-semibold">
                          ({pz.acciones.map((a) => ACTION_SHORT[a]).join('/')})
                        </span>
                      </span>
                    ))}
                  </div>

                  {h.notas && (
                    <p className="text-[12px] text-[var(--muted)] italic">
                      “{h.notas}”
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPreviewHoja(h)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[13px] font-semibold text-[var(--ink)] transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>{lang === 'en' ? 'View sheet' : 'Ver hoja'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditHoja(h)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[13px] font-medium text-[var(--ink-secondary)] transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{lang === 'en' ? 'Edit' : 'Editar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleComplete(h.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-semibold transition-colors ${
                      h.estado === 'abierta'
                        ? 'bg-[var(--brand)] text-[var(--on-brand)] hover:bg-[var(--brand-hover)]'
                        : 'border border-[var(--line)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    {h.estado === 'abierta' ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{lang === 'en' ? 'Finish' : 'Terminar'}</span>
                      </>
                    ) : (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{lang === 'en' ? 'Reopen' : 'Reabrir'}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHoja(h.id)}
                    className="p-1.5 rounded-full text-[var(--faint)] hover:text-[var(--st-late)] hover:bg-[var(--surface-subtle)] transition-colors"
                    aria-label={lang === 'en' ? 'Delete work order' : 'Eliminar hoja'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Hoja de trabajo imprimible. Va directa en <body> (portal) para que al imprimir
          salga solo la hoja, en una página A4 (ver «Hoja imprimible» en index.css). */}
      {previewHoja &&
        createPortal(
          <div className="hoja-modal fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
            <div
              role="dialog"
              aria-modal="true"
              aria-label={lang === 'en' ? 'Work order sheet' : 'Hoja de trabajo'}
              className="hoja-papel w-full max-w-3xl tarjeta overflow-hidden my-auto animate-fade-in"
            >
              <div className="px-6 py-3 border-b border-[var(--line)] flex items-center justify-between no-print">
                <h3 className="text-[15px] font-semibold text-[var(--ink)]">
                  {lang === 'en' ? 'Work order sheet' : 'Hoja de trabajo'}
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{lang === 'en' ? 'Print' : 'Imprimir'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewHoja(null)}
                    className="p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--ink)]"
                    aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="hoja-contenido px-6 py-5 space-y-4 max-h-[78vh] overflow-y-auto">
                <div className="text-[10px] font-semibold tracking-[0.08em] uppercase text-[var(--faint)]">
                  Bielify · {lang === 'en' ? 'Work order' : 'Hoja de trabajo'}
                </div>

                {/* Arriba en dos columnas: a la izquierda los datos y las indicaciones,
                    a la derecha el dibujo con las piezas marcadas */}
                <div className="hoja-arriba grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_300px] gap-4 items-start !mt-1.5">
                  <div className="space-y-3 min-w-0">
                    <dl className="hoja-ficha grid grid-cols-2 border border-[var(--line)] rounded-lg overflow-hidden">
                      <div className="col-span-2">
                        <dt>{lang === 'en' ? 'Vehicle' : 'Vehículo'}</dt>
                        <dd className="truncate">{previewHoja.marca || '—'}</dd>
                      </div>
                      <div>
                        <dt>{lang === 'en' ? 'Plate' : 'Matrícula'}</dt>
                        <dd className="font-plate text-[16px] font-bold whitespace-nowrap">
                          {formatoMatricula(previewHoja.matricula)}
                        </dd>
                      </div>
                      <div>
                        <dt>{lang === 'en' ? 'Technician' : 'Técnico'}</dt>
                        <dd className="truncate">{previewHoja.trabajador || '—'}</dd>
                      </div>
                      <div>
                        <dt>{lang === 'en' ? 'Received' : 'Recepción'}</dt>
                        <dd className="font-data">{fechaHoja(previewHoja.fechaRecepcion)}</dd>
                      </div>
                      <div>
                        <dt>{lang === 'en' ? 'Delivery' : 'Entrega'}</dt>
                        <dd className="font-data">{fechaHoja(previewHoja.fechaEntrega)}</dd>
                      </div>
                    </dl>

                    {previewHoja.notas && (
                      <div className="text-[13px] leading-snug text-[var(--ink-secondary)]">
                        <div className="text-[10px] font-semibold tracking-[0.06em] uppercase text-[var(--muted)] mb-0.5">
                          {lang === 'en' ? 'Notes' : 'Indicaciones'}
                        </div>
                        {previewHoja.notas}
                      </div>
                    )}
                  </div>

                  <CarDiagram
                    selectedIds={previewHoja.piezas.map((p) => p.id)}
                    readOnly
                    horizontal
                    anchoMax="max-w-[300px]"
                    lang={lang}
                  />
                </div>

                {/* Operaciones por pieza, numeradas como en el dibujo */}
                <div>
                  <h4 className="text-[13px] font-semibold text-[var(--ink)] mb-1">
                    {lang === 'en' ? 'Operations per panel' : 'Operaciones por pieza'}
                  </h4>
                  <table className="hoja-tabla w-full text-left border-collapse border-t border-[var(--line)]">
                    <tbody className="divide-y divide-[var(--line-soft)] text-[13px]">
                      {previewHoja.piezas.map((pz, i) => (
                        <tr key={pz.id}>
                          <td className="py-1 pr-3 w-7 font-data font-semibold text-[var(--muted)]">
                            {i + 1}.
                          </td>
                          <td className="py-1 pr-3 font-medium text-[var(--ink)]">{pz.nombre}</td>
                          <td className="py-1 px-3 font-data text-[12px] font-semibold text-[var(--accent-ink)] whitespace-nowrap">
                            {pz.acciones.map((a) => ACTION_SHORT[a]).join(' · ')}
                          </td>
                          <td className="py-1 pl-3 text-[var(--muted)]">{pz.nota || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-[var(--ink)] text-[13px]">
                        <td colSpan={4} className="pt-1.5 font-semibold text-[var(--ink)]">
                          Total: <span className="font-data">{previewHoja.piezas.length}</span>{' '}
                          {previewHoja.piezas.length === 1
                            ? lang === 'en'
                              ? 'panel'
                              : 'pieza'
                            : lang === 'en'
                            ? 'panels'
                            : 'piezas'}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
