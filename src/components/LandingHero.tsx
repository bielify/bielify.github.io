import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  KeyRound,
  MapPin,
  MessageSquare,
  Package,
  Search,
  Wrench,
} from 'lucide-react';
import { Lang } from '../types/bielify';
import { Matricula } from './Matricula';

export interface LandingHeroProps {
  lang: Lang;
  onEnterApp: () => void;
  onOpenSignUp: () => void;
  onScrollToProducts?: () => void;
}

type DemoTab = 'inspecciones' | 'pedidos' | 'trabajos';

const TABS: DemoTab[] = ['inspecciones', 'pedidos', 'trabajos'];

export const LandingHero: React.FC<LandingHeroProps> = ({
  lang,
  onEnterApp,
  onOpenSignUp,
}) => {
  // Interactive live-app showcase state (auto-plays realistic clicks until user interacts)
  const [activeTab, setActiveTab] = useState<DemoTab>('inspecciones');
  const [userPaused, setUserPaused] = useState(false);
  const [tick, setTick] = useState(0);

  // Interactive states inside the live mini-app (can be clicked manually or triggered by auto-demo)
  const [selectedQuote, setSelectedQuote] = useState<0 | 1 | 2>(0);
  const [partOrdered, setPartOrdered] = useState(false);
  const [orderReceived, setOrderReceived] = useState(false);
  const [sheetPreviewLit, setSheetPreviewLit] = useState(false);

  // Subtle auto-choreography: selects quote -> clicks Pedir -> switches to Pedidos -> clicks Recibir -> switches to Work area -> highlights A4 sheet
  useEffect(() => {
    if (userPaused) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const id = window.setInterval(() => {
      setTick((t) => (t + 1) % 6);
    }, 2300);
    return () => window.clearInterval(id);
  }, [userPaused]);

  useEffect(() => {
    if (userPaused) return;
    if (tick === 0) {
      setActiveTab('inspecciones');
      setSelectedQuote(2);
      setPartOrdered(false);
    } else if (tick === 1) {
      setActiveTab('inspecciones');
      setSelectedQuote(0);
      setPartOrdered(true);
    } else if (tick === 2) {
      setActiveTab('pedidos');
      setOrderReceived(false);
    } else if (tick === 3) {
      setActiveTab('pedidos');
      setOrderReceived(true);
    } else if (tick === 4) {
      setActiveTab('trabajos');
      setSheetPreviewLit(false);
    } else if (tick === 5) {
      setActiveTab('trabajos');
      setSheetPreviewLit(true);
    }
  }, [tick, userPaused]);

  const handleManualTab = (tab: DemoTab) => {
    setUserPaused(true);
    setActiveTab(tab);
  };

  const tabLabel = (tab: DemoTab) => {
    if (tab === 'inspecciones') return lang === 'en' ? 'Inspections' : 'Inspecciones';
    if (tab === 'pedidos') return lang === 'en' ? 'Parts Orders' : 'Pedidos';
    return lang === 'en' ? 'Work area' : 'Área de trabajo';
  };

  const proofMetrics = [
    {
      value: '100 +',
      title: lang === 'en' ? 'Client inspections' : 'Inspecciones reales',
      detail:
        lang === 'en'
          ? 'Real client cars logged & tracked'
          : 'Coches reales de clientes gestionados',
    },
    {
      value: '240 +',
      title: lang === 'en' ? 'Parts ordered' : 'Piezas pedidas',
      detail:
        lang === 'en'
          ? 'Quoted, ordered & tracked by plate'
          : 'Presupuestadas y controladas por matrícula',
    },
    {
      value: '50000 + €',
      title: lang === 'en' ? 'Net parts volume' : 'Volumen neto gestionado',
      detail:
        lang === 'en'
          ? 'Tracked across workshop suppliers'
          : 'Compras netas de recambio sin IVA',
    },
    {
      value: '20 %',
      title: lang === 'en' ? 'Supplier discounts' : 'Descuento medio',
      detail:
        lang === 'en'
          ? 'Captured comparing live quotes'
          : 'Conseguido comparando recambistas',
    },
  ];

  return (
    <section className="bg-white pt-14 sm:pt-20 pb-16 sm:pb-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Centered Pure-Typography Hero Copy */}
        <div className="max-w-[920px] mx-auto text-center">
          <h1 className="text-[42px] sm:text-[60px] lg:text-[74px] font-bold tracking-[-0.035em] leading-[1.05] text-[#111315] balance">
            {lang === 'en' ? (
              <>
                Every car in your shop,
                <br className="hidden sm:block" /> under one clear view.
              </>
            ) : (
              <>
                Cada coche en tu taller,
                <br className="hidden sm:block" /> bajo un solo control.
              </>
            )}
          </h1>

          <p className="mt-6 max-w-[680px] mx-auto text-[16px] sm:text-[18.5px] text-[#69707b] leading-[1.55] font-normal">
            {lang === 'en'
              ? 'Save on one part and the month of software has already paid for itself. Compare supplier quotes, manage work orders, and keep your existing invoicing software.'
              : 'Ahorra en una sola pieza y el mes de software ya está pagado. Compara precios de recambistas, controla las órdenes de trabajo y mantén tu programa de facturación.'}
          </p>

          {/* Dual Large Pill CTA Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenSignUp}
              className="inline-flex items-center justify-center gap-2.5 h-13 sm:h-14 px-8 rounded-full bg-[#111315] hover:bg-[#23272e] text-white text-[15.5px] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_2px_8px_rgba(13,15,18,0.12)] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>
                {lang === 'en'
                  ? "Free month + we'll help you set it up"
                  : 'Mes gratis + te ayudamos a configurarlo'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onEnterApp}
              className="inline-flex items-center justify-center gap-2 h-13 sm:h-14 px-8 rounded-full bg-white hover:bg-[#f7f8fa] text-[#111315] text-[15.5px] font-semibold border border-[#d9dce1] shadow-[0_1px_3px_rgba(13,15,18,0.05)] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>
                {lang === 'en' ? 'Try live demo (no sign-up)' : 'Probar demo sin registro'}
              </span>
            </button>
          </div>

          {/* Quiet Reassurance Line */}
          <p className="mt-4 text-[12.5px] text-[#69707b]">
            {lang === 'en'
              ? 'Works alongside your accounting software · 30-day free Pro trial · Basic €19 / Pro €39'
              : 'Funciona junto a tu programa de facturación · 30 días gratis en Pro · Basic 19 € / Pro 39 €'}
          </p>
        </div>

        {/* Clean Soft-Gray Frame with Animated Live Bielify App Window */}
        <div className="mt-12 sm:mt-16 rounded-[20px] p-3 sm:p-5 lg:p-6 bg-[#f3f4f6] ring-1 ring-black/[0.06] overflow-hidden">
          {/* Framed Live Bielify Window (1:1 faithful to the real app UI) */}
          <div className="relative z-10 rounded-[16px] bg-[#fafafa] ring-1 ring-black/[0.08] shadow-[0_18px_48px_-16px_rgba(13,15,18,0.14)] overflow-hidden">
            {/* macOS Window Chrome */}
            <div className="h-11 px-4 bg-white/95 backdrop-blur-xs border-b border-[#e4e6ea] flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
              </div>

              <div className="flex items-center gap-2 h-7 px-3.5 rounded-full bg-[#f3f4f6] text-[12px] font-data text-[#69707b] max-w-[270px] w-full justify-center truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-[#15803d] shrink-0" />
                <span className="truncate">
                  bielify.app / {tabLabel(activeTab).toLowerCase()}
                </span>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setUserPaused((p) => !p)}
                  className="hidden sm:inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-[#f3f4f6] hover:bg-[#e5e7eb] text-[11px] font-medium text-[#3e434b] transition-colors cursor-pointer"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      userPaused ? 'bg-[#98a0ab]' : 'bg-[#1d4ed8] animate-pulse'
                    }`}
                  />
                  <span>
                    {userPaused
                      ? lang === 'en'
                        ? 'Resume tour'
                        : 'Reanudar'
                      : lang === 'en'
                      ? 'Live demo'
                      : 'En vivo'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onEnterApp}
                  className="hidden sm:inline-flex items-center gap-1 text-[12px] font-semibold text-[#111315] hover:text-[#1d4ed8] transition-colors cursor-pointer"
                >
                  <span>{lang === 'en' ? 'Open app' : 'Abrir app'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Real Bielify App Shell: Sidebar + TopBar + Live View */}
            <div className="grid grid-cols-1 md:grid-cols-12 min-h-[400px]">
              {/* Real Left Sidebar */}
              <aside className="md:col-span-3 lg:col-span-3 bg-white border-b md:border-b-0 md:border-r border-[#e4e6ea] p-3.5 sm:p-4 flex flex-col justify-between gap-4">
                <div className="space-y-4">
                  <div className="px-2 pt-0.5 flex items-center justify-between">
                    <span className="font-logo text-[18px] tracking-[0.01em] text-[#0d0f12] leading-none">
                      BIELIFY
                    </span>
                    <span className="md:hidden text-[11px] text-[#69707b]">
                      {lang === 'en' ? 'Tap a view' : 'Pulsa una vista'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="hidden md:block px-2.5 mb-1.5 text-[11px] font-medium text-[#98a0ab]">
                      {lang === 'en' ? 'Operations' : 'Operaciones'}
                    </div>
                    <div className="flex flex-wrap md:flex-nowrap md:flex-col gap-1.5 md:gap-1 p-0.5">
                      {TABS.map((tab) => {
                        const active = activeTab === tab;
                        const Icon =
                          tab === 'inspecciones'
                            ? ClipboardCheck
                            : tab === 'pedidos'
                            ? Package
                            : Wrench;
                        return (
                          <button
                            key={tab}
                            type="button"
                            onClick={() => handleManualTab(tab)}
                            className={`flex items-center gap-2 md:gap-2.5 px-2.5 md:px-3 py-1.5 md:py-2 rounded-full text-[12px] md:text-[13px] transition-all whitespace-nowrap cursor-pointer ${
                              active
                                ? 'bg-[#f3f4f6] text-[#0d0f12] font-semibold'
                                : 'text-[#3e434b] hover:bg-[#f7f8fa] font-medium'
                            }`}
                          >
                            <Icon
                              className={`w-3.5 h-3.5 md:w-4 md:h-4 shrink-0 ${
                                active ? 'text-[#0d0f12]' : 'text-[#69707b]'
                              }`}
                            />
                            <span>{tabLabel(tab)}</span>
                            <span className="ml-auto font-data text-[11px] md:text-[11.5px] text-[#69707b] tabular">
                              1
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="hidden md:block pt-3 border-t border-[#eff1f4] px-2 text-[11.5px] text-[#69707b] leading-snug">
                  {lang === 'en'
                    ? 'Click any tab or button — this is the real Bielify interface.'
                    : 'Pulsa cualquier pestaña o botón — es el interfaz real de Bielify.'}
                </div>
              </aside>

              {/* Main Workspace Area */}
              <div className="md:col-span-9 lg:col-span-9 flex flex-col bg-[#fafafa]">
                {/* Real TopBar inside preview */}
                <div className="h-12 px-4 sm:px-5 bg-white border-b border-[#e4e6ea] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-[13px] whitespace-nowrap">
                    <span className="font-logo text-[12.5px] tracking-[0.02em] text-[#69707b]">BIELIFY</span>
                    <span className="text-[#98a0ab]">/</span>
                    <span className="font-semibold text-[#0d0f12]">{tabLabel(activeTab)}</span>
                  </div>

                  <div className="hidden sm:flex items-center gap-2 h-8 px-3 rounded-full bg-[#f3f4f6] text-[12px] text-[#69707b] w-60">
                    <Search className="w-3.5 h-3.5 text-[#98a0ab] shrink-0" />
                    <span className="truncate">
                      {lang === 'en' ? 'Search plate, model, part…' : 'Buscar matrícula, pieza…'}
                    </span>
                  </div>
                </div>

                {/* Live Interactive Screen Content */}
                <div className="p-4 sm:p-5 space-y-4 flex-1">
                  {/* SCREEN 1: REAL INSPECCIONES VIEW */}
                  {activeTab === 'inspecciones' && (
                    <div className="space-y-3.5 animate-fade-in">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#0d0f12]">
                            {lang === 'en' ? 'Inspections' : 'Inspecciones'}
                          </h2>
                          <p className="text-[12px] text-[#69707b]">
                            {lang === 'en'
                              ? 'Compare supplier quotes with VAT and order in 1 click.'
                              : 'Compara precios de proveedor con IVA y pásalos a Pedidos en un clic.'}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 h-8 px-3.5 rounded-full bg-[#0d0f12] text-white text-[12px] font-semibold">
                          + {lang === 'en' ? 'New inspection' : 'Nueva inspección'}
                        </span>
                      </div>

                      {/* Exact Real Vehicle Inspection Card */}
                      <div className="rounded-[16px] bg-white shadow-[0_2px_14px_rgba(13,15,18,0.06)] overflow-hidden">
                        {/* Vehicle Header Row */}
                        <div className="px-4 py-3.5 border-b border-[#eff1f4] flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <Matricula valor="6612 HVB" tamano="md" />
                            <div className="min-w-0">
                              <div className="text-[14px] font-semibold text-[#0d0f12] truncate">
                                Cupra Formentor VZ{' '}
                                <span className="font-normal text-[#69707b] text-[12.5px]">
                                  · Mutua Madrileña · A. Ruiz
                                </span>
                              </div>
                              <div className="mt-0.5 flex items-center gap-2 text-[11.5px] text-[#69707b]">
                                <span className="inline-flex items-center gap-1 text-[#1e40af] font-medium">
                                  <MapPin className="w-3 h-3" />
                                  {lang === 'en' ? 'Prep bay' : 'Preparación'}
                                </span>
                                <span>·</span>
                                <span className="inline-flex items-center gap-1 font-data">
                                  <KeyRound className="w-3 h-3 text-[#98a0ab]" />
                                  #04
                                </span>
                              </div>
                            </div>
                          </div>
                          <span className="px-2.5 py-1 rounded-full border border-[#e4e6ea] text-[11.5px] font-medium text-[#3e434b] bg-white">
                            {lang === 'en' ? 'Dossier' : 'Ficha'}
                          </span>
                        </div>

                        {/* Part Quote Comparison Row (Exact Match to InspeccionesView) */}
                        <div className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
                          <div className="lg:col-span-4 min-w-0">
                            <div className="text-[13.5px] font-semibold text-[#0d0f12]">
                              {lang === 'en'
                                ? 'Front right Full LED headlight'
                                : 'Faro delantero derecho Full LED'}
                            </div>
                            <div className="text-[11.5px] font-data text-[#69707b] mt-0.5">
                              Ref. 5FF941008B · {lang === 'en' ? 'Ref:' : 'Perito:'} 510,00 €
                            </div>
                          </div>

                          <div className="lg:col-span-6 space-y-1.5">
                            {/* Quote 1 — Best Price */}
                            <button
                              type="button"
                              onClick={() => {
                                setUserPaused(true);
                                setSelectedQuote(0);
                                setPartOrdered(false);
                              }}
                              className={`w-full px-3 py-2 rounded-[8px] flex items-center justify-between gap-2 text-left transition-all duration-200 cursor-pointer ${
                                selectedQuote === 0
                                  ? 'bg-white ring-1 ring-[#1d4ed8] shadow-[0_2px_10px_rgba(29,78,216,0.10)]'
                                  : 'bg-white ring-1 ring-black/[0.06] hover:bg-[#f7f8fa]'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 transition-colors ${
                                    selectedQuote === 0
                                      ? 'border-[#1d4ed8] bg-[#1d4ed8] shadow-[inset_0_0_0_2px_white]'
                                      : 'border-[#d0d5dd] bg-white'
                                  }`}
                                />
                                <div className="min-w-0">
                                  <div className="text-[12.5px] font-semibold text-[#0d0f12] truncate">
                                    Recambios Levante
                                  </div>
                                  <div className="text-[10.5px] text-[#69707b] font-data">
                                    -15% dto.
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center justify-end gap-2.5 shrink-0">
                                <span className="px-2 py-0.5 rounded-full bg-[#eefbf3] text-[#15803d] text-[10.5px] font-semibold whitespace-nowrap shrink-0">
                                  ✓ {lang === 'en' ? 'Best price' : 'Mejor precio'}
                                </span>
                                <div className="text-right shrink-0 min-w-[82px]">
                                  <div className="font-data text-[13px] font-semibold text-[#0d0f12] tabular">
                                    431,97 €
                                  </div>
                                  <div className="font-data text-[10.5px] text-[#69707b] tabular">
                                    357,00 € {lang === 'en' ? 'net' : 'sin IVA'}
                                  </div>
                                </div>
                              </div>
                            </button>

                            {/* Quote 2 — Mid */}
                            <button
                              type="button"
                              onClick={() => {
                                setUserPaused(true);
                                setSelectedQuote(1);
                                setPartOrdered(false);
                              }}
                              className={`w-full px-3 py-2 rounded-[8px] flex items-center justify-between gap-2 text-left transition-all duration-200 cursor-pointer ${
                                selectedQuote === 1
                                  ? 'bg-white ring-1 ring-[#1d4ed8] shadow-[0_2px_10px_rgba(29,78,216,0.10)]'
                                  : 'bg-white ring-1 ring-black/[0.06] hover:bg-[#f7f8fa]'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 transition-colors ${
                                    selectedQuote === 1
                                      ? 'border-[#1d4ed8] bg-[#1d4ed8] shadow-[inset_0_0_0_2px_white]'
                                      : 'border-[#d0d5dd] bg-white'
                                  }`}
                                />
                                <div className="min-w-0">
                                  <div className="text-[12.5px] font-medium text-[#3e434b] truncate">
                                    AutoParts Iberia
                                  </div>
                                  <div className="text-[10.5px] text-[#98a0ab] font-data">
                                    -13,5% dto.
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center justify-end gap-2.5 shrink-0">
                                <span className="px-2 py-0.5 rounded-full bg-[#f3f4f6] font-data text-[10.5px] text-[#69707b] whitespace-nowrap shrink-0">
                                  +33,88 €
                                </span>
                                <div className="text-right shrink-0 min-w-[82px]">
                                  <div className="font-data text-[12.5px] font-medium text-[#3e434b] tabular">
                                    465,85 €
                                  </div>
                                  <div className="font-data text-[10.5px] text-[#98a0ab] tabular">
                                    385,00 € {lang === 'en' ? 'net' : 'sin IVA'}
                                  </div>
                                </div>
                              </div>
                            </button>

                            {/* Quote 3 — Highest */}
                            <button
                              type="button"
                              onClick={() => {
                                setUserPaused(true);
                                setSelectedQuote(2);
                                setPartOrdered(false);
                              }}
                              className={`w-full px-3 py-2 rounded-[8px] flex items-center justify-between gap-2 text-left transition-all duration-200 cursor-pointer ${
                                selectedQuote === 2
                                  ? 'bg-white ring-1 ring-[#1d4ed8] shadow-[0_2px_10px_rgba(29,78,216,0.10)]'
                                  : 'bg-white ring-1 ring-black/[0.06] hover:bg-[#f7f8fa]'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 transition-colors ${
                                    selectedQuote === 2
                                      ? 'border-[#1d4ed8] bg-[#1d4ed8] shadow-[inset_0_0_0_2px_white]'
                                      : 'border-[#d0d5dd] bg-white'
                                  }`}
                                />
                                <div className="min-w-0">
                                  <div className="text-[12.5px] font-medium text-[#3e434b] truncate">
                                    Recambios Oficial VAG
                                  </div>
                                  <div className="text-[10.5px] text-[#98a0ab] font-data">
                                    -12% dto.
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center justify-end gap-2.5 shrink-0">
                                <span className="px-2 py-0.5 rounded-full bg-[#f3f4f6] font-data text-[10.5px] text-[#69707b] whitespace-nowrap shrink-0">
                                  +66,36 €
                                </span>
                                <div className="text-right shrink-0 min-w-[82px]">
                                  <div className="font-data text-[12.5px] font-medium text-[#3e434b] tabular">
                                    498,33 €
                                  </div>
                                  <div className="font-data text-[10.5px] text-[#98a0ab] tabular">
                                    411,84 € {lang === 'en' ? 'net' : 'sin IVA'}
                                  </div>
                                </div>
                              </div>
                            </button>
                          </div>

                          <div className="lg:col-span-2 flex lg:flex-col items-center lg:items-end justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setUserPaused(true);
                                setPartOrdered((v) => !v);
                              }}
                              className={`h-8 px-4 rounded-full text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 transition-all duration-200 cursor-pointer whitespace-nowrap ${
                                partOrdered
                                  ? 'bg-[#eefbf3] text-[#15803d] ring-1 ring-[#15803d]/30 scale-[1.02]'
                                  : 'bg-[#0d0f12] hover:bg-[#23272e] text-white active:scale-95'
                              }`}
                            >
                              {partOrdered ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>{lang === 'en' ? 'Ordered' : 'Pedido'}</span>
                                </>
                              ) : (
                                <span>{lang === 'en' ? 'Order' : 'Pedir'}</span>
                              )}
                            </button>
                            <span className="font-data text-[10.5px] text-[#69707b] tabular">
                              {selectedQuote === 0
                                ? '431,97 €'
                                : selectedQuote === 1
                                ? '465,85 €'
                                : '498,33 €'}
                            </span>
                            <span className="text-[10.5px] font-medium text-[#15803d] text-right leading-tight">
                              {lang === 'en'
                                ? 'Saves €66.36 — pays for 3+ months'
                                : 'Ahorras 66,36 € — paga 3+ meses'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SCREEN 2: REAL PEDIDOS VIEW */}
                  {activeTab === 'pedidos' && (
                    <div className="space-y-3.5 animate-fade-in">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#0d0f12]">
                            {lang === 'en' ? 'Parts Orders' : 'Pedidos'}
                          </h2>
                          <p className="text-[12px] text-[#69707b]">
                            {lang === 'en'
                              ? 'Grouped by vehicle. Mark delivered or chase delays in 1 click.'
                              : 'Agrupados por coche. Marca recibido o reclama retrasos en 1 clic.'}
                          </p>
                        </div>
                        <div className="inline-flex p-0.5 rounded-full bg-[#f3f4f6] text-[11.5px]">
                          <span className="px-2.5 py-1 rounded-full bg-white text-[#0d0f12] font-semibold shadow-xs">
                            {lang === 'en' ? 'In transit 1' : 'En camino 1'}
                          </span>
                          <span className="px-2.5 py-1 text-[#69707b]">
                            {lang === 'en' ? 'Overdue 0' : 'Con retraso 0'}
                          </span>
                        </div>
                      </div>

                      <div className="rounded-[16px] bg-white shadow-[0_2px_14px_rgba(13,15,18,0.06)] overflow-hidden divide-y divide-[#eff1f4]">
                        <div className="px-4 py-2.5 text-[12px] font-semibold text-[#0d0f12] flex items-center gap-2">
                          <span>{lang === 'en' ? 'Friday, 11 December' : 'Viernes, 11 de diciembre'}</span>
                          <span className="font-normal text-[#69707b]">
                            {lang === 'en' ? '1 car · 1 part' : '1 coche · 1 pieza'}
                          </span>
                        </div>

                        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-3">
                            <Matricula valor="6612 HVB" tamano="md" />
                            <div>
                              <div className="text-[13.5px] font-semibold text-[#0d0f12]">
                                Cupra Formentor VZ
                              </div>
                              <div className="text-[11.5px] text-[#69707b]">
                                {lang === 'en' ? '1 part · Prep bay · #04' : '1 pieza · Preparación · #04'}
                              </div>
                            </div>
                          </div>
                          <div className="text-right font-data tabular">
                            <div className="text-[13.5px] font-semibold text-[#0d0f12]">275,64 €</div>
                            <div className="text-[11px] text-[#69707b]">227,80 € base</div>
                          </div>
                        </div>

                        <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold text-[#0d0f12]">
                              {lang === 'en' ? 'Front left fender' : 'Aleta delantera izquierda'}
                            </div>
                            <div className="text-[11.5px] text-[#69707b] font-data">
                              Recambios Oficial VAG · 5FF821105 · -15%
                            </div>
                          </div>

                          <span
                            className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold transition-colors ${
                              orderReceived
                                ? 'bg-[#eefbf3] text-[#15803d]'
                                : 'bg-[#eff4ff] text-[#1e40af]'
                            }`}
                          >
                            {orderReceived
                              ? lang === 'en'
                                ? '✓ Received today'
                                : '✓ Recibido hoy'
                              : lang === 'en'
                              ? 'In transit · 2d'
                              : 'En camino · 2d'}
                          </span>

                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 h-8 px-3 rounded-full border border-[#e4e6ea] text-[12px] font-medium text-[#3e434b] bg-white">
                              <MessageSquare className="w-3.5 h-3.5 text-[#15803d]" />
                              <span>{lang === 'en' ? 'Chase' : 'Reclamar'}</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setUserPaused(true);
                                setOrderReceived((v) => !v);
                              }}
                              className={`inline-flex items-center gap-1 h-8 px-3.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${
                                orderReceived
                                  ? 'bg-[#eefbf3] text-[#15803d] ring-1 ring-[#15803d]/30'
                                  : 'bg-[#0d0f12] hover:bg-[#23272e] text-white active:scale-95'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>
                                {orderReceived
                                  ? lang === 'en'
                                    ? 'Received'
                                    : 'Recibido'
                                  : lang === 'en'
                                  ? 'Receive'
                                  : 'Recibir'}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SCREEN 3: REAL ÁREA DE TRABAJO VIEW */}
                  {activeTab === 'trabajos' && (
                    <div className="space-y-3.5 animate-fade-in">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="text-[19px] font-semibold tracking-[-0.02em] text-[#0d0f12]">
                            {lang === 'en' ? 'Work area' : 'Área de trabajo'}
                          </h2>
                          <p className="text-[12px] text-[#69707b]">
                            {lang === 'en'
                              ? 'Assign technicians, calculate 0.5 blend panels, and print 1-page A4 sheets.'
                              : 'Asigna técnico, calcula difuminados (0,5) e imprime hojas A4 para cabina.'}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 h-8 px-3.5 rounded-full bg-[#0d0f12] text-white text-[12px] font-semibold">
                          + {lang === 'en' ? 'New sheet' : 'Nueva hoja'}
                        </span>
                      </div>

                      <div className="rounded-[16px] bg-white shadow-[0_2px_14px_rgba(13,15,18,0.06)] overflow-hidden divide-y divide-[#eff1f4]">
                        <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <Matricula valor="6612 HVB" tamano="md" />
                            <div className="min-w-0">
                              <div className="text-[14px] font-semibold text-[#0d0f12]">
                                Cupra Formentor VZ{' '}
                                <span className="font-normal text-[#69707b] text-[12.5px]">
                                  · {lang === 'en' ? 'Tech:' : 'Técnico:'}{' '}
                                  <strong className="font-medium text-[#3e434b]">Miguel Ángel</strong>
                                </span>
                              </div>
                              <div className="text-[11.5px] text-[#69707b] mt-0.5">
                                {lang === 'en'
                                  ? 'Due Today · 2.5 panels · Prep bay · #04'
                                  : 'Entrega Hoy · 2,5 piezas · Preparación · #04'}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setUserPaused(true);
                                setSheetPreviewLit((v) => !v);
                              }}
                              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${
                                sheetPreviewLit
                                  ? 'bg-[#eff4ff] text-[#1e40af] ring-1 ring-[#1d4ed8]/30'
                                  : 'border border-[#d0d5dd] bg-white hover:bg-[#f7f8fa] text-[#0d0f12]'
                              }`}
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>{lang === 'en' ? 'View A4 sheet' : 'Ver hoja'}</span>
                            </button>
                            <span className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-[#0d0f12] text-white text-[12px] font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{lang === 'en' ? 'Finish' : 'Terminar'}</span>
                            </span>
                          </div>
                        </div>

                        <div className="px-4 py-3.5 space-y-1.5">
                          <div className="text-[12.5px] text-[#3e434b] leading-relaxed">
                            <span>{lang === 'en' ? 'Front L fender' : 'Aleta del. izquierda'}</span>{' '}
                            <span className="font-data text-[11px] font-semibold text-[#1e40af]">
                              ({lang === 'en' ? 'REPL/PAINT' : 'SUST/PINT'})
                            </span>{' '}
                            · <span>{lang === 'en' ? 'Front bumper' : 'Paragolpes delantero'}</span>{' '}
                            <span className="font-data text-[11px] font-semibold text-[#1e40af]">
                              ({lang === 'en' ? 'REP/PAINT' : 'REP/PINT'})
                            </span>{' '}
                            · <span>{lang === 'en' ? 'Front L door' : 'Puerta del. izquierda'}</span>{' '}
                            <span className="font-data text-[11px] font-semibold text-[#1e40af]">
                              ({lang === 'en' ? 'BLEND · 0.5' : 'DIFUM · 0,5'})
                            </span>
                          </div>
                          <p className="text-[12px] text-[#69707b] italic">
                            {lang === 'en'
                              ? '“Check new fender alignment before entering paint booth.”'
                              : '“Revisar ajuste de aleta nueva antes de pasar a cabina.”'}
                          </p>
                          {sheetPreviewLit && (
                            <div className="mt-2 pt-2 border-t border-[#eff1f4] flex items-center justify-between text-[12px] text-[#1e40af] font-medium animate-fade-in">
                              <span>
                                ✓{' '}
                                {lang === 'en'
                                  ? 'Single-page A4 sheet ready to print (18-zone schematic + 2.5 panels)'
                                  : 'Hoja A4 en 1 página lista para imprimir (esquema 18 zonas + 2,5 piezas)'}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Proven in a Real Workshop — 6-Month Analytics & Speed Proof */}
        <div className="mt-10 sm:mt-14 rounded-[16px] bg-white ring-1 ring-black/[0.08] shadow-[0_2px_14px_rgba(13,15,18,0.04)] overflow-hidden">
          {/* Top Key Statement Strip */}
          <div className="px-6 py-5 sm:px-7 sm:py-6 bg-[#f8f9fb] border-b border-black/[0.07]">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#525866]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#15803d]" aria-hidden="true" />
                <span>
                  {lang === 'en'
                    ? '6 months tested in a real workshop'
                    : '6 meses probado en un taller real'}
                </span>
              </div>
              <h2 className="font-heading text-[20px] sm:text-[23px] font-bold tracking-[-0.025em] text-[#111315] leading-snug">
                {lang === 'en'
                  ? '5× faster from paperwork to screen — every active car in one clear view.'
                  : '5× más rápido del papel a la pantalla — todos tus coches en una sola vista.'}
              </h2>
            </div>
          </div>

          {/* 4-Column Real Proof Analytics (hairline grid, clean on 2x2 mobile & 4x1 desktop) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-black/[0.07]">
            {proofMetrics.map((item) => (
              <div
                key={item.value}
                className="bg-white px-5 py-5 sm:px-6 sm:py-6 flex flex-col gap-1"
              >
                <div className="font-heading text-[28px] sm:text-[32px] font-bold tracking-[-0.035em] text-[#111315] tabular leading-none">
                  {item.value}
                </div>
                <div className="mt-1 text-[13.5px] font-semibold text-[#111315] leading-snug">
                  {item.title}
                </div>
                <p className="text-[12.5px] text-[#69707b] leading-snug">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>

        {/* 3 Core Positioning Arguments from Workshop Sales Playbook */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title:
                lang === 'en'
                  ? 'Save on one part — pay for the month'
                  : 'Ahorra en una pieza — paga el mes',
              body:
                lang === 'en'
                  ? 'Enter 3+ supplier prices for the same part and see the best discount immediately. Your first order covers the subscription.'
                  : 'Introduce varios precios para la misma pieza y detecta al instante el mejor descuento. El primer pedido ya amortiza la cuota.',
            },
            {
              title:
                lang === 'en'
                  ? 'Every car in the bay, zero guesswork'
                  : 'Cada coche en el taller, sin memoria ni folios',
              body:
                lang === 'en'
                  ? 'Intake inspection, damage diagram, parts, technician work order, and completion — all inside one vehicle record.'
                  : 'Recepción, esquema de daños, recambios, orden para el técnico y entrega — todo unido en la ficha del coche.',
            },
            {
              title:
                lang === 'en'
                  ? 'Works alongside your accounting'
                  : 'Funciona junto a tu facturación actual',
              body:
                lang === 'en'
                  ? 'Nothing to change — keep the invoicing software you already use and bring clear daily order to how you handle cars.'
                  : 'No cambies tu programa de facturas — Bielify ordena el día a día del taller y exporta resúmenes listos para tu gestoría.',
            },
          ].map((arg) => (
            <div
              key={arg.title}
              className="rounded-[16px] bg-white ring-1 ring-black/[0.08] px-5 py-5 space-y-1.5"
            >
              <h3 className="font-heading text-[16px] font-semibold tracking-[-0.02em] text-[#111315] leading-snug">
                {arg.title}
              </h3>
              <p className="text-[13.5px] text-[#525866] leading-relaxed">{arg.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
