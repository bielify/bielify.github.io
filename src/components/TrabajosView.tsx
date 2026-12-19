import React, { useMemo, useState } from 'react';
import { CabeceraPagina } from './CabeceraPagina';
import {
  CheckCircle2,
  Edit3,
  File as FileIcon,
  FileText,
  KeyRound,
  MapPin,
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
import { formatZoneLabel, normalizePlate } from '../utils/companion';
import { agruparPorDia, DateSortOrder, etiquetaDia } from '../utils/dateGroups';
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
        h.matricula.toLowerCase().includes(q) ||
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
        descripcion={
          lang === 'en'
            ? 'Separate body/paint and mechanical work orders, assign technicians by role, and print shop-floor sheets.'
            : 'Separa órdenes de chapa/pintura y mecánica, asigna técnicos por función e imprime la hoja para el taller.'
        }
        accion={{ etiqueta: t.cta.trabajos, onClick: onOpenNewHoja }}
        herramientas={
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <div
              className="inline-flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'abierta'}
                onClick={() => setFilter('abierta')}
                className={`px-3 py-1.5 rounded-full text-[13px] transition-colors whitespace-nowrap flex items-baseline gap-1.5 cursor-pointer ${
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
                className={`px-3 py-1.5 rounded-full text-[13px] transition-colors whitespace-nowrap flex items-baseline gap-1.5 cursor-pointer ${
                  filter === 'terminada'
                    ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                }`}
              >
                <span>{lang === 'en' ? 'Completed' : 'Terminadas'}</span>
                <span className="font-data text-[13px] opacity-60 tabular">{doneCount}</span>
              </button>
            </div>

            {showDeptSeparation && (
              <div
                className="inline-flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]"
                role="tablist"
                aria-label={lang === 'en' ? 'Department filter' : 'Filtro de departamento'}
              >
                {(
                  [
                    { id: 'todas' as const, es: 'Todas', en: 'All', count: statusScoped.length },
                    { id: 'carroceria' as const, es: 'Chapa y pintura', en: 'Body & paint', count: bodyCount },
                    { id: 'mecanica' as const, es: 'Mecánica', en: 'Mechanical', count: mechCount },
                  ]
                ).map((tab) => {
                  const active = deptFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setDeptFilter(tab.id)}
                      className={`px-3 py-1.5 rounded-full text-[12.5px] transition-colors whitespace-nowrap flex items-baseline gap-1.5 cursor-pointer ${
                        active
                          ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                          : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                      }`}
                    >
                      <span>{lang === 'en' ? tab.en : tab.es}</span>
                      <span className="font-data text-[12px] opacity-60 tabular">{tab.count}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <DateSortToggle order={sortOrder} onChange={setSortOrder} lang={lang} />
          </div>
        }
      />

      <InlineTipView tipId="trabajos.a4_sheet" />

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
                className="mt-5 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t.cta.trabajos}</span>
              </button>
            )}
          </div>
        </section>
      ) : (
        <div className="space-y-6">
          {groupedByDay.map(({ dia, items: hojasDia }) => {
            const totalPanelsDay = hojasDia.reduce((s, h) => s + sumPanels(h.piezas), 0);
            return (
              <section key={`dia_hojas_${dia}`} className="space-y-3">
                <div className="px-1 flex items-baseline gap-2 flex-wrap">
                  <h2 className="text-[14px] font-semibold text-[var(--ink)]">
                    {etiquetaDia(dia, lang)}
                  </h2>
                  <span className="text-[12px] text-[var(--muted)] font-data tabular">
                    {hojasDia.length}{' '}
                    {lang === 'en'
                      ? hojasDia.length === 1
                        ? 'work order'
                        : 'work orders'
                      : hojasDia.length === 1
                      ? 'hoja'
                      : 'hojas'}
                    {' · '}
                    {formatPanelCount(totalPanelsDay, lang)}{' '}
                    {panelUnitLabel(totalPanelsDay, lang)}
                  </span>
                </div>

                <div className="space-y-3">
                  {hojasDia.map((h) => {
                    const totalPiezas = sumPanels(h.piezas);
                    const totalPulidos = countCountedPolishes(h.piezas);
                    const loc = ubicaciones[normalizePlate(h.matricula)];
                    const bay = formatZoneLabel(h.ubicacion || loc?.ubicacion, lang);
                    const keyTag = h.llave || loc?.llave || '';
                    const roleEntries = getHojaRoleEntries(h);
                    const hojaDept = getHojaDepartment(h);
                    return (
                      <article key={h.id} className="tarjeta group overflow-hidden">
                        <div className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                          <div className="flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:gap-3.5 min-w-0 flex-1">
                            <span className="sm:w-[144px] shrink-0">
                              <Matricula valor={h.matricula} tamano="lg" />
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-x-2.5 gap-y-1 flex-wrap">
                                <span className="text-[15px] font-semibold text-[var(--ink)]">
                                  {h.marca}
                                </span>
                                {showDeptSeparation && (
                                  <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-secondary)] whitespace-nowrap">
                                    <span
                                      className={`w-2 h-2 rounded-full shrink-0 ${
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
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)] text-[11.5px] text-[var(--muted)] whitespace-nowrap"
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
                                {bay && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1 font-medium text-[var(--ink-secondary)]">
                                      <MapPin className="w-3 h-3 text-[var(--accent)]" />
                                      <span>{bay}</span>
                                    </span>
                                  </>
                                )}
                                {keyTag && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1 font-data text-[var(--muted)] tabular">
                                      <KeyRound className="w-3 h-3 text-[var(--faint)]" />
                                      <span>{keyTag}</span>
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenVehicle(h.matricula)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[12.5px] font-medium text-[var(--ink-secondary)] transition-colors whitespace-nowrap"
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
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12.5px] font-semibold text-[var(--ink)] transition-colors whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>{lang === 'en' ? 'View sheet' : 'Ver hoja'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditHoja(h)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[12.5px] font-medium text-[var(--ink-secondary)] transition-colors whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{lang === 'en' ? 'Edit' : 'Editar'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleComplete(h.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[12.5px] font-semibold transition-colors whitespace-nowrap ${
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
                              <span className="font-data text-[11px] text-[var(--accent-ink)] font-semibold">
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
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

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
