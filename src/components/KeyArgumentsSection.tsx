import React, { useState } from 'react';
import {
  BarChart3,
  Camera,
  ClipboardCheck,
  FileText,
  MessageSquare,
  Package,
  Scale,
  Wrench,
} from 'lucide-react';
import { netPrice, withVat } from '../data/seedData';
import { Lang } from '../types/bielify';
import { formatEur, formatPct } from '../utils/format';
import {
  calculatePartComparisonSavings,
  formatCompactSavingsEur,
} from '../utils/savings';
import { CarDiagram } from './CarDiagram';
import { LiveAppPreviewFrame } from './LiveAppPreviewFrame';
import { Matricula } from './Matricula';

interface KeyArgumentsSectionProps {
  lang: Lang;
  onEnterApp: () => void;
}

const DEMO_BUMPER_QUOTES = [
  {
    supplier: 'Recambios Levante',
    precio: 345,
    descuento: 20,
    disc: '-20%',
    net: '276,00 €',
    total: '333,96 €',
    best: true,
  },
  {
    supplier: 'AutoParts Iberia',
    precio: 350,
    descuento: 14,
    disc: '-14%',
    net: '301,00 €',
    total: '364,21 €',
    best: false,
  },
  {
    supplier: 'Recambios Oficial VAG',
    precio: 350,
    descuento: 10,
    disc: '-10%',
    net: '315,00 €',
    total: '381,15 €',
    best: false,
  },
];

const DEMO_BUMPER_SAVINGS_NET = calculatePartComparisonSavings(
  DEMO_BUMPER_QUOTES,
  netPrice(DEMO_BUMPER_QUOTES[0].precio, DEMO_BUMPER_QUOTES[0].descuento)
);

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

  return (
    <section
      id="about"
      className="border-t border-[var(--line)] bg-[var(--surface)] py-20 sm:py-28 scroll-mt-16"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-16 sm:space-y-20">
        {/* ============================================================
            THE FULL CAR CYCLE IN ONE PLACE (7-STEP FLOW + VISUAL CAR DIAGRAM + FULL INTERFACE)
           ============================================================ */}
        <div className="space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-7 space-y-4">
              <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                {lang === 'en' ? 'Full car cycle' : 'Ciclo completo del coche'}
              </div>
              <h2 className="font-heading text-[30px] sm:text-[40px] font-bold tracking-[-0.025em] leading-[1.08] text-[var(--ink)] balance">
                {lang === 'en'
                  ? 'The full car cycle in one place'
                  : 'Todo el ciclo del coche en una sola ficha'}
              </h2>
              <blockquote className="pl-4 border-l-2 border-[var(--accent)] text-[17px] sm:text-[18.5px] font-semibold text-[var(--ink)] leading-snug">
                {lang === 'en'
                  ? '“You always know what is happening with every car in the bay.”'
                  : '«Siempre sabes qué está pasando con cada coche en el taller.»'}
              </blockquote>
            </div>
            <p className="lg:col-span-5 text-[14.5px] text-[var(--ink-secondary)] leading-relaxed">
              {lang === 'en'
                ? 'Intake inspection, visual car damage diagram, parts to replace, supplier prices, technician work order, completion, and monthly analytics — all in one car record. Nothing gets lost between phone calls, notebooks, and verbal instructions.'
                : 'Recepción, esquema visual de daños del coche, piezas a sustituir, precios de proveedores, orden para el técnico, trabajo terminado y analítica mensual — todo en la misma ficha. Nada se pierde entre llamadas, libretas e instrucciones de palabra.'}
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
                    className={`w-full text-left px-4 py-3 rounded-[12px] transition-all cursor-pointer flex items-start gap-3 ${
                      active
                        ? 'bg-[var(--surface)] border border-[#E6E6E6] shadow-[0_12px_36px_rgba(0,0,0,.07)]'
                        : 'border border-transparent hover:bg-[#F7F7F7]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-7 h-7 rounded-[8px] grid place-items-center shrink-0 transition-colors ${
                        active
                          ? 'bg-[var(--brand)] text-[var(--on-brand)]'
                          : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-data text-[12px] font-semibold text-[var(--faint)]">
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
                        <p className="mt-1 text-[13px] text-[var(--ink-secondary)] leading-relaxed">
                          {lang === 'en' ? step.descEn : step.descEs}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right: Live Car Record Preview with Real 18-Zone Visual Car Diagram */}
            <div className="lg:col-span-7 rounded-[20px] bg-[#F7F7F7] border border-[#E6E6E6] p-4 sm:p-6">
              <div className="rounded-[16px] bg-[var(--surface)] border border-[#E6E6E6] shadow-[0_12px_36px_rgba(0,0,0,.07)] overflow-hidden">
                <div className="px-5 py-4 bg-[var(--surface-subtle)] border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Matricula valor="6612 HVB" tamano="sm" />
                    <div className="min-w-0">
                      <div className="text-[14.5px] font-semibold text-[var(--ink)] truncate">
                        Cupra Formentor VZ · Alejandro Ruiz
                      </div>
                      <div className="text-[12px] text-[var(--muted)]">
                        +34 639 815 440 · Mutua Madrileña
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[var(--surface-subtle)] font-data text-[12px] font-semibold text-[var(--ink-secondary)]">
                    {lang === 'en'
                      ? `Step ${cycleStep + 1} / 7`
                      : `Paso ${cycleStep + 1} / 7`}
                  </span>
                </div>

                <div className="p-5 space-y-4">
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
                      <div className="rounded-[12px] border border-[var(--line)] bg-[var(--surface)] p-3">
                        <CarDiagram
                          selectedIds={demoPanels}
                          onToggle={toggleDemoPanel}
                          lang={lang}
                          horizontal
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[12px]">
                        <div className="px-3 py-2 rounded-[8px] border border-[var(--line)] flex items-center justify-between gap-2">
                          <span className="font-medium text-[var(--ink)]">
                            {lang === 'en' ? 'Front bumper' : 'Paragolpes del.'}
                          </span>
                          <span className="status-led-pill !text-[12px]">
                            <span className="status-led-dot bg-[var(--sig-act)]" />
                            <span>{lang === 'en' ? 'Replace' : 'Sustituir'}</span>
                          </span>
                        </div>
                        <div className="px-3 py-2 rounded-[8px] border border-[var(--line)] flex items-center justify-between gap-2">
                          <span className="font-medium text-[var(--ink)]">
                            {lang === 'en' ? 'FR fender' : 'Aleta del. der.'}
                          </span>
                          <span className="status-led-pill !text-[12px]">
                            <span className="status-led-dot bg-[var(--sig-warn)]" />
                            <span>{lang === 'en' ? 'Repair + Paint' : 'Reparar + Pintar'}</span>
                          </span>
                        </div>
                        <div className="px-3 py-2 rounded-[8px] border border-[var(--line)] flex items-center justify-between gap-2">
                          <span className="font-medium text-[var(--ink)]">
                            {lang === 'en' ? 'FR door' : 'Puerta del. der.'}
                          </span>
                          <span className="status-led-pill !text-[12px]">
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
                          className="px-3.5 py-2.5 rounded-[10px] border border-[var(--line)] flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold text-[var(--ink)] truncate">
                              {row.name}
                            </div>
                            <div className="text-[12px] font-data text-[var(--muted)]">
                              Ref. {row.ref}
                            </div>
                          </div>
                          <span className="status-led-pill shrink-0">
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
                        <span className="status-led-pill font-data font-semibold text-[var(--ink)] tabular shrink-0">
                          <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
                          <span>
                            {lang === 'en'
                              ? `Save ${formatCompactSavingsEur(DEMO_BUMPER_SAVINGS_NET, 'en')} excl. VAT`
                              : `Ahorras ${formatCompactSavingsEur(DEMO_BUMPER_SAVINGS_NET, 'es')} sin IVA`}
                          </span>
                        </span>
                      </div>
                      {DEMO_BUMPER_QUOTES.map((q) => {
                        const qNet = netPrice(q.precio, q.descuento);
                        const qVat = withVat(qNet);
                        return (
                        <div
                          key={q.supplier}
                          className={`px-3.5 py-2.5 rounded-[10px] flex items-center justify-between gap-2 ${
                            q.best
                              ? 'bg-[var(--surface-subtle)] border border-[var(--accent)]'
                              : 'border border-[var(--line)] bg-[var(--surface)]'
                          }`}
                        >
                          <span className="text-[13px] font-semibold text-[var(--ink)]">
                            {q.supplier}{' '}
                            <span className="font-data text-[12px] font-normal text-[var(--muted)]">
                              (-{formatPct(q.descuento, lang)})
                            </span>
                          </span>
                          <div className="flex items-center gap-2.5">
                            {q.best && (
                              <span className="status-led-pill">
                                <span className="status-led-dot bg-[var(--sig-ok)]" />
                                <span className="font-semibold text-[var(--ink)]">
                                  {lang === 'en' ? 'Best offer' : 'Mejor oferta'}
                                </span>
                              </span>
                            )}
                            <div className="text-right">
                              <div className="font-data text-[13.5px] font-bold text-[var(--ink)] leading-tight">
                                {formatEur(qVat, lang)}
                              </div>
                              <div className="font-data text-[12px] text-[var(--muted)] leading-tight">
                                {formatEur(qNet, lang)} {lang === 'en' ? 'excl. VAT' : 'sin IVA'}
                              </div>
                            </div>
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  )}

                  {cycleStep === 5 && (
                    <div className="p-4 rounded-[12px] border border-[var(--line)] space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-semibold text-[var(--ink)]">
                          {lang === 'en'
                            ? 'Work completed by Miguel Ángel'
                            : 'Trabajo completado por Miguel Ángel'}
                        </span>
                        <span className="status-led-pill">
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
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--field-border)] bg-[var(--surface)] text-[var(--ink)] text-[12px] font-semibold">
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
                        <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--st-act)]">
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
                          className="px-3.5 py-2.5 rounded-[10px] border border-[var(--line)] flex items-center justify-between gap-3"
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
                            <div className="text-[12px] text-[var(--muted)] font-data tabular">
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

          {/* Full Interactive Interface Window (moved here from Hero where it fits the full car cycle) */}
          <div className="pt-4 space-y-3">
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
            WORKS ALONGSIDE YOUR ACCOUNTING + TEAM PRODUCTIVITY
           ============================================================ */}
        <div className="pt-14 sm:pt-16 border-t border-[var(--line)] grid grid-cols-1 md:grid-cols-2 gap-6">
          <article className="rounded-[16px] bg-[var(--surface)] border border-[#E6E6E6] shadow-[0_12px_36px_rgba(0,0,0,.07)] p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                {lang === 'en' ? 'Zero disruption' : 'Sin cambiar tu programa'}
              </div>
              <h3 className="font-heading text-[23px] sm:text-[26px] font-bold tracking-[-0.02em] text-[var(--ink)] leading-tight">
                {lang === 'en'
                  ? 'Works alongside your accounting'
                  : 'Funciona junto a tu facturación actual'}
              </h3>
              <blockquote className="pl-3.5 border-l-2 border-[var(--accent)] text-[15.5px] font-semibold text-[var(--ink)] leading-snug">
                {lang === 'en'
                  ? '“Don’t change your invoicing software. Bielify handles everything that happens in the shop before the invoice.”'
                  : '«No cambies tu programa de facturación. Bielify se encarga de todo lo que pasa en el taller antes de la factura.»'}
              </blockquote>
              <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed">
                {lang === 'en'
                  ? 'Built in a shop, for shops — body, paint, mechanical, and mixed. It replaces notebooks, calls “from memory”, Excel sheets, and verbal instructions to staff. Works on computer, tablet, and phone with nothing to install.'
                  : 'Hecho en un taller, para talleres de chapa, pintura y mecánica. Sustituye libretas, llamadas «de memoria», hojas de Excel e instrucciones verbales al equipo. Funciona en el ordenador, la tablet y el móvil. Sin instalar nada.'}
              </p>
            </div>

            <div className="pt-4 border-t border-[var(--line-soft)] flex flex-wrap items-center gap-2 text-[12px]">
              <span className="text-[var(--muted)] font-medium">
                {lang === 'en' ? 'Replaces:' : 'Sustituye:'}
              </span>
              {(lang === 'en'
                ? ['Notebooks', '“From memory” calls', 'Excel sheets', 'Verbal instructions']
                : ['Libretas', 'Llamadas «de memoria»', 'Hojas Excel', 'Notas verbales']
              ).map((item) => (
                <span
                  key={item}
                  className="px-2.5 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[var(--ink-secondary)] font-medium"
                >
                  {item}
                </span>
              ))}
            </div>
          </article>

          <article className="rounded-[16px] bg-[var(--surface)] border border-[#E6E6E6] shadow-[0_12px_36px_rgba(0,0,0,.07)] p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                {lang === 'en' ? 'Team productivity' : 'Productividad del equipo'}
              </div>
              <h3 className="font-heading text-[23px] sm:text-[26px] font-bold tracking-[-0.02em] text-[var(--ink)] leading-tight">
                {lang === 'en'
                  ? 'Technician productivity & parts count'
                  : 'Productividad del equipo y recuento de piezas'}
              </h3>
              <blockquote className="pl-3.5 border-l-2 border-[var(--accent)] text-[15.5px] font-semibold text-[var(--ink)] leading-snug">
                {lang === 'en'
                  ? '“See each technician’s real workload and completed parts — without counting work orders by hand at month-end.”'
                  : '«Conoce la carga real y las piezas completadas por cada técnico — sin contar órdenes a mano a final de mes.»'}
              </blockquote>
              <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed">
                {lang === 'en'
                  ? 'Every finished work order counts completed parts automatically per technician and role — body repair, prep, paint, or mechanical (with 0.5 blends counted accurately). Export clean monthly CSV summaries anytime.'
                  : 'Cada orden terminada suma automáticamente las piezas completadas por técnico y rol — chapa, preparación, pintura o mecánica (con difuminados a 0,5 exactos). Exporta resúmenes mensuales en CSV cuando quieras.'}
              </p>
            </div>

            <div className="pt-4 border-t border-[var(--line-soft)] flex flex-wrap items-center gap-2 text-[12px]">
              {(lang === 'en'
                ? [
                    'Parts completed per month',
                    'Split by role (body, prep, paint, mech)',
                    '0.5 blend accuracy',
                    'CSV summary export',
                  ]
                : [
                    'Piezas completadas al mes',
                    'Desglose por rol (chapa, pintura, mecánica)',
                    'Difuminados a 0,5',
                    'Exportación CSV',
                  ]
              ).map((item) => (
                <span key={item} className="status-led-pill">
                  <span className="status-led-dot bg-[var(--sig-ok)]" />
                  <span>{item}</span>
                </span>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
