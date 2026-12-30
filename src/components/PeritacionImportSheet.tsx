import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  FileText,
  FileUp,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import {
  BODY_PANELS,
  BODYWORK_ACTIONS,
  formatEur,
  isoDaysAgo,
  SAMPLE_PERITACION,
  toggleBodyworkAction,
} from '../data/seedData';
import {
  AccionCarroceria,
  DatosSeguro,
  HojaTrabajo,
  Inspeccion,
  Lang,
  PeritacionExtraida,
  PiezaTrabajo,
} from '../types/bielify';
import { getAccessToken, SUPABASE_ANON_KEY, SUPABASE_URL } from '../services/supabase';
import { formatCount } from '../utils/format';
import {
  formatPlateWhileTyping,
  normalizePlate,
  validateSpanishPlate,
} from '../utils/companion';
import { defaultDeliveryDateIso } from '../utils/madridDate';
import { Checkbox } from './Checkbox';
import { useSalidaSegura } from './salidaSegura';
import { TechnicianSelect } from './TechnicianSelect';
import {
  DEFAULT_WORKSHOP_TECHS,
  formatHojaTechnicians,
  hasBodyRepairWork,
  hasPaintWork,
  roleLabel,
} from '../utils/workOrderRoles';

// Lectura de peritaciones con IA: la Edge Function «leer-peritacion» del
// proyecto Supabase del taller (supabase/functions/leer-peritacion).
// VITE_PERITACION_API_URL permite usar en su lugar el servidor antiguo (server.ts).
const SERVIDOR_PROPIO = (import.meta.env.VITE_PERITACION_API_URL ?? '').replace(/\/$/, '');
const URL_LEER = SERVIDOR_PROPIO
  ? `${SERVIDOR_PROPIO}/api/peritaciones/parse`
  : SUPABASE_URL
  ? `${SUPABASE_URL.replace(/\/$/, '')}/functions/v1/leer-peritacion`
  : '';
const URL_ESTADO = SERVIDOR_PROPIO ? `${SERVIDOR_PROPIO}/api/health` : URL_LEER;
// Supabase pide su clave pública en cada llamada a una función
const cabecerasSupabase = (token?: string | null): Record<string, string> =>
  SERVIDOR_PROPIO
    ? token ? { Authorization: `Bearer ${token}` } : {}
    : { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token || SUPABASE_ANON_KEY}` };
let iaDisponibleCache: boolean | null = null;

async function comprobarIaDisponible(): Promise<boolean> {
  if (iaDisponibleCache === true) return true;
  if (!URL_ESTADO) return false;
  try {
    const res = await fetch(URL_ESTADO, { cache: 'no-store', headers: cabecerasSupabase() });
    const body = res.ok ? await res.json().catch(() => null) : null;
    const ok = Boolean(body && body.ok === true);
    if (ok) iaDisponibleCache = true;
    return ok;
  } catch {
    return false;
  }
}

export interface PeritacionImportConfirmPayload {
  mode: 'create' | 'merge';
  targetInspId?: string;
  vehiculo: {
    matricula: string;
    marca: string;
    bastidor: string;
    fechaMatriculacion?: string;
    cliente: string;
  };
  seguro?: DatosSeguro;
  piezas: {
    nombre: string;
    referencia?: string;
    precioPerito?: number;
    nota?: string;
  }[];
  hojaTrabajo?: HojaTrabajo;
}

interface EditablePartRow {
  uid: string;
  selected: boolean;
  nombre: string;
  referencia: string;
  precioPerito: string;
  nota: string;
}

interface EditableBodyPanel {
  id: string;
  nombre: string;
  acciones: AccionCarroceria[];
  nota: string;
}

const ALLOWED_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);
const MAX_BYTES = 15 * 1024 * 1024;

function normalizePlateKey(plate: string): string {
  return plate.replace(/[^A-Z0-9]/gi, '').toUpperCase();
}

function normalizeToken(value?: string): string {
  return (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

function isPartDuplicate(
  existing: Inspeccion | undefined,
  nombre: string,
  referencia?: string
): boolean {
  if (!existing) return false;
  const refNorm = normalizeToken(referencia);
  const nameNorm = normalizeToken(nombre);
  return existing.piezas.some((p) => {
    const pRef = normalizeToken(p.referencia);
    if (refNorm && pRef && refNorm === pRef) return true;
    const pName = normalizeToken(p.nombre);
    return Boolean(nameNorm && pName && nameNorm === pName);
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.readAsDataURL(file);
  });
}

const inputCls =
  'mt-1 w-full h-9 px-3 rounded-[var(--radius-control)] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] placeholder:text-[var(--faint)]';

export const PeritacionImportSheet: React.FC<{
  lang: Lang;
  operatorName: string;
  existingInspections: Inspeccion[];
  knownTechnicians?: string[];
  onAddTechnician?: (name: string) => void;
  onRemoveTechnician?: (name: string) => void;
  onClose: () => void;
  onConfirm: (payload: PeritacionImportConfirmPayload) => void;
}> = ({
  lang,
  operatorName,
  existingInspections,
  knownTechnicians = DEFAULT_WORKSHOP_TECHS,
  onAddTechnician,
  onRemoveTechnician,
  onClose,
  onConfirm,
}) => {
  const titleId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [step, setStep] = useState<'upload' | 'review'>('upload');
  // Con un PDF ya leído, cerrar sin querer pregunta antes de perder la revisión
  const salida = useSalidaSegura(onClose, step === 'review', lang);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [parsingFileName, setParsingFileName] = useState('');
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [iaDisponible, setIaDisponible] = useState<boolean | null>(iaDisponibleCache);
  const [showTeamManager, setShowTeamManager] = useState(false);
  const [newTechName, setNewTechName] = useState('');

  useEffect(() => {
    let vivo = true;
    void comprobarIaDisponible().then((ok) => {
      if (vivo) setIaDisponible(ok);
    });
    return () => {
      vivo = false;
    };
  }, []);

  // Editable review state
  const [sourceFileName, setSourceFileName] = useState('');
  const [plataforma, setPlataforma] = useState('');
  const [totalValoracion, setTotalValoracion] = useState<number | undefined>(undefined);

  const [matricula, setMatricula] = useState('');
  const [marca, setMarca] = useState('');
  const [bastidor, setBastidor] = useState('');
  const [fechaMatriculacion, setFechaMatriculacion] = useState('');
  const [cliente, setCliente] = useState('');

  const [compania, setCompania] = useState('');
  const [numeroSiniestro, setNumeroSiniestro] = useState('');
  const [perito, setPerito] = useState('');
  const [fechaPeritacion, setFechaPeritacion] = useState(isoDaysAgo(0));

  const [mergeMode, setMergeMode] = useState<'merge' | 'create'>('merge');
  const [partRows, setPartRows] = useState<EditablePartRow[]>([]);

  const [createHoja, setCreateHoja] = useState(false);
  const [chapista, setChapista] = useState('');
  const [preparador, setPreparador] = useState('');
  const [pintor, setPintor] = useState('');
  const [fechaEntrega, setFechaEntrega] = useState(defaultDeliveryDateIso(4));
  const [notasHoja, setNotasHoja] = useState('');
  const [bodyPanels, setBodyPanels] = useState<EditableBodyPanel[]>([]);
  const [panelToAdd, setPanelToAdd] = useState('');

  const findMatchingInspection = (plate: string): Inspeccion | undefined => {
    const key = normalizePlateKey(plate);
    if (!key) return undefined;
    const matches = existingInspections.filter(
      (i) => normalizePlateKey(i.matricula) === key
    );
    if (matches.length === 0) return undefined;
    const openMatch = matches.find(
      (i) => !(i.piezas.length > 0 && i.piezas.every((p) => p.estado === 'pedido'))
    );
    return openMatch || matches[0];
  };

  const matchedInspection = useMemo(
    () => findMatchingInspection(matricula),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [matricula, existingInspections]
  );

  const effectiveMode: 'merge' | 'create' = matchedInspection ? mergeMode : 'create';

  const populateReview = (parsed: PeritacionExtraida) => {
    const plate = parsed.vehiculo.matricula || '';
    const match = findMatchingInspection(plate);

    setSourceFileName(parsed.seguro.archivoNombre || '');
    setPlataforma(parsed.seguro.plataforma || '');
    setTotalValoracion(parsed.seguro.totalValoracion);

    setMatricula(plate);
    setMarca(parsed.vehiculo.marca || match?.marca || '');
    setBastidor(parsed.vehiculo.bastidor || match?.bastidor || '');
    setFechaMatriculacion(
      parsed.vehiculo.fechaMatriculacion || match?.fechaMatriculacion || ''
    );
    setCliente(
      parsed.vehiculo.cliente ||
        (parsed.seguro.compania && match?.cliente ? match.cliente : parsed.seguro.compania || '')
    );

    setCompania(parsed.seguro.compania || '');
    setNumeroSiniestro(parsed.seguro.numeroSiniestro || '');
    setPerito(parsed.seguro.perito || '');
    setFechaPeritacion(parsed.seguro.fechaPeritacion || isoDaysAgo(0));

    setMergeMode(match ? 'merge' : 'create');

    const rows: EditablePartRow[] = parsed.piezas.map((p, idx) => {
      const dup = isPartDuplicate(match, p.nombre, p.referencia);
      return {
        uid: `row_${Date.now()}_${idx}`,
        selected: !dup,
        nombre: p.nombre,
        referencia: p.referencia || '',
        precioPerito:
          typeof p.precioPerito === 'number' && p.precioPerito > 0
            ? String(p.precioPerito)
            : '',
        nota: p.nota || '',
      };
    });
    setPartRows(rows);

    const panels: EditableBodyPanel[] = parsed.trabajosCarroceria.map((t) => {
      const def = BODY_PANELS.find((b) => b.id === t.panelId);
      return {
        id: t.panelId,
        nombre: def ? (lang === 'en' ? def.labelEn : def.labelEs) : t.nombre,
        acciones: t.acciones.length > 0 ? t.acciones : ['pintar'],
        nota: t.nota || '',
      };
    });
    setBodyPanels(panels);
    setCreateHoja(panels.length > 0);
    setNotasHoja(parsed.resumenNotas || '');

    setStep('review');
  };

  const processFile = async (file: File) => {
    setErrorMsg(null);

    if (!ALLOWED_TYPES.has(file.type)) {
      setErrorMsg(
        lang === 'en'
          ? 'Unsupported file type. Upload a PDF document or a JPG, PNG, or WebP photo.'
          : 'Formato no compatible. Sube un documento PDF o una foto (JPG, PNG o WebP).'
      );
      return;
    }

    if (file.size > MAX_BYTES) {
      setErrorMsg(
        lang === 'en'
          ? 'This file exceeds the 15 MB limit.'
          : 'El archivo supera el tamaño máximo de 15 MB.'
      );
      return;
    }

    setLastFile(file);
    setParsing(true);
    setParsingFileName(file.name);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const dataUrl = await readFileAsDataUrl(file);
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;

      const token = getAccessToken();
      if (!token) {
        throw new Error(
          lang === 'en'
            ? 'Sign in to your workshop to read appraisals with AI.'
            : 'Inicia sesión en tu taller para leer peritaciones con IA.'
        );
      }
      const response = await fetch(URL_LEER, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...cabecerasSupabase(token),
        },
        body: JSON.stringify({
          data: base64,
          mimeType: file.type,
          fileName: file.name,
        }),
        signal: controller.signal,
      });

      const body = await response.json().catch(() => null);
      if (body === null || response.status === 404 || response.status === 405) {
        iaDisponibleCache = false;
        setIaDisponible(false);
        throw new Error(
          lang === 'en'
            ? 'AI appraisal reading isn’t available in this version of Bielify yet.'
            : 'La lectura de peritaciones con IA todavía no está disponible en esta versión de Bielify.'
        );
      }
      if (response.status === 401) {
        throw new Error(
          lang === 'en'
            ? 'Your session has expired. Sign in again to read appraisals with AI.'
            : 'Tu sesión ha caducado. Vuelve a iniciar sesión para leer peritaciones con IA.'
        );
      }
      if (!response.ok || !body?.data) {
        throw new Error(
          body?.error ||
            (lang === 'en'
              ? 'Could not parse the appraisal document.'
              : 'No se ha podido leer la peritación.')
        );
      }

      populateReview(body.data as PeritacionExtraida);
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        return;
      }
      setErrorMsg(
        err?.message ||
          (lang === 'en'
            ? 'Network or server error while analyzing the document.'
            : 'Error al analizar el documento. Inténtalo de nuevo.')
      );
    } finally {
      setParsing(false);
      abortRef.current = null;
    }
  };

  const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const cancelParsing = () => {
    abortRef.current?.abort();
    setParsing(false);
  };

  const selectedParts = useMemo(
    () => partRows.filter((r) => r.selected && r.nombre.trim().length > 0),
    [partRows]
  );

  const allSelected =
    partRows.length > 0 && partRows.every((r) => r.selected);

  const totalPeritoRef = useMemo(
    () =>
      selectedParts.reduce((acc, r) => {
        const val = parseFloat(r.precioPerito.replace(',', '.'));
        return acc + (Number.isFinite(val) && val > 0 ? val : 0);
      }, 0),
    [selectedParts]
  );

  const toggleAllParts = () => {
    const next = !allSelected;
    setPartRows((prev) => prev.map((r) => ({ ...r, selected: next })));
  };

  const updatePartRow = (
    uid: string,
    patch: Partial<EditablePartRow>
  ) => {
    setPartRows((prev) =>
      prev.map((r) => (r.uid === uid ? { ...r, ...patch } : r))
    );
  };

  const addEmptyPart = () => {
    setPartRows((prev) => [
      ...prev,
      {
        uid: `row_${Date.now()}`,
        selected: true,
        nombre: '',
        referencia: '',
        precioPerito: '',
        nota: '',
      },
    ]);
  };

  const toggleBodyAction = (panelId: string, action: AccionCarroceria) => {
    setBodyPanels((prev) =>
      prev.map((p) =>
        p.id !== panelId ? p : { ...p, acciones: toggleBodyworkAction(p.acciones, action) }
      )
    );
  };

  const addBodyPanel = (panelId: string) => {
    if (!panelId || bodyPanels.some((p) => p.id === panelId)) return;
    const def = BODY_PANELS.find((b) => b.id === panelId);
    if (!def) return;
    setBodyPanels((prev) => [
      ...prev,
      {
        id: def.id,
        nombre: lang === 'en' ? def.labelEn : def.labelEs,
        acciones: ['pintar'],
        nota: '',
      },
    ]);
    setPanelToAdd('');
  };

  const availablePanelsToAdd = BODY_PANELS.filter(
    (b) => !bodyPanels.some((p) => p.id === b.id)
  );

  const canConfirm =
    matricula.trim().length > 0 &&
    (selectedParts.length > 0 ||
      (effectiveMode === 'merge' && Boolean(compania.trim())) ||
      (createHoja && bodyPanels.length > 0));

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canConfirm) return;

    const cleanPlate = normalizePlate(matricula);
    const cleanBrand =
      marca.trim() || (lang === 'en' ? 'Vehicle' : 'Vehículo');

    const seguro: DatosSeguro | undefined =
      compania.trim() || numeroSiniestro.trim() || perito.trim()
        ? {
            compania:
              compania.trim() ||
              (lang === 'en' ? 'Insurance claim' : 'Aseguradora'),
            numeroSiniestro: numeroSiniestro.trim() || undefined,
            perito: perito.trim() || undefined,
            fechaPeritacion: fechaPeritacion || undefined,
            plataforma: plataforma.trim() || undefined,
            archivoNombre: sourceFileName || undefined,
            totalValoracion,
          }
        : undefined;

    const formattedClient =
      cliente.trim() ||
      (seguro?.compania ? seguro.compania : '—');

    const cleanedParts = selectedParts.map((r) => {
      const parsedNum = parseFloat(r.precioPerito.replace(',', '.'));
      return {
        nombre: r.nombre.trim(),
        referencia: r.referencia.trim() || undefined,
        precioPerito:
          Number.isFinite(parsedNum) && parsedNum > 0
            ? Math.round(parsedNum * 100) / 100
            : undefined,
        nota: r.nota.trim() || undefined,
      };
    });

    let hojaTrabajo: HojaTrabajo | undefined;
    if (createHoja && bodyPanels.length > 0) {
      const piezasHoja: PiezaTrabajo[] = bodyPanels.map((p) => ({
        id: p.id,
        nombre: p.nombre,
        acciones: p.acciones,
        nota: p.nota.trim() || undefined,
      }));
      const insurerHeader = seguro?.compania
        ? `${seguro.compania}${seguro.numeroSiniestro ? ` · Sin. ${seguro.numeroSiniestro}` : ''}`
        : '';
      const combinedNotes = [insurerHeader, notasHoja.trim()]
        .filter(Boolean)
        .join(' — ');

      const cleanChapista = chapista.trim() || undefined;
      const cleanPreparador = preparador.trim() || undefined;
      const cleanPintor = pintor.trim() || undefined;
      const summary = formatHojaTechnicians({
        trabajador: 'Taller',
        chapista: cleanChapista,
        preparador: cleanPreparador,
        pintor: cleanPintor,
      });

      hojaTrabajo = {
        id: `hoj_${Date.now()}`,
        matricula: cleanPlate,
        marca: cleanBrand,
        trabajador: summary === '—' ? 'Taller' : summary,
        chapista: cleanChapista,
        preparador: cleanPreparador,
        pintor: cleanPintor,
        fechaRecepcion: isoDaysAgo(0),
        fechaEntrega: fechaEntrega || defaultDeliveryDateIso(4),
        piezas: piezasHoja,
        notas: combinedNotes || undefined,
        estado: 'abierta',
        anotadoPor: operatorName || 'Taller',
      };
    }

    onConfirm({
      mode: effectiveMode,
      targetInspId: effectiveMode === 'merge' ? matchedInspection?.id : undefined,
      vehiculo: {
        matricula: cleanPlate,
        marca: cleanBrand,
        bastidor: bastidor.trim().toUpperCase(),
        fechaMatriculacion: fechaMatriculacion.trim() || undefined,
        cliente: formattedClient,
      },
      seguro,
      piezas: cleanedParts,
      hojaTrabajo,
    });
    onClose();
  };

  const actionDefs = BODYWORK_ACTIONS;

  const primaryButtonLabel = () => {
    const partsLabel = formatCount(selectedParts.length, 'pieza', lang);
    const hojaSuffix =
      createHoja && bodyPanels.length > 0
        ? lang === 'en'
          ? ' + Work order'
          : ' + Hoja de trabajo'
        : '';

    if (effectiveMode === 'merge' && matchedInspection) {
      return lang === 'en'
        ? `Add ${partsLabel} to ${matchedInspection.matricula}${hojaSuffix}`
        : `Añadir ${partsLabel} a ${matchedInspection.matricula}${hojaSuffix}`;
    }
    return lang === 'en'
      ? `Save inspection (${partsLabel})${hojaSuffix}`
      : `Guardar inspección (${partsLabel})${hojaSuffix}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 no-print">
      <div className="fixed inset-0" onClick={salida.pedirCierre} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 w-full max-w-3xl h-full bg-[var(--surface)] border-l border-[var(--line)] flex flex-col animate-panel-in"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--line)] flex items-start justify-between gap-4 shrink-0">
          <div>
            <h2 id={titleId} className="text-[17px] font-semibold text-[var(--ink)]">
              {lang === 'en'
                ? 'Import insurance appraisal PDF'
                : 'Importar peritación de seguro (PDF)'}
            </h2>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">
              {step === 'upload'
                ? lang === 'en'
                  ? 'Upload an Audatex, GT Motive, SilverDAT, or insurer PDF to extract vehicle data, parts, and bodywork.'
                  : 'Sube la valoración del perito (Audatex, GT Motive, SilverDAT o aseguradora) para rellenar la inspección automáticamente.'
                : lang === 'en'
                ? 'Review, edit, or uncheck parts before saving. Adjuster prices stay strictly as reference.'
                : 'Revisa, edita o desmarca piezas antes de guardar. Los precios del perito se guardan solo como referencia.'}
            </p>
          </div>
          <button
            type="button"
            onClick={salida.pedirCierre}
            className="p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {salida.aviso}

        {/* STEP 1: UPLOAD */}
        {step === 'upload' && (
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,image/jpeg,image/png,image/webp"
              onChange={handleFileSelection}
              className="hidden"
            />

            {parsing ? (
              <div className="rounded-[var(--radius-panel)] border border-[var(--line)] bg-[var(--surface-subtle)] p-8 text-center space-y-4">
                <div className="w-11 h-11 rounded-[var(--radius-control)] bg-[var(--surface)] border border-[var(--line)] grid place-items-center mx-auto">
                  <Loader2 className="w-5 h-5 text-[var(--accent)] animate-spin" />
                </div>
                <div className="space-y-1">
                  <div className="text-[15px] font-semibold text-[var(--ink)]">
                    {lang === 'en'
                      ? 'Reading insurance appraisal…'
                      : 'Leyendo valoración del perito…'}
                  </div>
                  <div className="text-[13px] text-[var(--muted)]">
                    {lang === 'en'
                      ? 'Extracting vehicle ID, insurer claim details, OEM part numbers, and bodywork operations.'
                      : 'Extrayendo matrícula, datos del seguro, listado de recambios con referencias y trabajos de chapa/pintura.'}
                  </div>
                  {parsingFileName && (
                    <div className="font-data text-[12px] text-[var(--ink-secondary)] pt-1">
                      {parsingFileName}
                    </div>
                  )}
                </div>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={cancelParsing}
                    className="px-3.5 py-1.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors"
                  >
                    {lang === 'en' ? 'Cancel' : 'Cancelar'}
                  </button>
                </div>
              </div>
            ) : iaDisponible === false ? (
              <div
                role="note"
                className="rounded-[var(--radius-panel)] border border-[var(--line)] bg-[var(--surface-subtle)] p-8 text-center space-y-2"
              >
                <div className="w-11 h-11 rounded-[var(--radius-control)] bg-[var(--surface)] border border-[var(--line)] grid place-items-center mx-auto mb-1.5">
                  <FileText className="w-5 h-5 text-[var(--muted)]" />
                </div>
                <div className="text-[15px] font-semibold text-[var(--ink)]">
                  {lang === 'en'
                    ? 'AI appraisal reading: coming soon'
                    : 'Lectura de peritaciones con IA: muy pronto'}
                </div>
                <p className="text-[13px] text-[var(--muted)] max-w-md mx-auto">
                  {lang === 'en'
                    ? 'This version of Bielify can’t read PDFs automatically yet. In the meantime, create the inspection and add the parts by hand.'
                    : 'Esta versión de Bielify todavía no puede leer los PDF automáticamente. Mientras tanto, crea la inspección y añade las piezas a mano.'}
                </p>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`rounded-[var(--radius-panel)] border border-dashed p-10 text-center cursor-pointer transition-colors ${
                  dragging
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]/40'
                    : 'border-[var(--field-border)] bg-[var(--surface-subtle)]/60 hover:border-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                }`}
              >
                <div className="w-11 h-11 rounded-[var(--radius-control)] bg-[var(--surface)] border border-[var(--line)] grid place-items-center mx-auto mb-3.5">
                  <Upload className="w-5 h-5 text-[var(--ink-secondary)]" />
                </div>
                <div className="text-[15px] font-semibold text-[var(--ink)]">
                  {lang === 'en'
                    ? 'Drop the appraisal PDF here or click to select'
                    : 'Arrastra aquí el PDF de la peritación o pulsa para seleccionarlo'}
                </div>
                <p className="text-[13px] text-[var(--muted)] mt-1">
                  {lang === 'en'
                    ? 'PDF, JPG, PNG, or WebP · Max 15 MB · Audatex, GT Motive, SilverDAT, or insurer PDFs'
                    : 'PDF, JPG, PNG o WebP · Máx. 15 MB · Audatex, GT Motive, SilverDAT o valoración de aseguradora'}
                </p>
                <div className="mt-5">
                  <span className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold">
                    <FileUp className="w-4 h-4" />
                    <span>
                      {lang === 'en' ? 'Select PDF file' : 'Seleccionar archivo PDF'}
                    </span>
                  </span>
                </div>
              </div>
            )}

            {/* Real API / validation error display */}
            {errorMsg && !parsing && iaDisponible !== false && (
              <div
                role="alert"
                className="rounded-[var(--radius-panel)] border border-[var(--st-late)]/40 bg-[var(--st-late-bg)] p-4 flex items-start gap-3"
              >
                <AlertCircle className="w-4 h-4 text-[var(--st-late)] shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="text-[13px] font-medium text-[var(--ink)]">
                    {errorMsg}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {lastFile && (
                      <button
                        type="button"
                        onClick={() => void processFile(lastFile)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] text-[12px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-hover)]"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{lang === 'en' ? 'Retry' : 'Reintentar'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        fileInputRef.current?.click();
                      }}
                      className="px-3 py-1.5 rounded-full text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                    >
                      {lang === 'en' ? 'Choose another file' : 'Elegir otro archivo'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* What gets extracted */}
            <div className="rounded-[var(--radius-panel)] bg-[var(--surface-subtle)] p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-[12px]">
              <div>
                <div className="font-semibold text-[var(--ink)]">
                  {lang === 'en' ? 'Vehicle & Insurance' : 'Vehículo y ficha de seguro'}
                </div>
                <p className="text-[var(--muted)] mt-0.5 leading-relaxed">
                  {lang === 'en'
                    ? 'Plate, make/model, VIN, insurer, claim number, and adjuster name.'
                    : 'Matrícula, marca/modelo, bastidor, aseguradora, nº de siniestro y perito.'}
                </p>
              </div>
              <div>
                <div className="font-semibold text-[var(--ink)]">
                  {lang === 'en' ? 'Parts & OEM refs' : 'Piezas y referencias OEM'}
                </div>
                <p className="text-[var(--muted)] mt-0.5 leading-relaxed">
                  {lang === 'en'
                    ? 'Clean part names ready for supplier quotes; adjuster prices kept only as reference.'
                    : 'Listado limpio listo para pedir precio; el importe del perito queda solo como referencia.'}
                </p>
              </div>
              <div>
                <div className="font-semibold text-[var(--ink)]">
                  {lang === 'en' ? 'Bodywork & Paint' : 'Chapa y pintura'}
                </div>
                <p className="text-[var(--muted)] mt-0.5 leading-relaxed">
                  {lang === 'en'
                    ? 'Optionally generates the linked Work Order with repair, replace, and paint actions.'
                    : 'Detecta los paneles afectados y permite crear a la vez la Hoja de trabajo.'}
                </p>
              </div>
            </div>

            {/* Sample Appraisal Shortcut for quick testing */}
            {!parsing && (
              <div className="pt-4 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-[12px] text-[var(--muted)]">
                  {lang === 'en'
                    ? 'Want to preview the review screen before uploading a real workshop PDF?'
                    : '¿Quieres probar la vista previa editable antes de subir un PDF real del taller?'}
                </div>
                <button
                  type="button"
                  onClick={() => populateReview(SAMPLE_PERITACION)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12px] font-semibold text-[var(--ink)] whitespace-nowrap shrink-0 transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-[var(--muted)]" />
                  <span>
                    {lang === 'en'
                      ? 'Load sample appraisal'
                      : 'Cargar peritación de ejemplo'}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: EDITABLE REVIEW */}
        {step === 'review' && (
          <form noValidate onSubmit={handleConfirm} className="flex-1 min-h-0 flex flex-col">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Source Document Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--muted)] pb-3 border-b border-[var(--line-soft)]">
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <FileText className="w-3.5 h-3.5 text-[var(--ink-secondary)] shrink-0" />
                  <span className="font-data text-[var(--ink-secondary)] truncate max-w-[280px]">
                    {sourceFileName || (lang === 'en' ? 'Parsed document' : 'Documento analizado')}
                  </span>
                  {plataforma && <span>· {plataforma}</span>}
                  {typeof totalValoracion === 'number' && totalValoracion > 0 && (
                    <span className="font-data tabular">
                      · {lang === 'en' ? 'Appraisal total' : 'Valoración'}:{' '}
                      {formatEur(totalValoracion, lang)}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setStep('upload');
                    setErrorMsg(null);
                  }}
                  className="text-[12px] font-semibold text-[var(--accent-ink)] hover:underline whitespace-nowrap"
                >
                  {lang === 'en' ? 'Upload another PDF' : 'Subir otro PDF'}
                </button>
              </div>

              {/* Existing Vehicle Detection Banner */}
              {matchedInspection && (
                <div className="rounded-[var(--radius-panel)] bg-[var(--surface-subtle)] p-4 space-y-3">
                  <div className="text-[13px] text-[var(--ink)]">
                    <span className="font-semibold">
                      {lang === 'en'
                        ? `Existing inspection found for ${matchedInspection.matricula}`
                        : `Ya existe una inspección para ${matchedInspection.matricula}`}
                    </span>{' '}
                    <span className="text-[var(--muted)]">
                      · {matchedInspection.marca} · {matchedInspection.piezas.length}{' '}
                      {lang === 'en' ? 'existing parts' : 'piezas actuales'}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={() => setMergeMode('merge')}
                      className={`flex-1 flex items-start gap-2.5 p-3 rounded-[var(--radius-control)] border text-left transition-colors ${
                        mergeMode === 'merge'
                          ? 'border-[var(--brand)] bg-[var(--surface)]'
                          : 'border-[var(--line)] bg-[var(--surface)]/70 hover:bg-[var(--surface)]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded-full border grid place-items-center shrink-0 ${
                          mergeMode === 'merge'
                            ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                            : 'border-[var(--field-border)] bg-[var(--surface)]'
                        }`}
                      >
                        {mergeMode === 'merge' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[var(--ink)]">
                          {lang === 'en'
                            ? 'Expand existing inspection'
                            : 'Ampliar inspección existente'}
                        </div>
                        <div className="text-[12px] text-[var(--muted)]">
                          {lang === 'en'
                            ? 'Adds checked parts & insurance info without touching existing quotes.'
                            : 'Añade las piezas marcadas y ficha de seguro sin tocar cotizaciones previas.'}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMergeMode('create')}
                      className={`flex-1 flex items-start gap-2.5 p-3 rounded-[var(--radius-control)] border text-left transition-colors ${
                        mergeMode === 'create'
                          ? 'border-[var(--brand)] bg-[var(--surface)]'
                          : 'border-[var(--line)] bg-[var(--surface)]/70 hover:bg-[var(--surface)]'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded-full border grid place-items-center shrink-0 ${
                          mergeMode === 'create'
                            ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                            : 'border-[var(--field-border)] bg-[var(--surface)]'
                        }`}
                      >
                        {mergeMode === 'create' && (
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[var(--ink)]">
                          {lang === 'en'
                            ? 'Create separate inspection'
                            : 'Crear inspección nueva'}
                        </div>
                        <div className="text-[12px] text-[var(--muted)]">
                          {lang === 'en'
                            ? 'Logs a new independent claim for this plate.'
                            : 'Abre un expediente nuevo e independiente para esta matrícula.'}
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* Section 1: Vehicle & Insurance Data */}
              <div className="space-y-3">
                <h3 className="text-[13px] font-semibold text-[var(--ink)]">
                  {lang === 'en'
                    ? 'Vehicle & insurance claim'
                    : 'Datos del vehículo y ficha de seguro'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <label className="text-[12px] font-medium text-[var(--muted)]">
                    {lang === 'en' ? 'License plate' : 'Matrícula'} *
                    <input
                      type="text"
                      aria-required="true"
                      value={matricula}
                      onChange={(e) => setMatricula(formatPlateWhileTyping(e.target.value))}
                      onBlur={() => {
                        if (matricula.trim()) setMatricula(normalizePlate(matricula));
                      }}
                      placeholder="1234 ABC"
                      className={`${inputCls} font-plate uppercase text-[15px]`}
                    />
                    {matricula.trim().length >= 3 &&
                      validateSpanishPlate(matricula).kind === 'unknown' && (
                        <p className="mt-1 flex items-start gap-1.5 text-[12px] font-normal text-[var(--muted)] leading-snug">
                          <span
                            className="status-led-dot bg-[var(--sig-warn)] shrink-0 mt-[4px]"
                            aria-hidden="true"
                          />
                          <span>
                            <strong className="font-medium text-[var(--ink)]">
                              {lang === 'en'
                                ? 'Is this license plate correct?'
                                : '¿Es correcta esta matrícula?'}
                            </strong>
                          </span>
                        </p>
                      )}
                  </label>
                  <label className="sm:col-span-2 text-[12px] font-medium text-[var(--muted)]">
                    {lang === 'en' ? 'Make / Model' : 'Marca / modelo'}
                    <input
                      type="text"
                      value={marca}
                      onChange={(e) => setMarca(e.target.value)}
                      placeholder="Hyundai Tucson N-Line"
                      className={inputCls}
                    />
                  </label>
                  <label className="text-[12px] font-medium text-[var(--muted)]">
                    {lang === 'en' ? 'VIN' : 'Bastidor / VIN'}
                    <input
                      type="text"
                      maxLength={17}
                      value={bastidor}
                      onChange={(e) => setBastidor(e.target.value)}
                      placeholder="TMAJC81..."
                      className={`${inputCls} font-data uppercase text-[12px]`}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <label className="text-[12px] font-medium text-[var(--muted)]">
                    {lang === 'en' ? 'Insurer' : 'Aseguradora'}
                    <input
                      type="text"
                      value={compania}
                      onChange={(e) => setCompania(e.target.value)}
                      placeholder="Mapfre, AXA, Mutua…"
                      className={inputCls}
                    />
                  </label>
                  <label className="text-[12px] font-medium text-[var(--muted)]">
                    {lang === 'en' ? 'Claim no.' : 'Nº siniestro'}
                    <input
                      type="text"
                      value={numeroSiniestro}
                      onChange={(e) => setNumeroSiniestro(e.target.value)}
                      placeholder="2026/904518"
                      className={`${inputCls} font-data text-[12px]`}
                    />
                  </label>
                  <label className="text-[12px] font-medium text-[var(--muted)]">
                    {lang === 'en' ? 'Adjuster' : 'Perito / gabinete'}
                    <input
                      type="text"
                      value={perito}
                      onChange={(e) => setPerito(e.target.value)}
                      placeholder="Nombre del perito"
                      className={inputCls}
                    />
                  </label>
                  <label className="text-[12px] font-medium text-[var(--muted)]">
                    {lang === 'en' ? 'Appraisal date' : 'Fecha peritación'}
                    <input
                      type="date"
                      value={fechaPeritacion}
                      onChange={(e) => setFechaPeritacion(e.target.value)}
                      className={`${inputCls} font-data text-[12px]`}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="text-[12px] font-medium text-[var(--muted)]">
                    {lang === 'en' ? 'Client / Policyholder' : 'Cliente / asegurado'}
                    <input
                      type="text"
                      value={cliente}
                      onChange={(e) => setCliente(e.target.value)}
                      placeholder={lang === 'en' ? 'Owner name' : 'Nombre del cliente'}
                      className={inputCls}
                    />
                  </label>
                  <label className="text-[12px] font-medium text-[var(--muted)]">
                    {lang === 'en'
                      ? 'Registration date (optional)'
                      : 'Fecha matriculación (opcional)'}
                    <input
                      type="text"
                      value={fechaMatriculacion}
                      onChange={(e) => setFechaMatriculacion(e.target.value)}
                      placeholder="14/05/2023"
                      className={`${inputCls} font-data text-[12px]`}
                    />
                  </label>
                </div>
              </div>

              {/* Section 2: Extracted Replacement Parts */}
              <div className="pt-4 border-t border-[var(--line)] space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h3 className="text-[13px] font-semibold text-[var(--ink)]">
                      {lang === 'en'
                        ? 'Extracted replacement parts'
                        : 'Piezas de recambio detectadas'}
                    </h3>
                    <p className="text-[12px] text-[var(--muted)] mt-0.5">
                      {lang === 'en'
                        ? 'Adjuster prices are saved strictly as reference — supplier quotes are added afterwards.'
                        : 'Los precios del perito se guardan solo como referencia; los precios reales de proveedor los añadirás después.'}
                    </p>
                  </div>
                  <span className="font-data text-[12px] text-[var(--ink-secondary)] tabular">
                    {selectedParts.length}/{partRows.length}{' '}
                    {lang === 'en' ? 'selected' : 'seleccionadas'}
                  </span>
                </div>

                <div className="border border-[var(--line)] rounded-[var(--radius-panel)] overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-[var(--surface-subtle)] border-b border-[var(--line)] text-[12px] text-[var(--muted)]">
                          <th className="py-2 pl-3 pr-2 w-9">
                            <Checkbox
                              checked={allSelected}
                              indeterminate={partRows.some((r) => r.selected) && !allSelected}
                              onChange={() => toggleAllParts()}
                              ariaLabel={
                                lang === 'en'
                                  ? 'Select all parts'
                                  : 'Seleccionar todas las piezas'
                              }
                            />
                          </th>
                          <th className="py-2 px-2 font-medium">
                            {lang === 'en' ? 'Part description' : 'Pieza'}
                          </th>
                          <th className="py-2 px-2 font-medium w-[150px]">
                            {lang === 'en' ? 'OEM Ref.' : 'Ref. OEM'}
                          </th>
                          <th className="py-2 px-2 font-medium text-right w-[124px]">
                            {lang === 'en' ? 'Adjuster ref. (€)' : 'Ref. perito (€)'}
                          </th>
                          <th className="py-2 pr-3 pl-1 w-9" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--line-soft)] bg-[var(--surface)]">
                        {partRows.length === 0 ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="py-6 px-4 text-center text-[13px] text-[var(--muted)]"
                            >
                              {lang === 'en'
                                ? 'No replacement parts detected in this document. You can add them manually below.'
                                : 'No se detectaron recambios en el documento. Puedes añadirlos manualmente abajo.'}
                            </td>
                          </tr>
                        ) : (
                          partRows.map((row) => {
                            const dup =
                              effectiveMode === 'merge' &&
                              isPartDuplicate(
                                matchedInspection,
                                row.nombre,
                                row.referencia
                              );
                            return (
                              <tr
                                key={row.uid}
                                className={row.selected ? '' : 'opacity-55 bg-[var(--bg)]/40'}
                              >
                                <td className="py-2 pl-3 pr-2 align-middle">
                                  <Checkbox
                                    checked={row.selected}
                                    onChange={(checked) =>
                                      updatePartRow(row.uid, {
                                        selected: checked,
                                      })
                                    }
                                    ariaLabel={
                                      row.nombre.trim()
                                        ? lang === 'en'
                                          ? `Select part ${row.nombre.trim()}`
                                          : `Seleccionar pieza ${row.nombre.trim()}`
                                        : lang === 'en'
                                        ? 'Select part'
                                        : 'Seleccionar pieza'
                                    }
                                  />
                                </td>
                                <td className="py-2 px-2 align-middle">
                                  <input
                                    type="text"
                                    value={row.nombre}
                                    onChange={(e) =>
                                      updatePartRow(row.uid, {
                                        nombre: e.target.value,
                                      })
                                    }
                                    placeholder={
                                      lang === 'en'
                                        ? 'Part name…'
                                        : 'Nombre de la pieza…'
                                    }
                                    className="w-full h-8 px-2.5 rounded-[var(--radius-control)] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] focus:border-[var(--accent)]"
                                  />
                                  {(dup || row.nota) && (
                                    <div className="mt-0.5 text-[12px] text-[var(--muted)] flex items-center gap-1.5 flex-wrap">
                                      {dup && (
                                        <span className="text-[var(--st-warn)] font-medium">
                                          {lang === 'en'
                                            ? 'Already in inspection'
                                            : 'Ya está en la inspección'}
                                        </span>
                                      )}
                                      {dup && row.nota && <span aria-hidden="true">·</span>}
                                      {row.nota && <span>{row.nota}</span>}
                                    </div>
                                  )}
                                </td>
                                <td className="py-2 px-2 align-middle">
                                  <input
                                    type="text"
                                    value={row.referencia}
                                    onChange={(e) =>
                                      updatePartRow(row.uid, {
                                        referencia: e.target.value,
                                      })
                                    }
                                    placeholder="—"
                                    className="w-full h-8 px-2 rounded-[var(--radius-control)] border border-[var(--field-border)] bg-[var(--surface)] text-[12px] font-data text-[var(--ink)]"
                                  />
                                </td>
                                <td className="py-2 px-2 align-middle">
                                  <input
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    value={row.precioPerito}
                                    onChange={(e) =>
                                      updatePartRow(row.uid, {
                                        precioPerito: e.target.value,
                                      })
                                    }
                                    placeholder="0.00"
                                    className="w-full h-8 px-2 rounded-[var(--radius-control)] border border-[var(--field-border)] bg-[var(--surface)] text-[12px] font-data text-right text-[var(--ink)] tabular"
                                  />
                                </td>
                                <td className="py-2 pr-3 pl-1 align-middle text-right">
                                  <button
                                    type="button"
                                    data-compact-control=""
                                    onClick={() =>
                                      setPartRows((prev) =>
                                        prev.filter((r) => r.uid !== row.uid)
                                      )
                                    }
                                    className="p-1 text-[var(--faint)] hover:text-[var(--st-late)]"
                                    aria-label={
                                      lang === 'en' ? 'Remove row' : 'Quitar fila'
                                    }
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  <button
                    type="button"
                    onClick={addEmptyPart}
                    className="inline-flex items-center gap-1 font-semibold text-[var(--accent-ink)] hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'en' ? 'Add another part' : 'Añadir otra pieza'}
                    </span>
                  </button>
                  {totalPeritoRef > 0 && (
                    <span className="text-[var(--muted)]">
                      {lang === 'en'
                        ? 'Selected adjuster reference:'
                        : 'Referencia perito seleccionada:'}{' '}
                      <strong className="font-data text-[var(--ink)] tabular">
                        {formatEur(totalPeritoRef, lang)}
                      </strong>{' '}
                      {lang === 'en' ? 'excl. VAT' : 'base'}
                    </span>
                  )}
                </div>
              </div>

              {/* Section 3: Optional Bodywork & Paint Work Order */}
              <div className="pt-4 border-t border-[var(--line)] space-y-3">
                <Checkbox
                  checked={createHoja}
                  onChange={setCreateHoja}
                  className="items-start [&>span:first-of-type]:mt-0.5"
                  label={
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[var(--ink)] flex items-center gap-1.5">
                        <Wrench className="w-3.5 h-3.5 text-[var(--muted)]" />
                        <span>
                          {lang === 'en'
                            ? 'Also create Bodywork & Paint Work Order'
                            : 'Crear también Hoja de trabajo de chapa y pintura'}
                        </span>
                      </div>
                      <p className="text-[12px] text-[var(--muted)] mt-0.5">
                        {bodyPanels.length > 0
                          ? lang === 'en'
                            ? `${formatCount(bodyPanels.length, 'panelCarroceriaDetectado', 'en')} from the appraisal.`
                            : `${formatCount(bodyPanels.length, 'panelCarroceriaDetectado', 'es')} en la valoración.`
                          : lang === 'en'
                          ? 'No body panels detected automatically — check to add panels manually.'
                          : 'No se detectaron paneles automáticamente; márcalo si quieres añadirlos ahora.'}
                      </p>
                    </div>
                  }
                />

                {createHoja && (
                  <div className="space-y-3 pt-1">
                    {(() => {
                      const needsBody = hasBodyRepairWork(
                        bodyPanels.map((b) => ({
                          id: b.id,
                          nombre: b.nombre,
                          acciones: b.acciones,
                        }))
                      );
                      const needsPaint =
                        bodyPanels.length === 0 ||
                        hasPaintWork(
                          bodyPanels.map((b) => ({
                            id: b.id,
                            nombre: b.nombre,
                            acciones: b.acciones,
                          }))
                        );
                      const techOpts = Array.from(
                        new Set([
                          ...knownTechnicians,
                          ...(chapista.trim() ? [chapista.trim()] : []),
                          ...(preparador.trim() ? [preparador.trim()] : []),
                          ...(pintor.trim() ? [pintor.trim()] : []),
                        ])
                      ).sort((a, b) => a.localeCompare(b, 'es'));

                      const handleAddMember = () => {
                        const clean = newTechName.trim();
                        if (!clean) return;
                        onAddTechnician?.(clean);
                        setNewTechName('');
                      };

                      const handleRemoveMember = (name: string) => {
                        const key = name.trim().toLowerCase();
                        if (chapista.trim().toLowerCase() === key) setChapista('');
                        if (preparador.trim().toLowerCase() === key) setPreparador('');
                        if (pintor.trim().toLowerCase() === key) setPintor('');
                        onRemoveTechnician?.(name);
                      };

                      return (
                        <div className="space-y-2.5">
                          {(onAddTechnician || onRemoveTechnician) && (
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => setShowTeamManager((v) => !v)}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer ${
                                  showTeamManager
                                    ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                                    : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                                }`}
                              >
                                <Users className="w-3.5 h-3.5" />
                                <span>{lang === 'en' ? 'Manage team' : 'Gestionar equipo'}</span>
                              </button>
                            </div>
                          )}

                          {showTeamManager && (onAddTechnician || onRemoveTechnician) && (
                            <div className="p-3 rounded-[var(--radius-panel)] bg-[var(--surface-subtle)] space-y-2">
                              {onAddTechnician && (
                                <div className="flex flex-wrap items-center gap-2">
                                  <input
                                    type="text"
                                    value={newTechName}
                                    onChange={(e) => setNewTechName(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddMember();
                                      }
                                    }}
                                    placeholder={
                                      lang === 'en'
                                        ? 'Add worker name…'
                                        : 'Nombre del trabajador…'
                                    }
                                    className="flex-1 min-w-[160px] h-8 px-2.5 rounded-[var(--radius-control)] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)]"
                                  />
                                  <button
                                    type="button"
                                    onClick={handleAddMember}
                                    disabled={!newTechName.trim()}
                                    className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[12px] font-semibold disabled:opacity-45 cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>{lang === 'en' ? 'Add' : 'Añadir'}</span>
                                  </button>
                                </div>
                              )}
                              <div className="flex flex-wrap gap-1.5">
                                {knownTechnicians.map((name) => (
                                  <span
                                    key={name}
                                    className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full border border-[var(--line)] bg-[var(--surface)] text-[12px] font-medium text-[var(--ink)]"
                                  >
                                    <span>{name}</span>
                                    {onRemoveTechnician && (
                                      <button
                                        type="button"
                                        data-compact-control=""
                                        onClick={() => handleRemoveMember(name)}
                                        className="p-0.5 rounded-full text-[var(--muted)] hover:text-[var(--st-late)] hover:bg-[var(--st-late-bg)] cursor-pointer"
                                        aria-label={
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
                            </div>
                          )}

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <TechnicianSelect
                              label={roleLabel('chapista', lang)}
                              hint={
                                needsBody
                                  ? lang === 'en'
                                    ? 'Body repair'
                                    : 'Con chapa'
                                  : lang === 'en'
                                  ? 'Only if body repair'
                                  : 'Solo si hay chapa'
                              }
                              value={chapista}
                              options={techOpts}
                              lang={lang}
                              dimmed={!needsBody && !chapista}
                              onChange={setChapista}
                              onCommitNewTechnician={onAddTechnician}
                            />
                            <TechnicianSelect
                              label={roleLabel('preparador', lang)}
                              hint={lang === 'en' ? 'Paint prep' : 'Pintura'}
                              value={preparador}
                              options={techOpts}
                              lang={lang}
                              dimmed={!needsPaint && !preparador}
                              onChange={setPreparador}
                              onCommitNewTechnician={onAddTechnician}
                            />
                            <TechnicianSelect
                              label={roleLabel('pintor', lang)}
                              hint={lang === 'en' ? 'Paint booth' : 'Pintura'}
                              value={pintor}
                              options={techOpts}
                              lang={lang}
                              dimmed={!needsPaint && !pintor}
                              onChange={setPintor}
                              onCommitNewTechnician={onAddTechnician}
                            />
                          </div>
                        </div>
                      );
                    })()}
                    <div className="max-w-xs">
                      <label className="text-[12px] font-medium text-[var(--muted)]">
                        {lang === 'en' ? 'Target delivery' : 'Fecha prevista de entrega'}
                        <input
                          type="date"
                          value={fechaEntrega}
                          onChange={(e) => setFechaEntrega(e.target.value)}
                          className={`${inputCls} font-data text-[12px]`}
                        />
                      </label>
                    </div>

                    {bodyPanels.length > 0 && (
                      <div className="divide-y divide-[var(--line-soft)] border border-[var(--line)] rounded-[var(--radius-panel)] overflow-hidden">
                        {bodyPanels.map((pz, idx) => (
                          <div
                            key={pz.id}
                            className="px-3 py-2.5 bg-[var(--surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-[13px] font-medium text-[var(--ink)] flex items-center gap-1.5">
                                <span className="font-data text-[12px] text-[var(--muted)]">
                                  {idx + 1}.
                                </span>
                                <span className="truncate">{pz.nombre}</span>
                              </div>
                              {pz.nota && (
                                <div className="text-[12px] text-[var(--muted)] mt-0.5">
                                  {pz.nota}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                              {actionDefs.map((act) => {
                                const active = pz.acciones.includes(act.id);
                                return (
                                  <button
                                    key={act.id}
                                    type="button"
                                    onClick={() => toggleBodyAction(pz.id, act.id)}
                                    className={`px-2.5 py-1 rounded-full text-[12px] border transition-colors ${
                                      active
                                        ? 'border-[var(--field-border)] bg-[var(--accent-soft)] text-[var(--ink)] font-semibold'
                                        : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--field-border)] font-medium'
                                    }`}
                                  >
                                    {lang === 'en' ? act.en : act.es}
                                  </button>
                                );
                              })}
                              <button
                                type="button"
                                data-compact-control=""
                                onClick={() =>
                                  setBodyPanels((prev) =>
                                    prev.filter((p) => p.id !== pz.id)
                                  )
                                }
                                className="p-1 text-[var(--faint)] hover:text-[var(--st-late)]"
                                aria-label={
                                  lang === 'en' ? 'Remove panel' : 'Quitar panel'
                                }
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {availablePanelsToAdd.length > 0 && (
                      <div className="flex items-center gap-2">
                        <select
                          value={panelToAdd}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPanelToAdd(val);
                            if (val) addBodyPanel(val);
                          }}
                          className="h-8 px-2.5 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[12px] text-[var(--ink)]"
                        >
                          <option value="">
                            {lang === 'en'
                              ? '+ Add body panel…'
                              : '+ Añadir otro panel de carrocería…'}
                          </option>
                          {availablePanelsToAdd.map((b) => (
                            <option key={b.id} value={b.id}>
                              {lang === 'en' ? b.labelEn : b.labelEs}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <label className="block text-[12px] font-medium text-[var(--muted)]">
                      {lang === 'en'
                        ? 'Paint code & technician notes'
                        : 'Código de pintura e indicaciones del perito'}
                      <textarea
                        rows={2}
                        value={notasHoja}
                        onChange={(e) => setNotasHoja(e.target.value)}
                        placeholder={
                          lang === 'en'
                            ? 'Paint code, blending, ADAS calibration…'
                            : 'Código de color, difuminado, calibración ADAS…'
                        }
                        className="mt-1 w-full p-2.5 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)]"
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Review Footer */}
            <div className="px-6 py-4 border-t border-[var(--line)] bg-[var(--surface)] flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="text-[12px] text-[var(--muted)]">
                {!matricula.trim() ? (
                  <span className="status-led-pill !text-[12px]">
                    <span className="status-led-dot bg-[var(--sig-warn)]" aria-hidden="true" />
                    <span>
                      {lang === 'en'
                        ? 'Enter a license plate to continue.'
                        : 'Indica la matrícula para continuar.'}
                    </span>
                  </span>
                ) : selectedParts.length === 0 && !(createHoja && bodyPanels.length > 0) ? (
                  <span className="status-led-pill !text-[12px]">
                    <span className="status-led-dot bg-[var(--sig-warn)]" aria-hidden="true" />
                    <span>
                      {lang === 'en'
                        ? 'Select at least one part to import.'
                        : 'Selecciona al menos una pieza para importar.'}
                    </span>
                  </span>
                ) : (
                  <span className="status-led-pill !text-[12px]">
                    <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
                    <span>
                      {effectiveMode === 'merge'
                        ? lang === 'en'
                          ? 'Ready to expand existing vehicle'
                          : 'Listo para ampliar el coche existente'
                        : lang === 'en'
                        ? 'Ready to create inspection'
                        : 'Listo para crear inspección'}
                    </span>
                  </span>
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
                  disabled={!canConfirm}
                  className="px-4 py-2 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] disabled:opacity-40 transition-colors"
                >
                  {primaryButtonLabel()}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
