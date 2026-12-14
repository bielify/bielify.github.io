import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Coffee,
  FileText,
  KeyRound,
  Layers,
  MapPin,
  MessageSquare,
  Package,
  Search,
  Wrench,
} from 'lucide-react';
import desktopBackdrop from '../assets/desktop-backdrop.webp';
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
  const [selectedQuote, setSelectedQuote] = useState<0 | 1>(0);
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
      setSelectedQuote(1);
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

  const realMetrics = [
    {
      icon: Clock,
      stat: lang === 'en' ? '15 min → < 1 min' : '15 min → < 1 min',
      label:
        lang === 'en'
          ? 'Log a vehicle, client & parts'
          : 'Anotar un coche, cliente y piezas',
      detail:
        lang === 'en'
          ? 'No more handwriting 15 minutes per car on loose paper sheets.'
          : 'Sin pasar 15 minutos apuntando cada coche y sus piezas en folios sueltos.',
    },
    {
      icon: Search,
      stat: lang === 'en' ? '10–15 min → 5 sec' : '10–15 min → 5 seg',
      label:
        lang === 'en'
          ? 'Answer any call on the spot'
          : 'Encontrar cualquier pieza al teléfono',
      detail:
        lang === 'en'
          ? 'When a client or supplier calls, see part, price & status immediately.'
          : 'Cuando llaman por un coche, ves pieza, precio y estado al instante.',
    },
    {
      icon: Layers,
      stat: lang === 'en' ? '10–15 cars' : '10–15 coches',
      label:
        lang === 'en'
          ? 'Up to 20 parts per car, zero chaos'
          : 'Hasta 20 piezas por coche, sin caos',
      detail:
        lang === 'en'
          ? 'Manage 10–15 active cars with 3 to 20 parts each without losing a single one.'
          : 'Lleva 10–15 coches activos con de 3 a 20 piezas cada uno sin perder ni una.',
    },
    {
      icon: Coffee,
      stat: lang === 'en' ? '30–40 min / day' : '30–40 min / día',
      label:
        lang === 'en'
          ? 'Back to real work — and your coffee'
          : 'Tiempo recuperado cada jornada',
      detail:
        lang === 'en'
          ? 'Stop burning half an hour digging through folders and enjoy a calm desk.'
          : 'Deja de perder media hora buscando papeles y tómate el café tranquilo.',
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

          <p className="mt-6 max-w-[650px] mx-auto text-[16px] sm:text-[18.5px] text-[#69707b] leading-[1.55] font-normal">
            {lang === 'en'
              ? 'Log a vehicle in under a minute, compare real supplier quotes with VAT, track every ordered part, and print clean A4 bodywork sheets — without paper chaos.'
              : 'Anota un coche en menos de un minuto, compara precios reales de recambistas con IVA, controla cada pedido e imprime hojas A4 de chapa — sin perder tiempo entre papeles.'}
          </p>

          {/* Dual Large Pill CTA Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <button
              type="button"
              onClick={onEnterApp}
              className="inline-flex items-center justify-center gap-2.5 h-13 sm:h-14 px-8 rounded-full bg-[#111315] hover:bg-[#23272e] text-white text-[15.5px] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_2px_8px_rgba(13,15,18,0.12)] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>
                {lang === 'en' ? 'Try interactive demo' : 'Probar demo interactiva'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenSignUp}
              className="inline-flex items-center justify-center gap-2 h-13 sm:h-14 px-8 rounded-full bg-white hover:bg-[#f7f8fa] text-[#111315] text-[15.5px] font-semibold border border-[#d9dce1] shadow-[0_1px_3px_rgba(13,15,18,0.05)] transition-all cursor-pointer whitespace-nowrap"
            >
              <span>{lang === 'en' ? 'Create workshop account' : 'Crear cuenta de taller'}</span>
            </button>
          </div>

          {/* Quiet Reassurance Line */}
          <p className="mt-4 text-[12.5px] text-[#69707b]">
            {lang === 'en'
              ? 'Free interactive demo · One flat €20/mo plan · Works in browser on Mac, Windows, tablet & mobile'
              : 'Demo gratis sin tarjeta · Un solo plan de 20 €/mes · Funciona en Mac, PC, tablet y móvil'}
          </p>
        </div>

        {/* Aesthetic Studio Desktop Backdrop with Real Bielify Interactive App Window */}
        <div
          className="mt-12 sm:mt-16 rounded-[20px] p-3 sm:p-6 lg:p-8 ring-1 ring-black/[0.08] relative overflow-hidden bg-cover bg-center shadow-[0_24px_70px_-24px_rgba(15,23,42,0.18)]"
          style={{ backgroundImage: `url(${desktopBackdrop})` }}
        >
          {/* Subtle studio glass glaze to keep crisp contrast */}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-black/[0.06]"
            aria-hidden="true"
          />

          {/* Framed Live Bielify Window (1:1 faithful to the real app UI) */}
          <div className="relative z-10 rounded-[16px] bg-[#fafafa] ring-1 ring-black/[0.10] shadow-[0_28px_70px_rgba(13,15,18,0.20)] overflow-hidden">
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
                    <span className="font-heading text-[18px] font-bold tracking-[0.02em] text-[#0d0f12] leading-none">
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
                    <span className="font-heading font-semibold text-[#69707b]">Bielify</span>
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

                          <div className="lg:col-span-6 space-y-2">
                            {/* Quote 1 */}
                            <button
                              type="button"
                              onClick={() => {
                                setUserPaused(true);
                                setSelectedQuote(0);
                                setPartOrdered(false);
                              }}
                              className={`w-full px-3 py-2.5 rounded-[8px] flex items-center justify-between gap-2 text-left transition-all duration-200 cursor-pointer ${
                                selectedQuote === 0
                                  ? 'bg-white ring-1 ring-[#1d4ed8] shadow-[0_2px_10px_rgba(29,78,216,0.10)]'
                                  : 'bg-[#f7f8fa] ring-1 ring-black/[0.05] hover:bg-[#f3f4f6]'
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
                              <span className="px-2 py-0.5 rounded-full bg-[#eefbf3] text-[#15803d] text-[10.5px] font-semibold whitespace-nowrap shrink-0">
                                ✓ {lang === 'en' ? 'Best price' : 'Mejor precio'}
                              </span>
                              <div className="text-right shrink-0">
                                <div className="font-data text-[13px] font-semibold text-[#0d0f12] tabular">
                                  431,97 €
                                </div>
                                <div className="font-data text-[10.5px] text-[#69707b] tabular">
                                  357,00 € {lang === 'en' ? 'net' : 'sin IVA'}
                                </div>
                              </div>
                            </button>

                            {/* Quote 2 */}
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
                                  : 'bg-[#f7f8fa] ring-1 ring-black/[0.04] hover:bg-[#f3f4f6]'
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
                                    Recambios Oficial VAG
                                  </div>
                                  <div className="text-[10.5px] text-[#98a0ab] font-data">
                                    -12% dto.
                                  </div>
                                </div>
                              </div>
                              <span className="px-2 py-0.5 rounded-full bg-[#f3f4f6] font-data text-[10.5px] text-[#69707b] whitespace-nowrap shrink-0">
                                +66,36 €
                              </span>
                              <div className="text-right shrink-0">
                                <div className="font-data text-[12.5px] font-medium text-[#3e434b] tabular">
                                  498,33 €
                                </div>
                                <div className="font-data text-[10.5px] text-[#98a0ab] tabular">
                                  411,84 € {lang === 'en' ? 'net' : 'sin IVA'}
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
                              {selectedQuote === 0 ? '431,97 €' : '498,33 €'}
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

        {/* Real Workshop Case Study Metrics Strip (Directly in Hero) */}
        <div className="mt-12 sm:mt-16 space-y-6">
          <div className="max-w-[760px] mx-auto text-center space-y-2">
            <span className="inline-flex items-center h-6 px-3 rounded-full bg-[#eff4ff] text-[#1e40af] text-[11.5px] font-semibold">
              {lang === 'en'
                ? 'Real workshop case · Built from the reception desk'
                : 'Caso real en taller · Nacido en recepción'}
            </span>
            <p className="text-[15px] sm:text-[16px] text-[#3e434b] leading-relaxed">
              {lang === 'en'
                ? 'When you juggle 10–15 cars at once with 3 to 20 parts each, digging through paper folders while a client waits on the phone steals your whole morning. Here is what changed from week one:'
                : 'Cuando llevas 10–15 coches a la vez con de 3 a 20 piezas cada uno, buscar un papel con el cliente al teléfono te roba la mañana. Esto es lo que cambió desde la primera semana:'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {realMetrics.map((m) => {
              const Icon = m.icon;
              return (
                <div
                  key={m.stat}
                  className="rounded-[16px] bg-white ring-1 ring-black/[0.08] shadow-[0_2px_12px_rgba(13,15,18,0.04)] p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="w-8 h-8 rounded-[8px] bg-[#eff4ff] text-[#1d4ed8] grid place-items-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="font-heading text-[22px] sm:text-[24px] font-bold tracking-[-0.025em] text-[#111315] leading-tight">
                      {m.stat}
                    </div>
                    <div className="text-[13.5px] font-semibold text-[#111315] leading-snug">
                      {m.label}
                    </div>
                  </div>
                  <p className="text-[12.5px] text-[#69707b] leading-relaxed">{m.detail}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
