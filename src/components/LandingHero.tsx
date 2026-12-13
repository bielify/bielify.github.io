import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Download,
  FileText,
  KeyRound,
  MapPin,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { Lang } from '../types/bielify';
import { Matricula } from './Matricula';

export interface LandingHeroProps {
  lang: Lang;
  onEnterApp: () => void;
  onOpenSignUp: () => void;
  onScrollToProducts?: () => void;
}

interface PreviewVehicle {
  plate: string;
  model: string;
  client: string;
  defaultBay: string;
  keyTag: string;
  statusTone: 'act' | 'late' | 'ok';
  statusEs: string;
  statusEn: string;
  partNameEs: string;
  partNameEn: string;
  quotes: {
    supplier: string;
    totalVat: string;
    net: string;
    best?: boolean;
    delta?: string;
  }[];
  bodyworkEs: string;
  bodyworkEn: string;
  panelsEs: string;
  panelsEn: string;
  waPreviewEs: string;
  waPreviewEn: string;
}

const PREVIEW_VEHICLES: PreviewVehicle[] = [
  {
    plate: '6612 HVB',
    model: 'Cupra Formentor VZ',
    client: 'Mutua Madrileña · A. Ruiz',
    defaultBay: 'Cabina pintura',
    keyTag: '#04',
    statusTone: 'act',
    statusEs: 'En cabina',
    statusEn: 'In booth',
    partNameEs: 'Aleta delantera izquierda · 5FF821105',
    partNameEn: 'Front left fender · 5FF821105',
    quotes: [
      { supplier: 'Recambios Oficial VAG', totalVat: '275,64 €', net: '227,80 €', best: true },
      { supplier: 'Recambios Levante', totalVat: '294,10 €', net: '243,06 €', delta: '+18,46 €' },
    ],
    bodyworkEs: 'Aleta del. izq. (SUST/PINT) · Paragolpes del. (REP/PINT) · Puerta izq. (DIFUM · 0,5)',
    bodyworkEn: 'Front L fender (REPL/PAINT) · Front bumper (REP/PAINT) · L door (BLEND · 0.5)',
    panelsEs: '2,5 piezas · Miguel Ángel',
    panelsEn: '2.5 panels · Miguel Ángel',
    waPreviewEs: '“Hola A. Ruiz, tu Cupra Formentor (6612 HVB) entra en cabina hoy...”',
    waPreviewEn: '“Hi A. Ruiz, your Cupra Formentor (6612 HVB) enters paint booth today...”',
  },
  {
    plate: '4821 MKL',
    model: 'Seat León FR 1.5 TSI',
    client: 'Carlos Mendoza',
    defaultBay: 'Zona chapa',
    keyTag: '#07',
    statusTone: 'ok',
    statusEs: 'Listo para pedir',
    statusEn: 'Ready to order',
    partNameEs: 'Faro delantero derecho Full LED · 5FA941008B',
    partNameEn: 'Front right Full LED headlight · 5FA941008B',
    quotes: [
      { supplier: 'Recambios Levante', totalVat: '431,97 €', net: '357,00 €', best: true },
      { supplier: 'Recambios Oficial VAG', totalVat: '481,22 €', net: '397,70 €', delta: '+49,25 €' },
    ],
    bodyworkEs: 'Paragolpes delantero (REP/PINT) · Capó (REP/PINT)',
    bodyworkEn: 'Front bumper (REP/PAINT) · Hood (REP/PAINT)',
    panelsEs: '2 piezas · Raúl',
    panelsEn: '2 panels · Raúl',
    waPreviewEs: '“Hola Carlos, ya tenemos el presupuesto de tu Seat León (4821 MKL)...”',
    waPreviewEn: '“Hi Carlos, we have the parts quote ready for your Seat León (4821 MKL)...”',
  },
  {
    plate: '9043 LMN',
    model: 'BMW Serie 3 320d',
    client: 'Elena Navarro',
    defaultBay: 'Campa exterior',
    keyTag: '#11',
    statusTone: 'late',
    statusEs: 'Retraso · 7 días',
    statusEn: 'Overdue · 7 days',
    partNameEs: 'Bomba de agua eléctrica · 11518516204',
    partNameEn: 'Electric water pump · 11518516204',
    quotes: [
      { supplier: 'AutoParts Iberia', totalVat: '322,78 €', net: '266,76 €', best: true },
      { supplier: 'Grupo AD Centro', totalVat: '358,40 €', net: '296,20 €', delta: '+35,62 €' },
    ],
    bodyworkEs: 'Sin trabajos de carrocería · Pendiente de entrada de recambio',
    bodyworkEn: 'No bodywork assigned · Awaiting supplier part delivery',
    panelsEs: '2 piezas en camino · 411,09 € IVA incl.',
    panelsEn: '2 parts in transit · €411.09 incl. VAT',
    waPreviewEs: '“Hola AutoParts Iberia, consultamos por el pedido del 06 dic (9043 LMN)...”',
    waPreviewEn: '“Hi AutoParts Iberia, checking ETA for our order from Dec 06 (9043 LMN)...”',
  },
];

const HERO_BAYS = [
  { id: 'Recepción', es: 'Recepción', en: 'Reception' },
  { id: 'Zona chapa', es: 'Zona chapa', en: 'Body bay' },
  { id: 'Preparación', es: 'Preparación', en: 'Prep bay' },
  { id: 'Cabina pintura', es: 'Cabina pintura', en: 'Paint booth' },
  { id: 'Campa exterior', es: 'Campa exterior', en: 'Outdoor lot' },
  { id: 'Listo entrega', es: 'Listo entrega', en: 'Ready' },
];

export const LandingHero: React.FC<LandingHeroProps> = ({
  lang,
  onEnterApp,
  onOpenSignUp,
}) => {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [bayByPlate, setBayByPlate] = useState<Record<string, string>>(() => ({
    '6612 HVB': 'Cabina pintura',
    '4821 MKL': 'Zona chapa',
    '9043 LMN': 'Campa exterior',
  }));
  const [orderedPlates, setOrderedPlates] = useState<Record<string, boolean>>({});

  const activeVeh = PREVIEW_VEHICLES[selectedIdx];
  const currentBay = bayByPlate[activeVeh.plate] || activeVeh.defaultBay;
  const currentBayLabel =
    HERO_BAYS.find((b) => b.id === currentBay)?.[lang] || currentBay;
  const isOrdered = Boolean(orderedPlates[activeVeh.plate]);

  const capabilities =
    lang === 'en'
      ? [
          'Audatex & GT Motive PDF',
          '3-Supplier Quote Compare',
          'Bay & Key Tracking',
          '18-Zone A4 Bodywork Sheet',
          '1-Click WhatsApp Updates',
          'CSV / ERP Billing Export',
        ]
      : [
          'PDF Audatex y GT Motive',
          'Comparativa de recambistas',
          'Ubicación y llaves',
          'Hoja A4 de 18 zonas',
          'Avisos por WhatsApp',
          'Exportación CSV para ERP',
        ];

  return (
    <section className="bg-white pt-10 sm:pt-14 pb-16 sm:pb-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Centered Cal.com-inspired Hero Copy */}
        <div className="max-w-[920px] mx-auto text-center">
          {/* Compact Top Pill Badge */}
          <div className="inline-flex items-center gap-2 min-h-8 py-1 pl-1.5 pr-3 rounded-xl border border-[#e4e6ea] bg-white text-[12px] sm:text-[12.5px] font-medium text-[#3e434b] leading-snug shadow-[0_1px_2px_rgba(13,15,18,0.03)] max-w-full">
            <span className="inline-flex items-center h-5.5 px-2 rounded-lg bg-[#f3f4f6] text-[10px] font-bold tracking-[0.06em] uppercase text-[#0d0f12] shrink-0">
              {lang === 'en' ? 'NEW' : 'NUEVO'}
            </span>
            <span className="text-left sm:text-center">
              {lang === 'en'
                ? 'Shop-floor companion · Works alongside your ERP'
                : 'Capa operativa de taller · Compatible con tu ERP'}
            </span>
          </div>

          {/* Crisp Display Headline with Static Inline Workshop Chips */}
          <h1 className="mt-7 text-[38px] sm:text-[56px] lg:text-[68px] font-bold tracking-[-0.035em] leading-[1.08] text-[#111315] balance">
            {lang === 'en' ? (
              <>
                <span className="inline-flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-2">
                  <span>Every</span>
                  <span className="inline-flex items-center px-2.5 py-1.5 rounded-2xl bg-[#f4f4f5] border border-[#e4e6ea] shadow-[0_1px_2px_rgba(13,15,18,0.04)] align-middle translate-y-[-2px]">
                    <Matricula valor="6612 HVB" tamano="lg" />
                  </span>
                  <span>in your shop,</span>
                </span>
                <br className="hidden sm:block" />
                <span className="inline-flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-2 mt-1 sm:mt-1.5">
                  <span>under</span>
                  <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#f4f4f5] border border-[#e4e6ea] text-[15px] sm:text-[18px] font-semibold tracking-[-0.01em] text-[#111315] shadow-[0_1px_2px_rgba(13,15,18,0.04)] align-middle translate-y-[-2px]">
                    <span className="w-2 h-2 rounded-full bg-[#15803d] shrink-0" aria-hidden="true" />
                    <span>Paint booth</span>
                    <span className="font-data text-[13px] sm:text-[14px] text-[#69707b] bg-white px-2 py-0.5 rounded-lg border border-[#e4e6ea]">
                      #04
                    </span>
                  </span>
                  <span>one clear view.</span>
                </span>
              </>
            ) : (
              <>
                <span className="inline-flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-2">
                  <span>Cada</span>
                  <span className="inline-flex items-center px-2.5 py-1.5 rounded-2xl bg-[#f4f4f5] border border-[#e4e6ea] shadow-[0_1px_2px_rgba(13,15,18,0.04)] align-middle translate-y-[-2px]">
                    <Matricula valor="6612 HVB" tamano="lg" />
                  </span>
                  <span>en tu taller,</span>
                </span>
                <br className="hidden sm:block" />
                <span className="inline-flex flex-wrap items-center justify-center gap-x-3 sm:gap-x-4 gap-y-2 mt-1 sm:mt-1.5">
                  <span>bajo</span>
                  <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#f4f4f5] border border-[#e4e6ea] text-[15px] sm:text-[18px] font-semibold tracking-[-0.01em] text-[#111315] shadow-[0_1px_2px_rgba(13,15,18,0.04)] align-middle translate-y-[-2px]">
                    <span className="w-2 h-2 rounded-full bg-[#15803d] shrink-0" aria-hidden="true" />
                    <span>Cabina</span>
                    <span className="font-data text-[13px] sm:text-[14px] text-[#69707b] bg-white px-2 py-0.5 rounded-lg border border-[#e4e6ea]">
                      #04
                    </span>
                  </span>
                  <span>un solo control.</span>
                </span>
              </>
            )}
          </h1>

          {/* Clear Product Subcopy */}
          <p className="mt-6 max-w-[640px] mx-auto text-[16px] sm:text-[18.5px] text-[#69707b] leading-[1.55] font-normal">
            {lang === 'en'
              ? 'Manage inspections, compare net supplier quotes, print 18-zone bodywork sheets, and send WhatsApp updates — without replacing your invoicing software.'
              : 'Inspecciones, comparativa real de recambistas, hojas A4 de carrocería y avisos por WhatsApp — sin cambiar tu programa de facturación ni tu gestoría.'}
          </p>

          {/* Dual Large Rounded-XL CTA Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={onEnterApp}
              className="inline-flex items-center justify-center gap-2.5 h-13 sm:h-14 px-7 rounded-xl bg-[#111315] hover:bg-[#23272e] text-white text-[15.5px] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_2px_8px_rgba(13,15,18,0.12)] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>
                {lang === 'en' ? 'Try interactive demo' : 'Probar demo interactiva'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenSignUp}
              className="inline-flex items-center justify-center gap-2 h-13 sm:h-14 px-7 rounded-xl bg-white hover:bg-[#f7f8fa] text-[#111315] text-[15.5px] font-semibold border border-[#d9dce1] shadow-[0_1px_3px_rgba(13,15,18,0.05)] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>{lang === 'en' ? 'Create free account' : 'Crear cuenta de taller'}</span>
            </button>
          </div>

          {/* Quiet Reassurance Line */}
          <p className="mt-4 text-[12.5px] text-[#69707b]">
            {lang === 'en'
              ? 'No credit card required · Browser-based on Mac, Windows, iPad & mobile · Exports to any ERP'
              : 'Sin permanencia · Sin instalar nada en Windows · Funciona en Mac, PC, tablet y móvil'}
          </p>
        </div>

        {/* Interactive Product Preview Window (Cal.com Framed macOS Browser Aesthetic) */}
        <div className="mt-12 sm:mt-16 rounded-[28px] bg-gradient-to-b from-[#f1f2f4] via-[#eaedf0] to-[#e3e6ea] p-3 sm:p-6 lg:p-8 ring-1 ring-black/[0.06]">
          <div className="rounded-[20px] bg-white ring-1 ring-black/[0.08] shadow-[0_20px_50px_rgba(13,15,18,0.10)] overflow-hidden">
            {/* macOS Window Chrome */}
            <div className="h-11 px-4 bg-[#fafafa] border-b border-[#eceef2] flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-[#e5e7eb] ring-1 ring-black/[0.08]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#e5e7eb] ring-1 ring-black/[0.08]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#e5e7eb] ring-1 ring-black/[0.08]" />
              </div>

              <div className="flex items-center gap-2 h-7 px-3.5 rounded-lg bg-white border border-[#e4e6ea] text-[12px] font-data text-[#69707b] max-w-[260px] w-full justify-center truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-[#15803d] shrink-0" />
                <span className="truncate">bielify.app / ficha / {activeVeh.plate}</span>
              </div>

              <button
                type="button"
                onClick={onEnterApp}
                className="hidden sm:inline-flex items-center gap-1 text-[12px] font-semibold text-[#111315] hover:text-[#1d4ed8] transition-colors shrink-0 cursor-pointer"
              >
                <span>{lang === 'en' ? 'Open full app' : 'Abrir app'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Interactive 3-Column Mini-Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#eff1f4]">
              {/* Column 1: Vehicles in Workshop List */}
              <div className="lg:col-span-4 p-4 sm:p-5 bg-[#fcfcfd] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#69707b]">
                    {lang === 'en' ? 'Vehicles in shop' : 'Coches en el taller'}
                  </span>
                  <span className="text-[11px] font-data text-[#98a0ab]">
                    {lang === 'en' ? 'Click to inspect' : 'Pulsa una matrícula'}
                  </span>
                </div>

                <div className="space-y-2">
                  {PREVIEW_VEHICLES.map((veh, idx) => {
                    const active = idx === selectedIdx;
                    const bayId = bayByPlate[veh.plate] || veh.defaultBay;
                    const bayText =
                      HERO_BAYS.find((b) => b.id === bayId)?.[lang] || bayId;
                    return (
                      <button
                        key={veh.plate}
                        type="button"
                        onClick={() => setSelectedIdx(idx)}
                        className={`w-full text-left p-3 rounded-2xl transition-all cursor-pointer ${
                          active
                            ? 'bg-white ring-1 ring-[#111315]/15 shadow-[0_4px_14px_rgba(13,15,18,0.06)]'
                            : 'bg-transparent hover:bg-white/80 ring-1 ring-transparent hover:ring-black/[0.05]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Matricula valor={veh.plate} tamano="sm" />
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                              veh.statusTone === 'late'
                                ? 'bg-[#fef2f2] text-[#c8231c]'
                                : veh.statusTone === 'ok'
                                ? 'bg-[#eefbf3] text-[#15803d]'
                                : 'bg-[#eff4ff] text-[#1e40af]'
                            }`}
                          >
                            {veh.statusTone === 'late' && (
                              <AlertTriangle className="w-3 h-3" />
                            )}
                            <span>{lang === 'en' ? veh.statusEn : veh.statusEs}</span>
                          </span>
                        </div>
                        <div className="mt-2 text-[13.5px] font-semibold text-[#111315] truncate">
                          {veh.model}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[11.5px] text-[#69707b]">
                          <span className="inline-flex items-center gap-1 font-medium text-[#3e434b]">
                            <MapPin className="w-3 h-3 text-[#1d4ed8]" />
                            {bayText}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-data">
                            <KeyRound className="w-3 h-3 text-[#98a0ab]" />
                            {veh.keyTag}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Column 2: Active Bay + Live Supplier Quotes */}
              <div className="lg:col-span-5 p-4 sm:p-5 bg-white space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-[15px] font-semibold text-[#111315]">
                      {activeVeh.model}
                    </div>
                    <div className="text-[12px] text-[#69707b]">{activeVeh.client}</div>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#f4f4f5] text-[12px] font-medium text-[#111315]">
                    <MapPin className="w-3.5 h-3.5 text-[#1d4ed8]" />
                    <span>{currentBayLabel}</span>
                    <span className="text-[#98a0ab]">·</span>
                    <span className="font-data text-[#69707b]">{activeVeh.keyTag}</span>
                  </div>
                </div>

                {/* Interactive Bay Switcher Pills */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#69707b]">
                    {lang === 'en' ? 'Move vehicle bay' : 'Cambiar ubicación en taller'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {HERO_BAYS.map((b) => {
                      const active = currentBay === b.id;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() =>
                            setBayByPlate((prev) => ({ ...prev, [activeVeh.plate]: b.id }))
                          }
                          className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#111315] text-white font-semibold'
                              : 'bg-[#f4f4f5] text-[#3e434b] hover:bg-[#e7e9ed]'
                          }`}
                        >
                          {b[lang]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Supplier Quotes Comparison */}
                <div className="pt-1 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="font-semibold text-[#111315] truncate">
                      {lang === 'en' ? activeVeh.partNameEn : activeVeh.partNameEs}
                    </span>
                    <span className="text-[#69707b] shrink-0">
                      {lang === 'en' ? 'incl. 21% VAT' : 'IVA 21 % incl.'}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {activeVeh.quotes.map((qt) => (
                      <div
                        key={qt.supplier}
                        className={`px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 ${
                          qt.best
                            ? 'bg-white ring-1 ring-[#1d4ed8]/60 shadow-[0_2px_10px_rgba(29,78,216,0.08)]'
                            : 'bg-[#f4f4f5]/80'
                        }`}
                      >
                        <span className="text-[12.5px] font-medium text-[#111315] truncate">
                          {qt.supplier}
                        </span>
                        {qt.best ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#eefbf3] text-[#15803d] text-[11px] font-semibold whitespace-nowrap shrink-0">
                            ✓ {lang === 'en' ? 'Best price' : 'Mejor precio'}
                          </span>
                        ) : (
                          <span className="font-data text-[11px] text-[#69707b] whitespace-nowrap shrink-0">
                            {qt.delta}
                          </span>
                        )}
                        <div className="text-right shrink-0">
                          <div className="font-data text-[13px] font-semibold text-[#111315] tabular">
                            {qt.totalVat}
                          </div>
                          <div className="font-data text-[10.5px] text-[#69707b] tabular">
                            {qt.net} {lang === 'en' ? 'net' : 'sin IVA'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Column 3: Bodywork + WhatsApp + ERP Handoff */}
              <div className="lg:col-span-3 p-4 sm:p-5 bg-[#fcfcfd] flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="p-3 rounded-2xl bg-white ring-1 ring-black/[0.06] space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.05em] text-[#69707b]">
                      <span>{lang === 'en' ? 'Bodywork sheet' : 'Hoja de chapa'}</span>
                      <FileText className="w-3.5 h-3.5 text-[#1d4ed8]" />
                    </div>
                    <div className="text-[12.5px] font-semibold text-[#111315]">
                      {lang === 'en' ? activeVeh.panelsEn : activeVeh.panelsEs}
                    </div>
                    <p className="text-[11.5px] text-[#69707b] leading-snug">
                      {lang === 'en' ? activeVeh.bodyworkEn : activeVeh.bodyworkEs}
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-white ring-1 ring-black/[0.06] space-y-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#15803d]">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{lang === 'en' ? '1-click WhatsApp' : 'WhatsApp listo'}</span>
                    </div>
                    <p className="text-[11.5px] text-[#3e434b] leading-snug italic">
                      {lang === 'en' ? activeVeh.waPreviewEn : activeVeh.waPreviewEs}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() =>
                      setOrderedPlates((prev) => ({
                        ...prev,
                        [activeVeh.plate]: !prev[activeVeh.plate],
                      }))
                    }
                    className={`w-full h-9 px-3.5 rounded-xl text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      isOrdered
                        ? 'bg-[#eefbf3] text-[#15803d] ring-1 ring-[#15803d]/25'
                        : 'bg-[#111315] hover:bg-[#23272e] text-white'
                    }`}
                  >
                    {isOrdered ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'en' ? 'Sent to Parts Orders' : 'Pasado a Pedidos'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'en' ? 'Order best quote' : 'Pedir mejor precio'}
                        </span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={onEnterApp}
                    className="w-full h-9 px-3.5 rounded-xl bg-white hover:bg-[#f4f4f5] text-[#111315] text-[12px] font-semibold ring-1 ring-black/[0.08] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#1d4ed8]" />
                    <span>
                      {lang === 'en' ? 'Export for billing ERP' : 'Exportar para facturar'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quiet Monochrome Capability Strip (Honest factual anchor, no fake logos) */}
        <div className="mt-10 sm:mt-12 text-center space-y-4">
          <p className="text-[12.5px] font-medium text-[#69707b]">
            {lang === 'en'
              ? 'Built for bodyshops and mechanical workshops running alongside any billing software'
              : 'Diseñado para talleres de chapa, pintura y mecánica junto a cualquier ERP de facturación'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5">
            {capabilities.map((cap) => (
              <span
                key={cap}
                className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#3e434b]/80"
              >
                {cap}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
