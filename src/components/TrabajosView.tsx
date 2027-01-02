import React, { useMemo, useState } from 'react';
import { CabeceraPagina } from './CabeceraPagina';
import { UnderlineTabs } from './UnderlineTabs';
import {
  CheckCircle2,
  Edit3,
  File as FileIcon,
  FileText,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  actionShort,
  COPY,
  countCountedPolishes,
  formatPanelCount,
  formatShortDate,
  isBlendOnly,
  isMirrorPanel,
  isPolishCounted,
  panelUnitLabel,
  polishUnitLabel,
  sumPanels,
} from '../data/seedData';
import { ConfigTaller, HojaTrabajo, Lang, UbicacionVehiculo } from '../types/bielify';
import { normalizePlate, plateMatchesQuery } from '../utils/companion';
import { agruparPorDia, DateSortOrder, etiquetaDia } from '../utils/dateGroups';
import { formatCount } from '../utils/format';
import {
  getHojaDepartment,
  getHojaRoleEntries,
  hojaMatchesTechnicianQuery,
  roleLabel,
} from '../utils/workOrderRoles';
import { InlineTipView, useOptionalTipKit } from '../tipkit';
import { DateSortToggle } from './DateSortToggle';
import { HojaTrabajoModal } from './HojaTrabajoModal';
import { Matricula } from './Matricula';

interface TrabajosViewProps {
  hojas: HojaTrabajo[];
  ubicaciones: Record<string, UbicacionVehiculo>;
  workshopConfig?: ConfigTaller;
  searchQuery: string;
  lang: Lang;
  onOpenNewHoja: () => void;
  onEditHoja: (hoja: HojaTrabajo) => void;
  onOpenVehicle: (plate: string) => void;
  onToggleComplete: (id: string) => void;
  onDeleteHoja: (id: string) => void;
}

export const TrabajosView: React.FC<TrabajosViewProps> = ({
  hojas,
  ubicaciones,
  workshopConfig,
  searchQuery,
  lang,
  onOpenNewHoja,
  onEditHoja,
  onOpenVehicle,
  onToggleComplete,
  onDeleteHoja,
}) => {
  const t = COPY[lang];
  const tipkit = useOptionalTipKit();
  const [filter, setFilter] = useState<'abierta' | 'terminada'>('abierta');
  const [deptFilter, setDeptFilter] = useState<'todas' | 'carroceria' | 'mecanica'>('todas');
  const [sortOrder, setSortOrder] = useState<DateSortOrder>('desc');
  const [previewHoja, setPreviewHoja] = useState<HojaTrabajo | null>(null);
  const q = searchQuery.trim().toLowerCase();

  const hasMechanicalOrders = useMemo(
    () => hojas.some((h) => getHojaDepartment(h) === 'mecanica'),
    [hojas]
  );
  const showDeptSeparation =
    workshopConfig?.tipoTaller === 'mixto' || hasMechanicalOrders;

  const statusScoped = useMemo(
    () => hojas.filter((h) => h.estado === filter),
    [hojas, filter]
  );
  const bodyCount = useMemo(
    () => statusScoped.filter((h) => getHojaDepartment(h) === 'carroceria').length,
    [statusScoped]
  );
  const mechCount = useMemo(
    () => statusScoped.filter((h) => getHojaDepartment(h) === 'mecanica').length,
    [statusScoped]
  );

  const openCount = hojas.filter((h) => h.estado === 'abierta').length;
  const doneCount = hojas.filter((h) => h.estado === 'terminada').length;

  const filtered = useMemo(() => {
    return hojas.filter((h) => {
      if (h.estado !== filter) return false;
      if (showDeptSeparation && deptFilter !== 'todas') {
        if (getHojaDepartment(h) !== deptFilter) return false;
      }
      if (!q) return true;
      return (
        plateMatchesQuery(h.matricula, q) ||
        h.marca.toLowerCase().includes(q) ||
        hojaMatchesTechnicianQuery(h, q) ||
        h.piezas.some((p) => p.nombre.toLowerCase().includes(q))
      );
    });
  }, [hojas, filter, deptFilter, showDeptSeparation, q]);

  const groupedByDay = useMemo(
    () => agruparPorDia(filtered, (h) => h.fechaRecepcion, sortOrder),
    [filtered, sortOrder]
  );

  const mergeHojaLoc = (h: HojaTrabajo): HojaTrabajo => {
    const loc = ubicaciones[normalizePlate(h.matricula)];
    return {
      ...h,
      ubicacion: h.ubicacion || loc?.ubicacion,
      llave: h.llave || loc?.llave,
    };
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabecera común: título; debajo pestañas + filtro departamento + orden por fecha */}
      <CabeceraPagina
        titulo={t.nav.trabajos}
        accion={{ etiqueta: t.cta.trabajos, onClick: onOpenNewHoja }}
        herramientas={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 min-w-0">
            <UnderlineTabs
              items={[
                { id: 'abierta' as const, label: lang === 'en' ? 'Open' : 'Abiertas', count: openCount },
                { id: 'terminada' as const, label: lang === 'en' ? 'Completed' : 'Terminadas', count: doneCount },
              ]}
              activeId={filter}
              onChange={(id) => setFilter(id)}
              ariaLabel={t.nav.trabajos}
            />

            {showDeptSeparation && (
              <select
                value={deptFilter}
                onChange={(e) =>
                  setDeptFilter(e.target.value as 'todas' | 'carroceria' | 'mecanica')
                }
                aria-label={lang === 'en' ? 'Department filter' : 'Filtro de departamento'}
                className="h-9 px-3 rounded-[var(--radius-control)] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] cursor-pointer"
              >
                <option value="todas">
                  {lang === 'en'
                    ? `All departments (${statusScoped.length})`
                    : `Todos (${statusScoped.length})`}
                </option>
                <option value="carroceria">
                  {lang === 'en'
                    ? `Body & paint (${bodyCount})`
                    : `Chapa y pintura (${bodyCount})`}
                </option>
                <option value="mecanica">
                  {lang === 'en'
                    ? `Mechanical (${mechCount})`
                    : `Mecánica (${mechCount})`}
                </option>
              </select>
            )}

            <DateSortToggle order={sortOrder} onChange={setSortOrder} lang={lang} />
          </div>
        }
      />

      {/* Date-Grouped Work Orders List */}
      {filtered.length === 0 ? (
        <section className="tarjeta overflow-hidden">
          <div className="px-6 py-12 text-center max-w-md mx-auto">
            <h3 className="text-[16px] font-semibold text-[var(--ink)]">
              {q
                ? t.emptySearch
                : lang === 'en'
                ? 'No bodywork sheets here yet'
                : 'Todavía no hay hojas de chapa aquí'}
            </h3>
            {!q && (
              <p className="mt-1.5 text-[13.5px] text-[var(--muted)] leading-relaxed">
                {lang === 'en'
                  ? 'Create a sheet for any body or paint job: tap damaged zones on the 18-panel diagram (repair, replace, paint, polish, or 0.5 blend) and print a clean A4 page for the booth.'
                  : 'Crea una hoja para cada trabajo de chapa o pintura: marca las zonas sobre el esquema de 18 piezas (reparar, sustituir, pintar, pulir o difuminar 0,5) e imprime en A4 para cabina.'}
              </p>
            )}
            {!q && filter === 'abierta' && (
              <button
                type="button"
                onClick={onOpenNewHoja}
                className="mt-5 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[var(--accent-soft)] border border-[var(--field-border)] hover:bg-[var(--line)] text-[var(--ink)] text-[13px] font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t.cta.trabajos}</span>
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="tarjeta overflow-hidden">
          <div className="day-group-list">
            {groupedByDay.map(({ dia, items: hojasDia }) => {
              const totalPanelsDay = hojasDia.reduce((s, h) => s + sumPanels(h.piezas), 0);
              return (
                <div key={`dia_hojas_${dia}`} className="day-group">
                  <div className="px-5 pt-2.5 pb-1.5 bg-[var(--surface)] flex items-baseline gap-2 flex-wrap">
                    <h2 className="text-[13px] font-semibold text-[var(--ink)]">
                      {etiquetaDia(dia, lang)}
                    </h2>
                    <span className="text-[12px] text-[var(--muted)] font-data tabular">
                      {formatCount(hojasDia.length, 'hoja', lang)}
                      {' · '}
                      {formatPanelCount(totalPanelsDay, lang)}{' '}
                      {panelUnitLabel(totalPanelsDay, lang)}
                    </span>
                  </div>
                  <div className="day-group-items divide-y divide-[var(--line-soft)]">
                    {hojasDia.map((h) => {
                  const totalPiezas = sumPanels(h.piezas);
                  const totalPulidos = countCountedPolishes(h.piezas);
                  const roleEntries = getHojaRoleEntries(h);
                  const hojaDept = getHojaDepartment(h);
                  return (
                    <div key={h.id} className="group">
                      <div className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:gap-3.5 min-w-0 flex-1">
                          <span className="sm:w-[116px] shrink-0">
                            <Matricula valor={h.matricula} tamano="md" />
                          </span>
                          <div className="min-w-0 w-full sm:w-auto sm:flex-1">
                            <div className="flex items-center gap-x-2.5 gap-y-1 flex-wrap">
                              <span className="text-[15px] font-semibold text-[var(--ink)]">
                                {h.marca}
                              </span>
                                {showDeptSeparation && (
                                  <span className="status-led-pill">
                                    <span
                                      className={`status-led-dot ${
                                        hojaDept === 'mecanica'
                                          ? 'bg-[var(--sig-warn)]'
                                          : 'bg-[var(--sig-act)]'
                                      }`}
                                      aria-hidden="true"
                                    />
                                    <span>
                                      {hojaDept === 'mecanica'
                                        ? lang === 'en'
                                          ? 'Mechanical'
                                          : 'Mecánica'
                                        : lang === 'en'
                                        ? 'Body & paint'
                                        : 'Chapa y pintura'}
                                    </span>
                                  </span>
                                )}
                                {roleEntries.length > 0 ? (
                                  <span className="inline-flex items-center gap-1.5 flex-wrap">
                                    {roleEntries.map(({ role, name }) => (
                                      <span
                                        key={`${role}_${name}`}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[12px] text-[var(--muted)] whitespace-nowrap"
                                      >
                                        <span>{roleLabel(role, lang)}:</span>
                                        <strong className="font-semibold text-[var(--ink-secondary)]">
                                          {name}
                                        </strong>
                                      </span>
                                    ))}
                                  </span>
                                ) : (
                                  <span className="text-[13px] text-[var(--muted)] whitespace-nowrap">
                                    {lang === 'en' ? 'Tech:' : 'Técnico:'}{' '}
                                    <strong className="font-medium text-[var(--ink-secondary)]">
                                      {h.trabajador}
                                    </strong>
                                  </span>
                                )}
                              </div>

                              <div className="mt-1 text-[12px] text-[var(--muted)] flex items-center gap-2 flex-wrap">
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
                                <span className="font-data tabular">
                                  {formatPanelCount(totalPiezas, lang)}{' '}
                                  {panelUnitLabel(totalPiezas, lang)}
                                  {totalPulidos > 0 && (
                                    <>
                                      {' · '}
                                      {totalPulidos} {polishUnitLabel(totalPulidos, lang)}
                                    </>
                                  )}
                                </span>
                              </div>
                            </div>
                          </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenVehicle(h.matricula)}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] text-[13px] font-medium text-[var(--ink-secondary)] transition-colors whitespace-nowrap cursor-pointer"
                      title={lang === 'en' ? 'Open vehicle dossier' : 'Abrir ficha del vehículo'}
                    >
                      <FileIcon className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>{lang === 'en' ? 'Dossier' : 'Ficha'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        tipkit?.invalidateTip('trabajos.a4_sheet', 'actionPerformed');
                        setPreviewHoja(mergeHojaLoc(h));
                      }}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] text-[13px] font-medium text-[var(--ink-secondary)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{lang === 'en' ? 'View sheet' : 'Ver hoja'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditHoja(h)}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] text-[13px] font-medium text-[var(--ink-secondary)] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{lang === 'en' ? 'Edit' : 'Editar'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleComplete(h.id)}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[var(--accent-soft)] border border-[var(--field-border)] hover:bg-[var(--line)] text-[var(--ink)] text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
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
                      className="p-1.5 rounded-full text-[var(--faint)] hover:text-[var(--st-late)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                      aria-label={lang === 'en' ? 'Delete work order' : 'Eliminar hoja'}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {(h.piezas.length > 0 || Boolean(h.notas)) && (
                  <div className="px-5 py-3.5 border-t border-[var(--line-soft)] space-y-1.5">
                    {/* Clean inline panels summary (no pill stacks) */}
                    {h.piezas.length > 0 && (
                      <div className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                        {h.piezas.map((pz, idx) => {
                          const half = isMirrorPanel(pz) || isBlendOnly(pz);
                          const uncountedPolish =
                            pz.acciones.includes('pulir') && !isPolishCounted(pz);
                          return (
                            <span key={pz.id}>
                              {idx > 0 && <span className="text-[var(--faint)]"> · </span>}
                              <span>{pz.nombre}</span>{' '}
                              <span className="font-data text-[12px] text-[var(--accent-ink)] font-semibold">
                                (
                                {pz.acciones.map((a) => actionShort(a, lang)).join('/')}
                                {half ? ` · ${formatPanelCount(0.5, lang)}` : ''}
                                {uncountedPolish
                                  ? ` · ${lang === 'en' ? 'not counted' : 'no contado'}`
                                  : ''}
                                )
                              </span>
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {h.notas && (
                      <p className="text-[12px] text-[var(--muted)] italic">
                        “{h.notas}”
                      </p>
                    )}
                  </div>
                )}
                    </div>
                  );
                })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <InlineTipView tipId="trabajos.a4_sheet" />

      {/* Hoja de trabajo: vista, documento A4, impresión y PDF */}
      {previewHoja && (
        <HojaTrabajoModal
          hoja={mergeHojaLoc(previewHoja)}
          lang={lang}
          onClose={() => setPreviewHoja(null)}
        />
      )}
    </div>
  );
};
