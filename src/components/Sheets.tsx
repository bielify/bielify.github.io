import React, { useEffect, useId, useState } from 'react';
import { Camera, Check, ClipboardCheck, FileUp, Plus, Trash2, Users, X } from 'lucide-react';
import { Checkbox } from './Checkbox';
import { useSalidaSegura } from './salidaSegura';
import {
  BODY_PANELS,
  BODYWORK_ACTIONS,
  countCountedPolishes,
  formatEur,
  formatPanelCount,
  getEuropeanTimeSlots,
  isBlendOnly,
  isMirrorPanel,
  isPolishCounted,
  isoDaysAgo,
  isoDaysAhead,
  netPrice,
  panelUnitLabel,
  parseDecimalInput,
  parseDiscountPct,
  polishUnitLabel,
  sumPanels,
  toggleBodyworkAction,
  withVat,
} from '../data/seedData';
import { defaultDeliveryDateIso } from '../utils/madridDate';
import { formatCount } from '../utils/format';
import { SupplierAutocomplete } from './SupplierAutocomplete';
import {
  AccionCarroceria,
  CitaCalendario,
  ConfigTaller,
  FotoVehiculo,
  HojaTrabajo,
  Inspeccion,
  Lang,
  Pedido,
  PiezaTrabajo,
  Proveedor,
  UbicacionVehiculo,
} from '../types/bielify';
import {
  canonicalizeZone,
  compressIntakePhoto,
  formatZoneLabel,
  normalizePlate,
  plateKey,
  platesEqual,
} from '../utils/companion';
import {
  findKnownVehicleByPlate,
  findUbicacionByPlate,
  KnownVehicle,
  mapInspectionPartsToWorkOrderParts,
  mergeWorkOrderParts,
} from '../utils/vehicles';
import { CarDiagram } from './CarDiagram';
import { PlateAutocomplete } from './PlateAutocomplete';
import { TechnicianSelect } from './TechnicianSelect';
import {
  DEFAULT_WORKSHOP_TECHS,
  formatHojaTechnicians,
  getHojaDepartment,
  getNormalizedRoleMap,
  hasAnyPolishWork,
  hasBodyRepairWork,
  hasCountedPolishWork,
  hasMechanicalWork,
  hasMultiRoleTechnicians,
  hasPaintWork,
  roleLabel,
} from '../utils/workOrderRoles';
import {
  BODYWORK_WORK_TYPES,
  loadWorkshopConfig,
  MECHANICAL_QUICK_JOBS,
  MECHANICAL_WORK_TYPES,
  WORK_TYPE_MAP,
} from '../utils/workshopConfig';

/* ==================== SHARED SLIDE-OVER SHELL ==================== */
const SheetFrame: React.FC<{
  title: string;
  subtitle?: string;
  wide?: boolean;
  lang?: Lang;
  footer?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ title, subtitle, wide, lang, footer, onClose, children }) => {
  const titleId = useId();
  const { pedirCierre, marcar, aviso } = useSalidaSegura(onClose, false, lang);
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 no-print">
      <div className="fixed inset-0" onClick={pedirCierre} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative z-10 w-full ${
          wide ? 'max-w-2xl' : 'max-w-lg'
        } h-full bg-[var(--surface)] border-l border-[var(--line)] flex flex-col animate-panel-in`}
      >
        <div className="px-6 py-4 border-b border-[var(--line)] flex items-start justify-between gap-4 shrink-0">
          <div>
            <h2 id={titleId} className="text-[17px] font-semibold text-[var(--ink)]">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[12px] text-[var(--muted)] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={pedirCierre}
            className="p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors"
            aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {aviso}
        <div className="flex-1 overflow-y-auto px-6 py-5" {...marcar}>
          {children}
        </div>
        {footer && (
          <div className="shrink-0 border-t border-[var(--line)] bg-[var(--surface)] px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

const inputCls =
  'mt-1 w-full h-9 px-3 rounded-[var(--radius-control)] border border-[var(--field-border)] bg-[var(--surface)] text-[14px] text-[var(--ink)] placeholder:text-[var(--faint)]';

/* ==================== 1. NUEVA / EDITAR INSPECCIÓN ==================== */
export const NewInspectionSheet: React.FC<{
  lang: Lang;
  operatorName: string;
  proveedores: Proveedor[];
  knownVehicles?: KnownVehicle[];
  existingInspections?: Inspeccion[];
  ubicaciones?: Record<string, UbicacionVehiculo>;
  initialInsp?: Inspeccion | null;
  prefill?: { matricula?: string; marca?: string; cliente?: string; telefono?: string };
  onClose: () => void;
  onSubmit: (insp: Inspeccion, meta?: { telefonoCliente?: string }) => void;
  onOpenImportPdf?: () => void;
  onOpenExistingInspection?: (insp: Inspeccion) => void;
}> = ({
  lang,
  operatorName,
  proveedores,
  knownVehicles = [],
  existingInspections = [],
  ubicaciones,
  initialInsp = null,
  prefill,
  onClose,
  onSubmit,
  onOpenImportPdf,
  onOpenExistingInspection,
}) => {
  const formId = useId();
  const isEditing = Boolean(initialInsp);
  const initialPlateVal = initialInsp?.matricula || prefill?.matricula || '';
  const initialSavedUbi = initialPlateVal
    ? findUbicacionByPlate(ubicaciones, initialPlateVal)
    : undefined;
  const [matricula, setMatricula] = useState(initialPlateVal);
  const [marca, setMarca] = useState(initialInsp?.marca || prefill?.marca || '');
  const [cliente, setCliente] = useState(
    initialInsp
      ? initialInsp.cliente === '—'
        ? ''
        : initialInsp.cliente
      : prefill?.cliente || ''
  );
  const [telefonoCliente, setTelefonoCliente] = useState(
    initialSavedUbi?.telefonoCliente || prefill?.telefono || ''
  );
  const [bastidor, setBastidor] = useState(initialInsp?.bastidor || '');
  const [compania, setCompania] = useState(initialInsp?.seguro?.compania || '');
  const [numeroSiniestro, setNumeroSiniestro] = useState(
    initialInsp?.seguro?.numeroSiniestro || ''
  );
  const [perito, setPerito] = useState(initialInsp?.seguro?.perito || '');

  // Check if another inspection already exists for this plate (ignoring spaces, hyphens, case)
  const matchingExistingInsps = plateKey(matricula)
    ? existingInspections.filter(
        (i) => i.id !== initialInsp?.id && platesEqual(i.matricula, matricula)
      )
    : [];
  const existingOpenInsp = matchingExistingInsps.find(
    (i) => i.piezas.length === 0 || i.piezas.some((p) => p.estado !== 'pedido')
  );
  const existingAnyInsp = existingOpenInsp || matchingExistingInsps[0];

  const handleSelectKnownVehicle = (v: KnownVehicle) => {
    setMatricula(v.matricula);
    if (v.marca) setMarca(v.marca);
    if (v.cliente) setCliente(v.cliente);
    if (v.telefono) setTelefonoCliente(v.telefono);
    if (v.bastidor && !bastidor.trim()) setBastidor(v.bastidor);
  };

  type EditableQuoteRow = {
    id: string;
    proveedor: string;
    precio: string;
    descuento: string;
  };

  type EditablePartRow = {
    existingId?: string;
    nombre: string;
    referencia: string;
    isOrdered?: boolean;
    quotes: EditableQuoteRow[];
  };

  const makeBlankQuote = (): EditableQuoteRow => ({
    id: `q_new_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    proveedor: '',
    precio: '',
    descuento: '',
  });

  const [partRows, setPartRows] = useState<EditablePartRow[]>(() =>
    initialInsp && initialInsp.piezas.length > 0
      ? initialInsp.piezas.map((pz) => ({
          existingId: pz.id,
          nombre: pz.nombre,
          referencia: pz.referencia || '',
          isOrdered: pz.estado === 'pedido',
          quotes:
            pz.precios.length > 0
              ? pz.precios.map((qt) => ({
                  id: qt.id,
                  proveedor: qt.proveedor,
                  precio: String(qt.precio),
                  descuento: qt.descuento ? String(qt.descuento) : '',
                }))
              : [makeBlankQuote()],
        }))
      : [{ nombre: '', referencia: '', quotes: [makeBlankQuote()] }]
  );

  const [sinPiezas, setSinPiezas] = useState<boolean>(
    () => Boolean(initialInsp && initialInsp.piezas.length === 0)
  );
  const [fotos, setFotos] = useState<FotoVehiculo[]>(initialInsp?.fotos || []);
  const [photoBusy, setPhotoBusy] = useState(false);

  const handlePhotoFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setPhotoBusy(true);
    try {
      const next: FotoVehiculo[] = [];
      for (const file of files.slice(0, 8)) {
        const dataUrl = await compressIntakePhoto(file);
        next.push({
          id: `ph_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          dataUrl,
          nota: file.name.replace(/\.[^.]+$/, '').slice(0, 40) || undefined,
          fecha: isoDaysAgo(0),
        });
      }
      setFotos((prev) => [...prev, ...next]);
    } catch {
      // Ignore unreadable non-image files
    } finally {
      setPhotoBusy(false);
      e.target.value = '';
    }
  };

  const [fieldErrors, setFieldErrors] = useState<{ matricula?: string; piezas?: string }>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (existingOpenInsp) return;
    const validParts = sinPiezas ? [] : partRows.filter((r) => r.nombre.trim());
    const nextErrors: { matricula?: string; piezas?: string } = {};
    if (!matricula.trim()) {
      nextErrors.matricula =
        lang === 'en' ? 'Enter the license plate.' : 'Introduce la matrícula.';
    }
    if (!sinPiezas && validParts.length === 0) {
      nextErrors.piezas =
        lang === 'en'
          ? 'Add at least one part or tick "No parts needed".'
          : 'Añade al menos una pieza o marca «Sin piezas».';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});

    const now = Date.now();
    const existingById = new Map(
      (initialInsp?.piezas || []).map((pz) => [pz.id, pz])
    );

    const hasSeguro = Boolean(
      compania.trim() || numeroSiniestro.trim() || perito.trim() || initialInsp?.seguro
    );
    const nextSeguro = hasSeguro
      ? {
          ...(initialInsp?.seguro || {}),
          compania: compania.trim(),
          numeroSiniestro: numeroSiniestro.trim() || undefined,
          perito: perito.trim() || undefined,
        }
      : undefined;

    onSubmit(
      {
        ...(initialInsp || {}),
        id: initialInsp?.id || `insp_${now}`,
        matricula: normalizePlate(matricula),
        marca: marca.trim() || (lang === 'en' ? 'Vehicle' : 'Vehículo'),
        cliente: cliente.trim() || '—',
        bastidor: bastidor.trim().toUpperCase(),
        creada: initialInsp?.creada || isoDaysAgo(0),
        anotadoPor: initialInsp?.anotadoPor || operatorName || 'Taller',
        seguro:
          nextSeguro && (nextSeguro.compania || nextSeguro.numeroSiniestro || nextSeguro.perito)
            ? nextSeguro
            : undefined,
        fotos: fotos.length > 0 ? fotos : undefined,
        piezas: validParts.map((p, idx) => {
          const prev = p.existingId ? existingById.get(p.existingId) : undefined;
          const prevQuotesById = new Map((prev?.precios || []).map((q) => [q.id, q]));

          const nextQuotes = p.quotes
            .map((qt, qIdx) => {
              const parsedPrice = parseDecimalInput(qt.precio);
              if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) return null;
              const parsedDisc = parseDiscountPct(qt.descuento);
              const existingQt = prevQuotesById.get(qt.id);
              return {
                ...(existingQt || {}),
                id: existingQt?.id || `q_${now}_${idx}_${qIdx}`,
                proveedor:
                  qt.proveedor.trim() ||
                  (lang === 'en' ? 'Budget quote' : 'Presupuesto'),
                precio: parsedPrice,
                descuento: parsedDisc,
              };
            })
            .filter((q): q is NonNullable<typeof q> => q !== null);

          if (prev) {
            return {
              ...prev,
              nombre: p.nombre.trim(),
              referencia: p.referencia.trim() || undefined,
              precios: nextQuotes,
            };
          }

          return {
            id: `pz_${now}_${idx}`,
            nombre: p.nombre.trim(),
            referencia: p.referencia.trim() || undefined,
            estado: 'pendiente',
            precios: nextQuotes,
          };
        }),
      },
      { telefonoCliente: telefonoCliente.trim() || undefined }
    );
    onClose();
  };

  return (
    <SheetFrame
      lang={lang}
      title={
        isEditing
          ? lang === 'en'
            ? 'Edit inspection'
            : 'Editar inspección'
          : lang === 'en'
          ? 'New inspection'
          : 'Nueva inspección'
      }
      subtitle={
        isEditing
          ? lang === 'en'
            ? 'Update vehicle, client, insurance, parts, and supplier prices.'
            : 'Modifica vehículo, cliente, seguro, piezas y precios de recambistas.'
          : lang === 'en'
          ? 'Log vehicle details and parts detected by the mechanic.'
          : 'Anota el vehículo y las piezas detectadas en la revisión.'
      }
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
          {existingOpenInsp && (
            <span className="text-[12px] text-[var(--muted)] mr-auto">
              {lang === 'en'
                ? 'Blocked: open the existing inspection for this plate'
                : 'No disponible: abre la inspección abierta de esta matrícula'}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-[13px] font-medium text-[var(--muted)] hover:text-[var(--ink)]"
          >
            {lang === 'en' ? 'Cancel' : 'Cancelar'}
          </button>
          <button
            type="submit"
            form={formId}
            disabled={Boolean(existingOpenInsp)}
            className="btn-brand px-4 py-2 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {isEditing
              ? lang === 'en'
                ? 'Save changes'
                : 'Guardar cambios'
              : lang === 'en'
              ? 'Save inspection'
              : 'Guardar inspección'}
          </button>
        </div>
      }
    >
      <form id={formId} noValidate onSubmit={handleSubmit} className="space-y-4">
        {!isEditing && onOpenImportPdf && (
          <div className="p-3.5 rounded-[12px] bg-[var(--surface)] border border-[var(--line)] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-[var(--ink)]">
                {lang === 'en'
                  ? 'Have an insurance appraisal PDF?'
                  : '¿Tienes la peritación del seguro en PDF?'}
              </div>
              <div className="text-[12px] text-[var(--muted)]">
                {lang === 'en'
                  ? 'Auto-fill vehicle, claim details, and parts list in seconds.'
                  : 'Extrae automáticamente el vehículo, el seguro y todas las piezas.'}
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenImportPdf}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12px] font-semibold text-[var(--ink)] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <FileUp className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{lang === 'en' ? 'Import PDF' : 'Importar PDF'}</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'License plate' : 'Matrícula'} *
            <PlateAutocomplete
              required
              error={fieldErrors.matricula}
              value={matricula}
              onChange={(next) => {
                setMatricula(next);
                if (fieldErrors.matricula && next.trim()) {
                  setFieldErrors((prev) => ({ ...prev, matricula: undefined }));
                }
              }}
              onSelectVehicle={(v) => {
                handleSelectKnownVehicle(v);
                if (fieldErrors.matricula) {
                  setFieldErrors((prev) => ({ ...prev, matricula: undefined }));
                }
              }}
              onBlur={() => {
                const hit = findKnownVehicleByPlate(knownVehicles, matricula);
                if (hit) {
                  setMatricula(hit.matricula);
                  if (!marca.trim() && hit.marca) setMarca(hit.marca);
                  if (!cliente.trim() && hit.cliente) setCliente(hit.cliente);
                  if (!telefonoCliente.trim() && hit.telefono) setTelefonoCliente(hit.telefono);
                  if (!bastidor.trim() && hit.bastidor) setBastidor(hit.bastidor);
                }
              }}
              vehicles={knownVehicles}
              placeholder="1234 ABC"
              inputClassName={`${inputCls} font-plate uppercase text-[15px]`}
              lang={lang}
            />
          </label>
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'Make / Model' : 'Marca / modelo'}
            <input
              type="text"
              value={marca}
              onChange={(e) => setMarca(e.target.value)}
              placeholder="Seat León FR"
              className={inputCls}
            />
          </label>
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'Client name' : 'Nombre del cliente'}
            <input
              type="text"
              value={cliente}
              onChange={(e) => setCliente(e.target.value)}
              placeholder={lang === 'en' ? 'e.g. Ana Gómez' : 'Ej. Ana Gómez'}
              className={inputCls}
            />
          </label>
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'Client phone (optional)' : 'Teléfono del cliente (opcional)'}
            <input
              type="tel"
              inputMode="tel"
              value={telefonoCliente}
              onChange={(e) => setTelefonoCliente(e.target.value)}
              placeholder="+34 600 000 000"
              className={`${inputCls} font-data text-[13px]`}
            />
          </label>
        </div>

        {/* Duplicate Car Prevention Banner */}
        {existingOpenInsp && (
          <div className="p-3.5 rounded-[12px] bg-[var(--surface-subtle)] border border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--ink)]">
                <span className="status-led-dot bg-[var(--sig-warn)]" aria-hidden="true" />
                <span>
                  {lang === 'en'
                    ? `${normalizePlate(existingOpenInsp.matricula)} already has an open inspection`
                    : `${normalizePlate(existingOpenInsp.matricula)} ya tiene una inspección abierta`}
                </span>
              </div>
              <p className="text-[12px] text-[var(--muted)]">
                {lang === 'en'
                  ? 'To avoid duplicate cars, open the existing inspection to add or edit parts.'
                  : 'Para no crear coches duplicados, abre la inspección existente para añadir o editar piezas.'}
              </p>
            </div>
            {onOpenExistingInspection && (
              <button
                type="button"
                onClick={() => onOpenExistingInspection(existingOpenInsp)}
                className="px-3.5 py-1.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[12px] font-semibold whitespace-nowrap cursor-pointer"
              >
                {lang === 'en' ? 'Open existing inspection' : 'Abrir inspección existente'}
              </button>
            )}
          </div>
        )}

        {!isEditing && !existingOpenInsp && existingAnyInsp && (
          <div className="px-3.5 py-2.5 rounded-[10px] bg-[var(--surface-subtle)] border border-[var(--line-soft)] flex items-center gap-2 text-[12px] text-[var(--ink-secondary)]">
            <span className="status-led-dot bg-[var(--sig-act)]" aria-hidden="true" />
            <span>
              {lang === 'en'
                ? `Existing vehicle (${normalizePlate(existingAnyInsp.matricula)}) — will be linked to the same car without creating a duplicate.`
                : `Coche existente (${normalizePlate(existingAnyInsp.matricula)}) — se vinculará a la misma ficha sin duplicarlo.`}
            </span>
          </div>
        )}

        <div>
          <label className="block text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'VIN (optional)' : 'Bastidor / VIN (opcional)'}
            <input
              type="text"
              maxLength={17}
              value={bastidor}
              onChange={(e) => setBastidor(e.target.value)}
              placeholder="VSSZZZ..."
              className={`${inputCls} font-data uppercase text-[13px]`}
            />
          </label>
        </div>

        {/* Insurance / Appraisal Details (Optional) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'Insurer (optional)' : 'Aseguradora (opcional)'}
            <input
              type="text"
              value={compania}
              onChange={(e) => setCompania(e.target.value)}
              placeholder="Mapfre, Mutua…"
              className={inputCls}
            />
          </label>
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'Claim #' : 'N.º siniestro'}
            <input
              type="text"
              value={numeroSiniestro}
              onChange={(e) => setNumeroSiniestro(e.target.value)}
              placeholder="SIN-2026…"
              className={`${inputCls} font-data text-[13px]`}
            />
          </label>
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'Adjuster' : 'Perito'}
            <input
              type="text"
              value={perito}
              onChange={(e) => setPerito(e.target.value)}
              placeholder={lang === 'en' ? 'Optional' : 'Opcional'}
              className={inputCls}
            />
          </label>
        </div>

        <div className="pt-2 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[13px] font-medium text-[var(--ink-secondary)]">
              {lang === 'en' ? 'Needed parts' : 'Piezas necesarias'}
              {!sinPiezas ? ' *' : ''}
            </div>
            {!partRows.some((r) => r.isOrdered) && (
              <Checkbox
                checked={sinPiezas}
                onChange={(checked) => {
                  setSinPiezas(checked);
                  if (checked && fieldErrors.piezas) {
                    setFieldErrors((prev) => ({ ...prev, piezas: undefined }));
                  }
                }}
                className="text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                label={
                  lang === 'en'
                    ? 'No parts needed (skip ordering)'
                    : 'Sin piezas (omitir pedido)'
                }
              />
            )}
          </div>

          {sinPiezas ? (
            <div className="p-3.5 rounded-[12px] bg-[var(--surface-subtle)] border border-[var(--line)] text-[13px] text-[var(--muted)] leading-relaxed">
              {lang === 'en'
                ? 'This vehicle will be marked as "No parts" and skip the ordering steps. You can add a part later if needed.'
                : 'Este coche quedará marcado como «Sin piezas» y se omitirán los pasos de pedido. Podrás añadir una pieza más adelante si hace falta.'}
            </div>
          ) : (
          <>
          {partRows.map((row, idx) => (
            <div
              key={row.existingId || idx}
              className="p-3.5 rounded-[12px] bg-[var(--surface)] border border-[var(--line)] space-y-2.5"
            >
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  aria-required={!sinPiezas && idx === 0 ? true : undefined}
                  aria-invalid={Boolean(fieldErrors.piezas && idx === 0) || undefined}
                  value={row.nombre}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setPartRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, nombre: nextVal } : r))
                    );
                    if (fieldErrors.piezas && nextVal.trim()) {
                      setFieldErrors((prev) => ({ ...prev, piezas: undefined }));
                    }
                  }}
                  placeholder={lang === 'en' ? 'Part name…' : 'Nombre de la pieza…'}
                  className={`flex-1 min-w-0 h-9 px-3 rounded-[8px] border ${
                    fieldErrors.piezas && idx === 0
                      ? 'border-[var(--st-late)]'
                      : 'border-[var(--field-border)]'
                  } bg-[var(--surface)] text-[14px] text-[var(--ink)] placeholder:text-[var(--faint)]`}
                />
                <input
                  type="text"
                  value={row.referencia}
                  onChange={(e) =>
                    setPartRows((prev) =>
                      prev.map((r, i) =>
                        i === idx ? { ...r, referencia: e.target.value } : r
                      )
                    )
                  }
                  placeholder="Ref."
                  className="w-28 sm:w-32 h-9 px-2.5 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] font-data text-[var(--ink)] placeholder:text-[var(--faint)]"
                />
                {partRows.length > 1 && !row.isOrdered && (
                  <button
                    type="button"
                    onClick={() =>
                      setPartRows((prev) => prev.filter((_, i) => i !== idx))
                    }
                    aria-label={lang === 'en' ? 'Remove part' : 'Eliminar pieza'}
                    className="p-2 text-[var(--faint)] hover:text-[var(--st-late)] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Editable Supplier Quotes for This Part */}
              <div className="space-y-2 pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-[var(--muted)]">
                    {row.isOrdered
                      ? lang === 'en'
                        ? 'Prices (already in Parts Orders)'
                        : 'Precios (ya en Pedidos)'
                      : lang === 'en'
                      ? 'Supplier prices (optional)'
                      : 'Precios de recambista (opcional)'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setPartRows((prev) =>
                        prev.map((r, i) =>
                          i === idx
                            ? { ...r, quotes: [...r.quotes, makeBlankQuote()] }
                            : r
                        )
                      )
                    }
                    className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{lang === 'en' ? 'Add price' : 'Añadir precio'}</span>
                  </button>
                </div>

                {row.quotes.map((qt, qIdx) => {
                  const parsedPrice = parseDecimalInput(qt.precio);
                  const parsedDisc = parseDiscountPct(qt.descuento);
                  const hasBudget = Number.isFinite(parsedPrice) && parsedPrice > 0;
                  const budgetNet = hasBudget ? netPrice(parsedPrice, parsedDisc) : 0;
                  const budgetVat = hasBudget ? withVat(budgetNet) : 0;

                  return (
                    <div key={qt.id} className="space-y-1">
                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                        <SupplierAutocomplete
                          value={qt.proveedor}
                          onChange={(next) =>
                            setPartRows((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      quotes: r.quotes.map((item, qi) =>
                                        qi === qIdx ? { ...item, proveedor: next } : item
                                      ),
                                    }
                                  : r
                              )
                            )
                          }
                          proveedores={proveedores}
                          lang={lang}
                          placeholder={
                            lang === 'en' ? 'Supplier (optional)' : 'Proveedor (opcional)'
                          }
                          className="w-full sm:flex-1 sm:min-w-[140px]"
                          inputClassName="w-full h-8 px-2.5 rounded-[var(--radius-control)] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] placeholder:text-[var(--faint)]"
                        />
                        <input
                          type="text"
                          inputMode="decimal"
                          value={qt.precio}
                          onChange={(e) =>
                            setPartRows((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      quotes: r.quotes.map((item, qi) =>
                                        qi === qIdx ? { ...item, precio: e.target.value } : item
                                      ),
                                    }
                                  : r
                              )
                            )
                          }
                          placeholder={lang === 'en' ? 'Price (€)' : 'PVP (€)'}
                          className="flex-1 sm:flex-none sm:w-28 h-8 px-2.5 rounded-[var(--radius-control)] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] font-data text-[var(--ink)] placeholder:text-[var(--faint)]"
                        />
                        <input
                          type="text"
                          inputMode="decimal"
                          value={qt.descuento}
                          onChange={(e) =>
                            setPartRows((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? {
                                      ...r,
                                      quotes: r.quotes.map((item, qi) =>
                                        qi === qIdx
                                          ? { ...item, descuento: e.target.value }
                                          : item
                                      ),
                                    }
                                  : r
                              )
                            )
                          }
                          placeholder={lang === 'en' ? 'Disc. %' : 'Dto. %'}
                          className="w-24 sm:w-20 h-8 px-2.5 rounded-[var(--radius-control)] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] font-data text-[var(--ink)] placeholder:text-[var(--faint)]"
                        />
                        {row.quotes.length > 1 && (
                          <button
                            type="button"
                            data-compact-control=""
                            onClick={() =>
                              setPartRows((prev) =>
                                prev.map((r, i) =>
                                  i === idx
                                    ? {
                                        ...r,
                                        quotes: r.quotes.filter((_, qi) => qi !== qIdx),
                                      }
                                    : r
                                )
                              )
                            }
                            aria-label={lang === 'en' ? 'Remove price' : 'Eliminar precio'}
                            className="h-8 w-8 inline-flex items-center justify-center shrink-0 text-[var(--faint)] hover:text-[var(--st-late)] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {hasBudget && (
                        <div className="flex items-center justify-between gap-2 text-[12px] font-data tabular text-[var(--muted)] px-0.5">
                          <span>
                            {lang === 'en' ? 'Total with VAT' : 'Total con IVA'}
                          </span>
                          <span>
                            <strong className="font-semibold text-[var(--ink)]">
                              {formatEur(budgetVat, lang)}
                            </strong>{' '}
                            · {formatEur(budgetNet, lang)}{' '}
                            {lang === 'en' ? 'excl. VAT' : 'sin IVA'}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={() =>
              setPartRows((prev) => [
                ...prev,
                {
                  nombre: '',
                  referencia: '',
                  quotes: [makeBlankQuote()],
                },
              ])
            }
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Add another part' : 'Añadir otra pieza'}</span>
          </button>
          {fieldErrors.piezas && (
            <p role="alert" className="text-[12px] font-medium text-[var(--st-late)]">
              {fieldErrors.piezas}
            </p>
          )}
          </>
          )}
        </div>

        {/* Intake Damage Photos (Optional) */}
        <div className="pt-2 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[13px] font-medium text-[var(--ink-secondary)]">
                {lang === 'en'
                  ? 'Damage photos at intake (optional)'
                  : 'Fotos de daños al recibir (opcional)'}
              </div>
              <div className="text-[12px] text-[var(--muted)]">
                {lang === 'en'
                  ? 'Attach scratches or impact photos to document the car condition on arrival.'
                  : 'Documenta arañazos o golpes al recibir el coche para evitar malentendidos.'}
              </div>
            </div>
            <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12px] font-semibold text-[var(--ink)] cursor-pointer shrink-0 transition-colors">
              <Camera className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>
                {photoBusy
                  ? lang === 'en'
                    ? 'Compressing…'
                    : 'Procesando…'
                  : lang === 'en'
                  ? 'Add photos'
                  : 'Añadir fotos'}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                capture="environment"
                onChange={handlePhotoFiles}
                className="sr-only"
              />
            </label>
          </div>

          {fotos.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {fotos.map((f, photoIdx) => (
                <div
                  key={f.id || `ph_${photoIdx}`}
                  className="relative group rounded-[8px] overflow-hidden border border-[var(--line)] bg-[var(--surface)] aspect-4/3"
                >
                  <img
                    src={f.dataUrl}
                    alt={f.nota || 'Daño'}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    data-compact-control=""
                    onClick={() =>
                      setFotos((prev) => prev.filter((_, idx) => idx !== photoIdx))
                    }
                    aria-label={lang === 'en' ? 'Remove photo' : 'Eliminar foto'}
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/70 text-white flex items-center justify-center opacity-90 hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </form>
    </SheetFrame>
  );
};

/* ==================== 2. NUEVO PEDIDO ==================== */
export const NewOrderSheet: React.FC<{
  lang: Lang;
  operatorName: string;
  proveedores: Proveedor[];
  knownVehicles?: KnownVehicle[];
  onClose: () => void;
  onSubmit: (pedido: Pedido) => void;
}> = ({ lang, operatorName, proveedores, knownVehicles = [], onClose, onSubmit }) => {
  const formId = useId();
  const [matricula, setMatricula] = useState('');
  const [marca, setMarca] = useState('');
  const [selectedVehicleInfo, setSelectedVehicleInfo] = useState<{
    cliente: string;
    telefono: string;
  } | null>(null);
  const [pieza, setPieza] = useState('');
  const [referencia, setReferencia] = useState('');
  const [proveedor, setProveedor] = useState(proveedores[0]?.nombre || '');
  const [precio, setPrecio] = useState('');
  const [descuento, setDescuento] = useState('15');
  const [fechaPedido, setFechaPedido] = useState(isoDaysAgo(0));

  const parsedPrice = parseDecimalInput(precio) || 0;
  const parsedDisc = parseDiscountPct(descuento);
  const net = netPrice(parsedPrice, parsedDisc);
  const vat = withVat(net);
  const [fieldErrors, setFieldErrors] = useState<{
    matricula?: string;
    pieza?: string;
    proveedor?: string;
    precio?: string;
  }>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: {
      matricula?: string;
      pieza?: string;
      proveedor?: string;
      precio?: string;
    } = {};
    if (!matricula.trim()) {
      nextErrors.matricula =
        lang === 'en' ? 'Enter the license plate.' : 'Introduce la matrícula.';
    }
    if (!pieza.trim()) {
      nextErrors.pieza =
        lang === 'en' ? 'Enter the part description.' : 'Introduce la pieza.';
    }
    if (!proveedor.trim()) {
      nextErrors.proveedor =
        lang === 'en' ? 'Choose or enter a supplier.' : 'Indica el proveedor.';
    }
    if (!precio.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      nextErrors.precio =
        lang === 'en' ? 'Enter a price greater than 0.' : 'Introduce un precio mayor que 0.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});

    onSubmit({
      id: `ped_${Date.now()}`,
      matricula: normalizePlate(matricula),
      marca: marca.trim() || (lang === 'en' ? 'Vehicle' : 'Vehículo'),
      pieza: pieza.trim(),
      referencia: referencia.trim() || undefined,
      proveedor: proveedor.trim(),
      precio: parsedPrice,
      descuento: parsedDisc,
      fechaPedido,
      estado: 'pedido',
      anotadoPor: operatorName || 'Taller',
    });
    onClose();
  };

  return (
    <SheetFrame
      lang={lang}
      title={lang === 'en' ? 'New parts order' : 'Nuevo pedido de recambio'}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-[13px] font-medium text-[var(--muted)] hover:text-[var(--ink)]"
          >
            {lang === 'en' ? 'Cancel' : 'Cancelar'}
          </button>
          <button
            type="submit"
            form={formId}
            className="btn-brand px-4 py-2 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)]"
          >
            {lang === 'en' ? 'Save order' : 'Guardar pedido'}
          </button>
        </div>
      }
    >
      <form id={formId} noValidate onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'License plate' : 'Matrícula'} *
            <PlateAutocomplete
              required
              error={fieldErrors.matricula}
              value={matricula}
              onChange={(next) => {
                setMatricula(next);
                if (fieldErrors.matricula && next.trim()) {
                  setFieldErrors((prev) => ({ ...prev, matricula: undefined }));
                }
                const hit = findKnownVehicleByPlate(knownVehicles, next);
                if (!hit) setSelectedVehicleInfo(null);
              }}
              onSelectVehicle={(v) => {
                setMatricula(v.matricula);
                if (fieldErrors.matricula) {
                  setFieldErrors((prev) => ({ ...prev, matricula: undefined }));
                }
                if (v.marca) setMarca(v.marca);
                if (v.cliente || v.telefono) {
                  setSelectedVehicleInfo({ cliente: v.cliente, telefono: v.telefono });
                } else {
                  setSelectedVehicleInfo(null);
                }
              }}
              onBlur={() => {
                const hit = findKnownVehicleByPlate(knownVehicles, matricula);
                if (hit) {
                  setMatricula(hit.matricula);
                  if (!marca.trim() && hit.marca) setMarca(hit.marca);
                  if (hit.cliente || hit.telefono) {
                    setSelectedVehicleInfo({ cliente: hit.cliente, telefono: hit.telefono });
                  }
                }
              }}
              vehicles={knownVehicles}
              placeholder="4821 MKL"
              inputClassName={`${inputCls} font-plate uppercase text-[15px]`}
              lang={lang}
            />
          </label>
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'Make / Model' : 'Marca / modelo'}
            <input
              type="text"
              value={marca}
              onChange={(e) => setMarca(e.target.value)}
              placeholder="Seat León"
              className={inputCls}
            />
          </label>
        </div>

        {selectedVehicleInfo && (selectedVehicleInfo.cliente || selectedVehicleInfo.telefono) && (
          <div className="px-3.5 py-2 rounded-[10px] bg-[var(--surface-subtle)] border border-[var(--line-soft)] text-[12px] text-[var(--ink-secondary)] flex flex-wrap items-center gap-x-3 gap-y-0.5">
            {selectedVehicleInfo.cliente && (
              <span>
                <span className="text-[var(--muted)]">
                  {lang === 'en' ? 'Client:' : 'Cliente:'}
                </span>{' '}
                <strong className="font-medium text-[var(--ink)]">
                  {selectedVehicleInfo.cliente}
                </strong>
              </span>
            )}
            {selectedVehicleInfo.telefono && (
              <span className="font-data">
                <span className="text-[var(--muted)] font-sans">
                  {lang === 'en' ? 'Phone:' : 'Tel.:'}
                </span>{' '}
                {selectedVehicleInfo.telefono}
              </span>
            )}
          </div>
        )}

        <label className="block text-[13px] font-medium text-[var(--ink-secondary)]">
          {lang === 'en' ? 'Part description' : 'Pieza'} *
          <input
            type="text"
            aria-required="true"
            aria-invalid={Boolean(fieldErrors.pieza) || undefined}
            value={pieza}
            onChange={(e) => {
              setPieza(e.target.value);
              if (fieldErrors.pieza && e.target.value.trim()) {
                setFieldErrors((prev) => ({ ...prev, pieza: undefined }));
              }
            }}
            placeholder="Ej. Amortiguador delantero izquierdo"
            className={`${inputCls}${fieldErrors.pieza ? ' !border-[var(--st-late)]' : ''}`}
          />
          {fieldErrors.pieza && (
            <p role="alert" className="mt-1 text-[12px] font-medium text-[var(--st-late)]">
              {fieldErrors.pieza}
            </p>
          )}
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'Supplier' : 'Proveedor'} *
            <SupplierAutocomplete
              required
              error={fieldErrors.proveedor}
              value={proveedor}
              onChange={(next) => {
                setProveedor(next);
                if (fieldErrors.proveedor && next.trim()) {
                  setFieldErrors((prev) => ({ ...prev, proveedor: undefined }));
                }
              }}
              proveedores={proveedores}
              lang={lang}
              placeholder={lang === 'en' ? 'Type or pick supplier…' : 'Escribe o elige proveedor…'}
              inputClassName={inputCls}
            />
          </label>
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'OEM Reference' : 'Referencia (opcional)'}
            <input
              type="text"
              value={referencia}
              onChange={(e) => setReferencia(e.target.value)}
              className={`${inputCls} font-data`}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            PVP (€) *
            <input
              type="text"
              inputMode="decimal"
              aria-required="true"
              aria-invalid={Boolean(fieldErrors.precio) || undefined}
              value={precio}
              onChange={(e) => {
                setPrecio(e.target.value);
                if (fieldErrors.precio && parseDecimalInput(e.target.value) > 0) {
                  setFieldErrors((prev) => ({ ...prev, precio: undefined }));
                }
              }}
              placeholder="150.00"
              className={`${inputCls} font-data${fieldErrors.precio ? ' !border-[var(--st-late)]' : ''}`}
            />
            {fieldErrors.precio && (
              <p role="alert" className="mt-1 text-[12px] font-medium text-[var(--st-late)]">
                {fieldErrors.precio}
              </p>
            )}
          </label>
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            Dto. (%)
            <input
              type="text"
              inputMode="decimal"
              value={descuento}
              onChange={(e) => setDescuento(e.target.value)}
              placeholder="15"
              className={`${inputCls} font-data`}
            />
          </label>
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'Order date' : 'Fecha'}
            <input
              type="date"
              value={fechaPedido}
              onChange={(e) => setFechaPedido(e.target.value)}
              className={`${inputCls} font-data text-[13px]`}
            />
          </label>
        </div>

        {/* Live Net & VAT Preview */}
        <div className="p-3.5 rounded-[var(--radius-panel)] bg-[var(--surface-subtle)] flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <span className="text-[var(--muted)]">
            {lang === 'en' ? 'Net base:' : 'Base neta:'}{' '}
            <strong className="font-data text-[var(--ink)]">{formatEur(net, lang)}</strong>
          </span>
          <span className="text-[var(--muted)]">
            {lang === 'en' ? 'Total (21% VAT):' : 'Total con IVA (21%):'}{' '}
            <strong className="font-data text-[var(--ink)] text-[15px]">
              {formatEur(vat, lang)}
            </strong>
          </span>
        </div>
      </form>
    </SheetFrame>
  );
};

/* ==================== 3. NUEVO / EDITAR TRABAJO ==================== */
export const WorkOrderSheet: React.FC<{
  lang: Lang;
  operatorName: string;
  initialHoja?: HojaTrabajo | null;
  knownTechnicians?: string[];
  knownVehicles?: KnownVehicle[];
  inspecciones?: Inspeccion[];
  workshopConfig?: ConfigTaller;
  onAddTechnician?: (name: string) => void;
  onRemoveTechnician?: (name: string) => void;
  prefill?: {
    matricula?: string;
    marca?: string;
    ubicacion?: string;
    llave?: string;
    piezas?: PiezaTrabajo[];
    departamento?: 'carroceria' | 'mecanica';
  };
  ubicaciones?: Record<string, UbicacionVehiculo>;
  onClose: () => void;
  onSubmit: (hoja: HojaTrabajo) => void;
}> = ({
  lang,
  operatorName,
  initialHoja,
  knownTechnicians = DEFAULT_WORKSHOP_TECHS,
  knownVehicles = [],
  inspecciones = [],
  workshopConfig,
  onAddTechnician,
  onRemoveTechnician,
  prefill,
  ubicaciones,
  onClose,
  onSubmit,
}) => {
  const formId = useId();
  const activeConfig = workshopConfig ?? loadWorkshopConfig();
  const initialPlate = initialHoja?.matricula || prefill?.matricula || '';
  const initialSavedLoc = initialPlate
    ? findUbicacionByPlate(ubicaciones, initialPlate)
    : undefined;

  const buildInitialRolesMap = (hoja?: HojaTrabajo | null): Record<string, string> => {
    if (!hoja) return {};
    const map = getNormalizedRoleMap(hoja);
    if (Object.keys(map).length > 0) return map;
    const legacy = !hasMultiRoleTechnicians(hoja) ? (hoja.trabajador || '').trim() : '';
    if (!legacy) return {};
    const out: Record<string, string> = {};
    if (hasBodyRepairWork(hoja.piezas)) out.chapista = legacy;
    if (hasPaintWork(hoja.piezas)) {
      out.preparador = legacy;
      out.pintor = legacy;
    }
    if (hasCountedPolishWork(hoja.piezas)) out.pulidor = legacy;
    if (hasMechanicalWork(hoja.piezas)) out.mecanico = legacy;
    return out;
  };

  const [orderDept, setOrderDept] = useState<'carroceria' | 'mecanica'>(() => {
    if (initialHoja) return getHojaDepartment(initialHoja);
    if (prefill?.departamento) return prefill.departamento;
    return activeConfig.tipoTaller === 'mecanica' ? 'mecanica' : 'carroceria';
  });
  const isMechOrder = orderDept === 'mecanica';

  const [matricula, setMatricula] = useState(initialPlate);
  const [marca, setMarca] = useState(initialHoja?.marca || prefill?.marca || '');
  const [rolesMap, setRolesMap] = useState<Record<string, string>>(() =>
    buildInitialRolesMap(initialHoja)
  );
  const [fechaRecepcion, setFechaRecepcion] = useState(
    initialHoja?.fechaRecepcion || isoDaysAgo(0)
  );
  const [fechaEntrega, setFechaEntrega] = useState(
    initialHoja?.fechaEntrega || defaultDeliveryDateIso(3)
  );
  const [ubicacion, setUbicacion] = useState(
    formatZoneLabel(
      initialHoja?.ubicacion || initialSavedLoc?.ubicacion || prefill?.ubicacion,
      lang
    )
  );
  const [llave, setLlave] = useState(
    initialHoja?.llave || initialSavedLoc?.llave || prefill?.llave || ''
  );
  const [notas, setNotas] = useState(initialHoja?.notas || '');
  const [piezas, setPiezas] = useState<PiezaTrabajo[]>(
    initialHoja?.piezas || prefill?.piezas || []
  );
  const [showCustomComposer, setShowCustomComposer] = useState(
    () =>
      initialHoja
        ? getHojaDepartment(initialHoja) === 'mecanica'
        : prefill?.departamento
        ? prefill.departamento === 'mecanica'
        : activeConfig.tipoTaller === 'mecanica'
  );
  const [showDiagram, setShowDiagram] = useState(
    () =>
      initialHoja
        ? getHojaDepartment(initialHoja) !== 'mecanica'
        : prefill?.departamento
        ? prefill.departamento !== 'mecanica'
        : activeConfig.tipoTaller !== 'mecanica'
  );
  const [customPartName, setCustomPartName] = useState('');
  const [showTeamManager, setShowTeamManager] = useState(false);
  const [newTechName, setNewTechName] = useState('');

  const handleSwitchOrderDept = (nextDept: 'carroceria' | 'mecanica') => {
    setOrderDept(nextDept);
    if (nextDept === 'mecanica') {
      setShowCustomComposer(true);
      setShowDiagram(false);
    } else {
      setShowDiagram(true);
    }
  };

  useEffect(() => {
    if (initialHoja) {
      const savedLoc = ubicaciones?.[normalizePlate(initialHoja.matricula)];
      const dept = getHojaDepartment(initialHoja);
      setOrderDept(dept);
      setShowCustomComposer(dept === 'mecanica');
      setShowDiagram(dept !== 'mecanica');
      setMatricula(initialHoja.matricula);
      setMarca(initialHoja.marca);
      setRolesMap(buildInitialRolesMap(initialHoja));
      setFechaRecepcion(initialHoja.fechaRecepcion);
      setFechaEntrega(initialHoja.fechaEntrega);
      setUbicacion(
        formatZoneLabel(initialHoja.ubicacion || savedLoc?.ubicacion, lang)
      );
      setLlave(initialHoja.llave || savedLoc?.llave || '');
      setNotas(initialHoja.notas || '');
      setPiezas(initialHoja.piezas);
    }
  }, [initialHoja, ubicaciones, lang]);

  const setRoleValue = (roleId: string, val: string) => {
    setRolesMap((prev) => ({ ...prev, [roleId]: val }));
  };

  const togglePanel = (panelId: string) => {
    setPiezas((prev) => {
      const exists = prev.find((p) => p.id === panelId);
      if (exists) return prev.filter((p) => p.id !== panelId);
      const def = BODY_PANELS.find((b) => b.id === panelId);
      const defaultAction: AccionCarroceria = isMechOrder ? 'sustituir' : 'pintar';
      return [
        ...prev,
        {
          id: panelId,
          nombre: def ? (lang === 'en' ? def.labelEn : def.labelEs) : panelId,
          acciones: [defaultAction],
          nota: '',
        },
      ];
    });
  };

  const addCustomPart = (rawLabel: string, presetActions?: AccionCarroceria[]) => {
    const clean = rawLabel.trim();
    if (!clean) return;
    const lower = clean.toLowerCase();
    const fallbackAction: AccionCarroceria = isMechOrder ? 'reparacion_mecanica' : 'pintar';
    const inferred: AccionCarroceria[] =
      presetActions ||
      (/\b(aceite|filtro|revisi[oó]n|service|oil|mant)\b/.test(lower)
        ? ['mantenimiento']
        : /\b(diagnos|obd|testigo|aver[ií]a|sensor|electr|bater[ií]a|alternador)\b/.test(lower)
        ? ['diagnostico']
        : /\b(freno|pastilla|disco|neum[aá]t|rueda|alineac|brake|tire)\b/.test(lower)
        ? ['frenos_neumaticos']
        : /\b(pulir|pulido|pulimento|polish|faros?)\b/.test(lower) && !/\b(pintar|paint)\b/.test(lower)
        ? ['pulir']
        : /\b(cambiar|sustituir|llanta|cristal|luna|replace|wheel)\b/.test(lower) &&
          !/\b(pintar|paint)\b/.test(lower)
        ? ['sustituir']
        : [fallbackAction]);
    setPiezas((prev) => [
      ...prev,
      {
        id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        nombre: clean,
        acciones: inferred,
        nota: '',
        esPersonalizada: true,
        ...(inferred.includes('pulir') ? { contarPulido: true } : {}),
      },
    ]);
    setCustomPartName('');
  };

  const removePart = (panelId: string) => {
    setPiezas((prev) => prev.filter((p) => p.id !== panelId));
  };

  // Todo el coche: todas las piezas del dibujo (no los bajos ni extras manuales).
  const piezasCoche = BODY_PANELS.filter((b) => b.id !== 'bajos');
  const todoMarcado = piezasCoche.every((b) => piezas.some((p) => p.id === b.id));
  const totalPiezas = sumPanels(piezas);
  const totalPulidos = countCountedPolishes(piezas);
  const needsBodyTech = hasBodyRepairWork(piezas);
  const needsPaintTeam = piezas.length === 0 || hasPaintWork(piezas);
  const hasPolishInSheet = hasAnyPolishWork(piezas);
  const needsPolishTech = hasCountedPolishWork(piezas);
  const needsMechTech = piezas.length === 0 || hasMechanicalWork(piezas);

  const BODY_ROLE_IDS = new Set(['chapista', 'preparador', 'pintor', 'pulidor']);
  const MECH_ROLE_IDS = new Set(['mecanico', 'electricista', 'diagnosis']);

  // Visible roles: scoped cleanly to the selected order department (so paint orders don't clutter mechanical orders)
  const visibleRoles = (() => {
    const list = activeConfig.roles.filter((r) => {
      if (r.id === 'pulidor' && !hasPolishInSheet && !rolesMap.pulidor?.trim()) {
        return false;
      }
      if (activeConfig.tipoTaller === 'mixto') {
        if (isMechOrder && BODY_ROLE_IDS.has(r.id)) return false;
        if (!isMechOrder && MECH_ROLE_IDS.has(r.id)) return false;
      }
      return true;
    });
    const seen = new Set(list.map((r) => r.id));
    for (const [k, v] of Object.entries(rolesMap)) {
      if (v?.trim() && !seen.has(k)) {
        list.push({
          id: k,
          labelEs: roleLabel(k, 'es'),
          labelEn: roleLabel(k, 'en'),
          shortEs: roleLabel(k, 'es'),
          shortEn: roleLabel(k, 'en'),
        });
        seen.add(k);
      }
    }
    return list;
  })();

  const deptWorkTypes: AccionCarroceria[] =
    activeConfig.tipoTaller === 'mixto'
      ? isMechOrder
        ? activeConfig.tiposTrabajo.filter((a) => MECHANICAL_WORK_TYPES.includes(a))
        : activeConfig.tiposTrabajo.filter((a) => BODYWORK_WORK_TYPES.includes(a))
      : activeConfig.tiposTrabajo;

  const techOptions = Array.from(
    new Set([
      ...knownTechnicians,
      ...Object.values(rolesMap)
        .map((v) => (v || '').trim())
        .filter(Boolean),
    ])
  ).sort((a, b) => a.localeCompare(b, 'es'));

  const handleAddTeamMember = () => {
    const clean = newTechName.trim();
    if (!clean) return;
    onAddTechnician?.(clean);
    setNewTechName('');
  };

  const handleRemoveTeamMember = (name: string) => {
    const key = name.trim().toLowerCase();
    setRolesMap((prev) => {
      const next: Record<string, string> = {};
      for (const [rk, rv] of Object.entries(prev)) {
        if ((rv || '').trim().toLowerCase() !== key) next[rk] = rv;
      }
      return next;
    });
    onRemoveTechnician?.(name);
  };
  const hasFinishAction = (acciones: AccionCarroceria[]) =>
    acciones.some((a) => a === 'pintar' || a === 'difuminar' || a === 'pulir');
  const marcarTodo = () => {
    setPiezas((prev) => {
      if (piezasCoche.every((b) => prev.some((p) => p.id === b.id))) {
        return prev.filter((p) => p.id === 'bajos' || p.esPersonalizada);
      }
      const conPintar = prev.map((p) =>
        p.id === 'bajos' || p.esPersonalizada || hasFinishAction(p.acciones)
          ? p
          : { ...p, acciones: [...p.acciones, 'pintar' as AccionCarroceria] }
      );
      const nuevas = piezasCoche
        .filter((b) => !prev.some((p) => p.id === b.id))
        .map((b) => ({
          id: b.id,
          nombre: lang === 'en' ? b.labelEn : b.labelEs,
          acciones: ['pintar'] as AccionCarroceria[],
          nota: '',
        }));
      return [...conPintar, ...nuevas];
    });
  };

  const toggleAction = (panelId: string, action: AccionCarroceria) => {
    setPiezas((prev) =>
      prev.map((p) => {
        if (p.id !== panelId) return p;
        const nextAcciones = toggleBodyworkAction(p.acciones, action);
        return {
          ...p,
          acciones: nextAcciones,
          contarPulido: nextAcciones.includes('pulir')
            ? p.contarPulido ?? true
            : undefined,
        };
      })
    );
  };

  const togglePolishCounted = (panelId: string) => {
    setPiezas((prev) =>
      prev.map((p) =>
        p.id !== panelId
          ? p
          : { ...p, contarPulido: p.contarPulido === false ? true : false }
      )
    );
  };

  const [fieldErrors, setFieldErrors] = useState<{ matricula?: string }>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matricula.trim()) {
      setFieldErrors({
        matricula:
          lang === 'en' ? 'Enter the license plate.' : 'Introduce la matrícula.',
      });
      return;
    }
    if (piezas.length === 0) return;
    setFieldErrors({});

    const cleanRoles: Record<string, string> = {};
    for (const [rk, rv] of Object.entries(rolesMap)) {
      const cleanVal = (rv || '').trim();
      if (rk.trim() && cleanVal) cleanRoles[rk.trim()] = cleanVal;
    }
    const cleanChapista = cleanRoles.chapista;
    const cleanPreparador = cleanRoles.preparador;
    const cleanPintor = cleanRoles.pintor;
    const cleanPulidor = cleanRoles.pulidor;
    const summaryTrabajador = formatHojaTechnicians({
      trabajador: initialHoja?.trabajador || 'Taller',
      chapista: cleanChapista,
      preparador: cleanPreparador,
      pintor: cleanPintor,
      pulidor: cleanPulidor,
      rolesAsignados: Object.keys(cleanRoles).length > 0 ? cleanRoles : undefined,
    });

    onSubmit({
      id: initialHoja?.id || `hoj_${Date.now()}`,
      matricula: normalizePlate(matricula),
      marca: marca.trim() || (lang === 'en' ? 'Vehicle' : 'Vehículo'),
      departamento: orderDept,
      trabajador: summaryTrabajador === '—' ? 'Taller' : summaryTrabajador,
      chapista: cleanChapista,
      preparador: cleanPreparador,
      pintor: cleanPintor,
      pulidor: cleanPulidor,
      rolesAsignados: Object.keys(cleanRoles).length > 0 ? cleanRoles : undefined,
      fechaRecepcion,
      fechaEntrega,
      piezas,
      ubicacion: canonicalizeZone(ubicacion) || undefined,
      llave: llave.trim() || undefined,
      notas: notas.trim() || undefined,
      estado: initialHoja?.estado || 'abierta',
      anotadoPor: initialHoja?.anotadoPor || operatorName || 'Taller',
    });
    onClose();
  };

  return (
    <SheetFrame
      wide
      lang={lang}
      title={
        initialHoja
          ? lang === 'en'
            ? 'Edit work order'
            : 'Editar hoja de trabajo'
          : lang === 'en'
          ? 'New work order'
          : 'Nueva hoja de trabajo'
      }
      subtitle={
        isMechOrder
          ? lang === 'en'
            ? 'Assign mechanic, electrician, or diagnostics and log the mechanical jobs for this vehicle.'
            : 'Asigna mecánico, electricista o diagnosis y anota los trabajos mecánicos de este vehículo.'
          : lang === 'en'
          ? 'Click panels on the vehicle schematic, assign technicians by role, and specify operations.'
          : 'Marca las piezas en el esquema del coche, asigna cada técnico por función e indica qué hacer.'
      }
      onClose={onClose}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
          {piezas.length === 0 && (
            <span className="text-[12px] text-[var(--muted)] mr-auto">
              {!matricula.trim()
                ? lang === 'en'
                  ? 'Missing: license plate and at least 1 part or job'
                  : 'Falta: matrícula y al menos 1 pieza o trabajo'
                : lang === 'en'
                ? 'Missing: select at least 1 part or job'
                : 'Falta: marca al menos 1 pieza o trabajo'}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-[13px] font-medium text-[var(--muted)] hover:text-[var(--ink)]"
          >
            {lang === 'en' ? 'Cancel' : 'Cancelar'}
          </button>
          <button
            type="submit"
            form={formId}
            disabled={piezas.length === 0}
            className="btn-brand px-4 py-2 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {lang === 'en' ? 'Save work order' : 'Guardar hoja de trabajo'}
          </button>
        </div>
      }
    >
      <form id={formId} noValidate onSubmit={handleSubmit} className="space-y-5">
        {activeConfig.tipoTaller === 'mixto' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
            <span className="text-[13px] font-semibold text-[var(--ink-secondary)]">
              {lang === 'en' ? 'Work order department' : 'Tipo de orden'}
            </span>
            <div
              className="inline-flex items-center p-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]"
              role="tablist"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isMechOrder}
                onClick={() => handleSwitchOrderDept('carroceria')}
                className={`px-3 py-1 rounded-full text-[12px] border transition-colors cursor-pointer whitespace-nowrap ${
                  !isMechOrder
                    ? 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] font-semibold'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                }`}
              >
                {lang === 'en' ? 'Body & paint' : 'Chapa y pintura'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isMechOrder}
                onClick={() => handleSwitchOrderDept('mecanica')}
                className={`px-3 py-1 rounded-full text-[12px] border transition-colors cursor-pointer whitespace-nowrap ${
                  isMechOrder
                    ? 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] font-semibold'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                }`}
              >
                {lang === 'en' ? 'Mechanical' : 'Mecánica'}
              </button>
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'License plate' : 'Matrícula'} *
            <PlateAutocomplete
              required
              error={fieldErrors.matricula}
              value={matricula}
              onChange={(next) => {
                setMatricula(next);
                if (fieldErrors.matricula && next.trim()) {
                  setFieldErrors({});
                }
              }}
              onSelectVehicle={(v) => {
                setMatricula(v.matricula);
                if (fieldErrors.matricula) setFieldErrors({});
                if (v.marca) setMarca(v.marca);
                if (!ubicacion.trim() && v.ubicacion) {
                  setUbicacion(formatZoneLabel(v.ubicacion, lang));
                }
                if (!llave.trim() && v.llave) {
                  setLlave(v.llave);
                }
              }}
              onBlur={() => {
                const known = findKnownVehicleByPlate(knownVehicles, matricula);
                if (known) {
                  setMatricula(known.matricula);
                  if (!marca.trim() && known.marca) setMarca(known.marca);
                  if (!ubicacion.trim() && known.ubicacion) {
                    setUbicacion(formatZoneLabel(known.ubicacion, lang));
                  }
                  if (!llave.trim() && known.llave) {
                    setLlave(known.llave);
                  }
                  return;
                }
                const hit = findUbicacionByPlate(ubicaciones, matricula);
                if (hit) {
                  if (!ubicacion.trim() && hit.ubicacion) {
                    setUbicacion(formatZoneLabel(hit.ubicacion, lang));
                  }
                  if (!llave.trim() && hit.llave) {
                    setLlave(hit.llave);
                  }
                }
              }}
              vehicles={knownVehicles}
              placeholder="6612 HVB"
              inputClassName={`${inputCls} font-plate uppercase text-[15px]`}
              lang={lang}
            />
          </label>
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'Make / Model' : 'Marca / modelo'}
            <input
              type="text"
              value={marca}
              onChange={(e) => setMarca(e.target.value)}
              placeholder="Cupra Formentor"
              className={inputCls}
            />
          </label>
        </div>

        {/* Matched vehicle contact preview + offer to bring over inspection parts */}
        {(() => {
          const matchedVehicle = plateKey(matricula)
            ? findKnownVehicleByPlate(knownVehicles, matricula)
            : undefined;
          const matchingInsp = plateKey(matricula)
            ? inspecciones
                .filter((i) => platesEqual(i.matricula, matricula) && i.piezas.length > 0)
                .sort((a, b) => (b.creada || '').localeCompare(a.creada || ''))[0] ||
              (matchedVehicle?.latestInspection?.piezas.length
                ? matchedVehicle.latestInspection
                : undefined)
            : undefined;
          const mappedFromInsp = matchingInsp
            ? mapInspectionPartsToWorkOrderParts(matchingInsp.piezas, lang, isMechOrder)
            : [];
          const { merged: previewMerged, addedCount } = mergeWorkOrderParts(
            piezas,
            mappedFromInsp
          );
          const showContact = Boolean(matchedVehicle && (matchedVehicle.cliente || matchedVehicle.telefono));
          const showInspBanner = Boolean(!initialHoja && matchingInsp && mappedFromInsp.length > 0);
          if (!showContact && !showInspBanner) return null;

          return (
            <div className="space-y-2.5">
              {showContact && matchedVehicle && (
                <div className="px-3.5 py-2 rounded-[10px] bg-[var(--surface-subtle)] border border-[var(--line-soft)] text-[12px] text-[var(--ink-secondary)] flex flex-wrap items-center gap-x-3 gap-y-0.5">
                  {matchedVehicle.cliente && (
                    <span>
                      <span className="text-[var(--muted)]">
                        {lang === 'en' ? 'Client:' : 'Cliente:'}
                      </span>{' '}
                      <strong className="font-medium text-[var(--ink)]">
                        {matchedVehicle.cliente}
                      </strong>
                    </span>
                  )}
                  {matchedVehicle.telefono && (
                    <span className="font-data">
                      <span className="text-[var(--muted)] font-sans">
                        {lang === 'en' ? 'Phone:' : 'Tel.:'}
                      </span>{' '}
                      {matchedVehicle.telefono}
                    </span>
                  )}
                </div>
              )}

              {showInspBanner && matchingInsp && (
                <div className="p-3.5 rounded-[12px] bg-[var(--surface-subtle)] border border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--ink)]">
                      <span
                        className={`status-led-dot ${
                          addedCount > 0 ? 'bg-[var(--sig-act)]' : 'bg-[var(--sig-ok)]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {addedCount > 0
                          ? lang === 'en'
                            ? `${formatCount(matchingInsp.piezas.length, 'pieza', 'en')} found in this car's inspection`
                            : `${formatCount(matchingInsp.piezas.length, 'pieza', 'es')} en la inspección de este coche`
                          : lang === 'en'
                          ? `Inspection parts loaded (${matchingInsp.piezas.length})`
                          : `Piezas de la inspección cargadas (${matchingInsp.piezas.length})`}
                      </span>
                    </div>
                    <p className="text-[12px] text-[var(--muted)] truncate">
                      {matchingInsp.piezas.map((pz) => pz.nombre).join(' · ')}
                    </p>
                  </div>
                  {addedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setPiezas(previewMerged);
                        if (previewMerged.some((p) => p.esPersonalizada)) {
                          setShowCustomComposer(true);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[12px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      <span>
                        {lang === 'en'
                          ? 'Bring over inspection parts'
                          : 'Traer piezas de la inspección'}
                      </span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* Technicians by role: Chapista (only for body repair), Preparador & Pintor (always for paint work) */}
        <div className="p-4 rounded-[var(--radius-panel)] bg-[var(--surface-subtle)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[13px] font-semibold text-[var(--ink)]">
                {lang === 'en' ? 'Technicians by role' : 'Técnicos por función'}
              </span>
              <span className="ml-2 text-[12px] text-[var(--muted)]">
                {lang === 'en'
                  ? 'Logged separately to technician productivity'
                  : 'Se registra por separado en productividad por técnico'}
              </span>
            </div>
            {(onAddTechnician || onRemoveTechnician) && (
              <button
                type="button"
                onClick={() => setShowTeamManager((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer ${
                  showTeamManager
                    ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                    : 'border-[var(--field-border)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Manage team' : 'Gestionar equipo'}</span>
              </button>
            )}
          </div>

          {showTeamManager && (onAddTechnician || onRemoveTechnician) && (
            <div className="p-3 rounded-[var(--radius-panel)] bg-[var(--surface)] space-y-2.5 animate-fade-in">
              <div className="flex flex-wrap items-center gap-2">
                {onAddTechnician && (
                  <>
                    <input
                      type="text"
                      value={newTechName}
                      onChange={(e) => setNewTechName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddTeamMember();
                        }
                      }}
                      placeholder={
                        lang === 'en'
                          ? 'Add worker name (e.g. David)…'
                          : 'Nombre del trabajador (ej. David)…'
                      }
                      className="flex-1 min-w-[180px] h-8 px-2.5 rounded-[var(--radius-control)] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] placeholder:text-[var(--faint)] focus:border-[var(--accent)]"
                    />
                    <button
                      type="button"
                      onClick={handleAddTeamMember}
                      disabled={!newTechName.trim()}
                      className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[12px] font-semibold hover:bg-[var(--brand-hover)] disabled:opacity-45 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{lang === 'en' ? 'Add' : 'Añadir'}</span>
                    </button>
                  </>
                )}
              </div>
              {knownTechnicians.length === 0 ? (
                <p className="text-[12px] text-[var(--muted)]">
                  {lang === 'en'
                    ? 'No workers in the roster yet.'
                    : 'No hay trabajadores en la lista.'}
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {knownTechnicians.map((name) => (
                    <span
                      key={name}
                      className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full border border-[var(--line)] bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink)]"
                    >
                      <span>{name}</span>
                      {onRemoveTechnician && (
                        <button
                          type="button"
                          data-compact-control=""
                          onClick={() => handleRemoveTeamMember(name)}
                          className="p-0.5 rounded-full text-[var(--muted)] hover:text-[var(--st-late)] hover:bg-[var(--st-late-bg)] transition-colors cursor-pointer"
                          aria-label={
                            lang === 'en'
                              ? `Remove ${name}`
                              : `Eliminar a ${name}`
                          }
                          title={
                            lang === 'en'
                              ? `Remove ${name}`
                              : `Eliminar a ${name}`
                          }
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div
            className={`grid grid-cols-1 gap-3 ${
              visibleRoles.length >= 4
                ? 'sm:grid-cols-2 lg:grid-cols-4'
                : visibleRoles.length === 2
                ? 'sm:grid-cols-2'
                : 'sm:grid-cols-3'
            }`}
          >
            {visibleRoles.map((r) => {
              const val = rolesMap[r.id] || '';
              let hint: string | undefined;
              let dimmed = false;
              if (r.id === 'chapista') {
                hint = needsBodyTech
                  ? lang === 'en'
                    ? 'Body repair'
                    : 'Con chapa'
                  : lang === 'en'
                  ? 'Only if body repair'
                  : 'Solo si hay chapa';
                dimmed = !needsBodyTech && !val;
              } else if (r.id === 'preparador') {
                hint = needsPaintTeam
                  ? lang === 'en'
                    ? 'Paint prep'
                    : 'Pintura'
                  : lang === 'en'
                  ? 'Optional'
                  : 'Opcional';
                dimmed = !needsPaintTeam && !val;
              } else if (r.id === 'pintor') {
                hint = needsPaintTeam
                  ? lang === 'en'
                    ? 'Paint booth'
                    : 'Pintura'
                  : lang === 'en'
                  ? 'Optional'
                  : 'Opcional';
                dimmed = !needsPaintTeam && !val;
              } else if (r.id === 'pulidor') {
                hint = needsPolishTech
                  ? lang === 'en'
                    ? 'Tracked separately'
                    : 'Se cuenta aparte'
                  : lang === 'en'
                  ? 'Not counted'
                  : 'No contado';
                dimmed = !needsPolishTech && !val;
              } else if (r.id === 'mecanico' || r.id === 'electricista' || r.id === 'diagnosis') {
                hint = needsMechTech
                  ? lang === 'en'
                    ? 'Mechanical'
                    : 'Mecánica'
                  : lang === 'en'
                  ? 'Optional'
                  : 'Opcional';
                dimmed = !needsMechTech && !val;
              }
              return (
                <TechnicianSelect
                  key={r.id}
                  label={lang === 'en' ? r.labelEn : r.labelEs}
                  hint={hint}
                  value={val}
                  options={techOptions}
                  lang={lang}
                  dimmed={dimmed}
                  onChange={(nextVal) => setRoleValue(r.id, nextVal)}
                  onCommitNewTechnician={onAddTechnician}
                />
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'Reception date' : 'Fecha de recepción'}
            <input
              type="date"
              value={fechaRecepcion}
              onChange={(e) => setFechaRecepcion(e.target.value)}
              className={`${inputCls} font-data text-[13px]`}
            />
          </label>
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'Target delivery' : 'Fecha de entrega'}
            <input
              type="date"
              value={fechaEntrega}
              onChange={(e) => setFechaEntrega(e.target.value)}
              className={`${inputCls} font-data text-[13px]`}
            />
          </label>
        </div>

        {/* Interactive Car Schematic + Custom written part/job button */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-semibold text-[var(--ink)]">
              {isMechOrder
                ? lang === 'en'
                  ? 'Mechanical jobs & parts'
                  : 'Trabajos de mecánica y piezas'
                : lang === 'en'
                ? 'Body panels & extra jobs'
                : 'Piezas de carrocería y trabajos'}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-data text-[12px] text-[var(--muted)] tabular">
                {formatPanelCount(totalPiezas, lang)}{' '}
                {panelUnitLabel(totalPiezas, lang)}
                {totalPulidos > 0 && (
                  <>
                    {' · '}
                    {totalPulidos} {polishUnitLabel(totalPulidos, lang)}
                  </>
                )}
              </span>
              <button
                type="button"
                onClick={() => setShowCustomComposer((v) => !v)}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full border text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  showCustomComposer
                    ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                    : 'border-[var(--field-border)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-hover)]'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {isMechOrder
                    ? lang === 'en'
                      ? 'Add job / part'
                      : 'Añadir trabajo o pieza'
                    : lang === 'en'
                    ? 'Add custom part / job'
                    : 'Añadir otra pieza o trabajo'}
                </span>
              </button>
              {isMechOrder ? (
                <button
                  type="button"
                  onClick={() => setShowDiagram((v) => !v)}
                  className="px-3 py-1 rounded-full border border-[var(--field-border)] bg-[var(--surface)] text-[12px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {showDiagram
                    ? lang === 'en'
                      ? 'Hide car diagram'
                      : 'Ocultar esquema'
                    : lang === 'en'
                    ? 'Show car diagram'
                    : 'Ver esquema del coche'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={marcarTodo}
                  className="px-3 py-1 rounded-full border border-[var(--field-border)] bg-[var(--surface)] text-[12px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  {todoMarcado
                    ? lang === 'en'
                      ? 'Clear all'
                      : 'Desmarcar todo'
                    : lang === 'en'
                    ? 'Mark whole car'
                    : 'Marcar todo el coche'}
                </button>
              )}
            </div>
          </div>

          {showCustomComposer && (
            <div className="p-3.5 rounded-[var(--radius-panel)] bg-[var(--surface-subtle)] space-y-2.5 animate-fade-in">
              <div className="text-[12px] font-medium text-[var(--ink-secondary)]">
                {isMechOrder
                  ? lang === 'en'
                    ? 'Add mechanical jobs, diagnostics, or parts to replace'
                    : 'Anota trabajos de mecánica, diagnosis o piezas a sustituir'
                  : lang === 'en'
                  ? 'Write any part or job not shown on the car schematic'
                  : 'Escribe cualquier pieza o trabajo que no salga en el esquema'}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customPartName}
                  onChange={(e) => setCustomPartName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomPart(customPartName);
                    }
                  }}
                  placeholder={
                    isMechOrder
                      ? lang === 'en'
                        ? 'e.g. Oil & filters, Front brake pads, OBD diagnosis…'
                        : 'Ej. Revisión y aceite, Pastillas freno, Diagnosis OBD…'
                      : lang === 'en'
                      ? 'e.g. Polish headlights, Paint wheels, Swap tires…'
                      : 'Ej. Pulir faros, Pintar faros, Cambiar ruedas, Pintar llantas…'
                  }
                  className="flex-1 h-9 px-3 rounded-[var(--radius-control)] border border-[var(--field-border)] bg-[var(--surface)] text-[14px] text-[var(--ink)] placeholder:text-[var(--faint)] focus:border-[var(--accent)]"
                />
                <button
                  type="button"
                  onClick={() => addCustomPart(customPartName)}
                  disabled={!customPartName.trim()}
                  className="h-9 px-4 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[13px] font-semibold disabled:opacity-40 cursor-pointer shrink-0"
                >
                  {lang === 'en' ? 'Add' : 'Añadir'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[12px] text-[var(--muted)] mr-0.5">
                  {lang === 'en' ? 'Quick add:' : 'Frecuentes:'}
                </span>
                {(isMechOrder
                  ? MECHANICAL_QUICK_JOBS.map((m) => ({
                      label: lang === 'en' ? m.labelEn : m.labelEs,
                      actions: m.actions,
                    }))
                  : lang === 'en'
                  ? [
                      { label: 'Polish headlights', actions: ['pulir'] as AccionCarroceria[] },
                      { label: 'Paint headlights', actions: ['pintar'] as AccionCarroceria[] },
                      { label: 'Paint rims', actions: ['pintar'] as AccionCarroceria[] },
                      { label: 'Change tires', actions: ['sustituir'] as AccionCarroceria[] },
                      { label: 'Full car polish', actions: ['pulir'] as AccionCarroceria[] },
                    ]
                  : [
                      { label: 'Pulir faros', actions: ['pulir'] as AccionCarroceria[] },
                      { label: 'Pintar faros', actions: ['pintar'] as AccionCarroceria[] },
                      { label: 'Pintar llantas', actions: ['pintar'] as AccionCarroceria[] },
                      { label: 'Cambiar ruedas', actions: ['sustituir'] as AccionCarroceria[] },
                      { label: 'Pulido completo', actions: ['pulir'] as AccionCarroceria[] },
                    ]
                ).map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => addCustomPart(preset.label, preset.actions)}
                    className="px-2.5 py-1 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors cursor-pointer"
                  >
                    + {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {showDiagram && (
            <CarDiagram
              selectedIds={piezas.map((p) => p.id)}
              onToggle={togglePanel}
              lang={lang}
            />
          )}
        </div>

        {/* Per-Panel / Per-Job Operations */}
        {piezas.length > 0 && (
          <div className="p-4 rounded-[var(--radius-panel)] bg-[var(--surface-subtle)] space-y-2.5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="text-[13px] font-semibold text-[var(--ink)]">
                {lang === 'en'
                  ? 'Operations per selected item'
                  : 'Qué hay que hacer en cada trabajo / pieza'}
              </div>
              {!isMechOrder && (
                <span className="text-[12px] text-[var(--muted)]">
                  {lang === 'en'
                    ? 'Mirrors & blend = 0.5 panel · Polish tracked separately'
                    : 'Retrovisores y difuminar = 0,5 pieza · Pulido aparte'}
                </span>
              )}
            </div>
            <div className="divide-y divide-[var(--line-soft)] rounded-[var(--radius-control)] bg-[var(--surface)] overflow-hidden">
              {piezas.map((pz, idx) => {
                const mirrorHalf = isMirrorPanel(pz);
                const blendHalf = isBlendOnly(pz);
                const hasPolish = pz.acciones.includes('pulir');
                const polishCounted = isPolishCounted(pz);
                const availableActionIds = Array.from(
                  new Set<AccionCarroceria>([
                    ...deptWorkTypes,
                    ...pz.acciones,
                  ])
                );
                return (
                  <div
                    key={pz.id}
                    className="p-3 bg-[var(--surface)] flex flex-col gap-2"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        <span className="font-data text-[12px] font-semibold text-[var(--muted)]">
                          {idx + 1}.
                        </span>
                        <span className="text-[13px] font-medium text-[var(--ink)] truncate">
                          {pz.nombre}
                        </span>
                        {pz.esPersonalizada && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--muted)] shrink-0">
                            {lang === 'en' ? 'Custom' : 'Manual'}
                          </span>
                        )}
                        {(mirrorHalf || blendHalf) && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[var(--surface-subtle)] font-data text-[12px] font-medium text-[var(--muted)] tabular shrink-0">
                            {formatPanelCount(0.5, lang)}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {availableActionIds.map((actId) => {
                          const meta = WORK_TYPE_MAP[actId];
                          const bw = BODYWORK_ACTIONS.find((a) => a.id === actId);
                          const label = meta
                            ? lang === 'en'
                              ? meta.shortEn
                              : meta.shortEs
                            : bw
                            ? lang === 'en'
                              ? bw.en
                              : bw.es
                            : actId;
                          const active = pz.acciones.includes(actId);
                          return (
                            <button
                              key={actId}
                              type="button"
                              onClick={() => toggleAction(pz.id, actId)}
                              title={
                                actId === 'difuminar'
                                  ? lang === 'en'
                                    ? 'Blend only counts as 0.5 panel'
                                    : 'Solo difuminar cuenta como 0,5 pieza'
                                  : actId === 'pulir'
                                  ? lang === 'en'
                                    ? 'Polishing is tracked separately (can be marked counted or not counted)'
                                    : 'El pulido se cuenta aparte (puedes marcarlo como contado o no contado)'
                                  : undefined
                              }
                              className={`px-2.5 py-1 rounded-full text-[12px] border transition-colors cursor-pointer ${
                                active
                                  ? 'border-[var(--field-border)] bg-[var(--accent-soft)] text-[var(--ink)] font-semibold'
                                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--field-border)] font-medium'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          data-compact-control=""
                          onClick={() => removePart(pz.id)}
                          aria-label={lang === 'en' ? 'Remove part' : 'Quitar pieza'}
                          className="p-1 rounded-full text-[var(--faint)] hover:text-[var(--st-late)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {hasPolish && (
                      <div className="pl-5 flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[var(--line-soft)]">
                        <span className="text-[12px] text-[var(--muted)]">
                          {lang === 'en'
                            ? 'Polishing work (tracked separately):'
                            : 'Trabajo de pulido (se cuenta aparte):'}
                        </span>
                        <div className="inline-flex items-center p-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]">
                          <button
                            type="button"
                            onClick={() => {
                              if (!polishCounted) togglePolishCounted(pz.id);
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[12px] border transition-colors cursor-pointer ${
                              polishCounted
                                ? 'bg-[var(--surface)] border-[var(--line)] text-[var(--st-ok)] font-semibold'
                                : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                            }`}
                          >
                            {polishCounted && <Check className="w-3 h-3" />}
                            <span>{lang === 'en' ? 'Counted' : 'Contado'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (polishCounted) togglePolishCounted(pz.id);
                            }}
                            className={`px-2.5 py-0.5 rounded-full text-[12px] border transition-colors cursor-pointer ${
                              !polishCounted
                                ? 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] font-semibold'
                                : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                            }`}
                          >
                            {lang === 'en' ? 'Not counted' : 'No contado'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <label className="block text-[13px] font-medium text-[var(--ink-secondary)]">
          {lang === 'en' ? 'Paint code & technician notes' : 'Código de pintura e indicaciones'}
          <textarea
            rows={2}
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            placeholder={
              lang === 'en'
                ? 'Paint code, blending notes, special checks…'
                : 'Color, código de pintura, avisos para el técnico…'
            }
            className="mt-1 w-full p-3 rounded-[var(--radius-control)] border border-[var(--field-border)] bg-[var(--surface)] text-[14px] text-[var(--ink)]"
          />
        </label>
      </form>
    </SheetFrame>
  );
};

/* ==================== 4. NUEVA / EDITAR CITA O NOTA ==================== */
export const AppointmentSheet: React.FC<{
  lang: Lang;
  defaultDate?: string;
  defaultHora?: string;
  defaultTipo?: CitaCalendario['tipo'];
  initialCita?: CitaCalendario | null;
  knownVehicles?: KnownVehicle[];
  prefill?: {
    matricula?: string;
    marca?: string;
    cliente?: string;
    telefono?: string;
  };
  onClose: () => void;
  onSubmit: (cita: CitaCalendario) => void;
  onDelete?: (id: string) => void;
  onCreateInspection?: (cita: CitaCalendario) => void;
}> = ({
  lang,
  defaultDate,
  defaultHora,
  defaultTipo,
  initialCita,
  knownVehicles = [],
  prefill,
  onClose,
  onSubmit,
  onDelete,
  onCreateInspection,
}) => {
  const formId = useId();
  const isEditing = !!initialCita;
  const initialMode: 'cita' | 'nota' =
    (initialCita?.tipo ?? defaultTipo) === 'nota' ? 'nota' : 'cita';
  const [entryMode, setEntryMode] = useState<'cita' | 'nota'>(initialMode);
  const [fecha, setFecha] = useState(initialCita?.fecha || defaultDate || isoDaysAgo(0));
  const [hora, setHora] = useState(
    initialCita
      ? initialCita.hora
      : initialMode === 'nota'
      ? defaultHora || ''
      : defaultHora || '09:00'
  );
  const [matricula, setMatricula] = useState(
    initialCita?.matricula || prefill?.matricula || ''
  );
  const [marca, setMarca] = useState(initialCita?.marca || prefill?.marca || '');
  const [cliente, setCliente] = useState(
    initialCita?.cliente && initialCita.cliente !== '—'
      ? initialCita.cliente
      : prefill?.cliente || ''
  );
  const [telefono, setTelefono] = useState(
    initialCita?.telefono || prefill?.telefono || ''
  );
  const [tipo, setTipo] = useState<Exclude<CitaCalendario['tipo'], 'nota'>>(
    initialCita?.tipo && initialCita.tipo !== 'nota'
      ? initialCita.tipo
      : defaultTipo && defaultTipo !== 'nota'
      ? defaultTipo
      : 'inspeccion'
  );
  const [motivo, setMotivo] = useState(initialCita?.motivo || '');
  const [notas, setNotas] = useState(initialCita?.notas || '');

  useEffect(() => {
    if (initialCita) {
      const m = initialCita.tipo === 'nota' ? 'nota' : 'cita';
      setEntryMode(m);
      setFecha(initialCita.fecha);
      setHora(initialCita.hora);
      setMatricula(initialCita.matricula);
      setMarca(initialCita.marca);
      setCliente(initialCita.cliente === '—' ? '' : initialCita.cliente);
      setTelefono(initialCita.telefono || '');
      if (initialCita.tipo !== 'nota') setTipo(initialCita.tipo);
      setMotivo(initialCita.motivo);
      setNotas(initialCita.notas || '');
    }
  }, [initialCita]);

  const isNota = entryMode === 'nota';
  const timeSlots = getEuropeanTimeSlots(hora || undefined);

  const [fieldErrors, setFieldErrors] = useState<{
    fecha?: string;
    hora?: string;
    matricula?: string;
    motivo?: string;
  }>({});

  const switchMode = (next: 'cita' | 'nota') => {
    setEntryMode(next);
    setFieldErrors({});
    if (next === 'cita' && !hora) {
      setHora(defaultHora || '09:00');
    }
  };

  const buildCurrentCita = (): CitaCalendario => {
    if (isNota) {
      return {
        id: initialCita?.id || `nota_${Date.now()}`,
        fecha,
        hora: hora.trim(),
        matricula: matricula.trim() ? normalizePlate(matricula) : '',
        marca: marca.trim(),
        cliente: cliente.trim(),
        telefono: telefono.trim() || undefined,
        tipo: 'nota',
        motivo: motivo.trim(),
        notas: notas.trim() || undefined,
      };
    }
    return {
      id: initialCita?.id || `cita_${Date.now()}`,
      fecha,
      hora: hora || '09:00',
      matricula: normalizePlate(matricula),
      marca: marca.trim() || (lang === 'en' ? 'Vehicle' : 'Vehículo'),
      cliente: cliente.trim() || '—',
      telefono: telefono.trim() || undefined,
      tipo,
      motivo: motivo.trim(),
      notas: notas.trim() || undefined,
    };
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: {
      fecha?: string;
      hora?: string;
      matricula?: string;
      motivo?: string;
    } = {};
    if (!fecha.trim()) {
      nextErrors.fecha = lang === 'en' ? 'Select a date.' : 'Selecciona una fecha.';
    }
    if (!isNota && !hora.trim()) {
      nextErrors.hora = lang === 'en' ? 'Select a time.' : 'Selecciona una hora.';
    }
    if (!isNota && !matricula.trim()) {
      nextErrors.matricula =
        lang === 'en' ? 'Enter the license plate.' : 'Introduce la matrícula.';
    }
    if (!motivo.trim()) {
      nextErrors.motivo = isNota
        ? lang === 'en'
          ? 'Write a note.'
          : 'Escribe una nota.'
        : lang === 'en'
        ? 'Enter the service reason.'
        : 'Indica el motivo de la cita.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});
    onSubmit(buildCurrentCita());
    onClose();
  };

  return (
    <SheetFrame
      lang={lang}
      title={
        isNota
          ? isEditing
            ? lang === 'en'
              ? 'Edit note'
              : 'Editar nota'
            : lang === 'en'
            ? 'New calendar note'
            : 'Nueva nota de calendario'
          : isEditing
          ? lang === 'en'
            ? 'Edit appointment'
            : 'Editar cita'
          : lang === 'en'
          ? 'New appointment'
          : 'Nueva cita de taller'
      }
      subtitle={
        isNota
          ? lang === 'en'
            ? 'Jot down a reminder for this date — linked to a car or any general shop task.'
            : 'Apunta un recordatorio para esta fecha — sobre un coche o cualquier asunto del taller.'
          : isEditing
          ? lang === 'en'
            ? 'Update time, date, requested repair, or client details.'
            : 'Modifica la fecha, hora (24 h), reparación solicitada o datos del cliente.'
          : lang === 'en'
          ? 'Schedule in 24-hour European time (08:00–20:00).'
          : 'Programa la cita en horario europeo de 24 horas (08:00–20:00).'
      }
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-2">
          <div>
            {isEditing && onDelete && initialCita && (
              <button
                type="button"
                onClick={() => {
                  onDelete(initialCita.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-[13px] font-medium text-[var(--st-late)] hover:bg-[var(--st-late-bg)] transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Delete' : 'Eliminar'}</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-[13px] font-medium text-[var(--muted)] hover:text-[var(--ink)]"
            >
              {lang === 'en' ? 'Cancel' : 'Cancelar'}
            </button>
            <button
              type="submit"
              form={formId}
              className="btn-brand px-4 py-2 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)]"
            >
              {isNota
                ? isEditing
                  ? lang === 'en'
                    ? 'Save note'
                    : 'Guardar nota'
                  : lang === 'en'
                  ? 'Add note'
                  : 'Guardar nota'
                : isEditing
                ? lang === 'en'
                  ? 'Save changes'
                  : 'Guardar cambios'
                : lang === 'en'
                ? 'Save appointment'
                : 'Guardar cita'}
            </button>
          </div>
        </div>
      }
    >
      <form id={formId} noValidate onSubmit={handleSubmit} className="space-y-4">
        {/* Selector Cita / Nota */}
        <div
          className="grid grid-cols-2 p-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]"
          role="tablist"
          aria-label={lang === 'en' ? 'Entry type' : 'Tipo de apunte'}
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isNota}
            onClick={() => switchMode('cita')}
            className={`py-1.5 rounded-full text-[13px] border transition-colors cursor-pointer ${
              !isNota
                ? 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] font-semibold'
                : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
            }`}
          >
            {lang === 'en' ? 'Appointment' : 'Cita de coche'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isNota}
            onClick={() => switchMode('nota')}
            className={`py-1.5 rounded-full text-[13px] border transition-colors cursor-pointer ${
              isNota
                ? 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] font-semibold'
                : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
            }`}
          >
            {lang === 'en' ? 'Note / Reminder' : 'Nota / Recordatorio'}
          </button>
        </div>

        {isEditing && !isNota && onCreateInspection && (
          <div className="p-3.5 rounded-[var(--radius-panel)] bg-[var(--surface-subtle)] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-[var(--ink)]">
                {lang === 'en' ? 'Vehicle arrived?' : '¿Ya está el coche en el taller?'}
              </div>
              <div className="text-[12px] text-[var(--muted)]">
                {lang === 'en'
                  ? 'Start an inspection pre-filled with this vehicle.'
                  : 'Abre una inspección con esta matrícula y cliente.'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onCreateInspection(buildCurrentCita())}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12px] font-semibold text-[var(--ink)] whitespace-nowrap shrink-0 transition-colors"
            >
              <ClipboardCheck className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{lang === 'en' ? 'Create inspection' : 'Crear inspección'}</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {lang === 'en' ? 'Date' : 'Fecha'} *
            <input
              type="date"
              aria-required="true"
              aria-invalid={Boolean(fieldErrors.fecha) || undefined}
              value={fecha}
              onChange={(e) => {
                setFecha(e.target.value);
                if (fieldErrors.fecha && e.target.value.trim()) {
                  setFieldErrors((prev) => ({ ...prev, fecha: undefined }));
                }
              }}
              className={`${inputCls} font-data text-[13px]${fieldErrors.fecha ? ' !border-[var(--st-late)]' : ''}`}
            />
            {fieldErrors.fecha && (
              <p role="alert" className="mt-1 text-[12px] font-medium text-[var(--st-late)]">
                {fieldErrors.fecha}
              </p>
            )}
          </label>
          <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
            {isNota
              ? lang === 'en'
                ? 'Time (optional)'
                : 'Hora (opcional)'
              : lang === 'en'
              ? 'Time (24h)'
              : 'Hora (24 h)'}
            {!isNota ? ' *' : ''}
            <select
              aria-required={!isNota ? true : undefined}
              aria-invalid={Boolean(fieldErrors.hora) || undefined}
              value={hora}
              onChange={(e) => {
                setHora(e.target.value);
                if (fieldErrors.hora && e.target.value.trim()) {
                  setFieldErrors((prev) => ({ ...prev, hora: undefined }));
                }
              }}
              className={`${inputCls} font-data text-[14px] tabular${fieldErrors.hora ? ' !border-[var(--st-late)]' : ''}`}
            >
              {isNota && (
                <option value="">
                  {lang === 'en' ? 'All day (no time)' : 'Todo el día (sin hora)'}
                </option>
              )}
              {timeSlots.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
            {fieldErrors.hora && (
              <p role="alert" className="mt-1 text-[12px] font-medium text-[var(--st-late)]">
                {fieldErrors.hora}
              </p>
            )}
          </label>
        </div>

        {isNota ? (
          <>
            <label className="block text-[13px] font-medium text-[var(--ink-secondary)]">
              {lang === 'en' ? 'Note' : 'Nota'} *
              <textarea
                rows={4}
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.motivo) || undefined}
                autoFocus
                value={motivo}
                onChange={(e) => {
                  setMotivo(e.target.value);
                  if (fieldErrors.motivo && e.target.value.trim()) {
                    setFieldErrors((prev) => ({ ...prev, motivo: undefined }));
                  }
                }}
                placeholder={
                  lang === 'en'
                    ? 'e.g. Call paint supplier, follow up with Mapfre adjuster, pick up invoice…'
                    : 'Ej. Llamar al proveedor de pintura, confirmar cita con perito, recoger factura…'
                }
                className={`mt-1 w-full p-3 rounded-lg border ${
                  fieldErrors.motivo ? 'border-[var(--st-late)]' : 'border-[var(--field-border)]'
                } bg-[var(--surface)] text-[14px] text-[var(--ink)] placeholder:text-[var(--faint)]`}
              />
              {fieldErrors.motivo && (
                <p role="alert" className="mt-1 text-[12px] font-medium text-[var(--st-late)]">
                  {fieldErrors.motivo}
                </p>
              )}
            </label>

            <div className="pt-1 space-y-2.5">
              <div className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
                {lang === 'en'
                  ? 'Related vehicle (optional)'
                  : 'Coche relacionado (opcional)'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
                  {lang === 'en' ? 'License plate' : 'Matrícula'}
                  <PlateAutocomplete
                    value={matricula}
                    onChange={setMatricula}
                    onSelectVehicle={(v) => {
                      setMatricula(v.matricula);
                      if (v.marca) setMarca(v.marca);
                      if (v.cliente) setCliente(v.cliente);
                      if (v.telefono) setTelefono(v.telefono);
                    }}
                    onBlur={() => {
                      const hit = findKnownVehicleByPlate(knownVehicles, matricula);
                      if (hit) {
                        setMatricula(hit.matricula);
                        if (!marca.trim() && hit.marca) setMarca(hit.marca);
                        if (!cliente.trim() && hit.cliente) setCliente(hit.cliente);
                        if (!telefono.trim() && hit.telefono) setTelefono(hit.telefono);
                      }
                    }}
                    vehicles={knownVehicles}
                    placeholder="1234 ABC"
                    inputClassName={`${inputCls} font-plate uppercase text-[15px]`}
                    lang={lang}
                  />
                </label>
                <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
                  {lang === 'en' ? 'Make / Model' : 'Marca / modelo'}
                  <input
                    type="text"
                    value={marca}
                    onChange={(e) => setMarca(e.target.value)}
                    placeholder="Peugeot 3008"
                    className={inputCls}
                  />
                </label>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
                {lang === 'en' ? 'License plate' : 'Matrícula'} *
                <PlateAutocomplete
                  required
                  error={fieldErrors.matricula}
                  value={matricula}
                  onChange={(next) => {
                    setMatricula(next);
                    if (fieldErrors.matricula && next.trim()) {
                      setFieldErrors((prev) => ({ ...prev, matricula: undefined }));
                    }
                  }}
                  onSelectVehicle={(v) => {
                    setMatricula(v.matricula);
                    if (fieldErrors.matricula) {
                      setFieldErrors((prev) => ({ ...prev, matricula: undefined }));
                    }
                    if (v.marca) setMarca(v.marca);
                    if (v.cliente) setCliente(v.cliente);
                    if (v.telefono) setTelefono(v.telefono);
                  }}
                  onBlur={() => {
                    const hit = findKnownVehicleByPlate(knownVehicles, matricula);
                    if (hit) {
                      setMatricula(hit.matricula);
                      if (!marca.trim() && hit.marca) setMarca(hit.marca);
                      if (!cliente.trim() && hit.cliente) setCliente(hit.cliente);
                      if (!telefono.trim() && hit.telefono) setTelefono(hit.telefono);
                    }
                  }}
                  vehicles={knownVehicles}
                  placeholder="1234 ABC"
                  inputClassName={`${inputCls} font-plate uppercase text-[15px]`}
                  lang={lang}
                />
              </label>
              <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
                {lang === 'en' ? 'Make / Model' : 'Marca / modelo'}
                <input
                  type="text"
                  value={marca}
                  onChange={(e) => setMarca(e.target.value)}
                  placeholder="Peugeot 3008"
                  className={inputCls}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
                {lang === 'en' ? 'Client' : 'Cliente'}
                <input
                  type="text"
                  value={cliente}
                  onChange={(e) => setCliente(e.target.value)}
                  placeholder={lang === 'en' ? 'Client name' : 'Nombre del cliente'}
                  className={inputCls}
                />
              </label>
              <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
                {lang === 'en' ? 'Phone (optional)' : 'Teléfono (opcional)'}
                <input
                  type="tel"
                  inputMode="tel"
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  placeholder="+34 600 000 000"
                  className={`${inputCls} font-data text-[13px]`}
                />
              </label>
            </div>

            <label className="block text-[13px] font-medium text-[var(--ink-secondary)]">
              {lang === 'en' ? 'Category' : 'Tipo de cita'}
              <select
                value={tipo}
                onChange={(e) =>
                  setTipo(e.target.value as Exclude<CitaCalendario['tipo'], 'nota'>)
                }
                className={inputCls}
              >
                <option value="inspeccion">
                  {lang === 'en' ? 'Inspection' : 'Inspección'}
                </option>
                <option value="carroceria">
                  {lang === 'en' ? 'Bodywork' : 'Chapa y pintura'}
                </option>
                <option value="mantenimiento">
                  {lang === 'en' ? 'Maintenance' : 'Mantenimiento'}
                </option>
                <option value="entrega">
                  {lang === 'en' ? 'Handover' : 'Entrega'}
                </option>
              </select>
            </label>

            <label className="block text-[13px] font-medium text-[var(--ink-secondary)]">
              {lang === 'en' ? 'Service reason' : 'Motivo de la cita'} *
              <input
                type="text"
                aria-required="true"
                aria-invalid={Boolean(fieldErrors.motivo) || undefined}
                value={motivo}
                onChange={(e) => {
                  setMotivo(e.target.value);
                  if (fieldErrors.motivo && e.target.value.trim()) {
                    setFieldErrors((prev) => ({ ...prev, motivo: undefined }));
                  }
                }}
                placeholder={
                  lang === 'en'
                    ? 'e.g. Front brake inspection and estimate'
                    : 'Ej. Peritación golpe lateral y presupuesto'
                }
                className={`${inputCls}${fieldErrors.motivo ? ' !border-[var(--st-late)]' : ''}`}
              />
              {fieldErrors.motivo && (
                <p role="alert" className="mt-1 text-[12px] font-medium text-[var(--st-late)]">
                  {fieldErrors.motivo}
                </p>
              )}
            </label>

            <label className="block text-[13px] font-medium text-[var(--ink-secondary)]">
              {lang === 'en' ? 'Extra notes (optional)' : 'Notas adicionales (opcional)'}
              <textarea
                rows={3}
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder={
                  lang === 'en'
                    ? 'Client requests, insurer adjuster details, pickup deadline…'
                    : 'Avisos del cliente, cita con perito, hora límite de entrega…'
                }
                className="mt-1 w-full p-3 rounded-[var(--radius-control)] border border-[var(--field-border)] bg-[var(--surface)] text-[14px] text-[var(--ink)] placeholder:text-[var(--faint)]"
              />
            </label>
          </>
        )}
      </form>
    </SheetFrame>
  );
};
