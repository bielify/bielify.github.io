import React, { forwardRef, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Loader2, Printer, X } from 'lucide-react';
import { Inspeccion, Lang } from '../types/bielify';
import { calculateInspectionBudget, InspectionBudget } from '../utils/budget';
import { normalizePlate } from '../utils/companion';
import { formatClientWithoutDuplicateInsurer, formatCount, formatEur, formatPct } from '../utils/format';
import { todayMadridIso } from '../utils/madridDate';

// A4 at 96 dpi: 210 × 297 mm
const A4_ANCHO = 794;
const A4_ALTO = 1123;

type BudgetMode = 'cliente' | 'interno';

const formatDocDate = (iso?: string) => {
  const m = (iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso || '—';
};

// Embed Barlow fonts for html-to-image PDF capture (same reliable strategy as HojaTrabajoModal)
let fuentesCache: Promise<string> | null = null;
const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

const cssFuentes = (): Promise<string> => {
  if (fuentesCache) return fuentesCache;
  fuentesCache = (async () => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="stylesheet"][href*="fonts.googleapis"]');
    if (!link) return '';
    const css = await fetch(link.href).then((r) => r.text());
    const blocks = css.split('/*').filter((b) => /^\s*latin\s*\*\//.test(b));
    const parts = await Promise.all(
      blocks.map(async (b) => {
        const face = b.slice(b.indexOf('@font-face'));
        const url = face.match(/url\(([^)]+)\)/)?.[1];
        if (!url) return '';
        const data = await fetch(url).then((r) => r.blob()).then(toDataUrl);
        return face.replace(url, data);
      })
    );
    return parts.join('\n');
  })().catch(() => {
    fuentesCache = null;
    return '';
  });
  return fuentesCache;
};

interface PaginaPresupuestoProps {
  insp: Inspeccion;
  budget: InspectionBudget;
  mode: BudgetMode;
  notes: string;
  workshopName?: string;
  customerPhone?: string;
  issuedDateIso: string;
  lang: Lang;
}

const PaginaPresupuestoA4 = forwardRef<HTMLDivElement, PaginaPresupuestoProps>(
  ({ insp, budget, mode, notes, workshopName, customerPhone, issuedDateIso, lang }, ref) => {
    const isInternal = mode === 'interno';
    const plateText = normalizePlate(insp.matricula);
    const cleanClient = formatClientWithoutDuplicateInsurer(insp.cliente, insp.seguro?.compania);
    const brandTitle = (workshopName || '').trim() || 'BIELIFY';
    const showPoweredBy = brandTitle.toUpperCase() !== 'BIELIFY';
    const hasInsurer = Boolean(insp.seguro?.compania || insp.seguro?.numeroSiniestro);
    const quotedLines = budget.lines.filter((l) => l.hasQuote);
    const pendingLines = budget.lines.filter((l) => !l.hasQuote);

    return (
      <div
        ref={ref}
        className="hoja-a4"
        style={{
          width: A4_ANCHO,
          minHeight: A4_ALTO,
          padding: '38px 45px',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          fontFamily: "'Barlow', system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Document Header */}
        <div className="flex items-start justify-between gap-4 pb-5">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#595959]">
              {isInternal
                ? lang === 'en'
                  ? 'Internal cost breakdown'
                  : 'Desglose interno de recambios'
                : lang === 'en'
                ? 'Estimated parts budget'
                : 'Presupuesto orientativo de piezas'}
            </p>
            <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#111111] mt-0.5 leading-tight">
              {lang === 'en' ? 'Parts Budget' : 'Presupuesto de piezas'}
            </h1>
          </div>
          <div className="text-right shrink-0">
            <div
              className={
                showPoweredBy
                  ? 'text-[17px] font-bold tracking-[0.04em] uppercase text-[#111111]'
                  : 'font-logo text-[20px] font-extrabold uppercase text-[#111111]'
              }
            >
              {brandTitle}
            </div>
            {showPoweredBy && (
              <div className="font-logo text-[12px] text-[#595959] mt-0.5">
                BIELIFY
              </div>
            )}
            <div className="text-[12px] text-[#595959] font-data tabular mt-1">
              {lang === 'en' ? 'Date' : 'Fecha'}: {formatDocDate(issuedDateIso)}
            </div>
          </div>
        </div>

        {/* Vehicle & Client Summary Box */}
        <dl className="hoja-ficha grid grid-cols-3 rounded-[12px] border border-[#ced1db] overflow-hidden mb-5">
          <div>
            <dt>{lang === 'en' ? 'License plate' : 'Matrícula'}</dt>
            <dd className="font-data tracking-[0.04em]">{plateText || '—'}</dd>
          </div>
          <div>
            <dt>{lang === 'en' ? 'Vehicle' : 'Vehículo'}</dt>
            <dd className="truncate">{insp.marca || '—'}</dd>
          </div>
          <div>
            <dt>{lang === 'en' ? 'Customer' : 'Cliente'}</dt>
            <dd className="truncate">{cleanClient || '—'}</dd>
          </div>
          <div>
            <dt>{lang === 'en' ? 'VIN' : 'Bastidor'}</dt>
            <dd className="font-data text-[13px] truncate">{insp.bastidor || '—'}</dd>
          </div>
          <div>
            <dt>{lang === 'en' ? 'Phone' : 'Teléfono'}</dt>
            <dd className="font-data text-[13px] truncate">{customerPhone || '—'}</dd>
          </div>
          <div>
            <dt>{lang === 'en' ? 'Insurer / Claim' : 'Aseguradora / Siniestro'}</dt>
            <dd className="truncate text-[13px]">
              {hasInsurer
                ? [
                    insp.seguro?.compania,
                    insp.seguro?.numeroSiniestro
                      ? `${lang === 'en' ? 'Claim' : 'Sin.'} ${insp.seguro.numeroSiniestro}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : '—'}
            </dd>
          </div>
        </dl>

        {/* Itemized Parts Table */}
        <div className="rounded-[12px] border border-[#ced1db] overflow-hidden mb-5">
          <table className="hoja-tabla w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f4f4f6] border-b border-[#ced1db] text-[12px] font-semibold uppercase tracking-[0.05em] text-[#595959]">
                <th className="py-2.5 pl-4 pr-2 w-8">#</th>
                <th className="py-2.5 px-2">
                  {lang === 'en' ? 'Part & Reference' : 'Pieza y referencia'}
                </th>
                {isInternal && (
                  <>
                    <th className="py-2.5 px-2">{lang === 'en' ? 'Supplier' : 'Proveedor'}</th>
                    <th className="py-2.5 px-2 text-right">{lang === 'en' ? 'List' : 'PVP'}</th>
                    <th className="py-2.5 px-2 text-right">{lang === 'en' ? 'Disc.' : 'Dto.'}</th>
                  </>
                )}
                <th className="py-2.5 px-2 text-right whitespace-nowrap">
                  {lang === 'en' ? 'Excl. VAT' : 'Base sin IVA'}
                </th>
                {!isInternal && (
                  <th className="py-2.5 px-2 text-right whitespace-nowrap">
                    {lang === 'en' ? '21% VAT' : 'IVA 21 %'}
                  </th>
                )}
                <th className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                  {lang === 'en' ? 'Total incl. VAT' : 'Total con IVA'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e2e4ea] text-[#16181d]">
              {quotedLines.map((line, index) => (
                <tr key={line.piezaId}>
                  <td className="pl-4 pr-2 font-data tabular text-[#595959] align-top">
                    {index + 1}
                  </td>
                  <td className="px-2 align-top">
                    <div className="font-semibold text-[#111111]">{line.nombre}</div>
                    {line.referencia && (
                      <div className="text-[12px] font-data text-[#595959] mt-0.5">
                        Ref. {line.referencia}
                      </div>
                    )}
                    {line.nota && (
                      <div className="text-[12px] text-[#595959] mt-0.5">{line.nota}</div>
                    )}
                  </td>
                  {isInternal && (
                    <>
                      <td className="px-2 text-[13px] text-[#3e424c] align-top">
                        {line.chosenQuote?.proveedor || '—'}
                      </td>
                      <td className="px-2 text-right font-data tabular text-[13px] text-[#595959] align-top whitespace-nowrap">
                        {formatEur(line.pvp, lang)}
                      </td>
                      <td className="px-2 text-right font-data tabular text-[13px] text-[#595959] align-top whitespace-nowrap">
                        {line.descuento > 0
                          ? `-${formatPct(line.descuento, lang, { maximumFractionDigits: 1 })}`
                          : '—'}
                      </td>
                    </>
                  )}
                  <td className="px-2 text-right font-data tabular align-top whitespace-nowrap">
                    {formatEur(line.net, lang)}
                  </td>
                  {!isInternal && (
                    <td className="px-2 text-right font-data tabular text-[#595959] align-top whitespace-nowrap">
                      {formatEur(line.vat, lang)}
                    </td>
                  )}
                  <td className="pl-2 pr-4 text-right font-data font-semibold tabular text-[#111111] align-top whitespace-nowrap">
                    {formatEur(line.totalVat, lang)}
                  </td>
                </tr>
              ))}
              {pendingLines.map((line, idx) => (
                <tr key={line.piezaId} className="text-[#595959] bg-[#fafafa]">
                  <td className="pl-4 pr-2 font-data tabular align-top">
                    {quotedLines.length + idx + 1}
                  </td>
                  <td className="px-2 align-top">
                    <div className="font-medium text-[#3e424c]">{line.nombre}</div>
                    {line.referencia && (
                      <div className="text-[12px] font-data text-[#595959] mt-0.5">
                        Ref. {line.referencia}
                      </div>
                    )}
                  </td>
                  <td
                    colSpan={isInternal ? 5 : 3}
                    className="pl-2 pr-4 text-right text-[12px] italic text-[#595959] align-top"
                  >
                    {lang === 'en' ? 'Pending quote (not included in total)' : 'Pendiente de precio (no incluido en el total)'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals Summary Box */}
        <div className="flex items-start justify-between gap-6 mb-6">
          <div className="text-[12px] text-[#595959] space-y-1 max-w-[360px]">
            <div>
              {lang === 'en'
                ? `${formatCount(budget.quotedCount, 'pieza', 'en')} quoted out of ${budget.totalParts}.`
                : `${formatCount(budget.quotedCount, 'pieza', 'es')} con precio de ${budget.totalParts}.`}
            </div>
            {budget.unquotedCount > 0 && (
              <div>
                {lang === 'en'
                  ? `${formatCount(budget.unquotedCount, 'pieza', 'en')} still pending quote and excluded from the totals.`
                  : `${formatCount(budget.unquotedCount, 'pieza', 'es')} pendiente${budget.unquotedCount === 1 ? '' : 's'} de cotizar y excluida${budget.unquotedCount === 1 ? '' : 's'} de los totales.`}
              </div>
            )}
          </div>

          <div className="w-[310px] shrink-0 rounded-[12px] border border-[#ced1db] overflow-hidden">
            <div className="px-4 py-3 space-y-2 text-[13px] bg-white">
              {isInternal && budget.discountTotal > 0 && (
                <div className="space-y-2 pb-2 border-b border-[#e2e4ea]">
                  <div className="flex items-center justify-between text-[#595959]">
                    <span>{lang === 'en' ? 'List subtotal (excl. VAT)' : 'Subtotal PVP (sin IVA)'}</span>
                    <span className="font-data tabular">{formatEur(budget.grossSubtotal, lang)}</span>
                  </div>
                  <div className="flex items-center justify-between text-[#595959]">
                    <span>{lang === 'en' ? 'Supplier discounts' : 'Descuento proveedores'}</span>
                    <span className="font-data tabular">-{formatEur(budget.discountTotal, lang)}</span>
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between text-[#3e424c]">
                <span>{lang === 'en' ? 'Subtotal (excl. VAT)' : 'Base imponible (sin IVA)'}</span>
                <span className="font-data font-medium tabular">{formatEur(budget.netSubtotal, lang)}</span>
              </div>
              <div className="flex items-center justify-between text-[#3e424c]">
                <span>{lang === 'en' ? 'VAT (21%)' : 'IVA (21 %)'}</span>
                <span className="font-data font-medium tabular">{formatEur(budget.vatAmount, lang)}</span>
              </div>
            </div>
            <div className="px-4 py-3 bg-[#f4f4f6] border-t border-[#ced1db] flex items-baseline justify-between gap-2">
              <span className="text-[13px] font-bold uppercase tracking-[0.04em] text-[#111111]">
                {lang === 'en' ? 'Total (incl. VAT)' : 'Total (con IVA)'}
              </span>
              <span className="font-data text-[20px] font-bold tabular text-[#111111]">
                {formatEur(budget.totalWithVat, lang)}
              </span>
            </div>
          </div>
        </div>

        {/* Notes & Validity */}
        {notes.trim() && (
          <div className="rounded-[12px] border border-[#e2e4ea] bg-[#fafafa] px-4 py-3 text-[12px] text-[#3e424c] leading-relaxed whitespace-pre-line">
            <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#595959] mb-1">
              {lang === 'en' ? 'Notes & conditions' : 'Observaciones y condiciones'}
            </div>
            {notes.trim()}
          </div>
        )}

        {/* Footer */}
        <div className="mt-auto pt-6 text-[12px] text-[#666666] flex items-center justify-between border-t border-[#e2e4ea]">
          <span>
            {brandTitle} · {plateText}
          </span>
          <span>
            {lang === 'en'
              ? `Issued on ${formatDocDate(issuedDateIso)}`
              : `Emitido el ${formatDocDate(issuedDateIso)}`}
          </span>
        </div>
      </div>
    );
  }
);

PaginaPresupuestoA4.displayName = 'PaginaPresupuestoA4';

interface PresupuestoModalProps {
  insp: Inspeccion;
  selectedQuotesByPart: Record<string, string>;
  workshopName?: string;
  customerPhone?: string;
  lang: Lang;
  onClose: () => void;
}

export const PresupuestoModal: React.FC<PresupuestoModalProps> = ({
  insp,
  selectedQuotesByPart,
  workshopName,
  customerPhone,
  lang,
  onClose,
}) => {
  const titleId = useId();
  const [mode, setMode] = useState<BudgetMode>('cliente');
  const [notes, setNotes] = useState<string>(() =>
    lang === 'en'
      ? 'Estimated parts budget. Excludes labor and paint. Valid for 15 days from issue date.'
      : 'Presupuesto orientativo de recambios. No incluye mano de obra ni pintura. Validez: 15 días desde la fecha de emisión.'
  );
  const [generando, setGenerando] = useState(false);
  const [errorPdf, setErrorPdf] = useState<string | null>(null);

  const fuenteRef = useRef<HTMLDivElement>(null);
  const zonaRef = useRef<HTMLDivElement>(null);
  const paginaVisibleRef = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);
  const [altoPagina, setAltoPagina] = useState(A4_ALTO);

  const issuedDateIso = useMemo(() => todayMadridIso(), []);
  const budget = useMemo(
    () => calculateInspectionBudget(insp, selectedQuotesByPart),
    [insp, selectedQuotesByPart]
  );

  useLayoutEffect(() => {
    const zona = zonaRef.current;
    const pagina = paginaVisibleRef.current;
    if (!zona || !pagina || typeof ResizeObserver === 'undefined') return;
    const medir = () => {
      const disponible = Math.max(240, zona.clientWidth - 32);
      setEscala(Math.min(1, disponible / A4_ANCHO));
      setAltoPagina(pagina.offsetHeight);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(zona);
    ro.observe(pagina);
    return () => ro.disconnect();
  }, [mode, notes, budget]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const nombreArchivo = () => {
    const plate = normalizePlate(insp.matricula).replace(/\s+/g, '') || 'vehiculo';
    const prefix = lang === 'en' ? 'budget' : 'presupuesto';
    return `${prefix}-${plate}-${issuedDateIso}.pdf`;
  };

  const descargarPdf = async () => {
    const nodo = fuenteRef.current;
    if (!nodo || generando) return;
    setGenerando(true);
    setErrorPdf(null);
    try {
      const [{ toCanvas }, { jsPDF }] = await Promise.all([
        import('html-to-image'),
        import('jspdf'),
      ]);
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
      for (let y = -altoPaginaMm; altoImagenMm + y > 1; y -= altoPaginaMm) {
        pdf.addPage();
        pdf.addImage(imagen, 'JPEG', 0, y, anchoMm, altoImagenMm);
      }
      pdf.save(nombreArchivo());
    } catch (e) {
      console.error('PDF presupuesto', e);
      setErrorPdf(
        lang === 'en'
          ? 'The PDF could not be created. Try again or use Print → Save as PDF.'
          : 'No se pudo crear el PDF. Inténtalo de nuevo o usa Imprimir → Guardar como PDF.'
      );
    } finally {
      setGenerando(false);
    }
  };

  const pillBtn = (active: boolean) =>
    `px-3 py-1 rounded-full text-[12px] border transition-colors whitespace-nowrap cursor-pointer ${
      active
        ? 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] font-semibold'
        : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
    }`;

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
        className="hoja-papel w-full max-w-[880px] tarjeta overflow-hidden my-auto animate-fade-in"
      >
        {/* Top bar */}
        <div className="px-4 sm:px-6 py-3 border-b border-[var(--line)] flex items-start sm:items-center justify-between gap-2">
          <div className="flex-1 min-w-0 flex flex-wrap items-center gap-2">
            <div className="mr-auto min-w-0">
              <h3 id={titleId} className="text-[15px] font-semibold text-[var(--ink)] truncate">
                {lang === 'en' ? 'Parts budget' : 'Presupuesto de piezas'} · {normalizePlate(insp.matricula)}
              </h3>
            </div>

            <div
              className="inline-flex items-center p-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]"
              role="tablist"
              aria-label={lang === 'en' ? 'Budget version' : 'Versión del presupuesto'}
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'cliente'}
                onClick={() => setMode('cliente')}
                className={pillBtn(mode === 'cliente')}
              >
                {lang === 'en' ? 'Customer' : 'Cliente'}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'interno'}
                onClick={() => setMode('interno')}
                className={pillBtn(mode === 'interno')}
              >
                {lang === 'en' ? 'Internal' : 'Interno'}
              </button>
            </div>

            <button
              type="button"
              onClick={descargarPdf}
              disabled={generando}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[13px] font-medium text-[var(--ink)] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {generando ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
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
          <div
            role="alert"
            className="px-6 py-2 text-[12px] text-[var(--st-late)] bg-[var(--st-late-bg)] border-b border-[var(--line)]"
          >
            {errorPdf}
          </div>
        )}

        {/* Quick editable notes strip */}
        <div className="px-4 sm:px-6 py-2.5 bg-[var(--surface-subtle)] border-b border-[var(--line)] flex flex-col sm:flex-row sm:items-center gap-2">
          <label
            htmlFor="presupuesto-notes-input"
            className="text-[12px] font-medium text-[var(--muted)] shrink-0"
          >
            {lang === 'en' ? 'PDF note:' : 'Nota en el PDF:'}
          </label>
          <input
            id="presupuesto-notes-input"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              lang === 'en'
                ? 'Optional validity or terms note…'
                : 'Nota opcional de validez o condiciones…'
            }
            className="flex-1 h-8 px-3 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] placeholder:text-[var(--faint)]"
          />
        </div>

        {/* Scaled A4 Preview */}
        <div ref={zonaRef} className="bg-[var(--surface-subtle)] px-4 py-5 max-h-[72vh] overflow-y-auto">
          <div className="mx-auto" style={{ width: A4_ANCHO * escala, height: altoPagina * escala }}>
            <div
              className="shadow-[0_4px_24px_rgba(19,20,16,0.14)]"
              style={{
                width: A4_ANCHO,
                transform: `scale(${escala})`,
                transformOrigin: 'top left',
              }}
            >
              <PaginaPresupuestoA4
                ref={paginaVisibleRef}
                insp={insp}
                budget={budget}
                mode={mode}
                notes={notes}
                workshopName={workshopName}
                customerPhone={customerPhone}
                issuedDateIso={issuedDateIso}
                lang={lang}
              />
            </div>
          </div>
          <p className="mt-3 text-center text-[12px] text-[var(--muted)]">
            A4 ·{' '}
            {lang === 'en'
              ? 'Customer view hides supplier names & discounts; Internal view shows full cost breakdown.'
              : 'La vista Cliente oculta proveedores y descuentos; la vista Interno muestra el desglose completo.'}
          </p>
        </div>
      </div>

      {/* Offscreen A4 source for crisp PDF & print */}
      <div className="hoja-a4-fuente" aria-hidden="true">
        <PaginaPresupuestoA4
          ref={fuenteRef}
          insp={insp}
          budget={budget}
          mode={mode}
          notes={notes}
          workshopName={workshopName}
          customerPhone={customerPhone}
          issuedDateIso={issuedDateIso}
          lang={lang}
        />
      </div>
    </div>,
    document.body
  );
};
