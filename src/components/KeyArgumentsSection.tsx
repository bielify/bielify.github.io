import React, { useState } from 'react';
import {
  ArrowUpRight,
  BarChart3,
  Camera,
  ClipboardCheck,
  FileText,
  MessageSquare,
  Package,
  Scale,
  Wrench,
} from 'lucide-react';
import { Lang } from '../types/bielify';
import { CarDiagram } from './CarDiagram';
import { LiveAppPreviewFrame } from './LiveAppPreviewFrame';
import { Matricula } from './Matricula';
import {
  RampOrbitalBackdrop,
  RampShowcaseCard,
  useContainerScrollMotion,
} from './RampMotion';

interface KeyArgumentsSectionProps {
  lang: Lang;
  onEnterApp: () => void;
}

const DEMO_BUMPER_QUOTES = [
  {
    supplier: 'Recambios Levante',
    disc: '-20%',
    total: '333,96 €',
    best: true,
  },
  {
    supplier: 'AutoParts Iberia',
    disc: '-14%',
    total: '364,21 €',
    best: false,
  },
  {
    supplier: 'Recambios Oficial VAG',
    disc: '-10%',
    total: '381,15 €',
    best: false,
  },
];

export const KeyArgumentsSection: React.FC<KeyArgumentsSectionProps> = ({
  lang,
  onEnterApp,
}) => {
  const [cycleStep, setCycleStep] = useState(1); // Start on visual car diagram (step 2)
  const [demoPanels, setDemoPanels] = useState<string[]>([
    'paragolpes-del',
    'aleta-del-der',
    'puerta-del-der',
  ]);

  const {
    ref: cyclePreviewRef,
    outerStyle: cyclePreviewStyle,
    innerParallaxStyle: cycleParallax,
  } = useContainerScrollMotion(60);

  const { ref: liveFrameRef, outerStyle: liveFrameStyle } = useContainerScrollMotion(40);

  const toggleDemoPanel = (id: string) => {
    setDemoPanels((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id]
    );
  };

  const carCycleSteps = [
    {
      num: '01',
      icon: Camera,
      titleEn: 'Car arrives',
      titleEs: 'Entrada del coche',
      descEn:
        'Customer drops off the car — create one record with plate, contact details, and intake damage photos.',
      descEs:
        'El cliente deja el coche — crea una ficha con matrícula, contacto y fotos de daños al recibirlo.',
    },
    {
      num: '02',
      icon: ClipboardCheck,
      titleEn: 'Inspection & visual car diagram',
      titleEs: 'Inspección y esquema visual de daños',
      descEn:
        'Mark damage directly on the car diagram: what to paint, where body repair is needed, and which part to replace.',
      descEs:
        'Marca los daños sobre el esquema del coche: qué pintar, dónde reparar chapa y qué pieza sustituir.',
    },
    {
      num: '03',
      icon: Package,
      titleEn: 'Parts to replace',
      titleEs: 'Piezas a sustituir',
      descEn:
        'Add every needed part and OEM reference straight into the same vehicle record — nothing scribbled on paper.',
      descEs:
        'Añade cada recambio y referencia OEM en la misma ficha del coche — nada suelto en papeles.',
    },
    {
      num: '04',
      icon: Scale,
      titleEn: 'Supplier prices',
      titleEs: 'Precios de proveedores',
      descEn:
        'Enter several supplier prices per part — Bielify highlights the best offer and discounts immediately.',
      descEs:
        'Introduce varios precios por pieza — Bielify resalta al instante la mejor oferta y los descuentos.',
    },
    {
      num: '05',
      icon: Wrench,
      titleEn: 'Work order for the technician',
      titleEs: 'Orden de trabajo para el técnico',
      descEn:
        'Generate the clear work order: exact panels to paint, repair, replace, blend (0.5), or polish.',
      descEs:
        'Genera la orden clara para el técnico: qué piezas pintar, reparar, sustituir, difuminar (0,5) o pulir.',
    },
    {
      num: '06',
      icon: MessageSquare,
      titleEn: 'Completion & pickup notice',
      titleEs: 'Trabajo terminado y aviso al cliente',
      descEn:
        'Work is logged automatically against the technician and the customer gets a 1-click WhatsApp or SMS notice.',
      descEs:
        'El trabajo queda registrado al técnico y avisas al cliente por WhatsApp o SMS en un clic.',
    },
    {
      num: '07',
      icon: BarChart3,
      titleEn: 'Monthly technician productivity',
      titleEs: 'Productividad mensual del equipo',
      descEn:
        'See automatically how many parts and jobs each technician completed over the month — without counting sheets by hand.',
      descEs:
        'Consulta al instante cuántas piezas y trabajos completó cada técnico en el mes — sin contar partes a mano.',
    },
  ];

  const compatTiles = [
    { label: 'Audatex', sub: lang === 'en' ? 'PDF import' : 'Importar PDF' },
    { label: 'GT Motive', sub: lang === 'en' ? 'PDF import' : 'Importar PDF' },
    { label: 'SilverDAT', sub: lang === 'en' ? 'PDF import' : 'Importar PDF' },
    { label: 'WhatsApp', sub: lang === 'en' ? '1-click order' : 'Pedido 1 clic' },
    { label: lang === 'en' ? 'A4 Print' : 'Hoja A4', sub: lang === 'en' ? 'Workshop' : 'Taller' },
    { label: 'CSV / Excel', sub: lang === 'en' ? 'Export' : 'Exportar' },
  ];

  return (
    <section
      id="about"
      className="border-t border-[var(--line)] bg-[var(--surface)] py-20 sm:py-28 scroll-mt-16"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-16 sm:space-y-20">
        {/* ============================================================
            THE FULL CAR CYCLE IN ONE PLACE (TWO-TONE HEADER + PASTEL SKY STAGE)
           ============================================================ */}
        <div className="space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-7 space-y-4">
              <div className="text-[12px] font-semibold uppercase tracking-[0.07em] text-[var(--muted)]">
                {lang === 'en' ? 'Full car cycle' : 'Ciclo completo del coche'}
              </div>
              <h2 className="font-heading text-[32px] sm:text-[42px] font-bold tracking-[-0.025em] leading-[1.06] balance">
                <span className="text-[var(--ink)]">
                  {lang === 'en' ? 'The full car cycle' : 'Todo el ciclo del coche'}
                </span>{' '}
                <span className="text-[var(--muted)] font-semibold">
                  {lang === 'en' ? 'in one place.' : 'en una sola ficha.'}
                </span>
              </h2>
              <p className="text-[16px] sm:text-[17.5px] font-medium text-[var(--ink-secondary)] leading-snug">
                {lang === 'en'
                  ? '“You always know what is happening with every car in the bay.”'
                  : '«Siempre sabes qué está pasando con cada coche en el taller.»'}
              </p>
            </div>
            <p className="lg:col-span-5 text-[14.5px] text-[var(--muted)] leading-relaxed">
              {lang === 'en'
                ? 'Intake inspection, visual car damage diagram, parts to replace, supplier prices, technician work order, completion, and monthly analytics — all in one car record.'
                : 'Recepción, esquema visual de daños del coche, piezas a sustituir, precios de proveedores, orden para el técnico, trabajo terminado y analítica mensual — todo en la misma ficha.'}
            </p>
          </div>

          {/* Interactive 7-Step Full Car Cycle */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left: 7 Clickable Steps */}
            <div className="lg:col-span-5 space-y-1.5">
              {carCycleSteps.map((step, idx) => {
                const Icon = step.icon;
                const active = cycleStep === idx;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => setCycleStep(idx)}
                    className={`w-full text-left px-4 py-3 rounded-[14px] transition-all duration-200 cursor-pointer flex items-start gap-3 ${
                      active
                        ? 'bg-[var(--pastel-stone)] shadow-[0_1px_2px_rgba(21,24,36,0.04)]'
                        : 'hover:bg-[var(--pastel-stone)]/60'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-7 h-7 rounded-[8px] grid place-items-center shrink-0 transition-colors ${
                        active
                          ? 'bg-[var(--brand)] text-[var(--on-brand)]'
                          : 'bg-[var(--surface)] text-[var(--ink-secondary)] border border-[var(--line)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-data text-[11px] font-semibold text-[var(--faint)]">
                          {step.num}
                        </span>
                        <span
                          className={`text-[14px] font-semibold ${
                            active ? 'text-[var(--ink)]' : 'text-[var(--ink-secondary)]'
                          }`}
                        >
                          {lang === 'en' ? step.titleEn : step.titleEs}
                        </span>
                      </div>
                      {active && (
                        <p className="mt-1 text-[13px] text-[var(--ink-secondary)] leading-relaxed animate-fade-in">
                          {lang === 'en' ? step.descEn : step.descEs}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right: Ramp Pastel-Sky Scroll-Animated Car Record Container */}
            <div ref={cyclePreviewRef} style={cyclePreviewStyle} className="lg:col-span-7">
              <div className="ramp-card bg-[var(--pastel-sky)] p-4 sm:p-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 ramp-dot-grid opacity-55 [mask-image:linear-gradient(to_bottom,#000_0%,rgba(0,0,0,0.4)_65%,transparent_100%)]"
                />
                <RampOrbitalBackdrop className="text-[var(--ink)] opacity-[0.12]" />

                {/* Top Strip inside Pastel Container */}
                <div className="relative z-10 flex items-center justify-between gap-3 pb-4">
                  <span className="px-2.5 py-1 rounded-full bg-[var(--surface)] font-data text-[11.5px] font-semibold text-[var(--ink-secondary)]">
                    {lang === 'en'
                      ? `Step ${cycleStep + 1} of 7`
                      : `Paso ${cycleStep + 1} de 7`}
                  </span>
                  <button
                    type="button"
                    onClick={onEnterApp}
                    aria-label={lang === 'en' ? 'Try car dossier in demo' : 'Probar ficha en demo'}
                    className="w-8 h-8 rounded-[8px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_1px_3px_rgba(21,24,36,0.06)] grid place-items-center text-[var(--ink)] shrink-0 transition-transform duration-200 hover:-translate-y-0.5 hover:translate-x-0.5 cursor-pointer"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Parallax Floating White Window */}
                <div style={cycleParallax} className="relative z-10">
                  <div className="ramp-window rounded-[14px] overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-[var(--line-soft)] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Matricula valor="6612 HVB" tamano="sm" />
                        <div className="min-w-0">
                          <div className="text-[14px] font-semibold text-[var(--ink)] truncate">
                            Cupra Formentor VZ · Alejandro Ruiz
                          </div>
                          <div className="text-[12px] text-[var(--muted)]">
                            +34 639 815 440 · Mutua Madrileña
                          </div>
                        </div>
                      </div>
                      <span className="status-led-pill !text-[12px]">
                        <span className="status-led-dot bg-[var(--sig-act)]" aria-hidden="true" />
                        <span>{lang === 'en' ? 'Active in bay' : 'En taller'}</span>
                      </span>
                    </div>

                    <div key={cycleStep} className="p-5 space-y-4 animate-fade-in">
                      {(cycleStep === 0 || cycleStep === 1 || cycleStep === 4) && (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                            <span className="font-semibold text-[var(--ink)]">
                              {lang === 'en'
                                ? 'Visual car diagram (click any panel to toggle)'
                                : 'Esquema visual del coche (pulsa cualquier zona)'}
                            </span>
                            <span className="font-data text-[var(--muted)]">
                              {demoPanels.length}{' '}
                              {lang === 'en' ? 'marked zones' : 'zonas marcadas'}
                            </span>
                          </div>
                          <div className="rounded-[12px] border border-[var(--line-soft)] bg-[var(--surface)] p-3">
                            <CarDiagram
                              selectedIds={demoPanels}
                              onToggle={toggleDemoPanel}
                              lang={lang}
                              horizontal
                            />
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[12px]">
                            <div className="px-3 py-2 rounded-[8px] bg-[var(--pastel-stone)]/75 flex items-center justify-between gap-2">
                              <span className="font-medium text-[var(--ink)]">
                                {lang === 'en' ? 'Front bumper' : 'Paragolpes del.'}
                              </span>
                              <span className="status-led-pill !text-[11.5px]">
                                <span className="status-led-dot bg-[var(--sig-act)]" />
                                <span>{lang === 'en' ? 'Replace' : 'Sustituir'}</span>
                              </span>
                            </div>
                            <div className="px-3 py-2 rounded-[8px] bg-[var(--pastel-stone)]/75 flex items-center justify-between gap-2">
                              <span className="font-medium text-[var(--ink)]">
                                {lang === 'en' ? 'FR fender' : 'Aleta del. der.'}
                              </span>
                              <span className="status-led-pill !text-[11.5px]">
                                <span className="status-led-dot bg-[var(--sig-warn)]" />
                                <span>{lang === 'en' ? 'Repair + Paint' : 'Reparar + Pintar'}</span>
                              </span>
                            </div>
                            <div className="px-3 py-2 rounded-[8px] bg-[var(--pastel-stone)]/75 flex items-center justify-between gap-2">
                              <span className="font-medium text-[var(--ink)]">
                                {lang === 'en' ? 'FR door' : 'Puerta del. der.'}
                              </span>
                              <span className="status-led-pill !text-[11.5px]">
                                <span className="status-led-dot bg-[var(--sig-ok)]" />
                                <span>{lang === 'en' ? 'Blend (0.5)' : 'Difuminar (0,5)'}</span>
                              </span>
                            </div>
                          </div>
                        </div>
                      )}

                      {cycleStep === 2 && (
                        <div className="space-y-2.5">
                          <div className="text-[12.5px] font-semibold text-[var(--ink)]">
                            {lang === 'en'
                              ? 'Parts to replace linked to 6612 HVB'
                              : 'Piezas a sustituir asociadas a 6612 HVB'}
                          </div>
                          {[
                            {
                              name: lang === 'en' ? 'Front bumper' : 'Paragolpes delantero',
                              ref: '5FF807217GRU',
                              dot: 'bg-[var(--sig-warn)]',
                              status: lang === 'en' ? '3 quotes ready' : '3 precios cargados',
                            },
                            {
                              name:
                                lang === 'en'
                                  ? 'Front right Full LED headlight'
                                  : 'Faro delantero derecho Full LED',
                              ref: '5FF941008B',
                              dot: 'bg-[var(--sig-act)]',
                              status: lang === 'en' ? 'Ordered · In transit' : 'Pedido · En camino',
                            },
                            {
                              name:
                                lang === 'en'
                                  ? 'Front left fender'
                                  : 'Aleta delantera izquierda',
                              ref: '5FF821105',
                              dot: 'bg-[var(--sig-ok)]',
                              status: lang === 'en' ? 'Received' : 'Recibido',
                            },
                          ].map((row) => (
                            <div
                              key={row.ref}
                              className="px-3.5 py-2.5 rounded-[10px] border border-[var(--line-soft)] flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="text-[13.5px] font-semibold text-[var(--ink)] truncate">
                                  {row.name}
                                </div>
                                <div className="text-[11.5px] font-data text-[var(--muted)]">
                                  Ref. {row.ref}
                                </div>
                              </div>
                              <span className="status-led-pill !text-[12px] shrink-0">
                                <span className={`status-led-dot ${row.dot}`} />
                                <span>{row.status}</span>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {cycleStep === 3 && (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2 text-[12.5px]">
                            <span className="font-semibold text-[var(--ink)]">
                              {lang === 'en'
                                ? 'Front bumper — 3 supplier prices'
                                : 'Paragolpes delantero — 3 proveedores'}
                            </span>
                            <span className="font-data font-semibold text-[var(--st-ok)]">
                              {lang === 'en' ? 'Save €47' : 'Ahorras 47 €'}
                            </span>
                          </div>
                          {DEMO_BUMPER_QUOTES.map((q) => (
                            <div
                              key={q.supplier}
                              className={`px-3.5 py-2.5 rounded-[10px] flex items-center justify-between gap-2 ${
                                q.best
                                  ? 'bg-[var(--pastel-sage)] border border-[var(--sig-ok)]/25'
                                  : 'border border-[var(--line-soft)] bg-[var(--surface)]'
                              }`}
                            >
                              <span className="text-[13px] font-semibold text-[var(--ink)]">
                                {q.supplier}{' '}
                                <span className="font-data text-[11.5px] font-normal text-[var(--muted)]">
                                  ({q.disc})
                                </span>
                              </span>
                              <div className="flex items-center gap-2.5">
                                {q.best && (
                                  <span className="status-led-pill !text-[12px]">
                                    <span className="status-led-dot bg-[var(--sig-ok)]" />
                                    <span className="font-semibold text-[var(--ink)]">
                                      {lang === 'en' ? 'Best offer' : 'Mejor oferta'}
                                    </span>
                                  </span>
                                )}
                                <span className="font-data text-[13.5px] font-bold text-[var(--ink)]">
                                  {q.total}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {cycleStep === 5 && (
                        <div className="p-4 rounded-[12px] border border-[var(--line-soft)] space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-semibold text-[var(--ink)]">
                              {lang === 'en'
                                ? 'Work completed by Miguel Ángel'
                                : 'Trabajo completado por Miguel Ángel'}
                            </span>
                            <span className="status-led-pill !text-[12px]">
                              <span className="status-led-dot bg-[var(--sig-ok)]" />
                              <span>
                                {lang === 'en' ? '2.5 panels logged' : '2,5 piezas registradas'}
                              </span>
                            </span>
                          </div>
                          <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                            {lang === 'en'
                              ? '“Hi Alejandro, your Cupra Formentor VZ (6612 HVB) is finished and ready for pickup at Bielify Workshop. Let us know what time works best.”'
                              : '«Hola Alejandro, tu Cupra Formentor VZ (6612 HVB) ya está terminado y listo para recoger en el taller. Confírmanos a qué hora te viene bien pasar.»'}
                          </p>
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <span className="btn-brand inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-semibold">
                              <MessageSquare className="w-3 h-3" />
                              <span>WhatsApp</span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--pastel-stone)] text-[var(--ink)] text-[12px] font-semibold">
                              <span>SMS</span>
                            </span>
                          </div>
                        </div>
                      )}

                      {cycleStep === 6 && (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2 text-[12.5px]">
                            <span className="font-semibold text-[var(--ink)]">
                              {lang === 'en'
                                ? 'Monthly productivity by technician'
                                : 'Productividad mensual por técnico'}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--st-act)]">
                              <FileText className="w-3.5 h-3.5" />
                              <span>{lang === 'en' ? 'CSV export' : 'Exportar CSV'}</span>
                            </span>
                          </div>
                          {[
                            {
                              tech: 'Miguel Ángel',
                              role: lang === 'en' ? 'Painter · Prep' : 'Pintor · Preparador',
                              parts: lang === 'en' ? '42.5 parts' : '42,5 piezas',
                              cars: lang === 'en' ? '14 cars' : '14 coches',
                            },
                            {
                              tech: 'Carlos Ruiz',
                              role: lang === 'en' ? 'Body repair' : 'Chapista',
                              parts: lang === 'en' ? '36.0 parts' : '36,0 piezas',
                              cars: lang === 'en' ? '11 cars' : '11 coches',
                            },
                          ].map((w) => (
                            <div
                              key={w.tech}
                              className="px-3.5 py-2.5 rounded-[10px] border border-[var(--line-soft)] flex items-center justify-between gap-3"
                            >
                              <div>
                                <div className="text-[13.5px] font-semibold text-[var(--ink)]">
                                  {w.tech}
                                </div>
                                <div className="text-[12px] text-[var(--muted)]">{w.role}</div>
                              </div>
                              <div className="text-right">
                                <div className="font-data text-[14.5px] font-bold text-[var(--ink)] tabular">
                                  {w.parts}
                                </div>
                                <div className="text-[11.5px] text-[var(--muted)] font-data tabular">
                                  {w.cars}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full Interactive Interface Window wrapped with smooth scroll reveal */}
          <div ref={liveFrameRef} style={liveFrameStyle} className="pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[13px] font-semibold text-[var(--ink-secondary)]">
                {lang === 'en'
                  ? 'Live workspace preview — click Inspections, Parts Orders, or Work area'
                  : 'Vista real del programa — cambia entre Inspecciones, Pedidos y Área de trabajo'}
              </div>
            </div>
            <LiveAppPreviewFrame lang={lang} onEnterApp={onEnterApp} />
          </div>
        </div>

        {/* ============================================================
            RAMP-STYLE DUAL PASTEL CONTAINERS: ACCOUNTING + PRODUCTIVITY
           ============================================================ */}
        <div className="pt-14 sm:pt-16 border-t border-[var(--line)] grid grid-cols-1 md:grid-cols-2 gap-6">
          <RampShowcaseCard
            tone="lilac"
            titlePrimary={
              lang === 'en' ? 'Works alongside your accounting' : 'Funciona junto a tu facturación'
            }
            titleMuted={
              lang === 'en' ? 'without switching software' : 'sin cambiar de programa'
            }
            description={
              lang === 'en'
                ? 'Bielify handles everything in the bay before the invoice — replacing notebooks, Excel sheets, and verbal notes.'
                : 'Bielify ordena todo lo que pasa en el taller antes de la factura — sustituyendo libretas, Excel y avisos de palabra.'
            }
            onAction={onEnterApp}
            delayMs={0}
          >
            {/* Ramp-style floating squircle software/workflow tiles */}
            <div className="pb-6 pt-2">
              <div className="grid grid-cols-3 gap-2.5">
                {compatTiles.map((tile) => (
                  <div
                    key={tile.label}
                    className="rounded-[12px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_6px_18px_-10px_rgba(21,24,36,0.12)] px-3.5 py-3 text-center"
                  >
                    <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
                      {tile.label}
                    </div>
                    <div className="text-[11px] text-[var(--muted)] mt-0.5 truncate">
                      {tile.sub}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </RampShowcaseCard>

          <RampShowcaseCard
            tone="sand"
            titlePrimary={
              lang === 'en' ? 'Technician productivity' : 'Productividad del equipo'
            }
            titleMuted={
              lang === 'en' ? 'without counting sheets by hand' : 'sin sumar partes a mano'
            }
            description={
              lang === 'en'
                ? 'Finished work orders count parts and 0.5 blends automatically by role — export clean CSV summaries anytime.'
                : 'Cada orden terminada suma piezas y difuminados (0,5) por rol automáticamente — exporta resúmenes en CSV cuando quieras.'
            }
            onAction={onEnterApp}
            delayMs={110}
          >
            {/* Cropped white productivity table bleeding smoothly to the bottom */}
            <div className="ramp-window rounded-t-[14px] border-b-0 px-4 pt-4 pb-5 space-y-2.5">
              <div className="flex items-center justify-between text-[11.5px] font-semibold text-[var(--muted)] pb-2 border-b border-[var(--line-soft)]">
                <span>{lang === 'en' ? 'This month · Team' : 'Este mes · Equipo'}</span>
                <span className="font-data text-[var(--ink)] tabular">105,5 {lang === 'en' ? 'parts' : 'piezas'}</span>
              </div>
              {[
                { name: 'Miguel Ángel', role: lang === 'en' ? 'Paint · Prep' : 'Pintor · Prep.', val: '42,5', pct: '86%' },
                { name: 'Carlos Ruiz', role: lang === 'en' ? 'Body repair' : 'Chapista', val: '36,0', pct: '72%' },
                { name: 'Raúl Martín', role: lang === 'en' ? 'Mechanical' : 'Mecánica', val: '27,0', pct: '56%' },
              ].map((row) => (
                <div key={row.name} className="space-y-1">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="font-semibold text-[var(--ink)]">
                      {row.name}{' '}
                      <span className="font-normal text-[var(--muted)]">· {row.role}</span>
                    </span>
                    <span className="font-data font-bold text-[var(--ink)] tabular">{row.val}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--pastel-stone)] overflow-hidden">
                    <div className="h-full rounded-full bg-[var(--brand)]" style={{ width: row.pct }} />
                  </div>
                </div>
              ))}
            </div>
          </RampShowcaseCard>
        </div>
      </div>
    </section>
  );
};
