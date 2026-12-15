import React, { useState } from 'react';
import {
  BarChart3,
  Camera,
  Check,
  ClipboardCheck,
  FileText,
  MessageSquare,
  Package,
  Scale,
  Wrench,
} from 'lucide-react';
import { Lang } from '../types/bielify';
import { CarDiagram } from './CarDiagram';
import { Matricula } from './Matricula';

interface KeyArgumentsSectionProps {
  lang: Lang;
}

const COMPARE_PARTS = [
  {
    id: 'headlight',
    nameEs: 'Faro delantero derecho Full LED',
    nameEn: 'Front right Full LED headlight',
    car: '6612 HVB · Cupra Formentor VZ',
    ref: 'Ref. 5FF941008B',
    quotes: [
      {
        supplier: 'Recambios Levante',
        disc: '-15%',
        net: '357,00 €',
        total: '431,97 €',
        diff: '',
        best: true,
      },
      {
        supplier: 'AutoParts Iberia',
        disc: '-10%',
        net: '385,00 €',
        total: '465,85 €',
        diff: '+33,88 €',
        best: false,
      },
      {
        supplier: 'Recambios Oficial VAG',
        disc: '-12%',
        net: '411,84 €',
        total: '498,33 €',
        diff: '+66,36 €',
        best: false,
      },
    ],
    saved: '66,36 €',
    monthsPaid: '3,5',
  },
  {
    id: 'bumper',
    nameEs: 'Paragolpes delantero imprimado OEM',
    nameEn: 'Front bumper primed OEM',
    car: '1945 MNP · Hyundai Tucson N-Line',
    ref: 'Ref. 86511N7510',
    quotes: [
      {
        supplier: 'Recambios Levante',
        disc: '-22%',
        net: '296,40 €',
        total: '358,64 €',
        diff: '',
        best: true,
      },
      {
        supplier: 'AutoParts Iberia',
        disc: '-14%',
        net: '326,80 €',
        total: '395,43 €',
        diff: '+36,79 €',
        best: false,
      },
      {
        supplier: 'Recambios Oficial Hyundai',
        disc: '-8%',
        net: '349,60 €',
        total: '423,02 €',
        diff: '+64,38 €',
        best: false,
      },
    ],
    saved: '64,38 €',
    monthsPaid: '3,4',
  },
];

export const KeyArgumentsSection: React.FC<KeyArgumentsSectionProps> = ({ lang }) => {
  const [selectedPartIdx, setSelectedPartIdx] = useState(0);
  const [cycleStep, setCycleStep] = useState(1); // Start on visual car diagram (step 2) so it shines immediately
  const [demoPanels, setDemoPanels] = useState<string[]>([
    'paragolpes-del',
    'aleta-del-der',
    'puerta-del-der',
  ]);

  const activePart = COMPARE_PARTS[selectedPartIdx];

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
      titleEn: 'Monthly analytics & payroll',
      titleEs: 'Analítica mensual y nómina',
      descEn:
        'See how many parts each technician completed, automatic piecework payroll, and export a summary for your accountant.',
      descEs:
        'Ve cuántas piezas completó cada técnico, calcula su nómina por pieza y exporta el resumen para la gestoría.',
    },
  ];

  return (
    <section
      id="about"
      className="border-t border-black/[0.06] bg-white py-20 sm:py-28 scroll-mt-16"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-20 sm:space-y-24">
        {/* ============================================================
            ARGUMENT 1 (MAIN ARGUMENT): SUPPLIER PRICE COMPARISON
           ============================================================ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Copy */}
          <div className="lg:col-span-5 space-y-5">
            <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#69707b]">
              {lang === 'en' ? '01 · Main argument' : '01 · Argumento principal'}
            </div>

            <h2 className="font-heading text-[30px] sm:text-[40px] font-bold tracking-[-0.03em] text-[#111315] leading-[1.08] balance">
              {lang === 'en'
                ? 'Supplier price comparison'
                : 'Comparativa de precios de proveedores'}
            </h2>

            {/* Exact Sales Line from PDF */}
            <blockquote className="pl-4 border-l-2 border-[#111315] text-[17px] sm:text-[18.5px] font-semibold text-[#111315] leading-snug">
              {lang === 'en'
                ? '“Save on one part and the month of software has already paid for itself.”'
                : '«Ahorra en una sola pieza y el mes de software ya está pagado.»'}
            </blockquote>

            <ul className="space-y-2.5 text-[14.5px] text-[#525866] leading-relaxed">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 w-5 h-5 rounded-full bg-[#eefbf3] text-[#15803d] grid place-items-center shrink-0">
                  <Check className="w-3 h-3" strokeWidth={2.7} />
                </span>
                <span>
                  {lang === 'en'
                    ? 'For each car, enter several prices for the same part from different suppliers.'
                    : 'Para cada coche, introduce varios precios de la misma pieza de distintos proveedores.'}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 w-5 h-5 rounded-full bg-[#eefbf3] text-[#15803d] grid place-items-center shrink-0">
                  <Check className="w-3 h-3" strokeWidth={2.7} />
                </span>
                <span>
                  {lang === 'en'
                    ? 'The software instantly highlights the best offer and the discount each supplier gives.'
                    : 'El software muestra al instante la mejor oferta y el descuento que da cada proveedor.'}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 w-5 h-5 rounded-full bg-[#eefbf3] text-[#15803d] grid place-items-center shrink-0">
                  <Check className="w-3 h-3" strokeWidth={2.7} />
                </span>
                <span>
                  {lang === 'en'
                    ? 'Included from the €19/mo Basic plan — savings on parts are measured in euros from your very first order.'
                    : 'Incluida desde el plan Basic (19 €/mes) — el ahorro se mide en euros desde el primer pedido.'}
                </span>
              </li>
            </ul>
          </div>

          {/* Right Interactive 3-Price Comparison Card */}
          <div className="lg:col-span-7 rounded-[20px] bg-[#f3f4f6] ring-1 ring-black/[0.06] p-4 sm:p-6 space-y-3">
            {/* Switch between 2 real parts */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center p-1 rounded-full bg-white ring-1 ring-black/[0.07]">
                {COMPARE_PARTS.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPartIdx(idx)}
                    className={`px-3 py-1 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${
                      selectedPartIdx === idx
                        ? 'bg-[#111315] text-white'
                        : 'text-[#69707b] hover:text-[#111315]'
                    }`}
                  >
                    {idx === 0
                      ? lang === 'en'
                        ? 'LED Headlight'
                        : 'Faro Full LED'
                      : lang === 'en'
                      ? 'Front Bumper'
                      : 'Paragolpes del.'}
                  </button>
                ))}
              </div>
              <span className="text-[12px] font-data text-[#525866]">
                {lang === 'en' ? '1 part · 3 supplier quotes' : '1 pieza · 3 proveedores'}
              </span>
            </div>

            <div className="rounded-[16px] bg-white ring-1 ring-black/[0.08] shadow-[0_14px_36px_-14px_rgba(13,15,18,0.12)] p-4 sm:p-5 space-y-3">
              {/* Part Header */}
              <div className="pb-3 border-b border-[#eff1f4] flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold text-[#111315]">
                    {lang === 'en' ? activePart.nameEn : activePart.nameEs}
                  </div>
                  <div className="text-[12px] font-data text-[#69707b] mt-0.5">
                    {activePart.car} · {activePart.ref}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#eefbf3] text-[#15803d] text-[11.5px] font-semibold whitespace-nowrap">
                  {lang === 'en' ? 'Best offer highlighted' : 'Mejor oferta detectada'}
                </span>
              </div>

              {/* 3 Supplier Price Rows */}
              <div className="space-y-2">
                {activePart.quotes.map((q) => (
                  <div
                    key={q.supplier}
                    className={`px-3.5 py-3 rounded-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 transition-all ${
                      q.best
                        ? 'bg-white ring-2 ring-[#1d4ed8] shadow-[0_6px_18px_-8px_rgba(29,78,216,0.28)]'
                        : 'bg-[#f8f9fb] ring-1 ring-black/[0.05]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                          q.best
                            ? 'border-[#1d4ed8] bg-[#1d4ed8] shadow-[inset_0_0_0_2.5px_white]'
                            : 'border-[#d0d5dd] bg-white'
                        }`}
                      />
                      <div className="min-w-0">
                        <div
                          className={`text-[13.5px] leading-snug ${
                            q.best
                              ? 'font-semibold text-[#111315]'
                              : 'font-medium text-[#3e434b]'
                          }`}
                        >
                          {q.supplier}
                        </div>
                        <div className="text-[11.5px] font-data text-[#69707b]">
                          {q.disc} {lang === 'en' ? 'discount' : 'dto.'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pl-6 sm:pl-0">
                      {q.best ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-[#eefbf3] text-[#15803d] text-[11px] font-semibold whitespace-nowrap">
                          ✓ {lang === 'en' ? 'Best price' : 'Mejor precio'}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-[#eceef2] font-data text-[11px] text-[#525866] whitespace-nowrap">
                          {q.diff}
                        </span>
                      )}

                      <div className="text-right min-w-[84px]">
                        <div
                          className={`font-data text-[14.5px] tabular ${
                            q.best
                              ? 'font-bold text-[#111315]'
                              : 'font-medium text-[#525866]'
                          }`}
                        >
                          {q.total}
                        </div>
                        <div className="font-data text-[11px] text-[#8a919c] tabular">
                          {q.net} {lang === 'en' ? 'excl. VAT' : 'sin IVA'}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Payback Summary Strip */}
              <div className="pt-3 border-t border-[#eff1f4] flex flex-wrap items-center justify-between gap-2 text-[13px]">
                <div className="text-[#525866]">
                  {lang === 'en' ? 'Saved on this single part:' : 'Ahorro en esta sola pieza:'}{' '}
                  <strong className="font-data font-bold text-[#15803d]">
                    {activePart.saved}
                  </strong>
                </div>
                <div className="font-semibold text-[#111315]">
                  {lang === 'en'
                    ? `Pays for ${activePart.monthsPaid.replace(',', '.')} months of Basic (€19/mo)`
                    : `Paga ${activePart.monthsPaid} meses de Basic (19 €/mes)`}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================
            ARGUMENT 2: THE FULL CAR CYCLE IN ONE PLACE (7-STEP FLOW + VISUAL CAR DIAGRAM)
           ============================================================ */}
        <div className="pt-16 sm:pt-20 border-t border-black/[0.06] space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-7 space-y-4">
              <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#69707b]">
                {lang === 'en' ? '02 · Full car cycle' : '02 · Ciclo completo del coche'}
              </div>
              <h2 className="font-heading text-[30px] sm:text-[40px] font-bold tracking-[-0.03em] text-[#111315] leading-[1.08] balance">
                {lang === 'en'
                  ? 'The full car cycle in one place'
                  : 'Todo el ciclo del coche en una sola ficha'}
              </h2>
              {/* Exact Sales Line from PDF */}
              <blockquote className="pl-4 border-l-2 border-[#111315] text-[17px] sm:text-[18.5px] font-semibold text-[#111315] leading-snug">
                {lang === 'en'
                  ? '“You always know what is happening with every car in the bay.”'
                  : '«Siempre sabes qué está pasando con cada coche en el taller.»'}
              </blockquote>
            </div>
            <p className="lg:col-span-5 text-[14.5px] text-[#525866] leading-relaxed">
              {lang === 'en'
                ? 'Intake inspection, visual car damage diagram, parts to replace, supplier prices, technician work order, completion, and monthly analytics — all in one car record. Nothing gets lost between phone calls, notebooks, and verbal instructions.'
                : 'Recepción, esquema visual de daños del coche, piezas a sustituir, precios de proveedores, orden para el técnico, trabajo terminado y analítica mensual — todo en la misma ficha. Nada se pierde entre llamadas, libretas e instrucciones de palabra.'}
            </p>
          </div>

          {/* Interactive 7-Step Full Car Cycle */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left: 7 Clickable Steps from PDF Demo Script */}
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
                        ? 'bg-white ring-1 ring-black/[0.10] shadow-[0_6px_20px_-6px_rgba(13,15,18,0.08)]'
                        : 'hover:bg-[#f4f5f7]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-7 h-7 rounded-[8px] grid place-items-center shrink-0 transition-colors ${
                        active
                          ? 'bg-[#111315] text-white'
                          : 'bg-[#f3f4f6] text-[#525866]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-data text-[11px] font-semibold text-[#8a919c]">
                          {step.num}
                        </span>
                        <span
                          className={`text-[14px] font-semibold ${
                            active ? 'text-[#111315]' : 'text-[#3e434b]'
                          }`}
                        >
                          {lang === 'en' ? step.titleEn : step.titleEs}
                        </span>
                      </div>
                      {active && (
                        <p className="mt-1 text-[13px] text-[#525866] leading-relaxed">
                          {lang === 'en' ? step.descEn : step.descEs}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right: Live Car Record Preview with Real 18-Zone Visual Car Diagram */}
            <div className="lg:col-span-7 rounded-[20px] bg-[#f3f4f6] ring-1 ring-black/[0.06] p-4 sm:p-6">
              <div className="rounded-[16px] bg-white ring-1 ring-black/[0.08] shadow-[0_14px_36px_-14px_rgba(13,15,18,0.12)] overflow-hidden">
                {/* Unified Vehicle Record Header */}
                <div className="px-5 py-4 border-b border-[#eff1f4] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Matricula valor="6612 HVB" tamano="sm" />
                    <div className="min-w-0">
                      <div className="text-[14.5px] font-semibold text-[#111315] truncate">
                        Cupra Formentor VZ · Alejandro Ruiz
                      </div>
                      <div className="text-[12px] text-[#69707b]">
                        +34 639 815 440 · Mutua Madrileña ·{' '}
                        {lang === 'en' ? 'Bay: Prep · Key #04' : 'Zona: Preparación · Llave #04'}
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#f3f4f6] font-data text-[11px] font-semibold text-[#3e434b]">
                    {lang === 'en'
                      ? `Step ${cycleStep + 1} / 7`
                      : `Paso ${cycleStep + 1} / 7`}
                  </span>
                </div>

                {/* Step Content */}
                <div className="p-5 space-y-4">
                  {/* Visual Car Diagram (shown prominently on step 2, and compactly referenced on steps 1 & 5) */}
                  {(cycleStep === 0 || cycleStep === 1 || cycleStep === 4) && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                        <span className="font-semibold text-[#111315]">
                          {lang === 'en'
                            ? 'Visual car diagram (click any panel to toggle)'
                            : 'Esquema visual del coche (pulsa cualquier zona)'}
                        </span>
                        <span className="font-data text-[#69707b]">
                          {demoPanels.length}{' '}
                          {lang === 'en' ? 'marked zones' : 'zonas marcadas'}
                        </span>
                      </div>
                      <div className="rounded-[12px] border border-[#eff1f4] bg-white p-3">
                        <CarDiagram
                          selectedIds={demoPanels}
                          onToggle={toggleDemoPanel}
                          lang={lang}
                          horizontal
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[12px]">
                        <div className="px-3 py-2 rounded-[8px] border border-[#eff1f4] flex items-center justify-between gap-2">
                          <span className="font-medium text-[#111315]">
                            {lang === 'en' ? 'Front bumper' : 'Paragolpes del.'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#eff4ff] text-[#1d4ed8] font-semibold text-[11px]">
                            {lang === 'en' ? 'Replace' : 'Sustituir'}
                          </span>
                        </div>
                        <div className="px-3 py-2 rounded-[8px] border border-[#eff1f4] flex items-center justify-between gap-2">
                          <span className="font-medium text-[#111315]">
                            {lang === 'en' ? 'FR fender' : 'Aleta del. der.'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#fff7ed] text-[#c2410c] font-semibold text-[11px]">
                            {lang === 'en' ? 'Repair + Paint' : 'Reparar + Pintar'}
                          </span>
                        </div>
                        <div className="px-3 py-2 rounded-[8px] border border-[#eff1f4] flex items-center justify-between gap-2">
                          <span className="font-medium text-[#111315]">
                            {lang === 'en' ? 'FR door' : 'Puerta del. der.'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#eefbf3] text-[#15803d] font-semibold text-[11px]">
                            {lang === 'en' ? 'Blend (0.5)' : 'Difuminar (0,5)'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {cycleStep === 2 && (
                    <div className="space-y-2.5">
                      <div className="text-[12.5px] font-semibold text-[#111315]">
                        {lang === 'en'
                          ? 'Parts to replace linked to 6612 HVB'
                          : 'Piezas a sustituir asociadas a 6612 HVB'}
                      </div>
                      {[
                        {
                          name:
                            lang === 'en'
                              ? 'Front right Full LED headlight'
                              : 'Faro delantero derecho Full LED',
                          ref: '5FF941008B',
                          status: lang === 'en' ? '3 quotes ready' : '3 precios cargados',
                        },
                        {
                          name:
                            lang === 'en'
                              ? 'Front bumper primed'
                              : 'Paragolpes delantero imprimado',
                          ref: '5FF807217GRU',
                          status: lang === 'en' ? 'Ordered · In transit' : 'Pedido · En camino',
                        },
                        {
                          name:
                            lang === 'en'
                              ? 'Right lower fog grille'
                              : 'Rejilla inferior derecha',
                          ref: '5FF853666A',
                          status: lang === 'en' ? 'Received' : 'Recibido',
                        },
                      ].map((row) => (
                        <div
                          key={row.ref}
                          className="px-3.5 py-2.5 rounded-[10px] border border-[#eff1f4] flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold text-[#111315] truncate">
                              {row.name}
                            </div>
                            <div className="text-[11.5px] font-data text-[#69707b]">
                              Ref. {row.ref}
                            </div>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#f3f4f6] text-[11.5px] font-semibold text-[#3e434b] shrink-0">
                            {row.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {cycleStep === 3 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[12.5px]">
                        <span className="font-semibold text-[#111315]">
                          {lang === 'en'
                            ? 'Front right Full LED headlight — 3 supplier prices'
                            : 'Faro delantero derecho Full LED — 3 proveedores'}
                        </span>
                        <span className="font-data font-semibold text-[#15803d]">
                          {lang === 'en' ? 'Saves 66,36 €' : 'Ahorras 66,36 €'}
                        </span>
                      </div>
                      {COMPARE_PARTS[0].quotes.map((q) => (
                        <div
                          key={q.supplier}
                          className={`px-3.5 py-2.5 rounded-[10px] flex items-center justify-between gap-2 ${
                            q.best
                              ? 'ring-2 ring-[#1d4ed8] bg-white'
                              : 'border border-[#eff1f4] bg-[#f8f9fb]'
                          }`}
                        >
                          <span className="text-[13px] font-semibold text-[#111315]">
                            {q.supplier}{' '}
                            <span className="font-data text-[11.5px] font-normal text-[#69707b]">
                              ({q.disc})
                            </span>
                          </span>
                          <div className="flex items-center gap-2">
                            {q.best && (
                              <span className="px-2 py-0.5 rounded-full bg-[#eefbf3] text-[#15803d] text-[11px] font-semibold">
                                ✓ {lang === 'en' ? 'Best' : 'Mejor'}
                              </span>
                            )}
                            <span className="font-data text-[13.5px] font-bold text-[#111315]">
                              {q.total}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {cycleStep === 5 && (
                    <div className="space-y-3">
                      <div className="p-4 rounded-[12px] border border-[#eff1f4] space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold text-[#111315]">
                            {lang === 'en'
                              ? 'Work completed by Miguel Ángel'
                              : 'Trabajo completado por Miguel Ángel'}
                          </span>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#eefbf3] text-[#15803d] text-[11.5px] font-semibold">
                            ✓ {lang === 'en' ? '2.5 panels logged' : '2,5 piezas registradas'}
                          </span>
                        </div>
                        <p className="text-[13px] text-[#525866] leading-relaxed">
                          {lang === 'en'
                            ? '“Hi Alejandro, your Cupra Formentor VZ (6612 HVB) is finished and ready for pickup at Bielify Workshop. Let us know what time works best.”'
                            : '«Hola Alejandro, tu Cupra Formentor VZ (6612 HVB) ya está terminado y listo para recoger en el taller. Confírmanos a qué hora te viene bien pasar.»'}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#111315] text-white text-[12px] font-semibold">
                            <MessageSquare className="w-3 h-3" />
                            <span>WhatsApp</span>
                          </span>
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#d9dce1] bg-white text-[#111315] text-[12px] font-semibold">
                            <span>SMS</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {cycleStep === 6 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[12.5px]">
                        <span className="font-semibold text-[#111315]">
                          {lang === 'en'
                            ? 'Monthly technician summary & payroll'
                            : 'Resumen mensual por técnico y nómina'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#1d4ed8]">
                          <FileText className="w-3.5 h-3.5" />
                          <span>{lang === 'en' ? 'CSV for accountant' : 'CSV gestoría'}</span>
                        </span>
                      </div>
                      {[
                        {
                          tech: 'Miguel Ángel',
                          panels: lang === 'en' ? '42.5 panels · 14 cars' : '42,5 piezas · 14 coches',
                          eur: '1 685,00 €',
                        },
                        {
                          tech: 'Carlos Ruiz',
                          panels: lang === 'en' ? '36.0 panels · 11 cars' : '36,0 piezas · 11 coches',
                          eur: '1 420,00 €',
                        },
                      ].map((w) => (
                        <div
                          key={w.tech}
                          className="px-3.5 py-2.5 rounded-[10px] border border-[#eff1f4] flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="text-[13.5px] font-semibold text-[#111315]">
                              {w.tech}
                            </div>
                            <div className="text-[12px] text-[#69707b]">{w.panels}</div>
                          </div>
                          <div className="font-data text-[14.5px] font-bold text-[#111315] tabular">
                            {w.eur}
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

        {/* ============================================================
            ARGUMENTS 3 & 4: WORKS ALONGSIDE ACCOUNTING + STAFF PERFORMANCE & PAYROLL
           ============================================================ */}
        <div className="pt-16 sm:pt-20 border-t border-black/[0.06] grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Argument 3 */}
          <article className="rounded-[16px] bg-white ring-1 ring-black/[0.08] p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#69707b]">
                {lang === 'en' ? '03 · Zero disruption' : '03 · Sin cambiar tu programa'}
              </div>
              <h3 className="font-heading text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] text-[#111315] leading-tight">
                {lang === 'en'
                  ? 'Works alongside your accounting'
                  : 'Funciona junto a tu facturación actual'}
              </h3>
              {/* Exact Sales Line from PDF */}
              <blockquote className="pl-3.5 border-l-2 border-[#111315] text-[15.5px] font-semibold text-[#111315] leading-snug">
                {lang === 'en'
                  ? '“Nothing to change — just bring order to how you handle cars.”'
                  : '«No tienes que cambiar nada — solo poner orden en cómo gestionas los coches.»'}
              </blockquote>
              <p className="text-[14px] text-[#525866] leading-relaxed">
                {lang === 'en'
                  ? 'Bielify is not invoicing or accounting software. Keep whatever invoicing system your shop already uses — Bielify is the daily management layer that replaces notebooks, calls “from memory”, Excel sheets, and verbal instructions to staff.'
                  : 'Bielify no es un programa de facturación ni contabilidad. Mantén el sistema de facturas que ya usas — Bielify sustituye libretas, llamadas «de memoria», hojas de Excel e instrucciones verbales al equipo.'}
              </p>
            </div>

            <div className="pt-4 border-t border-[#eff1f4] flex flex-wrap items-center gap-2 text-[12px]">
              <span className="text-[#69707b] font-medium">
                {lang === 'en' ? 'Replaces:' : 'Sustituye:'}
              </span>
              {(lang === 'en'
                ? ['Notebooks', '“From memory” calls', 'Excel sheets', 'Verbal instructions']
                : ['Libretas', 'Llamadas «de memoria»', 'Hojas Excel', 'Notas verbales']
              ).map((item) => (
                <span
                  key={item}
                  className="px-2.5 py-0.5 rounded-full bg-[#f4f5f7] text-[#3e434b] font-medium"
                >
                  {item}
                </span>
              ))}
            </div>
          </article>

          {/* Argument 4 */}
          <article className="rounded-[16px] bg-white ring-1 ring-black/[0.08] p-6 sm:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#69707b]">
                {lang === 'en' ? '04 · Team & payroll' : '04 · Equipo y nóminas'}
              </div>
              <h3 className="font-heading text-[24px] sm:text-[26px] font-bold tracking-[-0.025em] text-[#111315] leading-tight">
                {lang === 'en'
                  ? 'Staff performance tracking & automatic payroll'
                  : 'Control del equipo y cálculo automático de nómina'}
              </h3>
              {/* Exact Payroll Sales Argument from PDF */}
              <blockquote className="pl-3.5 border-l-2 border-[#111315] text-[15.5px] font-semibold text-[#111315] leading-snug">
                {lang === 'en'
                  ? '“Body and paint shops pay per piece — stop counting panels by hand at month-end.”'
                  : '«En chapa y pintura se paga por pieza — deja de contar trabajos a mano a final de mes.»'}
              </blockquote>
              <p className="text-[14px] text-[#525866] leading-relaxed">
                {lang === 'en'
                  ? 'Monthly analytics show how many parts each technician completed so you see workload and productivity without manual counting. On Pro, set rates by work type (paint, body repair, replacement) per technician and export the monthly summary directly for your accountant.'
                  : 'La analítica mensual muestra cuántas piezas completó cada técnico para ver carga y productividad sin contar a mano. En Pro, fija tarifas por trabajo (pintar, reparar, sustituir) por técnico y exporta el resumen mensual listo para tu gestoría.'}
              </p>
            </div>

            <div className="pt-4 border-t border-[#eff1f4] flex flex-wrap items-center gap-2 text-[12px]">
              {(lang === 'en'
                ? [
                    'Rate per work type',
                    'Custom rates per technician',
                    'Monthly summary',
                    'Accountant CSV export',
                  ]
                : [
                    'Tarifa por tipo de trabajo',
                    'Tarifas por técnico',
                    'Resumen mensual',
                    'Exportación CSV gestoría',
                  ]
              ).map((item) => (
                <span
                  key={item}
                  className="px-2.5 py-0.5 rounded-full bg-[#eefbf3] text-[#15803d] font-medium"
                >
                  {item}
                </span>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
