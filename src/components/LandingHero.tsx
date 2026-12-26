import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Calendar,
  Camera,
  Car,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  MessageCircle,
  Package,
  Receipt,
  Scale,
  Truck,
  Wrench,
} from 'lucide-react';
import { Lang } from '../types/bielify';

interface LandingHeroProps {
  lang: Lang;
  onEnterApp: () => void;
  onOpenSignUp: () => void;
  onScrollToProducts?: () => void;
}

interface OrbitNode {
  id: string;
  x: number; // desktop % in 960x400 frame
  y: number;
  mx: number; // mobile (<640px) % for spacious circular orbit
  my: number;
  icon: React.FC<{ className?: string; strokeWidth?: number }>;
  esLabel: string;
  enLabel: string;
  esDesc: string;
  enDesc: string;
}

const INNER_NODES: OrbitNode[] = [
  {
    id: 'inspecciones',
    x: 41.5,
    y: 16,
    mx: 34,
    my: 14,
    icon: ClipboardCheck,
    esLabel: 'Inspecciones',
    enLabel: 'Inspections',
    esDesc: 'Piezas y fotos organizadas por matrícula',
    enDesc: 'Parts and photos logged by license plate',
  },
  {
    id: 'comparar',
    x: 58.5,
    y: 16,
    mx: 66,
    my: 14,
    icon: Scale,
    esLabel: 'Comparar precios',
    enLabel: 'Compare quotes',
    esDesc: 'Elige el mejor recambista sin IVA en 1 clic',
    enDesc: 'Pick the lowest supplier quote in 1 click',
  },
  {
    id: 'pedidos',
    x: 70,
    y: 36.5,
    mx: 84,
    my: 36,
    icon: Package,
    esLabel: 'Pedidos',
    enLabel: 'Orders',
    esDesc: 'Seguimiento de envíos y alertas de +5 días',
    enDesc: 'Order tracking with +5 day delay alerts',
  },
  {
    id: 'trabajos',
    x: 70,
    y: 63.5,
    mx: 84,
    my: 64,
    icon: Wrench,
    esLabel: 'Área de trabajo',
    enLabel: 'Work orders',
    esDesc: 'Hojas A4 de chapa, pintura y mecánicos',
    enDesc: 'Printable A4 bodywork & repair sheets',
  },
  {
    id: 'calendario',
    x: 58.5,
    y: 84,
    mx: 66,
    my: 86,
    icon: Calendar,
    esLabel: 'Calendario',
    enLabel: 'Calendar',
    esDesc: 'Citas, entregas previstas y notas del día',
    enDesc: 'Appointments, deliveries, and shop notes',
  },
  {
    id: 'whatsapp',
    x: 41.5,
    y: 84,
    mx: 34,
    my: 86,
    icon: MessageCircle,
    esLabel: 'WhatsApp directo',
    enLabel: 'Direct WhatsApp',
    esDesc: 'Pedidos a proveedores y avisos al cliente',
    enDesc: '1-click supplier orders & customer alerts',
  },
  {
    id: 'analisis',
    x: 30,
    y: 63.5,
    mx: 16,
    my: 64,
    icon: BarChart3,
    esLabel: 'Análisis y ahorro',
    enLabel: 'Savings & analytics',
    esDesc: 'Descuentos reales y piezas por técnico',
    enDesc: 'Real supplier discounts & worker output',
  },
  {
    id: 'presupuestos',
    x: 30,
    y: 36.5,
    mx: 16,
    my: 36,
    icon: FileText,
    esLabel: 'Presupuestos PDF',
    enLabel: 'PDF Budgets',
    esDesc: 'Presupuesto limpio en A4 listo para enviar',
    enDesc: 'Clean A4 customer estimate ready to send',
  },
];

const OUTER_ECHO_NODES = [
  { id: 'e1', x: 17, y: 18, icon: Camera, opacity: 'opacity-45' },
  { id: 'e2', x: 13.5, y: 50, icon: Car, opacity: 'opacity-50' },
  { id: 'e3', x: 17, y: 82, icon: Receipt, opacity: 'opacity-40' },
  { id: 'e4', x: 83, y: 18, icon: Truck, opacity: 'opacity-45' },
  { id: 'e5', x: 86.5, y: 50, icon: CheckCircle2, opacity: 'opacity-50' },
  { id: 'e6', x: 83, y: 82, icon: Clock, opacity: 'opacity-40' },
  { id: 'e7', x: 4, y: 50, icon: ClipboardCheck, opacity: 'opacity-20' },
  { id: 'e8', x: 96, y: 50, icon: Wrench, opacity: 'opacity-20' },
];

export const LandingHero: React.FC<LandingHeroProps> = ({
  lang,
  onEnterApp,
  onOpenSignUp,
}) => {
  const [activeNodeId, setActiveNodeId] = useState<string | null>(null);
  const activeNode = INNER_NODES.find((n) => n.id === activeNodeId) || null;

  const proofMetrics = [
    {
      value: '250+',
      accent: false,
      title: lang === 'en' ? 'Client inspections' : 'Inspecciones de clientes',
      detail:
        lang === 'en'
          ? 'Real client cars managed from intake to delivery'
          : 'Coches reales gestionados de la recepción a la entrega',
    },
    {
      value: '400+',
      accent: false,
      title: lang === 'en' ? 'Parts ordered' : 'Piezas pedidas',
      detail:
        lang === 'en'
          ? 'Quoted across suppliers and tracked by license plate'
          : 'Presupuestadas entre recambistas y controladas por matrícula',
    },
    {
      value: '20 000+ €',
      accent: true,
      title: lang === 'en' ? 'Saved on parts' : 'Ahorrados en recambios',
      detail:
        lang === 'en'
          ? 'Saved in 6 months using live supplier price comparison'
          : 'Ahorrados en 6 meses comparando precios de proveedores',
    },
  ];

  return (
    <section className="bg-[#FFFFFF] pt-6 sm:pt-10 lg:pt-12 pb-16 sm:pb-24 overflow-hidden">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* ============================================================
            BIELIFY RADIAL WAVE HUB (ONE CORE THAT UNITES THE WORKSHOP)
           ============================================================ */}
        <div className="relative w-full max-w-[960px] mx-auto h-[290px] sm:h-[360px] lg:h-[400px] flex items-center justify-center overflow-hidden select-none">
          {/* Soft architectural wave field & orbital interference arcs (Light Monochrome) */}
          <svg
            viewBox="0 0 960 400"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none"
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              <radialGradient id="bielifyWaveHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#111111" stopOpacity="0.06" />
                <stop offset="42%" stopColor="#111111" stopOpacity="0.035" />
                <stop offset="68%" stopColor="#111111" stopOpacity="0.08" />
                <stop offset="76%" stopColor="#111111" stopOpacity="0.025" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="bielifyCoreGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#111111" stopOpacity="0.10" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Luminous wave halo ring */}
            <circle cx="480" cy="200" r="196" fill="url(#bielifyWaveHalo)" />
            <circle cx="480" cy="200" r="88" fill="url(#bielifyCoreGlow)" />

            {/* Subtle harmonic interference arcs uniting the center to the orbit */}
            <ellipse
              cx="480"
              cy="200"
              rx="186"
              ry="138"
              fill="none"
              stroke="rgba(17,17,17,0.08)"
              strokeWidth="1.25"
            />
            <ellipse
              cx="480"
              cy="200"
              rx="186"
              ry="76"
              fill="none"
              stroke="rgba(17,17,17,0.075)"
              strokeWidth="1.1"
            />
            <circle
              cx="480"
              cy="200"
              r="186"
              fill="none"
              stroke="rgba(17,17,17,0.11)"
              strokeWidth="1.25"
            />
            <circle
              cx="480"
              cy="200"
              r="128"
              fill="none"
              stroke="rgba(17,17,17,0.06)"
              strokeWidth="1"
              strokeDasharray="3 5"
            />

            {/* Highlighted radial beam when hovering/selecting a workshop module */}
            {activeNode && (
              <line
                x1="480"
                y1="200"
                x2={(activeNode.x / 100) * 960}
                y2={(activeNode.y / 100) * 400}
                stroke="#111111"
                strokeOpacity="0.35"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            )}
          </svg>

          {/* 3 Continuous Expanding Concentric Wave Ripples */}
          <span className="hero-wave-ring" style={{ animationDelay: '0s' }} aria-hidden="true" />
          <span className="hero-wave-ring" style={{ animationDelay: '2.2s' }} aria-hidden="true" />
          <span className="hero-wave-ring" style={{ animationDelay: '4.4s' }} aria-hidden="true" />

          {/* Outer Atmospheric Echo Tiles (md+ desktop depth, fading into pure white edges) */}
          <div className="hidden md:block absolute inset-0 pointer-events-none" aria-hidden="true">
            {OUTER_ECHO_NODES.map((node) => {
              const Icon = node.icon;
              return (
                <div
                  key={node.id}
                  style={{ left: `${node.x}%`, top: `${node.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-[54px] h-[54px] rounded-[15px] bg-[#FAFAFA] border border-[#ECECEC] grid place-items-center text-[var(--muted)] ${node.opacity}`}
                >
                  <Icon className="w-5 h-5" strokeWidth={1.65} />
                </div>
              );
            })}
          </div>

          {/* Soft Edge Dissolve Gradients (left & right pure white feathering) */}
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-[#FFFFFF] to-transparent z-[5]"
          />
          <div
            aria-hidden="true"
            className="hidden md:block pointer-events-none absolute inset-y-0 right-0 w-24 bg-gradient-to-l from-[#FFFFFF] to-transparent z-[5]"
          />

          {/* 8 Interactive Inner Ring Workshop Modules */}
          {INNER_NODES.map((node) => {
            const Icon = node.icon;
            const isSelected = activeNodeId === node.id;
            const label = lang === 'en' ? node.enLabel : node.esLabel;
            return (
              <button
                key={node.id}
                type="button"
                onMouseEnter={() => setActiveNodeId(node.id)}
                onMouseLeave={() => setActiveNodeId(null)}
                onFocus={() => setActiveNodeId(node.id)}
                onBlur={() => setActiveNodeId(null)}
                onClick={() =>
                  setActiveNodeId((prev) => (prev === node.id ? null : node.id))
                }
                aria-label={label}
                title={label}
                style={
                  {
                    '--nx-d': `${node.x}%`,
                    '--ny-d': `${node.y}%`,
                    '--nx-m': `${node.mx}%`,
                    '--ny-m': `${node.my}%`,
                  } as React.CSSProperties
                }
                className={`hero-orbit-node absolute -translate-x-1/2 -translate-y-1/2 z-10 w-[48px] h-[48px] sm:w-[58px] sm:h-[58px] lg:w-[62px] lg:h-[62px] rounded-[14px] sm:rounded-[16px] grid place-items-center transition-all duration-200 cursor-pointer ${
                  isSelected
                    ? 'bg-[#FFFFFF] border border-[#111111] text-[#111111] shadow-[0_12px_30px_rgba(0,0,0,0.12)] scale-105'
                    : 'bg-[#FFFFFF] border border-[#E4E4E4] text-[#222222] shadow-[0_6px_20px_rgba(0,0,0,0.055)] hover:border-[#111111] hover:shadow-[0_12px_28px_rgba(0,0,0,0.10)] hover:scale-105'
                }`}
              >
                <Icon className="w-5 h-5 sm:w-[22px] sm:h-[22px]" strokeWidth={1.8} />
              </button>
            );
          })}

          {/* Central BIELIFY Core Hub ("B" mark uniting every wave & workshop module) */}
          <button
            type="button"
            onClick={onEnterApp}
            aria-label={lang === 'en' ? 'Open Bielify demo' : 'Abrir demo de Bielify'}
            title="BIELIFY"
            className="hero-core-tile relative z-20 w-[72px] h-[72px] sm:w-[86px] sm:h-[86px] rounded-[20px] sm:rounded-[24px] bg-[#111111] hover:bg-[#222222] text-[#FFFFFF] border border-black/15 grid place-items-center transition-transform duration-200 hover:scale-105 cursor-pointer"
          >
            <span className="font-logo text-[42px] sm:text-[50px] leading-none tracking-normal text-[#FFFFFF] translate-y-[1px]">
              B
            </span>
          </button>
        </div>

        {/* Quiet Live Module Caption Strip (reveals hovered/tapped workshop module) */}
        <div className="mt-1 sm:mt-2 mb-5 sm:mb-7 flex justify-center min-h-[28px]">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#F7F7F7] border border-[#E6E6E6] text-[12.5px] text-[var(--ink-secondary)] transition-all">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors ${
                activeNode ? 'bg-[var(--sig-ok)]' : 'bg-[#111111]'
              }`}
              aria-hidden="true"
            />
            {activeNode ? (
              <span>
                <strong className="font-semibold text-[var(--ink)]">
                  {lang === 'en' ? activeNode.enLabel : activeNode.esLabel}
                </strong>
                {' · '}
                {lang === 'en' ? activeNode.enDesc : activeNode.esDesc}
              </span>
            ) : (
              <span>
                {lang === 'en'
                  ? 'One core uniting inspections, quotes, orders, work sheets & calendar'
                  : 'Un solo núcleo que une inspecciones, precios, pedidos, hojas y agenda'}
              </span>
            )}
          </div>
        </div>

        {/* ============================================================
            CENTERED EDITORIAL HEADLINE, SUBHEADLINE & DUAL CTAS
           ============================================================ */}
        <div className="max-w-[780px] mx-auto text-center space-y-5">
          <div className="space-y-3">
            <p className="text-[12px] sm:text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
              {lang === 'en'
                ? 'Software for body, paint & mechanical shops'
                : 'Programa para talleres de chapa, pintura y mecánica'}
            </p>
            <h1 className="font-heading text-[38px] sm:text-[52px] lg:text-[60px] font-bold tracking-[-0.03em] leading-[1.04] text-[var(--ink)] balance">
              {lang === 'en'
                ? 'Every car in your shop, under control'
                : 'Cada coche de tu taller, bajo control'}
            </h1>
          </div>

          <p className="max-w-[560px] mx-auto text-[16.5px] sm:text-[18.5px] text-[var(--ink-secondary)] leading-[1.55] font-normal">
            {lang === 'en'
              ? 'From intake to delivery: you know what’s happening with every car and pay less for every part.'
              : 'Desde la recepción hasta la entrega: sabes qué pasa con cada coche y pagas menos por cada pieza.'}
          </p>

          <div className="pt-2 space-y-3.5">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenSignUp}
                className="btn-brand inline-flex items-center justify-center gap-2.5 h-12 px-7 rounded-full text-[15px] font-semibold transition-all cursor-pointer whitespace-nowrap"
              >
                <span>
                  {lang === 'en' ? 'Start 30 days free' : 'Empieza gratis 30 días'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onEnterApp}
                className="inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full border border-[#D8D8D8] bg-[#FFFFFF] hover:bg-[#F7F7F7] hover:border-[#111111] text-[15px] font-semibold text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap group"
              >
                <span>
                  {lang === 'en'
                    ? 'Try demo without sign-up'
                    : 'Ver demo sin registro'}
                </span>
                <ArrowRight className="w-4 h-4 text-[var(--muted)] group-hover:text-[var(--ink)] transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>

            <p className="text-[13px] text-[var(--muted)] leading-relaxed">
              {lang === 'en'
                ? 'We’ll help you set it up · Works alongside your invoicing · No lock-in'
                : 'Te ayudamos a configurarlo · Funciona junto a tu facturación · Sin permanencia'}
            </p>
          </div>
        </div>

        {/* ============================================================
            OPEN EDITORIAL 6-MONTH PROOF & 3 SCULPTURAL METRICS
           ============================================================ */}
        <div className="mt-16 sm:mt-20 pt-10 sm:pt-12 border-t border-[var(--line)]">
          <div className="max-w-[820px] space-y-2.5">
            <div className="inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
              <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
              <span>
                {lang === 'en'
                  ? 'Built & proven daily over 6 months on a real shop floor'
                  : 'Creado y probado día a día durante 6 meses en un taller real'}
              </span>
            </div>
            <h2 className="font-heading text-[22px] sm:text-[26px] lg:text-[28px] font-bold tracking-[-0.02em] text-[var(--ink)] leading-[1.2] balance">
              {lang === 'en'
                ? '5× faster from car intake to parts ordered — every repair, supplier quote, and work order on one screen.'
                : '5× más rápido desde la recepción hasta el pedido — cada coche, precio de recambio y orden de trabajo en una sola pantalla.'}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-0 sm:divide-x sm:divide-[var(--line)] pt-8 sm:pt-10">
            {proofMetrics.map((item, idx) => (
              <div
                key={item.value}
                className={`flex flex-col gap-1.5 ${
                  idx === 0
                    ? 'sm:pr-8 lg:pr-10'
                    : idx === 1
                    ? 'sm:px-8 lg:px-10'
                    : 'sm:pl-8 lg:pl-10'
                }`}
              >
                <div
                  className={`font-heading font-data text-[36px] sm:text-[42px] font-bold tracking-[-0.02em] tabular leading-none ${
                    item.accent ? 'text-[var(--st-ok)]' : 'text-[var(--ink)]'
                  }`}
                >
                  {item.value}
                </div>
                <div className="mt-1 text-[14.5px] font-semibold text-[var(--ink)] leading-snug">
                  {item.title}
                </div>
                <p className="text-[13px] text-[var(--muted)] leading-relaxed max-w-[280px]">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
