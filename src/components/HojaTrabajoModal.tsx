import React, { forwardRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, FileText, Loader2, Printer, X } from 'lucide-react';
import {
  actionShort,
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
import { formatZoneLabel } from '../utils/companion';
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

  return (
    <div className="space-y-4">
      <div className="text-[10px] font-semibold tracking-[0.08em] uppercase text-[var(--faint)]">
        Bielify · {lang === 'en' ? 'Work order' : 'Hoja de trabajo'}
      </div>

      {/* Arriba: datos e indicaciones a la izquierda, dibujo a la derecha.
          En la página A4 (fijo) siempre en dos columnas, también si se genera desde el móvil. */}
      <div
        className={`grid gap-4 items-start ${
          fijo ? 'grid-cols-[minmax(0,1fr)_320px]' : 'grid-cols-1 sm:grid-cols-[minmax(0,1fr)_320px]'
        }`}
      >
        <div className="space-y-3 min-w-0">
          <dl className="hoja-ficha grid grid-cols-2 border border-[var(--line)] rounded-lg overflow-hidden">
            <div className="col-span-2">
              <dt>{lang === 'en' ? 'Vehicle' : 'Vehículo'}</dt>
              <dd className="truncate">{hoja.marca || '—'}</dd>
            </div>
            <div>
              <dt>{lang === 'en' ? 'Plate' : 'Matrícula'}</dt>
              <dd className="font-plate text-[16px] font-bold whitespace-nowrap">
                {formatoMatricula(hoja.matricula)}
              </dd>
            </div>
            <div>
              <dt>{lang === 'en' ? 'Received' : 'Recepción'}</dt>
              <dd className="font-data">{fechaHoja(hoja.fechaRecepcion)}</dd>
            </div>
            <div>
              <dt>{lang === 'en' ? 'Delivery' : 'Entrega'}</dt>
              <dd className="font-data">{fechaHoja(hoja.fechaEntrega)}</dd>
            </div>
            {hoja.chapista || hoja.preparador || hoja.pintor || hoja.pulidor ? (
              <>
                {hoja.chapista && (
                  <div>
                    <dt>{lang === 'en' ? 'Body tech' : 'Chapista'}</dt>
                    <dd className="truncate">{hoja.chapista}</dd>
                  </div>
                )}
                {hoja.preparador && (
                  <div>
                    <dt>{lang === 'en' ? 'Prep tech' : 'Preparador'}</dt>
                    <dd className="truncate">{hoja.preparador}</dd>
                  </div>
                )}
                {hoja.pintor && (
                  <div>
                    <dt>{lang === 'en' ? 'Painter' : 'Pintor'}</dt>
                    <dd className="truncate">{hoja.pintor}</dd>
                  </div>
                )}
                {hoja.pulidor && (
                  <div>
                    <dt>{lang === 'en' ? 'Polisher' : 'Pulidor'}</dt>
                    <dd className="truncate">{hoja.pulidor}</dd>
                  </div>
                )}
              </>
            ) : (
              <div>
                <dt>{lang === 'en' ? 'Technician' : 'Técnico'}</dt>
                <dd className="truncate">{hoja.trabajador || '—'}</dd>
              </div>
            )}
            {(hoja.ubicacion || hoja.llave) && (
              <>
                <div>
                  <dt>{lang === 'en' ? 'Location' : 'Ubicación'}</dt>
                  <dd className="truncate">
                    {formatZoneLabel(hoja.ubicacion, lang) || '—'}
                  </dd>
                </div>
                <div>
                  <dt>{lang === 'en' ? 'Key' : 'Llave'}</dt>
                  <dd className="font-data whitespace-nowrap">{hoja.llave || '—'}</dd>
                </div>
              </>
            )}
          </dl>

          {hoja.notas && (
            <div className="text-[13px] leading-snug text-[var(--ink-secondary)]">
              <div className="text-[10px] font-semibold tracking-[0.06em] uppercase text-[var(--muted)] mb-0.5">
                {lang === 'en' ? 'Notes' : 'Indicaciones'}
              </div>
              {hoja.notas}
            </div>
          )}
        </div>

        <CarDiagram
          selectedIds={hoja.piezas.map((p) => p.id)}
          readOnly
          horizontal
          anchoMax="max-w-[320px]"
          papel={fijo}
          lang={lang}
        />
      </div>

      {/* Operaciones por pieza, numeradas como en el dibujo */}
      <div>
        <h4 className="text-[14px] font-semibold text-[var(--ink)] mb-2">
          {lang === 'en' ? 'Operations per part' : 'Operaciones por pieza'}
        </h4>
        <table
          className={`hoja-tabla ${
            hoja.piezas.length >= 16 && (hoja.ubicacion || hoja.llave)
              ? 'hoja-tabla--densa'
              : ''
          } w-full text-left border-collapse border-t border-[var(--line)]`}
        >
          <tbody className="divide-y divide-[var(--line-soft)] text-[13.5px]">
            {hoja.piezas.map((pz, i) => {
              const half = isMirrorPanel(pz) || isBlendOnly(pz);
              const uncountedPolish = pz.acciones.includes('pulir') && !isPolishCounted(pz);
              return (
                <tr key={pz.id}>
                  <td className="py-2.5 pr-3 w-8 font-data font-semibold text-[var(--muted)]">{i + 1}.</td>
                  <td className="py-2.5 pr-3 font-medium text-[var(--ink)]">
                    {pz.nombre}
                    {pz.esPersonalizada && (
                      <span className="ml-1.5 text-[10.5px] font-normal text-[var(--muted)]">
                        ({lang === 'en' ? 'extra' : 'extra'})
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-3 font-data text-[12px] font-semibold text-[var(--accent-ink)] whitespace-nowrap">
                    {pz.acciones.map((a) => actionShort(a, lang)).join(' · ')}
                    {half && (
                      <span className="ml-1.5 font-normal text-[11px] text-[var(--muted)]">
                        ({formatPanelCount(0.5, lang)})
                      </span>
                    )}
                    {uncountedPolish && (
                      <span className="ml-1.5 font-normal text-[11px] text-[var(--muted)]">
                        ({lang === 'en' ? 'not counted' : 'no contado'})
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 pl-4 text-[var(--muted)]">{pz.nota || '—'}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-[var(--ink)] text-[13px]">
              <td colSpan={4} className="pt-2 font-semibold text-[var(--ink)]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Total: <span className="font-data">{formatPanelCount(totalPiezas, lang)}</span>{' '}
                    {panelUnitLabel(totalPiezas, lang)}
                    {totalPulidos > 0 && (
                      <>
                        {' + '}
                        <span className="font-data">{totalPulidos}</span>{' '}
                        {polishUnitLabel(totalPulidos, lang)}{' '}
                        <span className="font-normal text-[11.5px] text-[var(--muted)]">
                          ({lang === 'en' ? 'separate' : 'aparte'})
                        </span>
                      </>
                    )}
                  </span>
                  {hasHalfPanel && (
                    <span className="text-[11px] font-normal text-[var(--muted)]">
                      {lang === 'en'
                        ? 'Mirrors & blend = 0.5 panel'
                        : 'Retrovisores y difuminado = 0,5 pieza'}
                    </span>
                  )}
                </div>
              </td>
            </tr>
          </tfoot>
        </table>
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
    const fecha = (hoja.fechaRecepcion || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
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
    `px-3 py-1 rounded-full text-[12px] transition-colors whitespace-nowrap ${
      activa
        ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
        : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
    }`;

  return createPortal(
    <div className="hoja-modal fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={lang === 'en' ? 'Work order sheet' : 'Hoja de trabajo'}
        className={`hoja-papel w-full ${
          vista === 'documento' ? 'max-w-[880px]' : 'max-w-3xl'
        } tarjeta overflow-hidden my-auto animate-fade-in`}
      >
        {/* Barra: vista, PDF, imprimir y cerrar */}
        <div className="px-4 sm:px-6 py-3 border-b border-[var(--line)] flex flex-wrap items-center gap-2">
          <h3 className="text-[15px] font-semibold text-[var(--ink)] mr-auto">
            {lang === 'en' ? 'Work order sheet' : 'Hoja de trabajo'}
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
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[13px] font-semibold text-[var(--ink)] disabled:opacity-60 transition-colors"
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
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[13px] font-semibold transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Print' : 'Imprimir'}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--ink)]"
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
