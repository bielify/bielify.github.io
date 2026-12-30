import React, { useEffect, useState } from 'react';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { netPrice, withVat } from '../data/seedData';
import { Lang } from '../types/bielify';
import { formatEur, formatPct } from '../utils/format';
import {
  calculatePartComparisonSavings,
  formatCompactSavingsEur,
} from '../utils/savings';
import { CarDiagram } from './CarDiagram';
import { Matricula } from './Matricula';

interface KeyArgumentsSectionProps {
  lang: Lang;
  onEnterApp: () => void;
}

const STEP_DURATION_MS = 4800;

const STEP_QUOTES = [
  {
    supplier: 'Recambios Levante',
    precio: 345,
    descuento: 20,
    lead: '24 h',
    best: true,
  },
  {
    supplier: 'AutoParts Iberia',
    precio: 350,
    descuento: 14,
    lead: '24 h',
    best: false,
  },
  {
    supplier: 'Recambios Oficial VAG',
    precio: 350,
    descuento: 10,
    lead: '48 h',
    best: false,
  },
];

const STEP_SAVINGS_NET = calculatePartComparisonSavings(
  STEP_QUOTES,
  netPrice(STEP_QUOTES[0].precio, STEP_QUOTES[0].descuento)
);

const STEP_PANELS = ['paragolpes-del', 'aleta-del-der', 'puerta-del-der'] as const;

export const KeyArgumentsSection: React.FC<KeyArgumentsSectionProps> = ({
  lang,
  onEnterApp,
}) => {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [diagramCount, setDiagramCount] = useState(1);

  const isRunning = !paused && !hoverPaused;

  // Auto-advance through the 4 steps like an animated walkthrough video
  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setTimeout(() => {
      setStep((prev) => (prev + 1) % 4);
    }, STEP_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [step, isRunning]);

  // Animate car diagram panels lighting up sequentially during Step 1
  useEffect(() => {
    if (step !== 0) {
      setDiagramCount(3);
      return;
    }
    setDiagramCount(1);
    const t1 = window.setTimeout(() => setDiagramCount(2), 950);
    const t2 = window.setTimeout(() => setDiagramCount(3), 1900);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [step]);

  const steps = [
    {
      num: '01',
      titleEs: 'Entrada e inspección',
      titleEn: 'Car arrives & inspection',
      captionEs: 'Anotas matrícula, cliente y marcas los daños sobre el coche.',
      captionEn: 'Log plate, customer, and mark damage directly on the car.',
    },
    {
      num: '02',
      titleEs: 'Piezas a sustituir',
      titleEn: 'Parts to replace',
      captionEs: 'Cada recambio y referencia OEM queda unido a la misma ficha.',
      captionEn: 'Every part and OEM reference stays linked to the same car.',
    },
    {
      num: '03',
      titleEs: 'Precios de proveedores',
      titleEn: 'Supplier prices',
      captionEs: 'Comparas ofertas sin IVA y pides al mejor proveedor en un clic.',
      captionEn: 'Compare quotes excl. VAT and order the best offer in one click.',
    },
    {
      num: '04',
      titleEs: 'Orden y entrega',
      titleEn: 'Work order & delivery',
      captionEs: 'El equipo recibe su hoja y avisas al cliente cuando está listo.',
      captionEn: 'Technicians get a clear sheet and the client gets a pickup notice.',
    },
  ];

  const activeStep = steps[step];
  const bestVat = withVat(netPrice(STEP_QUOTES[0].precio, STEP_QUOTES[0].descuento));

  return (
    <section
      id="about"
      className="border-t border-[var(--line)] bg-[var(--surface)] py-20 sm:py-28 scroll-mt-16"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12 sm:space-y-14">
        {/* Clean Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-xl">
            <h2 className="font-heading text-[30px] sm:text-[40px] font-bold tracking-[-0.025em] leading-[1.06] text-[var(--ink)] balance">
              {lang === 'en'
                ? 'One car in Bielify, start to finish'
                : 'Un coche en Bielify, de principio a fin'}
            </h2>
            <p className="text-[15.5px] text-[var(--ink-secondary)] leading-relaxed">
              {lang === 'en'
                ? activeStep.captionEn
                : activeStep.captionEs}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors cursor-pointer"
              aria-pressed={paused}
            >
              {paused ? (
                <Play className="w-3.5 h-3.5 fill-current" />
              ) : (
                <Pause className="w-3.5 h-3.5 fill-current" />
              )}
              <span>
                {paused
                  ? lang === 'en'
                    ? 'Play'
                    : 'Reproducir'
                  : lang === 'en'
                  ? 'Pause'
                  : 'Pausar'}
              </span>
            </button>
            <button
              type="button"
              onClick={onEnterApp}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[12.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{lang === 'en' ? 'Open live demo' : 'Abrir demo'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Self-Playing Animated Walkthrough Stage */}
        <div
          className="space-y-5"
          onMouseEnter={() => setHoverPaused(true)}
          onMouseLeave={() => setHoverPaused(false)}
        >
          {/* 4 Step Tabs with Animated Progress Bar */}
          <div
            role="tablist"
            aria-label={lang === 'en' ? 'Workflow steps' : 'Pasos del flujo'}
            className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-6 gap-y-2 lg:gap-y-0 lg:border-b lg:border-[var(--line)]"
          >
            {steps.map((item, idx) => {
              const active = idx === step;
              return (
                <button
                  key={item.num}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setStep(idx)}
                  className="relative pb-3 pt-1 text-left transition-colors cursor-pointer group border-b border-[var(--line)] lg:border-b-0"
                >
                  <div className="flex items-baseline gap-2">
                    <span
                      className={`font-data text-[12px] tabular ${
                        active ? 'font-semibold text-[var(--ink)]' : 'text-[var(--faint)]'
                      }`}
                    >
                      {item.num}
                    </span>
                    <span
                      className={`text-[13.5px] sm:text-[14px] leading-snug transition-colors ${
                        active
                          ? 'font-semibold text-[var(--ink)]'
                          : 'font-medium text-[var(--muted)] group-hover:text-[var(--ink)]'
                      }`}
                    >
                      {lang === 'en' ? item.titleEn : item.titleEs}
                    </span>
                  </div>

                  {/* Animated progress underline on the active tab */}
                  {active && (
                    <span
                      key={`bar-${step}`}
                      className={`reel-progress-bar ${
                        !isRunning ? 'reel-progress-paused' : ''
                      } absolute left-0 right-0 -bottom-px h-[2px] bg-[var(--ink)]`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Wide Flat Stage Card */}
          <div className="tarjeta tarjeta-sin-inset overflow-hidden">
              {/* Minimal Vehicle Window Header */}
              <div className="px-4 sm:px-6 py-3.5 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Matricula valor="6612 HVB" tamano="sm" />
                  <div className="min-w-0">
                    <span className="text-[14px] font-semibold text-[var(--ink)]">
                      Cupra Formentor VZ
                    </span>
                    <span className="hidden sm:inline text-[13px] text-[var(--muted)]">
                      {' '}· Alejandro Ruiz · Mutua Madrileña
                    </span>
                  </div>
                </div>
                <span className="font-data text-[12px] font-medium text-[var(--muted)] tabular">
                  {activeStep.num} / 04
                </span>
              </div>

              {/* Fixed-Height Scene Area (prevents layout jump while steps switch) */}
              <div className="p-5 sm:p-8 min-h-[340px] sm:min-h-[350px] flex flex-col justify-center">
                {/* STEP 01: Car Arrives & Visual Inspection */}
                {step === 0 && (
                  <div
                    key="scene-0"
                    className="reel-step-enter grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center"
                  >
                    <div className="lg:col-span-5 space-y-4">
                      <div>
                        <div className="text-[15px] font-semibold text-[var(--ink)]">
                          {lang === 'en' ? 'Intake inspection' : 'Inspección de entrada'}
                        </div>
                        <div className="text-[13px] text-[var(--muted)] mt-0.5">
                          {lang === 'en'
                            ? 'Today · 09:15 · +34 639 815 440'
                            : 'Hoy · 09:15 · +34 639 815 440'}
                        </div>
                      </div>

                      <div className="divide-y divide-[var(--line-soft)] border-t border-b border-[var(--line-soft)]">
                        {[
                          {
                            es: 'Paragolpes delantero',
                            en: 'Front bumper',
                            opEs: 'Sustituir',
                            opEn: 'Replace',
                          },
                          {
                            es: 'Aleta delantera derecha',
                            en: 'Front right fender',
                            opEs: 'Reparar + Pintar',
                            opEn: 'Repair + Paint',
                          },
                          {
                            es: 'Puerta delantera derecha',
                            en: 'Front right door',
                            opEs: 'Difuminar (0,5)',
                            opEn: 'Blend (0.5)',
                          },
                        ].map((row, idx) => {
                          const lit = idx < diagramCount;
                          return (
                            <div
                              key={row.es}
                              className={`py-3 flex items-center justify-between gap-3 text-[13.5px] transition-opacity duration-300 ${
                                lit ? 'opacity-100' : 'opacity-35'
                              }`}
                            >
                              <span className="font-medium text-[var(--ink)]">
                                {lang === 'en' ? row.en : row.es}
                              </span>
                              <span className="text-[12.5px] text-[var(--muted)] whitespace-nowrap">
                                {lang === 'en' ? row.opEn : row.opEs}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="lg:col-span-7 flex flex-col items-center justify-center">
                      <CarDiagram
                        selectedIds={[...STEP_PANELS.slice(0, diagramCount)]}
                        readOnly
                        horizontal
                        sinBorde
                        anchoMax="max-w-[500px]"
                        lang={lang}
                      />
                    </div>
                  </div>
                )}

                {/* STEP 02: Parts to Replace */}
                {step === 1 && (
                  <div key="scene-1" className="reel-step-enter space-y-5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="text-[15px] font-semibold text-[var(--ink)]">
                        {lang === 'en' ? 'Parts to replace' : 'Piezas a sustituir'}
                      </div>
                      <span className="font-data text-[12.5px] text-[var(--muted)] tabular">
                        {lang === 'en' ? '3 parts linked to 6612 HVB' : '3 piezas en 6612 HVB'}
                      </span>
                    </div>

                    <div className="rounded-[var(--radius-panel)] bg-[var(--surface-subtle)] divide-y divide-[var(--line)] overflow-hidden">
                      {[
                        {
                          es: 'Paragolpes delantero',
                          en: 'Front bumper',
                          oem: '5FF807217GRU',
                          quotesEs: '3 presupuestos',
                          quotesEn: '3 quotes',
                          dot: 'bg-[var(--sig-act)]',
                        },
                        {
                          es: 'Faro delantero derecho Full LED',
                          en: 'Front right Full LED headlamp',
                          oem: '5FA941008B',
                          quotesEs: '3 presupuestos',
                          quotesEn: '3 quotes',
                          dot: 'bg-[var(--sig-act)]',
                        },
                        {
                          es: 'Rejilla inferior central',
                          en: 'Lower center grille',
                          oem: '5FF853667A',
                          quotesEs: '2 presupuestos',
                          quotesEn: '2 quotes',
                          dot: 'bg-[var(--sig-act)]',
                        },
                      ].map((part, idx) => (
                        <div
                          key={part.oem}
                          style={{ animationDelay: `${idx * 120}ms` }}
                          className="reel-step-enter px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-[14px] font-semibold text-[var(--ink)]">
                              {lang === 'en' ? part.en : part.es}
                            </div>
                            <div className="font-data text-[12px] text-[var(--muted)] tabular mt-0.5">
                              Ref. {part.oem}
                            </div>
                          </div>
                          <span className="status-led-pill">
                            <span className={`status-led-dot ${part.dot}`} aria-hidden="true" />
                            <span>{lang === 'en' ? part.quotesEn : part.quotesEs}</span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* STEP 03: Supplier Prices Compared (exact in-app InspeccionesView quote row design) */}
                {step === 2 && (
                  <div key="scene-2" className="reel-step-enter space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-[15px] font-semibold text-[var(--ink)]">
                          {lang === 'en'
                            ? 'Front bumper · 3 supplier quotes'
                            : 'Paragolpes delantero · 3 proveedores'}
                        </div>
                        <div className="font-data text-[12px] text-[var(--muted)] mt-0.5">
                          Ref. 5FF807217GRU
                        </div>
                      </div>
                      <span className="status-led-pill font-data font-semibold tabular">
                        <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
                        <span>
                          {lang === 'en'
                            ? `Save ${formatCompactSavingsEur(STEP_SAVINGS_NET, 'en')} excl. VAT`
                            : `Ahorras ${formatCompactSavingsEur(STEP_SAVINGS_NET, 'es')} sin IVA`}
                        </span>
                      </span>
                    </div>

                    <div className="space-y-2">
                      {STEP_QUOTES.map((q, idx) => {
                        const qNet = netPrice(q.precio, q.descuento);
                        const qVat = withVat(qNet);
                        const deltaVat = Math.max(0, qVat - bestVat);
                        return (
                          <div
                            key={q.supplier}
                            style={{ animationDelay: `${idx * 100}ms` }}
                            className={`reel-step-enter w-full px-3.5 py-2.5 rounded-[8px] flex flex-wrap items-center justify-between gap-3 ${
                              q.best
                                ? 'bg-[var(--surface-subtle)] border border-[var(--accent)]'
                                : 'bg-[var(--surface)] border border-[var(--line)]'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-4 h-4 rounded-full border-2 grid place-items-center shrink-0 ${
                                  q.best
                                    ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                                    : 'border-[var(--field-border)] bg-[var(--surface)]'
                                }`}
                                aria-hidden="true"
                              >
                                {q.best && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
                              </span>
                              <div className="min-w-0">
                                <div
                                  className={`text-[13px] leading-snug ${
                                    q.best
                                      ? 'font-semibold text-[var(--ink)]'
                                      : 'font-medium text-[var(--ink-secondary)]'
                                  }`}
                                >
                                  {q.supplier}
                                </div>
                                <div className="font-data text-[12px] text-[var(--muted)] tabular leading-tight mt-0.5">
                                  -{formatPct(q.descuento, lang)} {lang === 'en' ? 'off' : 'dto.'}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              {q.best ? (
                                <span className="status-led-pill">
                                  <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
                                  <span className="font-semibold text-[var(--ink)]">
                                    {lang === 'en' ? 'Best offer' : 'Mejor oferta'}
                                  </span>
                                </span>
                              ) : (
                                <span className="font-data text-[12px] font-medium text-[var(--muted)] tabular">
                                  +{formatEur(deltaVat, lang)}
                                </span>
                              )}
                              <div className="text-right min-w-[96px]">
                                <div
                                  className={`font-data text-[15px] tabular leading-tight ${
                                    q.best
                                      ? 'font-semibold text-[var(--ink)]'
                                      : 'font-medium text-[var(--ink-secondary)]'
                                  }`}
                                >
                                  {formatEur(qVat, lang)}
                                </div>
                                <div className="font-data text-[12px] text-[var(--muted)] tabular mt-0.5">
                                  {formatEur(qNet, lang)} {lang === 'en' ? 'excl. VAT' : 'sin IVA'}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* STEP 04: Work Order & Ready for Delivery */}
                {step === 3 && (
                  <div
                    key="scene-3"
                    className="reel-step-enter grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch"
                  >
                    <div className="rounded-[var(--radius-panel)] bg-[var(--surface-subtle)] p-5 flex flex-col justify-between gap-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14.5px] font-semibold text-[var(--ink)]">
                          {lang === 'en' ? 'Work order completed' : 'Hoja de trabajo terminada'}
                        </span>
                        <span className="status-led-pill">
                          <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
                          <span>{lang === 'en' ? 'Done' : 'Terminada'}</span>
                        </span>
                      </div>

                      <div className="divide-y divide-[var(--line)] text-[13.5px]">
                        <div className="py-2.5 flex items-center justify-between gap-3">
                          <div>
                            <div className="font-medium text-[var(--ink)]">Carlos</div>
                            <div className="text-[12px] text-[var(--muted)]">
                              {lang === 'en' ? 'Body repair' : 'Chapista'}
                            </div>
                          </div>
                          <span className="font-data font-semibold text-[var(--ink)] tabular">
                            {lang === 'en' ? '1.0 panel' : '1,0 pieza'}
                          </span>
                        </div>
                        <div className="py-2.5 flex items-center justify-between gap-3">
                          <div>
                            <div className="font-medium text-[var(--ink)]">Miguel Ángel</div>
                            <div className="text-[12px] text-[var(--muted)]">
                              {lang === 'en' ? 'Prep · Paint' : 'Preparador · Pintor'}
                            </div>
                          </div>
                          <span className="font-data font-semibold text-[var(--ink)] tabular">
                            {lang === 'en' ? '2.5 panels' : '2,5 piezas'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-[var(--radius-panel)] bg-[var(--surface-subtle)] p-5 flex flex-col justify-between gap-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[14.5px] font-semibold text-[var(--ink)]">
                          {lang === 'en' ? 'Pickup notice' : 'Aviso al cliente'}
                        </span>
                        <span className="status-led-pill">
                          <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
                          <span>{lang === 'en' ? 'Ready for delivery' : 'Listo para entregar'}</span>
                        </span>
                      </div>

                      <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed bg-[var(--surface)] border border-[var(--line)] rounded-[var(--radius-control)] p-3.5">
                        {lang === 'en'
                          ? '“Hi Alejandro, your Cupra Formentor VZ (6612 HVB) is finished and ready for pickup.”'
                          : '«Hola Alejandro, tu Cupra Formentor VZ (6612 HVB) ya está terminado y listo para recoger.»'}
                      </p>

                      <div className="text-[12.5px] text-[var(--muted)]">
                        {lang === 'en'
                          ? 'Sent via WhatsApp in 1 click · Monthly worker stats updated automatically.'
                          : 'Enviado por WhatsApp en 1 clic · Estadísticas mensuales del equipo actualizadas.'}
                      </div>
                    </div>
                  </div>
                )}
              </div>
          </div>
        </div>

        {/* Two Quiet Editorial Columns (Zero Cards, Zero Blockquotes, Zero Pill Clutter) */}
        <div className="pt-10 sm:pt-12 border-t border-[var(--line)] grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-16">
          <div className="space-y-2">
            <h3 className="font-heading text-[20px] font-semibold tracking-[-0.015em] text-[var(--ink)]">
              {lang === 'en'
                ? 'Works alongside your invoicing'
                : 'Funciona junto a tu facturación'}
            </h3>
            <p className="text-[14.5px] text-[var(--ink-secondary)] leading-relaxed">
              {lang === 'en'
                ? 'Keep your current invoicing software. Bielify handles everything that happens on the shop floor before the invoice — on desktop, tablet, or phone, with nothing to install.'
                : 'No cambies tu programa de facturas. Bielify ordena todo lo que pasa en el taller antes de facturar — en ordenador, tablet o móvil, sin instalar nada.'}
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-heading text-[20px] font-semibold tracking-[-0.015em] text-[var(--ink)]">
              {lang === 'en'
                ? 'Automatic count per technician'
                : 'Recuento automático por técnico'}
            </h3>
            <p className="text-[14.5px] text-[var(--ink-secondary)] leading-relaxed">
              {lang === 'en'
                ? 'Every finished work order totals completed parts by technician and role (including 0.5 blends) without counting sheets by hand at month-end. Export CSV anytime.'
                : 'Cada hoja terminada suma las piezas completadas por trabajador y rol (incluidos difuminados a 0,5) sin contar partes a mano a final de mes. Exporta CSV cuando quieras.'}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
