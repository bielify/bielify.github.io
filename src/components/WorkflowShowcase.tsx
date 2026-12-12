import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Lang } from '../types/bielify';
import { DIB, ZONAS_DIBUJO } from './dibujoCoche';
import { Matricula } from './Matricula';

interface WorkflowShowcaseProps {
  lang: Lang;
  onOpenProPlan: () => void;
}

interface StageDef {
  id: 'inspect' | 'orders' | 'bodywork' | 'analytics';
  num: string;
  tagEs: string;
  tagEn: string;
  titleEs: string;
  titleEn: string;
  descEs: string;
  descEn: string;
  metaEs: string;
  metaEn: string;
  chipLeftEs: string;
  chipLeftEn: string;
  chipRightEs: string;
  chipRightEn: string;
}

const STAGES: StageDef[] = [
  {
    id: 'inspect',
    num: '01',
    tagEs: 'INSPECCIÓN',
    tagEn: 'INSPECT',
    titleEs: 'Deja de copiar piezas a mano desde el PDF del perito.',
    titleEn: 'Stop typing parts by hand from insurance appraisal PDFs.',
    descEs:
      'Registra vehículos manualmente o importa valoraciones de Audatex, GT Motive o SilverDAT. Matrícula, siniestro, referencias OEM y precios orientativos quedan listos para cotizar en segundos.',
    descEn:
      'Log vehicles manually or drop Audatex, GT Motive, or SilverDAT appraisal PDFs. License plate, claim ID, OEM references, and adjuster pricing become an instant checklist.',
    metaEs: 'Audatex · GT Motive · SilverDAT · Referencias OEM',
    metaEn: 'Audatex · GT Motive · SilverDAT · OEM References',
    chipLeftEs: 'Audatex PDF',
    chipLeftEn: 'Audatex PDF',
    chipRightEs: '14 PIEZAS',
    chipRightEn: '14 PARTS',
  },
  {
    id: 'orders',
    num: '02',
    tagEs: 'PEDIDOS',
    tagEn: 'ORDERS',
    titleEs: 'Compara tres recambistas en limpio y pide al instante.',
    titleEn: 'Compare net supplier quotes side by side and order in one click.',
    descEs:
      'Cada pieza enfrenta tarifas reales con descuento efectivo e IVA 21 %. Bielify marca el mejor precio neto, controla los retrasos de entrega y agrupa todo bajo la matrícula.',
    descEn:
      'Every part lines up supplier rates with effective discount and 21% VAT. Bielify surfaces the lowest net cost, flags late deliveries automatically, and groups everything by plate.',
    metaEs: 'PVP, % descuento e IVA 21 % · Control de retrasos',
    metaEn: 'List price, % discount & 21% VAT · Delay alerts',
    chipLeftEs: '3 proveedores',
    chipLeftEn: '3 suppliers',
    chipRightEs: 'EN CAMINO',
    chipRightEn: 'IN TRANSIT',
  },
  {
    id: 'bodywork',
    num: '03',
    tagEs: 'CHAPA',
    tagEn: 'BODYWORK',
    titleEs: 'Asigna paneles sobre el plano real y llévalo a cabina.',
    titleEn: 'Assign panels on a live schematic and print A4 bay sheets.',
    descEs:
      'Selecciona cada zona de carrocería sobre el esquema interactivo de 18 paneles, define operarios e indicaciones de pintura y genera hojas A4 imprimibles conectadas a la agenda diaria.',
    descEn:
      'Mark damaged zones across an 18-panel vehicle schematic, assign technicians and paint notes, and print crisp A4 work orders synced with your 08:00–20:00 workshop calendar.',
    metaEs: 'Esquema de 18 zonas · Hoja PDF A4 · Agenda 08:00–20:00',
    metaEn: '18-zone schematic · Printable A4 PDF · 08:00–20:00 bay schedule',
    chipLeftEs: 'Hoja A4',
    chipLeftEn: 'A4 Sheet',
    chipRightEs: '18 ZONAS · 09:30',
    chipRightEn: '18 ZONES · 09:30',
  },
  {
    id: 'analytics',
    num: '04',
    tagEs: 'ANÁLISIS',
    tagEn: 'ANALYTICS',
    titleEs: 'Mide descuentos reales, gasto por pieza y carga de equipo.',
    titleEn: 'Track verified supplier savings, unit spend, and bay output.',
    descEs:
      'Cruza precios orientativos de perito frente a tu coste neto final por proveedor, controla la recurrencia de cada recambio y exporta el cierre completo del periodo en CSV.',
    descEn:
      'Compare insurer guide totals against actual net supplier spend, monitor recurring part unit costs, and export clean CSV summaries per period or technician.',
    metaEs: 'Exclusivo Taller Pro · Margen por proveedor · CSV',
    metaEn: 'Pro Suite · Effective discount per supplier · CSV export',
    chipLeftEs: 'Taller Pro',
    chipLeftEn: 'Taller Pro',
    chipRightEs: 'EXPORTAR CSV',
    chipRightEn: 'EXPORT CSV',
  },
];

const ACCENT_PANELS = new Set(['puerta-del-der', 'aleta-del-der']);

function inTopViewBox(pts: { x: number; y: number }[]): boolean {
  return (
    pts.length > 1 &&
    pts.every((p) => p.x >= 195 && p.x <= 810 && p.y >= 220 && p.y <= 480)
  );
}

function toSvgPath(pts: { x: number; y: number }[], closed: boolean): string {
  return (
    'M' +
    pts.map((p) => `${Math.round(p.x * 10) / 10} ${Math.round(p.y * 10) / 10}`).join('L') +
    (closed ? 'Z' : '')
  );
}

const StageBodyworkVisual: React.FC<{ lang: Lang }> = ({ lang }) => {
  const { panels, glassLines, badgePos } = useMemo(() => {
    const outPanels: { key: string; id: string; d: string; accent: boolean }[] = [];
    for (const id of ZONAS_DIBUJO) {
      const z = DIB.zonas[id];
      const accent = ACCENT_PANELS.has(id);
      z.formas.forEach((f, idx) => {
        if (inTopViewBox(f)) {
          outPanels.push({ key: `${id}-${idx}`, id, d: toSvgPath(f, true), accent });
        }
      });
    }
    const outGlass: { key: string; d: string }[] = [];
    DIB.deco.forEach((d, idx) => {
      if ('pts' in d && inTopViewBox(d.pts)) {
        outGlass.push({ key: `g-${idx}`, d: toSvgPath(d.pts, d.cerrado) });
      }
    });
    return {
      panels: outPanels,
      glassLines: outGlass,
      badgePos: [
        { n: '1', x: 320, y: 256 },
        { n: '2', x: 470, y: 258 },
      ],
    };
  }, []);

  return (
    <div className="w-full max-w-[430px] rounded-[10px] bg-white/95 backdrop-blur-md border border-[#d0d5dd] p-4 sm:p-5 shadow-[0_18px_40px_rgba(13,15,18,0.08)]">
      <div className="flex items-center justify-between text-[10.5px] font-semibold tracking-[0.1em] uppercase text-[#69707b] pb-3 mb-3 border-b border-[#eff1f4]">
        <span>{lang === 'en' ? 'Bay sheet · A4' : 'Hoja de cabina · A4'}</span>
        <span className="tabular text-[#1d4ed8]">
          {lang === 'en' ? '2 panels marked' : '2 zonas marcadas'}
        </span>
      </div>
      <svg viewBox="194 218 616 264" className="w-full h-auto block" aria-hidden="true">
        {panels.map((p) => (
          <path
            key={p.key}
            d={p.d}
            fill={p.accent ? 'rgba(29, 78, 216, 0.14)' : '#ffffff'}
            stroke={p.accent ? '#1d4ed8' : '#0d0f12'}
            strokeWidth={p.accent ? '1.55' : '1.0'}
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {glassLines.map((g) => (
          <path
            key={g.key}
            d={g.d}
            fill="#f3f4f6"
            stroke="#98a0ab"
            strokeWidth="0.9"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
        {badgePos.map((b) => (
          <g key={b.n}>
            <circle
              cx={b.x}
              cy={b.y}
              r="14"
              fill="#1d4ed8"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <text
              x={b.x}
              y={b.y + 4.5}
              textAnchor="middle"
              fill="#ffffff"
              fontSize="12"
              fontWeight="700"
              fontFamily="Barlow, sans-serif"
            >
              {b.n}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
};

export const WorkflowShowcase: React.FC<WorkflowShowcaseProps> = ({
  lang,
  onOpenProPlan,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [thumbTop, setThumbTop] = useState(0);
  const stepsContainerRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<(HTMLElement | null)[]>([]);
  const pillRowRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Smooth scroll listener (desktop sticky split)
  useEffect(() => {
    let rafId = 0;

    const updateFromScroll = () => {
      rafId = 0;
      const targetY = window.innerHeight * 0.42;
      let bestIdx = 0;
      let bestDist = Infinity;

      stepRefs.current.forEach((el, idx) => {
        if (!el) return;
        const rect = el.getBoundingClientRect();
        if (rect.height === 0) return;
        const center = rect.top + rect.height * 0.48;
        const dist = Math.abs(center - targetY);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });

      setActiveIdx(bestIdx);
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateFromScroll);
    };

    updateFromScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Keep sliding track indicator locked accurately to active step's pill row
  useLayoutEffect(() => {
    const container = stepsContainerRef.current;
    const pillRow = pillRowRefs.current[activeIdx];
    if (!container || !pillRow) return;
    const measure = () => {
      const top =
        pillRow.getBoundingClientRect().top -
        container.getBoundingClientRect().top -
        8;
      setThumbTop(Math.max(0, Math.round(top)));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [activeIdx, lang]);

  const scrollToStep = (idx: number) => {
    setActiveIdx(idx);
    const el = stepRefs.current[idx];
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const targetTop =
      window.scrollY + rect.top - window.innerHeight * 0.34;
    window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
  };

  const renderStageVisuals = (stageId: StageDef['id'], isActive: boolean) => {
    const baseCls = `absolute inset-0 px-4 pt-5 pb-14 sm:px-9 sm:pt-9 sm:pb-16 lg:pb-9 flex flex-col items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
      isActive
        ? 'opacity-100 scale-100 blur-0 pointer-events-auto'
        : 'opacity-0 scale-[0.97] blur-[3px] pointer-events-none'
    }`;

    if (stageId === 'inspect') {
      return (
        <div key="inspect" className={baseCls} aria-hidden={!isActive}>
          <div className="w-full max-w-[430px] flex flex-col items-center gap-3.5">
            {/* Soft depth-of-field background rows */}
            <div className="w-[88%] rounded-full bg-white/55 border border-[#d0d5dd]/60 px-4 py-2 flex items-center justify-between text-[12px] text-[#69707b] opacity-45 blur-[1.6px] scale-[0.96]">
              <span>Ref. 5FA853651 · Rejilla frontal</span>
              <span className="tabular font-medium">142,00 €</span>
            </div>

            {/* Razor-sharp focal scan row */}
            <div className="w-full rounded-full bg-white/95 backdrop-blur-md border border-[#d0d5dd] shadow-[0_16px_36px_rgba(13,15,18,0.09)] px-4 py-2.5 flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <Matricula valor="4821 MKL" tamano="sm" />
                <span className="text-[13px] font-semibold text-[#0d0f12] truncate">
                  {lang === 'en' ? 'Front bumper' : 'Paragolpes delantero'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="hidden sm:inline-flex h-6 items-center px-2 rounded-full border border-[#e4e6ea] text-[10px] font-semibold tracking-[0.04em] text-[#69707b] tabular">
                  5FA807217
                </span>
                <span className="inline-flex h-6 items-center px-2.5 rounded-full bg-[#0d0f12] text-white text-[11px] font-semibold tabular">
                  385,00 €
                </span>
              </div>
            </div>

            <div className="w-[88%] rounded-full bg-white/55 border border-[#d0d5dd]/60 px-4 py-2 flex items-center justify-between text-[12px] text-[#69707b] opacity-45 blur-[1.6px] scale-[0.96]">
              <span>
                {lang === 'en' ? 'Front left fender' : 'Aleta del. izquierda'}
              </span>
              <span className="tabular font-medium">218,50 €</span>
            </div>

            <div className="w-[78%] rounded-full bg-white/40 border border-[#d0d5dd]/45 px-4 py-2 flex items-center justify-between text-[11.5px] text-[#69707b] opacity-25 blur-[2.6px] scale-[0.92]">
              <span>
                {lang === 'en' ? 'Left LED headlamp' : 'Faro LED izquierdo'}
              </span>
              <span className="tabular">640,00 €</span>
            </div>
          </div>
        </div>
      );
    }

    if (stageId === 'orders') {
      return (
        <div key="orders" className={baseCls} aria-hidden={!isActive}>
          <div className="w-full max-w-[440px] flex flex-col items-center gap-3.5">
            <div className="w-[86%] rounded-full bg-white/55 border border-[#d0d5dd]/60 px-4 py-2 flex items-center justify-between text-[12px] text-[#69707b] opacity-45 blur-[1.6px] scale-[0.96]">
              <span>AutoRecambios Sur</span>
              <span className="tabular font-medium">348,00 €</span>
            </div>

            {/* Razor-sharp best net winning quote */}
            <div className="w-full rounded-full bg-white/95 backdrop-blur-md border border-[#1d4ed8]/35 shadow-[0_16px_36px_rgba(13,15,18,0.09)] px-4 py-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-[#1d4ed8] shrink-0" aria-hidden="true" />
                <span className="text-[11px] font-bold tracking-[0.06em] uppercase text-[#0d0f12] truncate">
                  Recambios Levante
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="hidden sm:inline-flex h-6 items-center px-2 rounded-full border border-[#d0d5dd] text-[9.5px] font-semibold tracking-[0.06em] uppercase text-[#3e434b]">
                  {lang === 'en' ? 'Best net' : 'Mejor neto'}
                </span>
                <span className="inline-flex h-6 items-center px-2 rounded-full bg-[#eff4ff] text-[#1e40af] text-[10.5px] font-semibold tabular">
                  -18%
                </span>
                <span className="inline-flex h-6 items-center px-2.5 rounded-full bg-[#0d0f12] text-white text-[11px] font-semibold tabular">
                  292,40 €
                </span>
              </div>
            </div>

            <div className="w-[86%] rounded-full bg-white/55 border border-[#d0d5dd]/60 px-4 py-2 flex items-center justify-between text-[12px] text-[#69707b] opacity-45 blur-[1.6px] scale-[0.96]">
              <span>EuroPiezas Central</span>
              <span className="tabular font-medium">329,00 €</span>
            </div>
          </div>
        </div>
      );
    }

    if (stageId === 'bodywork') {
      return (
        <div key="bodywork" className={baseCls} aria-hidden={!isActive}>
          <StageBodyworkVisual lang={lang} />
        </div>
      );
    }

    return (
      <div key="analytics" className={baseCls} aria-hidden={!isActive}>
        <div className="w-full max-w-[410px] rounded-[10px] bg-white/95 backdrop-blur-md border border-[#d0d5dd] p-5 sm:p-6 shadow-[0_18px_40px_rgba(13,15,18,0.08)] space-y-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#69707b]">
              {lang === 'en' ? 'Verified savings' : 'Ahorro verificado'}
            </span>
            <span className="inline-flex h-6 items-center px-2.5 rounded-full bg-[#eff4ff] text-[#1e40af] text-[11px] font-semibold tabular">
              +20,0%
            </span>
          </div>

          <div>
            <div className="text-[32px] sm:text-[36px] font-semibold tracking-[-0.03em] text-[#0d0f12] tabular leading-none">
              +763,28 €
            </div>
            <div className="mt-1.5 text-[12px] text-[#69707b]">
              {lang === 'en'
                ? 'Net discount across 42 delivered parts'
                : 'Descuento neto en 42 piezas entregadas'}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#eff1f4]">
            {[
              {
                label: lang === 'en' ? 'Supplier list price' : 'PVP tarifas',
                val: '3.816,40 €',
                pct: '100%',
                barCls: 'bg-[#d0d5dd]',
              },
              {
                label: lang === 'en' ? 'Actual net spend' : 'Coste neto real',
                val: '3.053,12 €',
                pct: '80%',
                barCls: 'bg-[#0d0f12]',
              },
              {
                label: lang === 'en' ? 'Margin retained' : 'Margen retenido',
                val: '763,28 €',
                pct: '28%',
                barCls: 'bg-[#1d4ed8]',
              },
            ].map((row) => (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="text-[#3e434b] font-medium">{row.label}</span>
                  <span className="font-semibold text-[#0d0f12] tabular">{row.val}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#f3f4f6] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${row.barCls}`}
                    style={{ width: row.pct }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const currentStage = STAGES[activeIdx] || STAGES[0];

  return (
    <section
      id="products"
      className="border-t border-[var(--line)] bg-[var(--bg)] py-16 sm:py-24 scroll-mt-16"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Editorial Header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pb-10 border-b border-[var(--line)]">
          <div className="lg:col-span-7 space-y-3">
            <span className="inline-flex items-center h-6 px-2.5 rounded-full border border-[var(--line)] bg-[var(--surface)] text-[11px] font-semibold tracking-[0.08em] uppercase text-[var(--muted)]">
              {lang === 'en' ? 'System' : 'Sistema'}
            </span>
            <h2 className="text-[28px] sm:text-[36px] font-semibold tracking-[-0.03em] text-[var(--ink)] leading-[1.12] balance">
              {lang === 'en'
                ? 'Four stages. One flow around every license plate.'
                : 'Cuatro etapas. Un solo flujo alrededor de cada matrícula.'}
            </h2>
          </div>
          <p className="lg:col-span-5 text-[14.5px] text-[var(--muted)] leading-relaxed">
            {lang === 'en'
              ? 'Every appraisal, supplier quote, bodywork bay sheet, and margin stays connected effortlessly from counter to lift.'
              : 'Cada peritación, presupuesto de proveedor, hoja de chapa y margen queda conectado sin fricción entre el mostrador y el elevador.'}
          </p>
        </div>

        {/* Desktop Sticky Split */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-12 xl:gap-16 items-start mt-14">
          {/* Left Column: Pinned Visual Viewport */}
          <div className="lg:col-span-6 sticky top-24">
            <div
              className="h-[460px] xl:h-[500px] rounded-[12px] border border-[var(--line)] relative overflow-hidden"
              style={{
                background:
                  'linear-gradient(145deg, #f3f5f8 0%, #eaeef4 54%, #e2e7ef 100%)',
              }}
            >
              {/* Top stage header strip */}
              <div className="relative z-20 flex items-center justify-between px-6 pt-5 text-[11px] font-semibold tracking-[0.1em] uppercase text-[var(--muted)] tabular">
                <span>
                  {currentStage.num} ·{' '}
                  {lang === 'en' ? currentStage.tagEn : currentStage.tagEs}
                </span>
                <span>{currentStage.num} / 04</span>
              </div>

              {/* Smoothly Crossfading 4 Scenes */}
              {STAGES.map((stage, idx) => renderStageVisuals(stage.id, activeIdx === idx))}

              {/* Bottom-left frosted context pill */}
              <div className="pointer-events-none absolute left-5 bottom-5 z-20 inline-flex items-center gap-3 rounded-full bg-white/88 backdrop-blur-md border border-[#d0d5dd] px-4 py-2 shadow-[0_6px_18px_rgba(13,15,18,0.06)]">
                <span className="text-[12.5px] font-semibold text-[#0d0f12]">
                  {lang === 'en' ? currentStage.chipLeftEn : currentStage.chipLeftEs}
                </span>
                <span className="h-3 w-[1px] bg-[#d0d5dd]" aria-hidden="true" />
                <span className="text-[10.5px] font-semibold tracking-[0.08em] uppercase text-[#69707b] tabular">
                  {lang === 'en' ? currentStage.chipRightEn : currentStage.chipRightEs}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Stepped Chapters + Continuous Sliding Track */}
          <div ref={stepsContainerRef} className="lg:col-span-6 relative pl-8">
            <div
              aria-hidden="true"
              className="absolute left-0 top-10 bottom-10 w-[1px] bg-[#e2e5ea]"
            />
            <div
              aria-hidden="true"
              className="absolute left-[-1px] top-0 w-[3px] h-11 rounded-full bg-[#0d0f12] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `translateY(${thumbTop}px)` }}
            />

            {STAGES.map((stage, idx) => {
              const isActive = activeIdx === idx;
              return (
                <article
                  key={stage.id}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  onClick={() => scrollToStep(idx)}
                  className={`min-h-[290px] xl:min-h-[310px] py-10 flex flex-col justify-center cursor-pointer transition-opacity duration-300 ${
                    isActive ? 'opacity-100' : 'opacity-35 hover:opacity-75'
                  }`}
                >
                  <div
                    ref={(el) => {
                      pillRowRefs.current[idx] = el;
                    }}
                    className="inline-flex items-center gap-1.5 mb-5"
                  >
                    <span
                      className={`inline-flex items-center h-7 px-3 rounded-full border text-[11px] font-semibold tracking-[0.06em] tabular transition-colors ${
                        isActive
                          ? 'border-[#0d0f12] bg-white text-[#0d0f12]'
                          : 'border-[#d0d5dd] text-[#69707b]'
                      }`}
                    >
                      {stage.num}
                    </span>
                    <span
                      className={`inline-flex items-center h-7 px-3.5 rounded-full border text-[11px] font-semibold tracking-[0.08em] uppercase transition-colors ${
                        isActive
                          ? 'border-[#0d0f12] bg-white text-[#0d0f12]'
                          : 'border-[#d0d5dd] text-[#69707b]'
                      }`}
                    >
                      {lang === 'en' ? stage.tagEn : stage.tagEs}
                    </span>
                  </div>

                  <h3 className="text-[24px] xl:text-[28px] font-medium tracking-[-0.025em] leading-[1.2] text-[#0d0f12] max-w-[480px] balance">
                    {lang === 'en' ? stage.titleEn : stage.titleEs}
                  </h3>

                  <p className="mt-3.5 text-[14.5px] text-[var(--muted)] leading-relaxed max-w-[440px]">
                    {lang === 'en' ? stage.descEn : stage.descEs}
                  </p>

                  <div className="mt-5 pt-4 border-t border-[var(--line-soft)] flex flex-wrap items-center justify-between gap-3 max-w-[440px]">
                    <span className="text-[12px] font-medium text-[var(--muted)]">
                      {lang === 'en' ? stage.metaEn : stage.metaEs}
                    </span>
                    {stage.id === 'analytics' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenProPlan();
                        }}
                        className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#0d0f12] hover:text-[#1d4ed8] transition-colors cursor-pointer"
                      >
                        <span>
                          {lang === 'en' ? 'See Pro plan' : 'Ver Taller Pro'}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Mobile & Tablet Compact Step Switcher */}
        <div className="lg:hidden mt-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            {STAGES.map((stage, idx) => {
              const isActive = activeIdx === idx;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-[11px] font-semibold tracking-[0.06em] uppercase transition-colors ${
                    isActive
                      ? 'border-[#0d0f12] bg-[#0d0f12] text-white'
                      : 'border-[#d0d5dd] bg-white text-[#69707b]'
                  }`}
                >
                  <span className="tabular">{stage.num}</span>
                  <span>{lang === 'en' ? stage.tagEn : stage.tagEs}</span>
                </button>
              );
            })}
          </div>

          <div
            className="h-[350px] sm:h-[370px] rounded-[12px] border border-[var(--line)] relative overflow-hidden"
            style={{
              background:
                'linear-gradient(145deg, #f3f5f8 0%, #eaeef4 54%, #e2e7ef 100%)',
            }}
          >
            {STAGES.map((stage, idx) => renderStageVisuals(stage.id, activeIdx === idx))}
            <div className="absolute left-3.5 bottom-3.5 inline-flex items-center gap-2.5 rounded-full bg-white/90 backdrop-blur-md border border-[#d0d5dd] px-3 py-1.5 shadow-xs">
              <span className="text-[11.5px] font-semibold text-[#0d0f12]">
                {lang === 'en' ? currentStage.chipLeftEn : currentStage.chipLeftEs}
              </span>
              <span className="h-3 w-[1px] bg-[#d0d5dd]" aria-hidden="true" />
              <span className="text-[10px] font-semibold tracking-[0.08em] uppercase text-[#69707b] tabular">
                {lang === 'en' ? currentStage.chipRightEn : currentStage.chipRightEs}
              </span>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <h3 className="text-[22px] font-semibold tracking-[-0.02em] text-[#0d0f12] leading-snug">
              {lang === 'en' ? currentStage.titleEn : currentStage.titleEs}
            </h3>
            <p className="text-[14px] text-[var(--muted)] leading-relaxed">
              {lang === 'en' ? currentStage.descEn : currentStage.descEs}
            </p>
            <div className="text-[12px] font-medium text-[var(--faint)]">
              {lang === 'en' ? currentStage.metaEn : currentStage.metaEs}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
