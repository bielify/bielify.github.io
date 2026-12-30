import React, { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Download, FileText, Loader2, Printer, X } from 'lucide-react';
import {
  actionShort,
  BODY_PANELS,
  countCountedPolishes,
  formatPanelCount,
  isBlendOnly,
  isMirrorPanel,
  isPolishCounted,
  panelUnitLabel,
  polishUnitLabel,
  sumPanels,
} from '../data/seedData';
import { HojaTrabajo, Lang } from '../types/bielify';
import { todayMadridIso } from '../utils/madridDate';
import { getHojaRoleEntries, roleLabel } from '../utils/workOrderRoles';
import { CarDiagram } from './CarDiagram';

// ============================================================
//  Hoja de trabajo: vista en la app, vista documento (A4),
//  impresión y descarga en PDF.
//  Las tres salidas (documento, impresión y PDF) salen de la
//  MISMA página A4, así siempre coinciden.
// ============================================================

// A4 a 96 ppp: 210 × 297 mm. Márgenes de 10 mm arriba/abajo y 12 mm a los lados.
const A4_ANCHO = 794;
const A4_ALTO = 1123;

const CLAVE_VISTA = 'bielify_hoja_vista';
type Vista = 'hoja' | 'documento';

// Orden estándar de las 18 zonas de carrocería (emparejadas por lado para lectura rápida en taller)
const ORDEN_LISTA_PIEZAS: string[] = [
  'capo',
  'techo',
  'porton',
  'paragolpes-del',
  'paragolpes-tras',
  'aleta-del-der',
  'aleta-del-izq',
  'puerta-del-der',
  'puerta-del-izq',
  'puerta-tras-der',
  'puerta-tras-izq',
  'aleta-tras-der',
  'aleta-tras-izq',
  'estribo-der',
  'estribo-izq',
  'retrovisor-der',
  'retrovisor-izq',
  'bajos',
];

const PANELES_ORDENADOS = ORDEN_LISTA_PIEZAS.map((id) =>
  BODY_PANELS.find((p) => p.id === id)
).filter((p): p is (typeof BODY_PANELS)[number] => Boolean(p));

const IDS_ESTANDAR = new Set(ORDEN_LISTA_PIEZAS);

// «1234ABC» → «1234 ABC» (en la hoja la matrícula va como texto, sin placa)
const formatoMatricula = (valor: string) => {
  const limpio = valor.trim().toUpperCase();
  const m = limpio.match(/^(\d{4})[\s-]*([A-Z]{3})$/);
  return m ? `${m[1]} ${m[2]}` : limpio;
};

// «2026-12-06» → «06/12/2026» (sin pasar por Date, para no cambiar de día por la zona horaria)
const fechaHoja = (iso?: string) => {
  const m = (iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso || '—';
};

const leerVista = (): Vista => {
  try {
    return localStorage.getItem(CLAVE_VISTA) === 'documento' ? 'documento' : 'hoja';
  } catch {
    return 'hoja';
  }
};

// Fuentes (Barlow) incrustadas en el PDF. La herramienta de captura no puede leer
// la hoja de Google Fonts por sí sola, así que se la damos ya preparada (solo el
// juego «latin», que incluye á, é, ñ…). Se guarda para las siguientes descargas.
let fuentesCache: Promise<string> | null = null;
const aDataUrl = (blob: Blob) =>
  new Promise<string>((ok, mal) => {
    const lector = new FileReader();
    lector.onload = () => ok(String(lector.result));
    lector.onerror = () => mal(lector.error);
    lector.readAsDataURL(blob);
  });
const cssFuentes = (): Promise<string> => {
  if (fuentesCache) return fuentesCache;
  fuentesCache = (async () => {
    const enlace = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"][href*="fonts.googleapis"]');
    if (!enlace) return '';
    const css = await fetch(enlace.href).then((r) => r.text());
    const bloques = css.split('/*').filter((b) => /^\s*latin\s*\*\//.test(b));
    const partes = await Promise.all(
      bloques.map(async (b) => {
        const cara = b.slice(b.indexOf('@font-face'));
        const url = cara.match(/url\(([^)]+)\)/)?.[1];
        if (!url) return '';
        const datos = await fetch(url).then((r) => r.blob()).then(aDataUrl);
        return cara.replace(url, datos);
      })
    );
    return partes.join('\n');
  })().catch(() => {
    fuentesCache = null; // se reintenta en la siguiente descarga
    return '';
  });
  return fuentesCache;
};

// ---------- Contenido de la hoja (igual en pantalla, documento, impresión y PDF) ----------
const HojaContenido: React.FC<{ hoja: HojaTrabajo; lang: Lang; fijo?: boolean }> = ({
  hoja,
  lang,
  fijo = false,
}) => {
  const totalPiezas = sumPanels(hoja.piezas);
  const totalPulidos = countCountedPolishes(hoja.piezas);
  const hasHalfPanel = hoja.piezas.some((p) => isMirrorPanel(p) || isBlendOnly(p));
  const roleEntries = getHojaRoleEntries(hoja);

  const selectedById = new Map(hoja.piezas.map((pz) => [pz.id, pz]));
  const extraParts = hoja.piezas.filter((pz) => !IDS_ESTANDAR.has(pz.id) || pz.esPersonalizada);
  const isPureMechanical =
    hoja.departamento === 'mecanica' &&
    !hoja.piezas.some((pz) => IDS_ESTANDAR.has(pz.id));

  const partNotes = hoja.piezas.filter((pz) => pz.nota && pz.nota.trim().length > 0);

  return (
    <div className="space-y-4">
      {/* Cabecera A4 (solo en vista documento / impresión / PDF; en vista Hoja ya va en la barra superior) */}
      {fijo && (
        <div className="flex items-baseline justify-between gap-4">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h2 className="text-[16px] font-bold tracking-[0.04em] uppercase text-[var(--ink)]">
              {hoja.departamento === 'mecanica'
                ? lang === 'en'
                  ? 'Mechanical work order'
                  : 'Hoja de trabajo · Mecánica'
                : lang === 'en'
                ? 'Work order'
                : 'Hoja de trabajo'}
            </h2>
          </div>
          <span className="font-logo text-[20px] font-extrabold text-[var(--ink)] uppercase shrink-0">
            BIELIFY
          </span>
        </div>
      )}

      {/* 1. BLOQUE SUPERIOR A ANCHO COMPLETO: vehículo, matrícula, fechas y técnicos */}
      <dl
        className={`hoja-ficha grid border border-[var(--line)] rounded-[12px] overflow-hidden ${
          fijo ? 'grid-cols-4' : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
        <div className={fijo ? 'col-span-2' : 'col-span-2'}>
          <dt>{lang === 'en' ? 'Vehicle' : 'Vehículo'}</dt>
          <dd className="truncate">{hoja.marca || '—'}</dd>
        </div>
        <div className={fijo ? 'col-span-2' : 'col-span-2'}>
          <dt>{lang === 'en' ? 'License plate' : 'Matrícula'}</dt>
          <dd className="font-plate text-[16px] font-bold whitespace-nowrap">
            {formatoMatricula(hoja.matricula)}
          </dd>
        </div>
        <div className={fijo ? 'col-span-2' : 'col-span-1 sm:col-span-2'}>
          <dt>{lang === 'en' ? 'Receive date' : 'Fecha de recepción'}</dt>
          <dd className="font-data">{fechaHoja(hoja.fechaRecepcion)}</dd>
        </div>
        <div className={fijo ? 'col-span-2' : 'col-span-1 sm:col-span-2'}>
          <dt>{lang === 'en' ? 'Delivery date' : 'Fecha de entrega'}</dt>
          <dd className="font-data">{fechaHoja(hoja.fechaEntrega)}</dd>
        </div>
        {roleEntries.length > 0 ? (
          roleEntries.map((entry, idx) => {
            const spanClass =
              roleEntries.length === 1
                ? 'col-span-2 sm:col-span-4'
                : roleEntries.length === 2
                ? 'col-span-1 sm:col-span-2'
                : roleEntries.length === 3 && idx === 2
                ? 'col-span-2 sm:col-span-2'
                : 'col-span-1';
            return (
              <div key={entry.role} className={fijo ? (roleEntries.length === 1 ? 'col-span-4' : roleEntries.length === 2 ? 'col-span-2' : roleEntries.length === 3 && idx === 2 ? 'col-span-2' : 'col-span-1') : spanClass}>
                <dt>{roleLabel(entry.role, lang)}</dt>
                <dd className="truncate">{entry.name}</dd>
              </div>
            );
          })
        ) : (
          <div className={fijo ? 'col-span-4' : 'col-span-2 sm:col-span-4'}>
            <dt>{lang === 'en' ? 'Technician' : 'Técnico'}</dt>
            <dd className="truncate">{hoja.trabajador || '—'}</dd>
          </div>
        )}
      </dl>

      {/* 2. BLOQUE CENTRAL: lista de piezas marcadas a la izquierda + esquema vertical del coche a la derecha */}
      {isPureMechanical ? (
        <div className="space-y-2">
          <div className="text-[12px] font-bold tracking-[0.06em] uppercase text-[var(--ink)]">
            {lang === 'en' ? 'Mechanical jobs & parts' : 'Trabajos de mecánica y piezas'}
          </div>
          <div className="border border-[var(--line)] rounded-[12px] divide-y divide-[var(--line-soft)] overflow-hidden">
            {hoja.piezas.map((pz) => (
              <div key={pz.id} className="px-4 py-2.5 flex items-center justify-between gap-3 text-[13px]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-4 h-4 rounded-[3px] border border-[var(--ink)] bg-[var(--ink)] text-[var(--surface)] inline-flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <Check className="w-3 h-3" strokeWidth={3} />
                  </span>
                  <span className="font-semibold text-[var(--ink)] truncate">{pz.nombre}</span>
                </div>
                <span className="font-data text-[12px] font-semibold text-[var(--accent-ink)] whitespace-nowrap shrink-0">
                  {pz.acciones.map((a) => actionShort(a, lang)).join(' · ')}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="text-[12px] font-bold tracking-[0.06em] uppercase text-[var(--ink)]">
            {lang === 'en' ? 'Parts summary' : 'Resumen de piezas'}
          </div>
          <div
            className={`grid rounded-[12px] border border-[var(--line)] bg-[var(--surface)] overflow-hidden ${
              fijo
                ? 'grid-cols-[minmax(0,1fr)_326px]'
                : 'grid-cols-1 sm:grid-cols-[minmax(0,1fr)_300px]'
            }`}
          >
            {/* Izquierda: lista completa de piezas de carrocería con casillas (las elegidas salen marcadas) */}
            <ul
              className={`min-w-0 divide-y divide-[var(--line-soft)] ${
                fijo
                  ? 'border-r border-[var(--line)]'
                  : 'border-b sm:border-b-0 sm:border-r border-[var(--line)]'
              }`}
            >
              {PANELES_ORDENADOS.map((panel) => {
                const chosen = selectedById.get(panel.id);
                const checked = Boolean(chosen);
                const half = chosen ? isMirrorPanel(chosen) || isBlendOnly(chosen) : false;
                const uncountedPolish = chosen
                  ? chosen.acciones.includes('pulir') && !isPolishCounted(chosen)
                  : false;
                return (
                  <li
                    key={panel.id}
                    className={`px-4 py-[5px] first:pt-2.5 last:pb-2.5 flex items-center justify-between gap-2 text-[12px] leading-tight ${
                      checked ? 'bg-[var(--surface-subtle)]/55' : 'bg-[var(--surface)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-[14px] h-[14px] rounded-[3px] border inline-flex items-center justify-center shrink-0 ${
                          checked
                            ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--surface)]'
                            : 'border-[var(--field-border)] bg-[var(--surface)]'
                        }`}
                        aria-hidden="true"
                      >
                        {checked && <Check className="w-2.5 h-2.5" strokeWidth={3.2} />}
                      </span>
                      <span
                        className={`truncate uppercase tracking-[0.015em] ${
                          checked ? 'font-bold text-[var(--ink)]' : 'font-medium text-[var(--muted)]'
                        }`}
                      >
                        {lang === 'en' ? panel.labelEn : panel.labelEs}
                      </span>
                    </div>
                    {chosen && (
                      <span className="font-data text-[12px] font-semibold text-[var(--ink)] whitespace-nowrap shrink-0">
                        {chosen.acciones.map((a) => actionShort(a, lang)).join(' · ')}
                        {half && (
                          <span className="ml-1 font-normal text-[var(--muted)]">
                            ({formatPanelCount(0.5, lang)})
                          </span>
                        )}
                        {uncountedPolish && (
                          <span className="ml-1 font-normal text-[var(--muted)]">
                            ({lang === 'en' ? 'n/c' : 'no cont.'})
                          </span>
                        )}
                      </span>
                    )}
                  </li>
                );
              })}

              {/* Piezas o trabajos personalizados añadidos por escrito */}
              {extraParts.map((pz) => {
                const half = isMirrorPanel(pz) || isBlendOnly(pz);
                const uncountedPolish = pz.acciones.includes('pulir') && !isPolishCounted(pz);
                return (
                  <li
                    key={pz.id}
                    className="px-4 py-[5px] last:pb-2.5 flex items-center justify-between gap-2 text-[12px] leading-tight bg-[var(--surface-subtle)]/55"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-[14px] h-[14px] rounded-[3px] border border-[var(--ink)] bg-[var(--ink)] text-[var(--surface)] inline-flex items-center justify-center shrink-0"
                        aria-hidden="true"
                      >
                        <Check className="w-2.5 h-2.5" strokeWidth={3.2} />
                      </span>
                      <span className="truncate uppercase tracking-[0.015em] font-bold text-[var(--ink)]">
                        {pz.nombre}
                      </span>
                    </div>
                    <span className="font-data text-[12px] font-semibold text-[var(--ink)] whitespace-nowrap shrink-0">
                      {pz.acciones.map((a) => actionShort(a, lang)).join(' · ')}
                      {half && (
                        <span className="ml-1 font-normal text-[var(--muted)]">
                          ({formatPanelCount(0.5, lang)})
                        </span>
                      )}
                      {uncountedPolish && (
                        <span className="ml-1 font-normal text-[var(--muted)]">
                          ({lang === 'en' ? 'n/c' : 'no cont.'})
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>

            {/* Derecha: esquema vertical del coche integrado en el mismo contenedor */}
            <div className="min-w-0 flex items-center justify-center p-5 bg-[var(--surface)]">
              <CarDiagram
                selectedIds={hoja.piezas.map((p) => p.id)}
                readOnly
                sinBorde
                anchoMax={fijo ? 'max-w-[288px]' : 'max-w-[264px]'}
                papel={fijo}
                lang={lang}
              />
            </div>
          </div>
        </div>
      )}

      {/* 3. TOTAL DE PIEZAS */}
      <div className="px-4 py-3 rounded-[12px] border border-[var(--line)] bg-[var(--surface-subtle)]/55 flex flex-wrap items-center justify-between gap-2 text-[13px]">
        <div className="flex flex-wrap items-baseline gap-2 font-semibold text-[var(--ink)]">
          <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[var(--muted)]">
            {lang === 'en' ? 'Total parts:' : 'Total piezas:'}
          </span>
          <span className="font-data text-[15px] font-bold">
            {formatPanelCount(totalPiezas, lang)} {panelUnitLabel(totalPiezas, lang)}
          </span>
          {totalPulidos > 0 && (
            <span className="font-data text-[13px] font-semibold text-[var(--ink-secondary)]">
              + {totalPulidos} {polishUnitLabel(totalPulidos, lang)}{' '}
              <span className="font-sans font-normal text-[12px] text-[var(--muted)]">
                ({lang === 'en' ? 'separate' : 'aparte'})
              </span>
            </span>
          )}
        </div>
        {hasHalfPanel && (
          <span className="text-[12px] font-medium text-[var(--muted)]">
            {lang === 'en'
              ? 'Mirrors & blend = 0.5 panel'
              : 'Retrovisores y difuminado = 0,5 pieza'}
          </span>
        )}
      </div>

      {/* 4. NOTAS / INDICACIONES AL FINAL DE TODO */}
      <div className="rounded-[12px] border border-[var(--line)] p-4 min-h-[88px] space-y-2">
        <div className="text-[12px] font-bold tracking-[0.06em] uppercase text-[var(--muted)]">
          {lang === 'en' ? 'Notes' : 'Notas / Indicaciones'}
        </div>
        {hoja.notas ? (
          <p className="text-[13px] leading-relaxed text-[var(--ink)] whitespace-pre-wrap">
            {hoja.notas}
          </p>
        ) : partNotes.length === 0 ? (
          <p className="text-[12px] text-[var(--faint)]">
            {lang === 'en' ? 'No additional notes.' : 'Sin indicaciones adicionales.'}
          </p>
        ) : null}
        {partNotes.length > 0 && (
          <ul className="space-y-1 pt-1 border-t border-[var(--line-soft)] text-[12px] text-[var(--ink-secondary)]">
            {partNotes.map((pz) => (
              <li key={pz.id}>
                <span className="font-semibold text-[var(--ink)]">{pz.nombre}:</span> {pz.nota}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

// ---------- Página A4 (blanca siempre, también con el tema oscuro) ----------
const PaginaA4 = forwardRef<HTMLDivElement, { hoja: HojaTrabajo; lang: Lang }>(
  ({ hoja, lang }, ref) => (
    <div
      ref={ref}
      className="hoja-a4"
      style={{ width: A4_ANCHO, minHeight: A4_ALTO, padding: '38px 45px' }}
    >
      <HojaContenido hoja={hoja} lang={lang} fijo />
    </div>
  )
);
PaginaA4.displayName = 'PaginaA4';

// ---------- Ventana de la hoja ----------
export const HojaTrabajoModal: React.FC<{
  hoja: HojaTrabajo;
  lang: Lang;
  onClose: () => void;
}> = ({ hoja, lang, onClose }) => {
  const titleId = useId();
  const [vista, setVistaState] = useState<Vista>(leerVista);
  const [generando, setGenerando] = useState(false);
  const [errorPdf, setErrorPdf] = useState<string | null>(null);
  const fuenteRef = useRef<HTMLDivElement>(null); // página A4 de la que salen impresión y PDF
  const zonaRef = useRef<HTMLDivElement>(null);
  const paginaVisibleRef = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);
  const [altoPagina, setAltoPagina] = useState(A4_ALTO);

  const setVista = (v: Vista) => {
    setVistaState(v);
    try {
      localStorage.setItem(CLAVE_VISTA, v);
    } catch {
      /* sin almacenamiento: no se recuerda */
    }
  };

  // Vista documento: la página se reduce para caber en la ventana (sin deformarse)
  useLayoutEffect(() => {
    if (vista !== 'documento') return;
    const zona = zonaRef.current;
    const pagina = paginaVisibleRef.current;
    if (!zona || !pagina || typeof ResizeObserver === 'undefined') return;
    const medir = () => {
      const disponible = zona.clientWidth - 32;
      setEscala(Math.min(1, disponible / A4_ANCHO));
      setAltoPagina(pagina.offsetHeight);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(zona);
    ro.observe(pagina);
    return () => ro.disconnect();
  }, [vista]);

  // Escape cierra (solo se está viendo, no se pierde nada)
  useEffect(() => {
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', alPulsar);
    return () => window.removeEventListener('keydown', alPulsar);
  }, [onClose]);

  const nombreArchivo = () => {
    const matricula = formatoMatricula(hoja.matricula).replace(/\s+/g, '');
    const fecha = (hoja.fechaRecepcion || '').slice(0, 10) || todayMadridIso();
    return `${lang === 'en' ? 'work-order' : 'hoja-trabajo'}-${matricula}-${fecha}.pdf`;
  };

  const descargarPdf = async () => {
    const nodo = fuenteRef.current;
    if (!nodo || generando) return;
    setGenerando(true);
    setErrorPdf(null);
    try {
      // Se cargan solo al pulsar el botón, para no hacer más pesada la app
      const [{ toCanvas }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')]);
      await document.fonts.ready;
      const fontEmbedCSS = await cssFuentes();
      const lienzo = await toCanvas(nodo, {
        pixelRatio: 3,
        backgroundColor: '#ffffff',
        ...(fontEmbedCSS ? { fontEmbedCSS } : {}),
      });
      const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true });
      const anchoMm = 210;
      const altoPaginaMm = 297;
      const altoImagenMm = (lienzo.height * anchoMm) / lienzo.width;
      const imagen = lienzo.toDataURL('image/jpeg', 0.92);
      pdf.addImage(imagen, 'JPEG', 0, 0, anchoMm, altoImagenMm);
      // Si unas indicaciones muy largas no caben, sigue en otra página
      for (let y = -altoPaginaMm; altoImagenMm + y > 1; y -= altoPaginaMm) {
        pdf.addPage();
        pdf.addImage(imagen, 'JPEG', 0, y, anchoMm, altoImagenMm);
      }
      pdf.save(nombreArchivo());
    } catch (e) {
      console.error('PDF', e);
      setErrorPdf(
        lang === 'en'
          ? 'The PDF could not be created. Try again or use Print → Save as PDF.'
          : 'No se pudo crear el PDF. Inténtalo de nuevo o usa Imprimir → Guardar como PDF.'
      );
    } finally {
      setGenerando(false);
    }
  };

  const pestana = (activa: boolean) =>
    `px-3 py-1 rounded-full text-[12px] border transition-colors whitespace-nowrap ${
      activa
        ? 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] font-semibold'
        : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
    }`;

  const modalTitle =
    hoja.departamento === 'mecanica'
      ? lang === 'en'
        ? 'Mechanical work order'
        : 'Hoja de trabajo · Mecánica'
      : lang === 'en'
      ? 'Work order sheet'
      : 'Hoja de trabajo';

  return createPortal(
    <div
      className="hoja-modal fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`hoja-papel w-full ${
          vista === 'documento' ? 'max-w-[880px]' : 'max-w-3xl'
        } tarjeta overflow-hidden my-auto animate-fade-in`}
      >
        {/* Barra: vista, PDF, imprimir y cerrar */}
        <div className="px-4 sm:px-6 py-3 border-b border-[var(--line)] flex items-start sm:items-center justify-between gap-2">
          <div className="flex-1 min-w-0 flex flex-wrap items-center gap-2">
            <h3 id={titleId} className="text-[15px] font-semibold text-[var(--ink)] mr-auto truncate">
              {modalTitle} · {formatoMatricula(hoja.matricula)}
            </h3>
            <div
              className="inline-flex items-center p-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]"
              role="tablist"
              aria-label={lang === 'en' ? 'View' : 'Vista'}
            >
              <button type="button" role="tab" aria-selected={vista === 'hoja'} onClick={() => setVista('hoja')} className={pestana(vista === 'hoja')}>
                {lang === 'en' ? 'Sheet' : 'Hoja'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={vista === 'documento'}
                onClick={() => setVista('documento')}
                className={`${pestana(vista === 'documento')} inline-flex items-center gap-1`}
              >
                <FileText className="w-3.5 h-3.5" />
                {lang === 'en' ? 'Document' : 'Documento'}
              </button>
            </div>
            <button
              type="button"
              onClick={descargarPdf}
              disabled={generando}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[13px] font-medium text-[var(--ink)] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {generando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
              <span>
                {generando
                  ? lang === 'en'
                    ? 'Creating…'
                    : 'Creando…'
                  : lang === 'en'
                  ? 'Download PDF'
                  : 'Descargar PDF'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-brand inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[13px] font-semibold transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Print' : 'Imprimir'}</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer shrink-0"
            aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorPdf && (
          <div role="alert" className="px-6 py-2 text-[12px] text-[var(--st-late)] bg-[var(--st-late-bg)] border-b border-[var(--line)]">
            {errorPdf}
          </div>
        )}

        {vista === 'hoja' ? (
          <div className="px-4 sm:px-6 py-5 max-h-[78vh] overflow-y-auto">
            <HojaContenido hoja={hoja} lang={lang} />
          </div>
        ) : (
          // Vista documento: la página A4 tal cual saldrá impresa o en el PDF
          <div ref={zonaRef} className="bg-[var(--surface-subtle)] px-4 py-5 max-h-[78vh] overflow-y-auto">
            <div className="mx-auto" style={{ width: A4_ANCHO * escala, height: altoPagina * escala }}>
              <div
                className="shadow-[0_4px_24px_rgba(19,20,16,0.16)]"
                style={{ width: A4_ANCHO, transform: `scale(${escala})`, transformOrigin: 'top left' }}
              >
                <PaginaA4 ref={paginaVisibleRef} hoja={hoja} lang={lang} />
              </div>
            </div>
            <p className="mt-3 text-center text-[12px] text-[var(--muted)]">
              A4 · {lang === 'en' ? 'as it will be printed and in the PDF' : 'así saldrá impresa y en el PDF'}
            </p>
          </div>
        )}
      </div>

      {/* Página A4 fuera de la vista: de aquí salen la impresión y el PDF */}
      <div className="hoja-a4-fuente" aria-hidden="true">
        <PaginaA4 ref={fuenteRef} hoja={hoja} lang={lang} />
      </div>
    </div>,
    document.body
  );
};
