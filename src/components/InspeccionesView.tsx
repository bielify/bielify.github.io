import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Edit3,
  File as FileIcon,
  FileText,
  Plus,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  COPY,
  formatEur,
  formatPct,
  formatShortDate,
  isoDaysAgo,
  netPrice,
  parseDecimalInput,
  parseDiscountPct,
  withVat,
} from '../data/seedData';
import {
  CotizacionProveedor,
  DensityMode,
  FotoVehiculo,
  Inspeccion,
  Lang,
  PiezaInspeccion,
  Proveedor,
  UbicacionVehiculo,
} from '../types/bielify';
import {
  compressIntakePhoto,
  normalizePlate,
  plateMatchesQuery,
  platesEqual,
} from '../utils/companion';
import { calculateInspectionBudget } from '../utils/budget';
import { agruparPorDia, DateSortOrder, etiquetaDia } from '../utils/dateGroups';
import { formatClientWithoutDuplicateInsurer, formatCount } from '../utils/format';
import { FrictionNudgeCard, InlineTipView, SourceProofHint } from '../tipkit';
import { DateSortToggle } from './DateSortToggle';
import { Matricula } from './Matricula';
import { PresupuestoModal } from './PresupuestoModal';
import { SupplierAutocomplete } from './SupplierAutocomplete';
import { CabeceraPagina } from './CabeceraPagina';

interface InspeccionesViewProps {
  inspecciones: Inspeccion[];
  proveedores: Proveedor[];
  ubicaciones: Record<string, UbicacionVehiculo>;
  workshopName?: string;
  searchQuery: string;
  focusedPlate?: string;
  onClearFocusedPlate?: () => void;
  density: DensityMode;
  lang: Lang;
  onAddQuote: (inspId: string, piezaId: string, quote: Omit<CotizacionProveedor, 'id'>) => void;
  onOrderPart: (insp: Inspeccion, pieza: PiezaInspeccion, quote: CotizacionProveedor) => void;
  onAddPartToInsp: (
    inspId: string,
    nombre: string,
    referencia?: string,
    initialQuote?: Omit<CotizacionProveedor, 'id'>
  ) => void;
  onEditInsp: (insp: Inspeccion) => void;
  onCreateWorkOrder?: (insp: Inspeccion) => void;
  onUpdateInspPhotos?: (inspId: string, fotos: FotoVehiculo[]) => void;
  onUpdatePart: (inspId: string, updatedPart: PiezaInspeccion) => void;
  onDeletePart: (inspId: string, piezaId: string) => void;
  onDeleteInsp: (inspId: string) => void;
  onOpenNewInsp: () => void;
  onOpenImportPdf: () => void;
  onOpenVehicle: (plate: string) => void;
}

type InspFilter = 'activas' | 'sin-precio' | 'listas' | 'sin-piezas' | 'hechas';

export const InspeccionesView: React.FC<InspeccionesViewProps> = ({
  inspecciones,
  proveedores,
  ubicaciones,
  workshopName,
  searchQuery,
  focusedPlate,
  onClearFocusedPlate,
  density,
  lang,
  onAddQuote,
  onOrderPart,
  onAddPartToInsp,
  onEditInsp,
  onCreateWorkOrder,
  onUpdateInspPhotos,
  onUpdatePart,
  onDeletePart,
  onDeleteInsp,
  onOpenNewInsp,
  onOpenImportPdf,
  onOpenVehicle,
}) => {
  const t = COPY[lang];
  const [filter, setFilter] = useState<InspFilter>('activas');
  const [sortOrder, setSortOrder] = useState<DateSortOrder>('desc');
  const [lightboxPhoto, setLightboxPhoto] = useState<FotoVehiculo | null>(null);
  const [budgetInspId, setBudgetInspId] = useState<string | null>(null);
  const lastFocusedPlateRef = useRef<string | undefined>(undefined);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const set = new Set<string>();
    if (focusedPlate) {
      const match = inspecciones.find(
        (i) => normalizePlate(i.matricula) === normalizePlate(focusedPlate)
      );
      if (match) {
        set.add(match.id);
        lastFocusedPlateRef.current = normalizePlate(focusedPlate);
      }
    }
    return set;
  });

  useEffect(() => {
    if (!focusedPlate) {
      lastFocusedPlateRef.current = undefined;
      return;
    }
    const normFocus = normalizePlate(focusedPlate);
    if (lastFocusedPlateRef.current === normFocus) return;
    const match = inspecciones.find(
      (i) => normalizePlate(i.matricula) === normFocus
    );
    if (match) {
      lastFocusedPlateRef.current = normFocus;
      setExpandedIds((prev) => {
        if (prev.has(match.id)) return prev;
        const next = new Set(prev);
        next.add(match.id);
        return next;
      });
      if (
        match.piezas.length > 0 &&
        !match.piezas.every((p) => p.estado === 'pedido')
      ) {
        setFilter('activas');
      }
    }
  }, [focusedPlate, inspecciones]);

  // Inline quote composer state
  const [quoteTarget, setQuoteTarget] = useState<{ inspId: string; piezaId: string } | null>(
    null
  );
  const [selectedQuotesByPart, setSelectedQuotesByPart] = useState<Record<string, string>>(
    {}
  );
  const [qProv, setQProv] = useState(proveedores[0]?.nombre || '');
  const [qPrice, setQPrice] = useState('');
  const [qDisc, setQDisc] = useState('');

  // Inline part editor state (edit part name, ref, adjuster price, note, and supplier quotes)
  const [editingPart, setEditingPart] = useState<{
    inspId: string;
    pieza: PiezaInspeccion;
    nombre: string;
    referencia: string;
    precioPerito: string;
    nota: string;
    quotes: { id: string; proveedor: string; precio: string; descuento: string }[];
  } | null>(null);

  const openEditPart = (inspId: string, pz: PiezaInspeccion) => {
    setQuoteTarget(null);
    setEditingPart({
      inspId,
      pieza: pz,
      nombre: pz.nombre,
      referencia: pz.referencia || '',
      precioPerito: typeof pz.precioPerito === 'number' && pz.precioPerito > 0 ? String(pz.precioPerito) : '',
      nota: pz.nota || '',
      quotes: pz.precios.map((qt) => ({
        id: qt.id,
        proveedor: qt.proveedor,
        precio: String(qt.precio),
        descuento: String(qt.descuento || 0),
      })),
    });
  };

  const [editPartError, setEditPartError] = useState<string | null>(null);
  const [quoteErrors, setQuoteErrors] = useState<{ prov?: string; price?: string }>({});
  const [newPartError, setNewPartError] = useState<string | null>(null);

  const submitEditPart = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPart) return;
    if (!editingPart.nombre.trim()) {
      setEditPartError(
        lang === 'en' ? 'Enter the part name.' : 'Introduce el nombre de la pieza.'
      );
      return;
    }
    setEditPartError(null);
    const peritoNum = parseDecimalInput(editingPart.precioPerito);
    const cleanedQuotes: CotizacionProveedor[] = editingPart.quotes
      .map((qt) => {
        const p = parseDecimalInput(qt.precio);
        const d = parseDiscountPct(qt.descuento);
        if (!qt.proveedor.trim() || !Number.isFinite(p) || p <= 0) return null;
        return {
          id: qt.id,
          proveedor: qt.proveedor.trim(),
          precio: p,
          descuento: d,
        };
      })
      .filter((x): x is CotizacionProveedor => x !== null);

    onUpdatePart(editingPart.inspId, {
      ...editingPart.pieza,
      nombre: editingPart.nombre.trim(),
      referencia: editingPart.referencia.trim() || undefined,
      precioPerito: Number.isFinite(peritoNum) && peritoNum > 0 ? peritoNum : undefined,
      nota: editingPart.nota.trim() || undefined,
      precios: cleanedQuotes,
    });
    setEditingPart(null);
  };

  // Inline add part state
  const [addingPartFor, setAddingPartFor] = useState<string | null>(null);
  const [newPartName, setNewPartName] = useState('');
  const [newPartRef, setNewPartRef] = useState('');
  const [newPartProv, setNewPartProv] = useState('');
  const [newPartPrice, setNewPartPrice] = useState('');
  const [newPartDisc, setNewPartDisc] = useState('');

  const q = searchQuery.trim().toLowerCase();

  const toggleExpand = (id: string) => {
    const wasOpen = expandedIds.has(id);
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    if (wasOpen && focusedPlate) {
      const collapsedInsp = inspecciones.find((i) => i.id === id);
      if (
        collapsedInsp &&
        normalizePlate(collapsedInsp.matricula) === normalizePlate(focusedPlate)
      ) {
        onClearFocusedPlate?.();
      }
    }
  };

  const isCompleted = (insp: Inspeccion) =>
    insp.piezas.length === 0 || insp.piezas.every((p) => p.estado === 'pedido');

  const counts = useMemo(() => {
    let activas = 0;
    let sinPrecio = 0;
    let listas = 0;
    let hechas = 0;
    let sinPiezas = 0;
    inspecciones.forEach((i) => {
      if (i.piezas.length === 0) {
        sinPiezas++;
      }
      if (isCompleted(i)) {
        hechas++;
      } else {
        activas++;
        if (i.piezas.some((p) => p.estado === 'pendiente' && p.precios.length === 0)) {
          sinPrecio++;
        }
        if (i.piezas.some((p) => p.estado === 'pendiente' && p.precios.length > 0)) {
          listas++;
        }
      }
    });
    return { activas, sinPrecio, listas, sinPiezas, hechas };
  }, [inspecciones]);

  const filtered = useMemo(() => {
    return inspecciones.filter((insp) => {
      const done = isCompleted(insp);
      if (filter === 'sin-piezas') {
        if (insp.piezas.length !== 0) return false;
      } else if (filter === 'activas' && done) {
        return false;
      } else if (filter === 'hechas' && !done) {
        return false;
      } else if (
        filter === 'sin-precio' &&
        (done || !insp.piezas.some((p) => p.estado === 'pendiente' && p.precios.length === 0))
      ) {
        return false;
      } else if (
        filter === 'listas' &&
        (done || !insp.piezas.some((p) => p.estado === 'pendiente' && p.precios.length > 0))
      ) {
        return false;
      }

      if (!q) return true;
      return (
        plateMatchesQuery(insp.matricula, q) ||
        insp.marca.toLowerCase().includes(q) ||
        insp.cliente.toLowerCase().includes(q) ||
        insp.bastidor.toLowerCase().includes(q) ||
        (insp.seguro?.compania || '').toLowerCase().includes(q) ||
        (insp.seguro?.numeroSiniestro || '').toLowerCase().includes(q) ||
        (insp.seguro?.perito || '').toLowerCase().includes(q) ||
        insp.piezas.some(
          (p) =>
            p.nombre.toLowerCase().includes(q) ||
            (p.referencia || '').toLowerCase().includes(q)
        )
      );
    });
  }, [inspecciones, filter, q]);

  const submitQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteTarget) return;
    const price = parseDecimalInput(qPrice);
    const nextErrors: { prov?: string; price?: string } = {};
    if (!qProv.trim()) {
      nextErrors.prov =
        lang === 'en' ? 'Choose or enter a supplier.' : 'Indica el proveedor.';
    }
    if (!qPrice.trim() || !Number.isFinite(price) || price <= 0) {
      nextErrors.price =
        lang === 'en' ? 'Enter a price greater than 0.' : 'Introduce un precio mayor que 0.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setQuoteErrors(nextErrors);
      return;
    }
    setQuoteErrors({});
    onAddQuote(quoteTarget.inspId, quoteTarget.piezaId, {
      proveedor: qProv.trim(),
      precio: price,
      descuento: parseDiscountPct(qDisc),
    });
    setQuoteTarget(null);
    setQPrice('');
    setQDisc('');
  };

  const submitPart = (e: React.FormEvent, inspId: string) => {
    e.preventDefault();
    if (!newPartName.trim()) {
      setNewPartError(
        lang === 'en' ? 'Enter the part description.' : 'Introduce el nombre de la pieza.'
      );
      return;
    }
    setNewPartError(null);
    const parsedPrice = parseDecimalInput(newPartPrice);
    const hasBudget = Number.isFinite(parsedPrice) && parsedPrice > 0;
    const initialQuote = hasBudget
      ? {
          proveedor:
            newPartProv.trim() || (lang === 'en' ? 'Budget quote' : 'Presupuesto'),
          precio: parsedPrice,
          descuento: parseDiscountPct(newPartDisc),
        }
      : undefined;
    onAddPartToInsp(inspId, newPartName.trim(), newPartRef.trim() || undefined, initialQuote);
    setNewPartName('');
    setNewPartRef('');
    setNewPartProv('');
    setNewPartPrice('');
    setNewPartDisc('');
    setAddingPartFor(null);
  };

  const padRow = density === 'compact' ? 'py-2.5 px-5' : 'py-3.5 px-5';

  const filterButtons: { id: InspFilter; label: string; count: number }[] = [
    { id: 'activas', label: lang === 'en' ? 'Active' : 'Activas', count: counts.activas },
    { id: 'sin-precio', label: lang === 'en' ? 'Needs quote' : 'Sin precio', count: counts.sinPrecio },
    { id: 'listas', label: lang === 'en' ? 'Ready to order' : 'Listas para pedir', count: counts.listas },
    { id: 'sin-piezas', label: lang === 'en' ? 'No parts' : 'Sin piezas', count: counts.sinPiezas },
    { id: 'hechas', label: lang === 'en' ? 'Completed' : 'Completadas', count: counts.hechas },
  ];

  // Lovable-style (#07) restrained blocker: at most ONE urgent nudge for a vehicle missing supplier quotes
  const urgentMissingQuote = useMemo(() => {
    for (const insp of inspecciones) {
      const unquoted = insp.piezas.filter(
        (p) => p.estado === 'pendiente' && p.precios.length === 0
      );
      if (unquoted.length > 0) {
        return { insp, unquotedCount: unquoted.length, firstPart: unquoted[0] };
      }
    }
    return null;
  }, [inspecciones]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabecera común: título; debajo pestañas + importar PDF a la izquierda y «Nueva inspección» a la derecha */}
      <CabeceraPagina
        titulo={t.nav.inspecciones}
        descripcion={
          lang === 'en'
            ? 'Log detected parts, compare supplier quotes, and convert directly into parts orders.'
            : 'Anota las piezas detectadas, compara precios de proveedor y pásalas a Pedidos en un clic.'
        }
        accion={{ etiqueta: t.cta.inspecciones, onClick: onOpenNewInsp }}
        herramientas={
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <div
              className="inline-flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)] overflow-x-auto max-w-full min-w-0"
              role="tablist"
            >
              {filterButtons.map((btn) => {
                const active = filter === btn.id;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(btn.id)}
                    className={`px-3 py-1.5 rounded-full text-[13px] transition-colors whitespace-nowrap shrink-0 flex items-baseline gap-1.5 ${
                      active
                        ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                        : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                    }`}
                  >
                    <span>{btn.label}</span>
                    <span className="font-data text-[13px] text-[var(--faint)] tabular">
                      {btn.count}
                    </span>
                  </button>
                );
              })}
            </div>
            <DateSortToggle order={sortOrder} onChange={setSortOrder} lang={lang} />
          </div>
        }
      />

      {urgentMissingQuote && (
        <FrictionNudgeCard
          nudgeKey={`missing-quote:${urgentMissingQuote.insp.id}:${urgentMissingQuote.firstPart.id}`}
          plate={urgentMissingQuote.insp.matricula}
          badge={
            lang === 'en'
              ? `${urgentMissingQuote.unquotedCount} missing price`
              : `${urgentMissingQuote.unquotedCount} sin precio`
          }
          message={
            lang === 'en' ? (
              <>
                <strong className="text-[var(--ink)]">{urgentMissingQuote.firstPart.nombre}</strong>{' '}
                still has no supplier quote and is holding up the order for{' '}
                {urgentMissingQuote.insp.marca}.
              </>
            ) : (
              <>
                <strong className="text-[var(--ink)]">{urgentMissingQuote.firstPart.nombre}</strong>{' '}
                sigue sin precio de recambista y frena el pedido de {urgentMissingQuote.insp.marca}.
              </>
            )
          }
          primaryLabel={lang === 'en' ? 'Add quote' : 'Añadir precio'}
          onPrimary={() => {
            setExpandedIds((prev) => {
              const next = new Set(prev);
              next.add(urgentMissingQuote.insp.id);
              return next;
            });
            setQuoteTarget({
              inspId: urgentMissingQuote.insp.id,
              piezaId: urgentMissingQuote.firstPart.id,
            });
          }}
        />
      )}

      <InlineTipView tipId="inspecciones.pdf_import" onAction={onOpenImportPdf} />
      <InlineTipView tipId="inspecciones.compare_quotes" />

      {/* Date-Grouped Inspections List (consistent with Pedidos) */}
      <section className="tarjeta group overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center max-w-md mx-auto">
            <h3 className="text-[16px] font-semibold text-[var(--ink)]">
              {q
                ? t.emptySearch
                : lang === 'en'
                ? 'No inspections here yet'
                : 'Todavía no hay inspecciones aquí'}
            </h3>
            {!q && (
              <p className="mt-1.5 text-[13.5px] text-[var(--muted)] leading-relaxed">
                {lang === 'en'
                  ? 'Start here whenever a car arrives: log its plate and needed parts (or drop an Audatex PDF), compare supplier quotes with VAT, and order in 1 click.'
                  : 'Empieza aquí cada vez que entra un coche: anota matrícula y piezas (o sube el PDF de Audatex), compara precios de recambistas con IVA y pide en 1 clic.'}
              </p>
            )}
            {!q && (
              <button
                type="button"
                onClick={onOpenNewInsp}
                className="mt-5 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t.cta.inspecciones}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[var(--line-soft)]">
            {agruparPorDia(filtered, (i) => i.creada, sortOrder).flatMap(({ dia, items: inspDia }) => [
              <div
                key={`dia_insp_${dia}`}
                className="px-5 py-2.5 bg-[var(--surface)] flex items-baseline gap-2 flex-wrap"
              >
                <span className="text-[13px] font-semibold text-[var(--ink)]">
                  {etiquetaDia(dia, lang)}
                </span>
                <span className="text-[12px] text-[var(--muted)] font-data tabular">
                  {formatCount(inspDia.length, 'inspeccion', lang)}
                </span>
              </div>,
              ...inspDia.map((insp) => {
                const isOpen = expandedIds.has(insp.id);
                const orderedCount = insp.piezas.filter((p) => p.estado === 'pedido').length;
                const missingQuoteCount = insp.piezas.filter(
                  (p) => p.estado === 'pendiente' && p.precios.length === 0
                ).length;
                const readyCount = insp.piezas.filter(
                  (p) => p.estado === 'pendiente' && p.precios.length > 0
                ).length;
                const displayClient = formatClientWithoutDuplicateInsurer(
                  insp.cliente,
                  insp.seguro?.compania
                );

                return (
                  <div key={insp.id}>
                  {/* Vehicle Summary Row */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleExpand(insp.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleExpand(insp.id);
                      }
                    }}
                    className={`${padRow} flex items-center justify-between gap-4 hover:bg-[var(--surface-hover)] cursor-pointer transition-colors`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="text-[var(--muted)] shrink-0">
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </span>
                      {/* Móvil: matrícula encima del texto; ordenador: al lado */}
                      <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4 min-w-0 flex-1">
                      <span className="sm:w-[116px] shrink-0">
                        <Matricula valor={insp.matricula} tamano="md" />
                      </span>
                      <div className="min-w-0 w-full sm:w-auto sm:flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[14px] font-semibold text-[var(--ink)] truncate">
                            {insp.marca}
                          </span>
                          {displayClient && (
                            <span className="text-[14px] sm:text-[13px] text-[var(--muted)] truncate">
                              · {displayClient}
                            </span>
                          )}
                        </div>
                        <div className="text-[14px] sm:text-[12px] text-[var(--muted)] mt-0.5 flex items-center gap-2 flex-wrap">
                          {insp.seguro?.compania && (
                            <>
                              <span className="font-medium text-[var(--ink-secondary)]">
                                {insp.seguro.compania}
                                {insp.seguro.numeroSiniestro ? (
                                  <span className="font-data text-[12px] text-[var(--muted)]">
                                    {' '}
                                    · {lang === 'en' ? 'Claim' : 'Sin.'}{' '}
                                    {insp.seguro.numeroSiniestro}
                                  </span>
                                ) : null}
                                {insp.seguro.perito ? (
                                  <span className="text-[var(--muted)] font-normal">
                                    {' '}
                                    · {lang === 'en' ? 'Adjuster' : 'Perito'}:{' '}
                                    {insp.seguro.perito}
                                  </span>
                                ) : null}
                              </span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          {insp.bastidor && (
                            <>
                              <span className="font-data text-[12px]">
                                VIN {insp.bastidor}
                              </span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span>
                            {formatShortDate(insp.creada, lang)}
                            {insp.anotadoPor ? ` · ${insp.anotadoPor}` : ''}
                          </span>
                        </div>
                      </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                      <div className="hidden md:flex items-center justify-start gap-3 w-[148px]">
                        {insp.piezas.length === 0 ? (
                          <span className="status-led-pill">
                            <span className="status-led-dot bg-[var(--faint)]" aria-hidden="true" />
                            <span>{lang === 'en' ? 'No parts' : 'Sin piezas'}</span>
                          </span>
                        ) : (
                          <>
                            {missingQuoteCount > 0 && (
                              <span className="status-led-pill">
                                <span className="status-led-dot bg-[var(--sig-warn)]" aria-hidden="true" />
                                <span>
                                  {missingQuoteCount} {lang === 'en' ? 'no quote' : 'sin precio'}
                                </span>
                              </span>
                            )}
                            {readyCount > 0 && (
                              <span className="status-led-pill">
                                <span className="status-led-dot bg-[var(--sig-act)]" aria-hidden="true" />
                                <span>
                                  {readyCount} {lang === 'en' ? 'ready' : 'por pedir'}
                                </span>
                              </span>
                            )}
                            {missingQuoteCount === 0 && readyCount === 0 && (
                              <span className="status-led-pill">
                                <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
                                <span>{lang === 'en' ? 'All ordered' : 'Todo pedido'}</span>
                              </span>
                            )}
                          </>
                        )}
                      </div>

                      <div className="font-data text-[13px] text-[var(--ink-secondary)] tabular w-[44px] text-right">
                        {insp.piezas.length === 0 ? (
                          <span className="text-[var(--faint)] md:hidden">
                            {lang === 'en' ? 'No parts' : 'Sin piezas'}
                          </span>
                        ) : (
                          `${orderedCount}/${insp.piezas.length}`
                        )}
                      </div>

                      {onCreateWorkOrder && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onCreateWorkOrder(insp);
                          }}
                          onKeyDown={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer"
                          title={
                            lang === 'en' ? 'Create work order' : 'Crear hoja de trabajo'
                          }
                        >
                          <Wrench className="w-3 h-3 text-[var(--ink)]" />
                          <span className="hidden lg:inline">
                            {lang === 'en' ? 'Create work order' : 'Crear hoja de trabajo'}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEditInsp(insp);
                        }}
                        onKeyDown={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)] transition-colors whitespace-nowrap cursor-pointer"
                        title={lang === 'en' ? 'Edit inspection' : 'Editar inspección'}
                      >
                        <Edit3 className="w-3 h-3 text-[var(--muted)]" />
                        <span className="hidden sm:inline">
                          {lang === 'en' ? 'Edit' : 'Editar'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenVehicle(insp.matricula);
                        }}
                        onKeyDown={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)] transition-colors whitespace-nowrap cursor-pointer"
                        title={lang === 'en' ? 'Open vehicle dossier' : 'Abrir ficha del vehículo'}
                      >
                        <FileIcon className="w-3 h-3 text-[var(--accent)]" />
                        <span className="hidden sm:inline">
                          {lang === 'en' ? 'Dossier' : 'Ficha'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Expanded Parts Breakdown (Unified 3-column quote comparison) */}
                  {isOpen && (
                    <div className="bg-[var(--surface)] border-t border-[var(--line-soft)] px-5 py-4 space-y-3">
                      {insp.piezas.length === 0 ? (
                        <div className="px-4 py-3.5 rounded-[12px] bg-[var(--surface-subtle)] border border-[var(--line)] flex items-center gap-2.5 text-[13px] text-[var(--muted)]">
                          <CheckCircle2 className="w-4 h-4 text-[var(--muted)] shrink-0" />
                          <span>
                            {lang === 'en'
                              ? 'This vehicle has no parts to order — ordering steps are skipped. Add a part below if needed.'
                              : 'Este coche no tiene piezas para pedir — se omiten los pasos de pedido. Puedes añadir una pieza abajo si hace falta.'}
                          </span>
                        </div>
                      ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-[var(--line)] text-[12px] text-[var(--muted)]">
                              <th className="py-2 pr-4 font-medium w-[25%]">
                                {lang === 'en' ? 'Part & Reference' : 'Pieza y referencia'}
                              </th>
                              <th className="py-2 px-3 font-medium">
                                {lang === 'en'
                                  ? 'Supplier quotes (incl. VAT)'
                                  : 'Precios de proveedor (con IVA)'}
                              </th>
                              <th className="py-2 pl-4 font-medium text-right whitespace-nowrap w-[195px]">
                                {lang === 'en' ? 'Action' : 'Acción'}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--line-soft)]">
                            {insp.piezas.map((pz) => {
                              const sortedQuotes = [...pz.precios].sort(
                                (a, b) =>
                                  netPrice(a.precio, a.descuento) -
                                  netPrice(b.precio, b.descuento)
                              );
                              const best = sortedQuotes[0];
                              const bestVat = best
                                ? withVat(netPrice(best.precio, best.descuento))
                                : 0;
                              const chosenQuote =
                                sortedQuotes.find(
                                  (qt) => qt.id === selectedQuotesByPart[pz.id]
                                ) || best;
                              const chosenVat = chosenQuote
                                ? withVat(
                                    netPrice(chosenQuote.precio, chosenQuote.descuento)
                                  )
                                : 0;
                              const isOrdered = pz.estado === 'pedido';
                              const isQuoteOpen =
                                quoteTarget?.inspId === insp.id &&
                                quoteTarget?.piezaId === pz.id;
                              const isPartEditing =
                                editingPart?.inspId === insp.id &&
                                editingPart?.pieza.id === pz.id;

                              return (
                                <React.Fragment key={pz.id}>
                                  <tr>
                                    <td className="py-3.5 pr-4 align-top">
                                      <div className="flex items-center gap-1.5">
                                        <div className="text-[14px] font-semibold text-[var(--ink)]">
                                          {pz.nombre}
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            isPartEditing
                                              ? setEditingPart(null)
                                              : openEditPart(insp.id, pz)
                                          }
                                          className={`p-1 rounded-full transition-colors shrink-0 cursor-pointer ${
                                            isPartEditing
                                              ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                              : 'text-[var(--faint)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)]'
                                          }`}
                                          title={lang === 'en' ? 'Edit part' : 'Editar pieza'}
                                          aria-label={lang === 'en' ? 'Edit part' : 'Editar pieza'}
                                        >
                                          <Edit3 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                      <div className="text-[12px] text-[var(--muted)] mt-0.5 flex items-center gap-2 flex-wrap">
                                        {pz.referencia && (
                                          <span className="font-data text-[12px]">
                                            Ref. {pz.referencia}
                                          </span>
                                        )}
                                        {typeof pz.precioPerito === 'number' &&
                                          pz.precioPerito > 0 && (
                                            <span className="font-data text-[12px] text-[var(--ink-secondary)] tabular inline-flex items-center gap-1">
                                              {pz.referencia ? <span>·</span> : null}
                                              <SourceProofHint
                                                sourceTitle={[
                                                  insp.seguro?.plataforma ||
                                                    insp.seguro?.compania ||
                                                    (lang === 'en'
                                                      ? 'Appraisal reference'
                                                      : 'Referencia de peritación'),
                                                  insp.seguro?.numeroSiniestro
                                                    ? `${lang === 'en' ? 'Claim' : 'Sin.'} ${insp.seguro.numeroSiniestro}`
                                                    : null,
                                                ]
                                                  .filter(Boolean)
                                                  .join(' · ')}
                                                proofText={
                                                  lang === 'en'
                                                    ? `Adjuster base figure: ${formatEur(pz.precioPerito)} (excl. VAT) · ${formatEur(withVat(pz.precioPerito))} incl. 21% VAT. Kept separate from your supplier quotes.`
                                                    : `Valoración base del perito: ${formatEur(pz.precioPerito)} (sin IVA) · ${formatEur(withVat(pz.precioPerito))} con IVA 21 %. Se mantiene aparte de tus precios de recambista.`
                                                }
                                                meta={
                                                  [
                                                    insp.seguro?.perito
                                                      ? `${lang === 'en' ? 'Adjuster' : 'Perito'}: ${insp.seguro.perito}`
                                                      : null,
                                                    insp.seguro?.archivoNombre || null,
                                                  ]
                                                    .filter(Boolean)
                                                    .join(' · ') || undefined
                                                }
                                              >
                                                {lang === 'en' ? 'Adjuster' : 'Perito'}:{' '}
                                                {formatEur(pz.precioPerito)} {t.base}
                                              </SourceProofHint>
                                            </span>
                                          )}
                                        {isOrdered && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <span className="inline-flex items-center gap-1.5 text-[var(--ink)] font-medium">
                                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--sig-ok)] shrink-0" aria-hidden="true" />
                                              <span>{lang === 'en' ? 'In Parts Orders' : 'En Pedidos'}</span>
                                            </span>
                                          </>
                                        )}
                                      </div>
                                      {pz.nota && (
                                        <div className="text-[12px] text-[var(--muted)] mt-0.5">
                                          {pz.nota}
                                        </div>
                                      )}
                                    </td>

                                    <td className="py-3.5 px-3 align-top">
                                      {sortedQuotes.length === 0 ? (
                                        <span className="status-led-pill">
                                          <span className="status-led-dot bg-[var(--sig-warn)]" aria-hidden="true" />
                                          <span>
                                            {lang === 'en'
                                              ? 'No supplier quotes yet'
                                              : 'Sin precios de proveedor todavía'}
                                          </span>
                                        </span>
                                      ) : (
                                        <div
                                          role={isOrdered ? undefined : 'radiogroup'}
                                          aria-label={pz.nombre}
                                          className="space-y-2"
                                        >
                                          {sortedQuotes.map((qt, idx) => {
                                            const qtNet = netPrice(qt.precio, qt.descuento);
                                            const qtVat = withVat(qtNet);
                                            const isBest = idx === 0;
                                            const deltaVat = Math.max(0, qtVat - bestVat);
                                            const isSelected =
                                              !isOrdered && chosenQuote?.id === qt.id;

                                            const rowClasses = `w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[10px] text-left transition-all ${
                                              isOrdered
                                                ? isBest
                                                  ? 'bg-[var(--surface-subtle)] border border-[var(--line)]'
                                                  : 'bg-[var(--surface)] border border-[var(--line-soft)] opacity-75'
                                                : isSelected
                                                ? 'bg-[var(--surface-subtle)] border border-[var(--accent)] shadow-[var(--sombra-tarjeta)] cursor-pointer'
                                                : 'bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--field-border)] hover:bg-[var(--surface-hover)] cursor-pointer'
                                            }`;

                                            const rowBody = (
                                              <>
                                                <div className="flex items-center gap-2.5 min-w-0">
                                                  {!isOrdered && (
                                                    <span
                                                      className={`w-4 h-4 rounded-full border-2 grid place-items-center shrink-0 transition-colors ${
                                                        isSelected
                                                          ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                                                          : 'border-[var(--field-border)] bg-[var(--surface)]'
                                                      }`}
                                                      aria-hidden="true"
                                                    >
                                                      {isSelected && (
                                                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                                      )}
                                                    </span>
                                                  )}
                                                  <div className="min-w-0">
                                                    <div
                                                      className={`text-[13px] leading-snug truncate ${
                                                        isBest || isSelected
                                                          ? 'font-semibold text-[var(--ink)]'
                                                          : 'font-medium text-[var(--ink-secondary)]'
                                                      }`}
                                                    >
                                                      {qt.proveedor}
                                                    </div>
                                                    {qt.descuento > 0 && (
                                                      <div className="text-[12px] text-[var(--muted)] font-data tabular leading-tight mt-0.5">
                                                        -{formatPct(qt.descuento, lang)}{' '}
                                                        {lang === 'en' ? 'off' : 'dto.'}
                                                      </div>
                                                    )}
                                                  </div>
                                                </div>

                                                <div className="flex items-center justify-end gap-2.5 sm:gap-3 shrink-0">
                                                  {isBest ? (
                                                    <span className="status-led-pill">
                                                      <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
                                                      <span className="font-semibold text-[var(--ink)]">
                                                        {lang === 'en'
                                                          ? 'Best offer'
                                                          : 'Mejor oferta'}
                                                      </span>
                                                    </span>
                                                  ) : (
                                                    <span
                                                      title={`+${formatEur(deltaVat, lang)} ${
                                                        lang === 'en'
                                                          ? 'vs best'
                                                          : 'más que el mejor'
                                                      }`}
                                                      className="font-data text-[12px] font-medium text-[var(--muted)] tabular whitespace-nowrap"
                                                    >
                                                      +{formatEur(deltaVat, lang)}
                                                    </span>
                                                  )}

                                                  <div className="text-right shrink-0 whitespace-nowrap min-w-[96px]">
                                                    <div
                                                      className={`font-data text-[15px] tabular leading-tight whitespace-nowrap ${
                                                        isBest || isSelected
                                                          ? 'font-semibold text-[var(--ink)]'
                                                          : 'font-medium text-[var(--ink-secondary)]'
                                                      }`}
                                                    >
                                                      {formatEur(qtVat, lang)}
                                                    </div>
                                                    <div className="font-data text-[12px] text-[var(--muted)] tabular leading-tight mt-0.5 whitespace-nowrap">
                                                      {formatEur(qtNet, lang)}{' '}
                                                      {lang === 'en' ? 'excl. VAT' : 'sin IVA'}
                                                    </div>
                                                  </div>
                                                </div>
                                              </>
                                            );

                                            if (isOrdered) {
                                              return (
                                                <div key={qt.id} className={rowClasses}>
                                                  {rowBody}
                                                </div>
                                              );
                                            }

                                            return (
                                              <button
                                                key={qt.id}
                                                type="button"
                                                role="radio"
                                                aria-checked={isSelected}
                                                onClick={() =>
                                                  setSelectedQuotesByPart((prev) => ({
                                                    ...prev,
                                                    [pz.id]: qt.id,
                                                  }))
                                                }
                                                className={rowClasses}
                                              >
                                                {rowBody}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </td>

                                    <td className="py-3.5 pl-4 align-top text-right whitespace-nowrap">
                                      {isOrdered ? (
                                        <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--st-ok)]">
                                          <CheckCircle2 className="w-4 h-4" />
                                          <span>{lang === 'en' ? 'Ordered' : 'Pedido'}</span>
                                        </span>
                                      ) : (
                                        <div className="flex flex-col items-end gap-2">
                                          <div className="inline-flex items-center gap-2">
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setEditingPart(null);
                                                setQuoteTarget(
                                                  isQuoteOpen
                                                    ? null
                                                    : { inspId: insp.id, piezaId: pz.id }
                                                );
                                                setQPrice('');
                                                setQDisc('');
                                              }}
                                              className="px-2.5 py-1.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] text-[12px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                                            >
                                              {lang === 'en' ? '+ Quote' : '+ Precio'}
                                            </button>
                                            {chosenQuote && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  onOrderPart(insp, pz, chosenQuote)
                                                }
                                                title={`${
                                                  lang === 'en' ? 'Order from' : 'Pedir a'
                                                } ${chosenQuote.proveedor} (${formatEur(
                                                  chosenVat
                                                )})`}
                                                className="px-3 py-1.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[12px] font-semibold hover:bg-[var(--brand-hover)] transition-colors cursor-pointer"
                                              >
                                                {lang === 'en' ? 'Order' : 'Pedir'}
                                              </button>
                                            )}
                                          </div>
                                          {chosenQuote && (
                                            <div className="text-[12px] text-[var(--muted)] max-w-[180px] truncate">
                                              {chosenQuote.proveedor} ·{' '}
                                              <span className="font-data text-[var(--ink-secondary)]">
                                                {formatEur(chosenVat)}
                                              </span>
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    </td>
                                  </tr>

                                  {/* Inline Part & Quotes Editor */}
                                  {isPartEditing && editingPart && (
                                    <tr>
                                      <td colSpan={3} className="py-3">
                                        <form
                                          noValidate
                                          onSubmit={submitEditPart}
                                          className="p-4 rounded-[12px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_2px_12px_rgba(13,15,18,0.05)] space-y-3"
                                        >
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="text-[12px] font-semibold text-[var(--ink)]">
                                              {lang === 'en' ? 'Edit part & quotes' : 'Editar pieza y precios'}
                                            </span>
                                            {!isOrdered && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  onDeletePart(insp.id, pz.id);
                                                  setEditingPart(null);
                                                  setEditPartError(null);
                                                }}
                                                className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--st-late)] hover:underline cursor-pointer"
                                              >
                                                <Trash2 className="w-3.5 h-3.5" />
                                                <span>
                                                  {lang === 'en' ? 'Delete part' : 'Eliminar pieza'}
                                                </span>
                                              </button>
                                            )}
                                          </div>

                                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                                            <label className="sm:col-span-5 text-[12px] text-[var(--muted)]">
                                              {lang === 'en' ? 'Part name' : 'Nombre de la pieza'}
                                              <input
                                                type="text"
                                                aria-required="true"
                                                aria-invalid={Boolean(editPartError) || undefined}
                                                value={editingPart.nombre}
                                                onChange={(e) => {
                                                  const v = e.target.value;
                                                  setEditingPart((prev) =>
                                                    prev ? { ...prev, nombre: v } : prev
                                                  );
                                                  if (editPartError && v.trim()) {
                                                    setEditPartError(null);
                                                  }
                                                }}
                                                className={`mt-1 w-full h-8 px-2.5 rounded-[8px] border ${
                                                  editPartError
                                                    ? 'border-[var(--st-late)]'
                                                    : 'border-[var(--field-border)]'
                                                } bg-[var(--surface)] text-[13px] text-[var(--ink)]`}
                                              />
                                              {editPartError && (
                                                <p role="alert" className="mt-1 text-[12px] font-medium text-[var(--st-late)]">
                                                  {editPartError}
                                                </p>
                                              )}
                                            </label>
                                            <label className="sm:col-span-3 text-[12px] text-[var(--muted)]">
                                              {lang === 'en' ? 'OEM Ref.' : 'Referencia'}
                                              <input
                                                type="text"
                                                value={editingPart.referencia}
                                                onChange={(e) =>
                                                  setEditingPart((prev) =>
                                                    prev ? { ...prev, referencia: e.target.value } : prev
                                                  )
                                                }
                                                className="mt-1 w-full h-8 px-2.5 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] font-data text-[var(--ink)]"
                                              />
                                            </label>
                                            <label className="sm:col-span-2 text-[12px] text-[var(--muted)]">
                                              {lang === 'en' ? 'Adjuster (€)' : 'Perito (€)'}
                                              <input
                                                type="text"
                                                inputMode="decimal"
                                                value={editingPart.precioPerito}
                                                onChange={(e) =>
                                                  setEditingPart((prev) =>
                                                    prev
                                                      ? { ...prev, precioPerito: e.target.value }
                                                      : prev
                                                  )
                                                }
                                                className="mt-1 w-full h-8 px-2.5 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] font-data text-[var(--ink)]"
                                              />
                                            </label>
                                            <label className="sm:col-span-2 text-[12px] text-[var(--muted)]">
                                              {lang === 'en' ? 'Note' : 'Nota'}
                                              <input
                                                type="text"
                                                value={editingPart.nota}
                                                onChange={(e) =>
                                                  setEditingPart((prev) =>
                                                    prev ? { ...prev, nota: e.target.value } : prev
                                                  )
                                                }
                                                className="mt-1 w-full h-8 px-2.5 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)]"
                                              />
                                            </label>
                                          </div>

                                          <div className="space-y-2 pt-1">
                                            <div className="flex items-center justify-between gap-2">
                                              <span className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
                                                {lang === 'en'
                                                  ? 'Saved supplier quotes'
                                                  : 'Precios de proveedor guardados'}
                                              </span>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setEditingPart((prev) =>
                                                    prev
                                                      ? {
                                                          ...prev,
                                                          quotes: [
                                                            ...prev.quotes,
                                                            {
                                                              id: `q_${Date.now()}_${prev.quotes.length}`,
                                                              proveedor: '',
                                                              precio: '',
                                                              descuento: '',
                                                            },
                                                          ],
                                                        }
                                                      : prev
                                                  )
                                                }
                                                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer"
                                              >
                                                <Plus className="w-3 h-3" />
                                                <span>{lang === 'en' ? 'Add price' : 'Añadir precio'}</span>
                                              </button>
                                            </div>
                                            {editingPart.quotes.map((qt, qIdx) => (
                                              <div
                                                key={qt.id}
                                                className="flex flex-wrap sm:flex-nowrap items-center gap-2"
                                              >
                                                <SupplierAutocomplete
                                                  value={qt.proveedor}
                                                  onChange={(next) =>
                                                    setEditingPart((prev) =>
                                                      prev
                                                        ? {
                                                            ...prev,
                                                            quotes: prev.quotes.map((item, i) =>
                                                              i === qIdx
                                                                ? {
                                                                    ...item,
                                                                    proveedor: next,
                                                                  }
                                                                : item
                                                            ),
                                                          }
                                                        : prev
                                                    )
                                                  }
                                                  proveedores={proveedores}
                                                  lang={lang}
                                                  placeholder={
                                                    lang === 'en' ? 'Supplier' : 'Proveedor'
                                                  }
                                                  className="flex-1 min-w-[150px]"
                                                  inputClassName="w-full h-8 px-2.5 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)]"
                                                />
                                                <input
                                                  type="text"
                                                  inputMode="decimal"
                                                  value={qt.precio}
                                                  onChange={(e) =>
                                                    setEditingPart((prev) =>
                                                      prev
                                                        ? {
                                                            ...prev,
                                                            quotes: prev.quotes.map((item, i) =>
                                                              i === qIdx
                                                                ? { ...item, precio: e.target.value }
                                                                : item
                                                            ),
                                                          }
                                                        : prev
                                                    )
                                                  }
                                                  placeholder="PVP (€)"
                                                  className="w-28 h-8 px-2.5 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] font-data text-[var(--ink)]"
                                                />
                                                <input
                                                  type="text"
                                                  inputMode="decimal"
                                                  value={qt.descuento}
                                                  onChange={(e) =>
                                                    setEditingPart((prev) =>
                                                      prev
                                                        ? {
                                                            ...prev,
                                                            quotes: prev.quotes.map((item, i) =>
                                                              i === qIdx
                                                                ? {
                                                                    ...item,
                                                                    descuento: e.target.value,
                                                                  }
                                                                : item
                                                            ),
                                                          }
                                                        : prev
                                                    )
                                                  }
                                                  placeholder="Dto. %"
                                                  className="w-20 h-8 px-2.5 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] font-data text-[var(--ink)]"
                                                />
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setEditingPart((prev) =>
                                                      prev
                                                        ? {
                                                            ...prev,
                                                            quotes: prev.quotes.filter(
                                                              (_, i) => i !== qIdx
                                                            ),
                                                          }
                                                        : prev
                                                    )
                                                  }
                                                  className="p-1.5 rounded-full text-[var(--faint)] hover:text-[var(--st-late)] cursor-pointer"
                                                  title={
                                                    lang === 'en'
                                                      ? 'Remove quote'
                                                      : 'Eliminar precio'
                                                  }
                                                >
                                                  <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                              </div>
                                            ))}
                                          </div>

                                          <div className="flex items-center justify-end gap-2 pt-1">
                                            <button
                                              type="button"
                                              onClick={() => setEditingPart(null)}
                                              className="h-8 px-3 rounded-full text-[12px] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                                            >
                                              {lang === 'en' ? 'Cancel' : 'Cancelar'}
                                            </button>
                                            <button
                                              type="submit"
                                              className="h-8 px-3.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[12px] font-semibold hover:bg-[var(--brand-hover)] cursor-pointer"
                                            >
                                              {lang === 'en' ? 'Save part' : 'Guardar pieza'}
                                            </button>
                                          </div>
                                        </form>
                                      </td>
                                    </tr>
                                  )}

                                  {/* Inline Supplier Quote Form */}
                                  {isQuoteOpen && (() => {
                                    const qp = parseDecimalInput(qPrice);
                                    const qd = parseDiscountPct(qDisc);
                                    const hasQ = Number.isFinite(qp) && qp > 0;
                                    const qNet = hasQ ? netPrice(qp, qd) : 0;
                                    const qVat = hasQ ? withVat(qNet) : 0;
                                    return (
                                      <tr>
                                        <td colSpan={3} className="py-3">
                                          <form
                                            noValidate
                                            onSubmit={submitQuote}
                                            className="p-3.5 rounded-[12px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_2px_10px_rgba(13,15,18,0.04)] space-y-2"
                                          >
                                            <div className="flex flex-wrap items-start gap-3">
                                              <label className="flex-1 min-w-[160px] text-[12px] text-[var(--muted)]">
                                                {lang === 'en' ? 'Supplier' : 'Proveedor'}
                                                <SupplierAutocomplete
                                                  value={qProv}
                                                  error={quoteErrors.prov}
                                                  onChange={(next) => {
                                                    setQProv(next);
                                                    if (quoteErrors.prov && next.trim()) {
                                                      setQuoteErrors((prev) => ({
                                                        ...prev,
                                                        prov: undefined,
                                                      }));
                                                    }
                                                  }}
                                                  proveedores={proveedores}
                                                  lang={lang}
                                                  required
                                                  placeholder={
                                                    lang === 'en'
                                                      ? 'Type or pick supplier…'
                                                      : 'Escribe o elige proveedor…'
                                                  }
                                                  inputClassName="mt-1 w-full h-8 px-2.5 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)]"
                                                />
                                              </label>
                                              <label className="w-28 text-[12px] text-[var(--muted)]">
                                                {lang === 'en' ? 'List price (€)' : 'PVP (€)'}
                                                <input
                                                  type="text"
                                                  inputMode="decimal"
                                                  aria-required="true"
                                                  aria-invalid={Boolean(quoteErrors.price) || undefined}
                                                  value={qPrice}
                                                  onChange={(e) => {
                                                    setQPrice(e.target.value);
                                                    if (
                                                      quoteErrors.price &&
                                                      parseDecimalInput(e.target.value) > 0
                                                    ) {
                                                      setQuoteErrors((prev) => ({
                                                        ...prev,
                                                        price: undefined,
                                                      }));
                                                    }
                                                  }}
                                                  placeholder="120.00"
                                                  className={`mt-1 w-full h-8 px-2.5 rounded-[8px] border ${
                                                    quoteErrors.price
                                                      ? 'border-[var(--st-late)]'
                                                      : 'border-[var(--field-border)]'
                                                  } bg-[var(--surface)] text-[13px] text-[var(--ink)] font-data`}
                                                />
                                                {quoteErrors.price && (
                                                  <p role="alert" className="mt-1 text-[12px] font-medium text-[var(--st-late)]">
                                                    {quoteErrors.price}
                                                  </p>
                                                )}
                                              </label>
                                              <label className="w-20 text-[12px] text-[var(--muted)]">
                                                {lang === 'en' ? 'Disc. %' : 'Dto. %'}
                                                <input
                                                  type="text"
                                                  inputMode="decimal"
                                                  value={qDisc}
                                                  onChange={(e) => setQDisc(e.target.value)}
                                                  placeholder="0"
                                                  className="mt-1 w-full h-8 px-2.5 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] font-data"
                                                />
                                              </label>
                                              <div className="flex items-center gap-2 ml-auto pt-5">
                                                <button
                                                  type="submit"
                                                  className="h-8 px-3 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[12px] font-semibold cursor-pointer"
                                                >
                                                  {lang === 'en' ? 'Save quote' : 'Guardar'}
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setQuoteTarget(null);
                                                    setQuoteErrors({});
                                                  }}
                                                  className="h-8 px-2.5 rounded-full text-[12px] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                                                >
                                                  {lang === 'en' ? 'Cancel' : 'Cancelar'}
                                                </button>
                                              </div>
                                            </div>
                                            {hasQ && (
                                              <div className="text-[12px] font-data tabular text-[var(--muted)]">
                                                <strong className="font-semibold text-[var(--ink)]">
                                                  {formatEur(qVat, lang)}
                                                </strong>{' '}
                                                · {formatEur(qNet, lang)}{' '}
                                                {lang === 'en' ? 'excl. VAT' : 'sin IVA'}
                                              </div>
                                            )}
                                          </form>
                                        </td>
                                      </tr>
                                    );
                                  })()}
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      )}

                      {/* Live Parts Total & Budget PDF Bar */}
                      {insp.piezas.length > 0 && (() => {
                        const inspBudget = calculateInspectionBudget(insp, selectedQuotesByPart);
                        return (
                          <div
                            data-inspection-budget-bar={insp.id}
                            className="rounded-[12px] bg-[var(--surface-subtle)] border border-[var(--line)] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] font-medium text-[var(--muted)]">
                                <span>
                                  {lang === 'en'
                                    ? 'Estimated parts total'
                                    : 'Total estimado de piezas'}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {lang === 'en'
                                    ? `${inspBudget.quotedCount} of ${formatCount(inspBudget.totalParts, 'pieza', 'en')} quoted`
                                    : `${inspBudget.quotedCount} de ${formatCount(inspBudget.totalParts, 'pieza', 'es')} con precio`}
                                </span>
                                {inspBudget.unquotedCount > 0 && inspBudget.quotedCount > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>
                                      {lang === 'en'
                                        ? `${inspBudget.unquotedCount} pending`
                                        : `${inspBudget.unquotedCount} pendiente${inspBudget.unquotedCount === 1 ? '' : 's'}`}
                                    </span>
                                  </>
                                )}
                              </div>

                              {inspBudget.quotedCount > 0 ? (
                                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
                                  <span className="font-data text-[18px] font-bold tracking-tight text-[var(--ink)] tabular">
                                    {formatEur(inspBudget.totalWithVat, lang)}
                                  </span>
                                  <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
                                    {lang === 'en' ? 'incl. VAT' : 'con IVA'}
                                  </span>
                                  <span className="text-[12px] font-data tabular text-[var(--muted)]">
                                    {lang === 'en' ? 'Base' : 'Base'}: {formatEur(inspBudget.netSubtotal, lang)} ·{' '}
                                    {lang === 'en' ? '21% VAT' : 'IVA 21 %'}: {formatEur(inspBudget.vatAmount, lang)}
                                  </span>
                                </div>
                              ) : (
                                <p className="text-[13px] text-[var(--muted)]">
                                  {lang === 'en'
                                    ? 'Add at least one supplier quote to calculate the total and download a budget.'
                                    : 'Añade al menos un precio para calcular el total y descargar el presupuesto.'}
                                </p>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() => setBudgetInspId(insp.id)}
                              disabled={inspBudget.quotedCount === 0}
                              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[13px] font-semibold text-[var(--ink)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
                              title={
                                inspBudget.quotedCount === 0
                                  ? lang === 'en'
                                    ? 'Add at least one price first'
                                    : 'Añade al menos un precio primero'
                                  : lang === 'en'
                                  ? 'Open printable parts budget & PDF'
                                  : 'Abrir presupuesto de piezas y descargar PDF'
                              }
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>
                                {lang === 'en' ? 'View budget / PDF' : 'Ver presupuesto / PDF'}
                              </span>
                            </button>
                          </div>
                        );
                      })()}

                      {/* Intake Damage Photos Strip */}
                      {(onUpdateInspPhotos || (insp.fotos && insp.fotos.length > 0)) && (
                        <div className="pt-2.5 border-t border-[var(--line-soft)] space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--muted)]">
                              <Camera className="w-3.5 h-3.5 text-[var(--accent)]" />
                              <span>
                                {lang === 'en'
                                  ? `Intake damage photos (${insp.fotos?.length || 0})`
                                  : `Fotos de daños al recibir (${insp.fotos?.length || 0})`}
                              </span>
                            </span>
                            {onUpdateInspPhotos && (
                              <label className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer">
                                <Plus className="w-3 h-3" />
                                <span>
                                  {lang === 'en' ? 'Add photo' : 'Añadir foto'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  capture="environment"
                                  onChange={async (e) => {
                                    const files = Array.from(e.target.files || []);
                                    if (files.length === 0) return;
                                    try {
                                      const added: FotoVehiculo[] = [];
                                      for (const file of files.slice(0, 8)) {
                                        const dataUrl = await compressIntakePhoto(file);
                                        added.push({
                                          id: `ph_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                                          dataUrl,
                                          nota:
                                            file.name.replace(/\.[^.]+$/, '').slice(0, 40) ||
                                            undefined,
                                          fecha: isoDaysAgo(0),
                                        });
                                      }
                                      onUpdateInspPhotos(insp.id, [
                                        ...(insp.fotos || []),
                                        ...added,
                                      ]);
                                    } finally {
                                      e.target.value = '';
                                    }
                                  }}
                                  className="sr-only"
                                />
                              </label>
                            )}
                          </div>

                          {insp.fotos && insp.fotos.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2">
                              {insp.fotos.map((f, photoIdx) => (
                                <div
                                  key={f.id || `ph_${photoIdx}`}
                                  className="relative group w-20 h-16 rounded-[8px] overflow-hidden border border-[var(--line)] bg-[var(--surface)] shrink-0"
                                >
                                  <button
                                    type="button"
                                    onClick={() => setLightboxPhoto(f)}
                                    className="w-full h-full block cursor-zoom-in"
                                    title={
                                      lang === 'en'
                                        ? 'View full size'
                                        : 'Ver a tamaño completo'
                                    }
                                  >
                                    <img
                                      src={f.dataUrl}
                                      alt={f.nota || insp.matricula}
                                      className="w-full h-full object-cover"
                                    />
                                  </button>
                                  {onUpdateInspPhotos && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onUpdateInspPhotos(
                                          insp.id,
                                          (insp.fotos || []).filter(
                                            (_, idx) => idx !== photoIdx
                                          )
                                        );
                                      }}
                                      aria-label={
                                        lang === 'en' ? 'Remove photo' : 'Eliminar foto'
                                      }
                                      className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Inspection Row Footer: Add Part or Delete */}
                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line-soft)]">
                        {addingPartFor === insp.id ? (() => {
                          const pVal = parseDecimalInput(newPartPrice);
                          const dVal = parseDiscountPct(newPartDisc);
                          const hasInlineBudget = Number.isFinite(pVal) && pVal > 0;
                          const inlineNet = hasInlineBudget ? netPrice(pVal, dVal) : 0;
                          const inlineVat = hasInlineBudget ? withVat(inlineNet) : 0;
                          return (
                            <form
                              noValidate
                              onSubmit={(e) => submitPart(e, insp.id)}
                              className="w-full p-3.5 rounded-[12px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_2px_10px_rgba(13,15,18,0.04)] space-y-2.5"
                            >
                              <div className="flex flex-wrap items-start gap-2">
                                <div className="flex-1 min-w-[200px]">
                                  <input
                                    type="text"
                                    aria-required="true"
                                    aria-invalid={Boolean(newPartError) || undefined}
                                    value={newPartName}
                                    onChange={(e) => {
                                      setNewPartName(e.target.value);
                                      if (newPartError && e.target.value.trim()) {
                                        setNewPartError(null);
                                      }
                                    }}
                                    placeholder={
                                      lang === 'en'
                                        ? 'Part description…'
                                        : 'Nombre de la pieza…'
                                    }
                                    className={`w-full h-8 px-2.5 rounded-[8px] border ${
                                      newPartError
                                        ? 'border-[var(--st-late)]'
                                        : 'border-[var(--field-border)]'
                                    } bg-[var(--surface)] text-[13px] text-[var(--ink)]`}
                                  />
                                  {newPartError && (
                                    <p role="alert" className="mt-1 text-[12px] font-medium text-[var(--st-late)]">
                                      {newPartError}
                                    </p>
                                  )}
                                </div>
                                <input
                                  type="text"
                                  value={newPartRef}
                                  onChange={(e) => setNewPartRef(e.target.value)}
                                  placeholder={
                                    lang === 'en'
                                      ? 'OEM Ref (optional)'
                                      : 'Ref. (opcional)'
                                  }
                                  className="h-8 px-2.5 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] font-data w-40"
                                />
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                <SupplierAutocomplete
                                  value={newPartProv}
                                  onChange={setNewPartProv}
                                  proveedores={proveedores}
                                  lang={lang}
                                  placeholder={
                                    lang === 'en'
                                      ? 'Supplier (optional)'
                                      : 'Proveedor (opcional)'
                                  }
                                  className="flex-1 min-w-[160px]"
                                  inputClassName="w-full h-8 px-2.5 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)]"
                                />
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={newPartPrice}
                                  onChange={(e) => setNewPartPrice(e.target.value)}
                                  placeholder={
                                    lang === 'en' ? 'Price € (opt.)' : 'PVP € (opc.)'
                                  }
                                  className="h-8 px-2.5 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] font-data w-28"
                                />
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={newPartDisc}
                                  onChange={(e) => setNewPartDisc(e.target.value)}
                                  placeholder={lang === 'en' ? 'Disc. %' : 'Dto. %'}
                                  className="h-8 px-2.5 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] font-data w-20"
                                />
                                {hasInlineBudget && (
                                  <span className="text-[12px] font-data tabular text-[var(--muted)] px-1 whitespace-nowrap">
                                    <strong className="font-semibold text-[var(--ink)]">
                                      {formatEur(inlineVat)}
                                    </strong>{' '}
                                    · {formatEur(inlineNet)}{' '}
                                    {lang === 'en' ? 'excl. VAT' : 'sin IVA'}
                                  </span>
                                )}
                                <div className="flex items-center gap-1.5 ml-auto">
                                  <button
                                    type="submit"
                                    className="h-8 px-3 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[12px] font-semibold cursor-pointer"
                                  >
                                    {lang === 'en' ? 'Add' : 'Añadir'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAddingPartFor(null);
                                      setNewPartName('');
                                      setNewPartRef('');
                                      setNewPartProv('');
                                      setNewPartPrice('');
                                      setNewPartDisc('');
                                    }}
                                    className="h-8 px-2 text-[12px] text-[var(--muted)] hover:text-[var(--ink)]"
                                  >
                                    {lang === 'en' ? 'Cancel' : 'Cancelar'}
                                  </button>
                                </div>
                              </div>
                            </form>
                          );
                        })() : (
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setAddingPartFor(insp.id)}
                              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>
                                {lang === 'en' ? 'Add another part' : 'Añadir otra pieza'}
                              </span>
                            </button>
                            {onCreateWorkOrder && (
                              <button
                                type="button"
                                onClick={() => onCreateWorkOrder(insp)}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12.5px] font-semibold text-[var(--ink)] transition-colors cursor-pointer"
                              >
                                <Wrench className="w-3.5 h-3.5" />
                                <span>
                                  {lang === 'en' ? 'Create work order' : 'Crear hoja de trabajo'}
                                </span>
                              </button>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => onDeleteInsp(insp.id)}
                          className="ml-auto inline-flex items-center gap-1 text-[12px] text-[var(--muted)] hover:text-[var(--st-late)] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{lang === 'en' ? 'Remove inspection' : 'Eliminar'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            }),
            ])}
          </div>
        )}
      </section>

      {/* Photo Lightbox */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 no-print"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-[var(--surface)] rounded-[16px] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[var(--line)] flex items-center justify-between gap-2">
              <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
                {lightboxPhoto.nota ||
                  (lang === 'en' ? 'Intake damage photo' : 'Foto de daño en recepción')}
                {lightboxPhoto.fecha ? (
                  <span className="ml-2 text-[12px] font-normal text-[var(--muted)]">
                    · {formatShortDate(lightboxPhoto.fecha, lang)}
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-black/95 flex items-center justify-center max-h-[75vh] overflow-hidden">
              <img
                src={lightboxPhoto.dataUrl}
                alt={lightboxPhoto.nota || 'Photo'}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Parts Budget & PDF Modal */}
      {(() => {
        const activeBudgetInsp = budgetInspId
          ? inspecciones.find((item) => item.id === budgetInspId) || null
          : null;
        const activeBudgetLoc = activeBudgetInsp
          ? Object.values(ubicaciones).find((u) =>
              platesEqual(u.matricula, activeBudgetInsp.matricula)
            )
          : undefined;
        return activeBudgetInsp ? (
          <PresupuestoModal
            insp={activeBudgetInsp}
            selectedQuotesByPart={selectedQuotesByPart}
            workshopName={workshopName}
            customerPhone={activeBudgetLoc?.telefonoCliente}
            lang={lang}
            onClose={() => setBudgetInspId(null)}
          />
        ) : null;
      })()}
    </div>
  );
};
