import React, { useState } from 'react';
import {
  BarChart3,
  Calendar,
  Car,
  ClipboardCheck,
  KeyRound,
  MessageCircle,
  Package,
  ShieldCheck,
  Truck,
  Wrench,
} from 'lucide-react';
import { Lang } from '../types/bielify';

interface WorkshopHubSectionProps {
  lang: Lang;
}

interface HubNode {
  id: string;
  labelEs: string;
  labelEn: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  iconBg: string;
  iconColor: string;
}

interface HubCard {
  id: string;
  links: string[];
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  titleEs: string;
  titleEn: string;
  descEs: string;
  descEn: string;
}

const LEFT_NODES: HubNode[] = [
  {
    id: 'insurers',
    labelEs: 'Aseguradoras',
    labelEn: 'Insurers',
    icon: ShieldCheck,
    accent: '#2563eb',
    iconBg: 'bg-[#eff6ff]',
    iconColor: 'text-[#2563eb]',
  },
  {
    id: 'suppliers',
    labelEs: 'Recambistas',
    labelEn: 'Suppliers',
    icon: Package,
    accent: '#d97706',
    iconBg: 'bg-[#fffbeb]',
    iconColor: 'text-[#d97706]',
  },
  {
    id: 'clients',
    labelEs: 'Clientes',
    labelEn: 'Clients',
    icon: MessageCircle,
    accent: '#16a34a',
    iconBg: 'bg-[#f0fdf4]',
    iconColor: 'text-[#16a34a]',
  },
  {
    id: 'reception',
    labelEs: 'Recepción',
    labelEn: 'Reception',
    icon: KeyRound,
    accent: '#7c3aed',
    iconBg: 'bg-[#f5f3ff]',
    iconColor: 'text-[#7c3aed]',
  },
  {
    id: 'vehicles',
    labelEs: 'Vehículos',
    labelEn: 'Vehicles',
    icon: Car,
    accent: '#0284c7',
    iconBg: 'bg-[#f0f9ff]',
    iconColor: 'text-[#0284c7]',
  },
];

const RIGHT_NODES: HubNode[] = [
  {
    id: 'inspections',
    labelEs: 'Inspecciones',
    labelEn: 'Inspections',
    icon: ClipboardCheck,
    accent: '#2563eb',
    iconBg: 'bg-[#eff6ff]',
    iconColor: 'text-[#2563eb]',
  },
  {
    id: 'orders',
    labelEs: 'Pedidos',
    labelEn: 'Orders',
    icon: Truck,
    accent: '#ea580c',
    iconBg: 'bg-[#fff7ed]',
    iconColor: 'text-[#ea580c]',
  },
  {
    id: 'workarea',
    labelEs: 'Área de trabajo',
    labelEn: 'Work area',
    icon: Wrench,
    accent: '#4f46e5',
    iconBg: 'bg-[#eef2ff]',
    iconColor: 'text-[#4f46e5]',
  },
  {
    id: 'calendar',
    labelEs: 'Calendario',
    labelEn: 'Calendar',
    icon: Calendar,
    accent: '#e11d48',
    iconBg: 'bg-[#fff1f2]',
    iconColor: 'text-[#e11d48]',
  },
  {
    id: 'analytics',
    labelEs: 'Análisis',
    labelEn: 'Analytics',
    icon: BarChart3,
    accent: '#0d9488',
    iconBg: 'bg-[#f0fdfa]',
    iconColor: 'text-[#0d9488]',
  },
];

const HUB_CARDS: HubCard[] = [
  {
    id: 'card-insurers',
    links: ['insurers', 'inspections'],
    icon: ShieldCheck,
    iconBg: 'bg-[#eff6ff]',
    iconColor: 'text-[#2563eb]',
    titleEs: 'Aseguradoras y PDF',
    titleEn: 'Insurers & PDFs',
    descEs: 'Sube peritaciones de Audatex o GT Motive y crea la ficha al instante.',
    descEn: 'Upload Audatex or GT Motive appraisals and build the car dossier in seconds.',
  },
  {
    id: 'card-suppliers',
    links: ['suppliers', 'orders'],
    icon: Package,
    iconBg: 'bg-[#fffbeb]',
    iconColor: 'text-[#d97706]',
    titleEs: 'Recambistas y pedidos',
    titleEn: 'Suppliers & orders',
    descEs: 'Compara tarifas con descuento e IVA y controla cada pieza agrupada por coche.',
    descEn: 'Compare net + VAT supplier quotes and track every ordered part grouped by plate.',
  },
  {
    id: 'card-clients',
    links: ['clients', 'orders'],
    icon: MessageCircle,
    iconBg: 'bg-[#f0fdf4]',
    iconColor: 'text-[#16a34a]',
    titleEs: 'Clientes y WhatsApp',
    titleEn: 'Clients & WhatsApp',
    descEs: 'Responde cualquier llamada en segundos y avisa al cliente en un clic.',
    descEn: 'Answer any client call on the spot and send ready-for-pickup updates in 1 click.',
  },
  {
    id: 'card-reception',
    links: ['reception', 'vehicles'],
    icon: KeyRound,
    iconBg: 'bg-[#f5f3ff]',
    iconColor: 'text-[#7c3aed]',
    titleEs: 'Recepción en 1 pantalla',
    titleEn: 'Reception in 1 screen',
    descEs: '15 coches activos con 12–20 piezas, ubicación de bahía y gancho de llave.',
    descEn: '15 active cars with 12–20 parts each, live bay location, and key-hook number.',
  },
  {
    id: 'card-workarea',
    links: ['workarea', 'vehicles'],
    icon: Wrench,
    iconBg: 'bg-[#eef2ff]',
    iconColor: 'text-[#4f46e5]',
    titleEs: 'Chapa, pintura y hojas A4',
    titleEn: 'Bodywork & A4 sheets',
    descEs: 'Esquema de 18 zonas, difuminados de 0,5 pieza y orden limpia para cabina.',
    descEn: '18-zone car schematic, 0.5-panel blends, and clean 1-page printable sheets.',
  },
  {
    id: 'card-control',
    links: ['calendar', 'analytics'],
    icon: BarChart3,
    iconBg: 'bg-[#f0fdfa]',
    iconColor: 'text-[#0d9488]',
    titleEs: 'Agenda y control real',
    titleEn: 'Schedule & real control',
    descEs: 'Calendario europeo 24 h, alertas de retraso (+5 días) y ahorro por pieza.',
    descEn: '24h European calendar, automatic +5-day delay alerts, and real savings per part.',
  },
];

// Y positions matching 5 evenly spaced rows inside a 340px-tall diagram stage
const ROW_Y = [34, 102, 170, 238, 306];
const HUB_ENTRY_Y = [154, 162, 170, 178, 186];

export const WorkshopHubSection: React.FC<WorkshopHubSectionProps> = ({ lang }) => {
  const [activeIds, setActiveIds] = useState<string[]>([]);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);

  const isHighlighted = (id: string) => activeIds.includes(id);
  const anyActive = activeIds.length > 0;

  return (
    <section
      id="about"
      className="bg-white text-[#111315] py-20 sm:py-28 border-t border-black/[0.06] scroll-mt-16"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Left-Aligned Architectural Header (Light Theme) */}
        <div className="max-w-[640px] space-y-4">
          <span className="inline-flex items-center h-7 px-3 rounded-[8px] bg-[#f4f4f5] border border-black/[0.07] text-[12px] font-medium text-[#525866]">
            {lang === 'en' ? 'Connected workshop' : 'Ecosistema del taller'}
          </span>
          <h2 className="text-[34px] sm:text-[48px] font-bold tracking-[-0.03em] leading-[1.06] text-[#111315] balance">
            {lang === 'en' ? (
              <>
                Everything in your shop,
                <br />
                connected in one place.
              </>
            ) : (
              <>
                Todo tu taller,
                <br />
                conectado en un solo lugar.
              </>
            )}
          </h2>
          <p className="text-[16px] sm:text-[17.5px] text-[#525866] leading-[1.55]">
            {lang === 'en'
              ? 'Insurers, parts suppliers, clients, technicians, and reception — every piece of your day flows through Bielify on one clear screen.'
              : 'Aseguradoras, recambistas, clientes, chapistas y recepción — todo el movimiento de tu taller se conecta en Bielify en una sola pantalla.'}
          </p>
        </div>

        {/* Elevated Light Architectural Hub Panel (Diagram + Hairline Divider + 3×2 Grid) */}
        <div className="rounded-[20px] bg-[#f8f9fb] border border-black/[0.08] shadow-[0_24px_70px_-30px_rgba(15,23,42,0.10)] overflow-hidden">
          {/* Desktop / Tablet Expanding-Lines Hub Diagram */}
          <div className="px-4 sm:px-10 pt-10 sm:pt-14 pb-10 sm:pb-12">
            {/* Desktop SVG + Nodes Stage */}
            <div className="hidden md:block relative max-w-[920px] mx-auto h-[340px]">
              {/* Subtle Radial Ambient Halo behind Center Hub */}
              <div
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[260px] h-[260px] rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.08)_0%,rgba(248,249,251,0)_70%)]"
                aria-hidden="true"
              />

              {/* Cubic-Bézier Expanding Lines SVG */}
              <svg
                viewBox="0 0 920 340"
                className="absolute inset-0 w-full h-full pointer-events-none"
                fill="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="hubBeamLightLeft" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="rgba(37,99,235,0)" />
                    <stop offset="50%" stopColor="rgba(37,99,235,0.55)" />
                    <stop offset="100%" stopColor="rgba(37,99,235,0)" />
                  </linearGradient>
                  <linearGradient id="hubBeamLightRight" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="rgba(37,99,235,0)" />
                    <stop offset="50%" stopColor="rgba(37,99,235,0.55)" />
                    <stop offset="100%" stopColor="rgba(37,99,235,0)" />
                  </linearGradient>
                </defs>

                {/* Left 5 Expanding Curves -> Center Hub */}
                {LEFT_NODES.map((node, i) => {
                  const y1 = ROW_Y[i];
                  const y2 = HUB_ENTRY_Y[i];
                  const d = `M 184 ${y1} C 288 ${y1}, 306 ${y2}, 396 ${y2}`;
                  const lit = isHighlighted(node.id);
                  return (
                    <g key={node.id}>
                      <path
                        d={d}
                        stroke={
                          lit
                            ? node.accent
                            : anyActive
                            ? 'rgba(17,19,21,0.07)'
                            : 'rgba(17,19,21,0.14)'
                        }
                        strokeWidth={lit ? 2 : 1.25}
                        className="transition-all duration-300"
                      />
                      {(!anyActive || lit) && (
                        <path
                          d={d}
                          stroke={lit ? node.accent : 'url(#hubBeamLightLeft)'}
                          strokeWidth={lit ? 2.25 : 1.6}
                          strokeLinecap="round"
                          strokeDasharray="24 260"
                          strokeOpacity={lit ? 0.95 : 0.7}
                        >
                          <animate
                            attributeName="stroke-dashoffset"
                            from="284"
                            to="0"
                            dur={`${3.4 + i * 0.45}s`}
                            repeatCount="indefinite"
                          />
                        </path>
                      )}
                    </g>
                  );
                })}

                {/* Center Hub -> Right 5 Expanding Curves */}
                {RIGHT_NODES.map((node, i) => {
                  const y1 = HUB_ENTRY_Y[i];
                  const y2 = ROW_Y[i];
                  const d = `M 524 ${y1} C 614 ${y1}, 632 ${y2}, 736 ${y2}`;
                  const lit = isHighlighted(node.id);
                  return (
                    <g key={node.id}>
                      <path
                        d={d}
                        stroke={
                          lit
                            ? node.accent
                            : anyActive
                            ? 'rgba(17,19,21,0.07)'
                            : 'rgba(17,19,21,0.14)'
                        }
                        strokeWidth={lit ? 2 : 1.25}
                        className="transition-all duration-300"
                      />
                      {(!anyActive || lit) && (
                        <path
                          d={d}
                          stroke={lit ? node.accent : 'url(#hubBeamLightRight)'}
                          strokeWidth={lit ? 2.25 : 1.6}
                          strokeLinecap="round"
                          strokeDasharray="24 260"
                          strokeOpacity={lit ? 0.95 : 0.7}
                        >
                          <animate
                            attributeName="stroke-dashoffset"
                            from="284"
                            to="0"
                            dur={`${3.6 + i * 0.4}s`}
                            repeatCount="indefinite"
                          />
                        </path>
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Left 5 Interactive Node Tiles */}
              <div className="absolute left-0 top-0 bottom-0 w-[184px] flex flex-col justify-between py-[10px]">
                {LEFT_NODES.map((node) => {
                  const Icon = node.icon;
                  const lit = isHighlighted(node.id);
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onMouseEnter={() => setActiveIds([node.id])}
                      onMouseLeave={() => setActiveIds([])}
                      onFocus={() => setActiveIds([node.id])}
                      onBlur={() => setActiveIds([])}
                      className="flex items-center justify-end gap-3 group cursor-pointer focus:outline-none"
                    >
                      <span
                        className={`text-[12.5px] transition-colors ${
                          lit
                            ? 'text-[#111315] font-semibold'
                            : anyActive
                            ? 'text-[#98a0ab] font-medium'
                            : 'text-[#525866] font-medium group-hover:text-[#111315]'
                        }`}
                      >
                        {lang === 'en' ? node.labelEn : node.labelEs}
                      </span>
                      <span
                        className={`w-12 h-12 rounded-[12px] bg-white border grid place-items-center transition-all duration-200 shrink-0 ${
                          lit
                            ? 'border-black/20 scale-105 shadow-[0_8px_22px_rgba(15,23,42,0.12)]'
                            : 'border-black/[0.08] shadow-[0_2px_8px_rgba(15,23,42,0.05)] group-hover:border-black/15'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-[8px] grid place-items-center ${node.iconBg} ${node.iconColor}`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Central Bielify Core Tile (Crisp Elevated White on Light) */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
                <div className="w-[128px] h-[128px] rounded-[24px] bg-white border border-black/[0.09] shadow-[0_14px_40px_-10px_rgba(15,23,42,0.14),0_2px_6px_rgba(15,23,42,0.05)] flex flex-col items-center justify-center gap-1.5">
                  <span className="font-heading text-[24px] font-bold tracking-[0.03em] text-[#111315] leading-none">
                    BIELIFY
                  </span>
                  <span className="text-[10.5px] font-semibold tracking-[0.06em] uppercase text-[#69707b]">
                    {lang === 'en' ? '1 screen' : '1 pantalla'}
                  </span>
                </div>
              </div>

              {/* Right 5 Interactive Node Tiles */}
              <div className="absolute right-0 top-0 bottom-0 w-[184px] flex flex-col justify-between py-[10px]">
                {RIGHT_NODES.map((node) => {
                  const Icon = node.icon;
                  const lit = isHighlighted(node.id);
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onMouseEnter={() => setActiveIds([node.id])}
                      onMouseLeave={() => setActiveIds([])}
                      onFocus={() => setActiveIds([node.id])}
                      onBlur={() => setActiveIds([])}
                      className="flex items-center justify-start gap-3 group cursor-pointer focus:outline-none"
                    >
                      <span
                        className={`w-12 h-12 rounded-[12px] bg-white border grid place-items-center transition-all duration-200 shrink-0 ${
                          lit
                            ? 'border-black/20 scale-105 shadow-[0_8px_22px_rgba(15,23,42,0.12)]'
                            : 'border-black/[0.08] shadow-[0_2px_8px_rgba(15,23,42,0.05)] group-hover:border-black/15'
                        }`}
                      >
                        <span
                          className={`w-7 h-7 rounded-[8px] grid place-items-center ${node.iconBg} ${node.iconColor}`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                      </span>
                      <span
                        className={`text-[12.5px] transition-colors ${
                          lit
                            ? 'text-[#111315] font-semibold'
                            : anyActive
                            ? 'text-[#98a0ab] font-medium'
                            : 'text-[#525866] font-medium group-hover:text-[#111315]'
                        }`}
                      >
                        {lang === 'en' ? node.labelEn : node.labelEs}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Compact Mobile Hub Diagram (< md) */}
            <div className="md:hidden space-y-5">
              <div className="flex flex-wrap justify-center gap-2">
                {LEFT_NODES.map((node) => {
                  const Icon = node.icon;
                  return (
                    <span
                      key={node.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[12px] bg-white border border-black/[0.08] shadow-2xs text-[11.5px] font-medium text-[#3e434b]"
                    >
                      <span className={node.iconColor}>
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span>{lang === 'en' ? node.labelEn : node.labelEs}</span>
                    </span>
                  );
                })}
              </div>

              <div className="flex flex-col items-center">
                <div className="w-px h-6 bg-gradient-to-b from-black/10 to-black/25" />
                <div className="px-6 py-4 rounded-[20px] bg-white border border-black/[0.09] shadow-[0_10px_30px_-8px_rgba(15,23,42,0.12)] text-center">
                  <div className="font-heading text-[20px] font-bold tracking-[0.03em] text-[#111315] leading-none">
                    BIELIFY
                  </div>
                  <div className="text-[10px] font-semibold tracking-[0.06em] uppercase text-[#69707b] mt-1">
                    {lang === 'en' ? 'Everything in 1 screen' : 'Todo en 1 pantalla'}
                  </div>
                </div>
                <div className="w-px h-6 bg-gradient-to-b from-black/25 to-black/10" />
              </div>

              <div className="flex flex-wrap justify-center gap-2">
                {RIGHT_NODES.map((node) => {
                  const Icon = node.icon;
                  return (
                    <span
                      key={node.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[12px] bg-white border border-black/[0.08] shadow-2xs text-[11.5px] font-medium text-[#3e434b]"
                    >
                      <span className={node.iconColor}>
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <span>{lang === 'en' ? node.labelEn : node.labelEs}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Hairline Divider inside Light Card */}
          <div className="border-t border-black/[0.07] mx-5 sm:mx-10" />

          {/* Structured 3×2 Connected Pillars Grid (Light Theme) */}
          <div className="px-5 sm:px-10 py-8 sm:py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-7">
            {HUB_CARDS.map((card) => {
              const Icon = card.icon;
              const lit =
                activeCardId !== null
                  ? activeCardId === card.id
                  : card.links.some((id) => activeIds.includes(id));
              return (
                <div
                  key={card.id}
                  onMouseEnter={() => {
                    setActiveCardId(card.id);
                    setActiveIds(card.links);
                  }}
                  onMouseLeave={() => {
                    setActiveCardId(null);
                    setActiveIds([]);
                  }}
                  className={`flex items-start gap-3.5 rounded-[12px] p-3 -m-3 transition-all duration-200 cursor-default ${
                    lit
                      ? 'bg-white shadow-[0_4px_16px_rgba(15,23,42,0.06)] ring-1 ring-black/[0.07]'
                      : 'hover:bg-white/70'
                  }`}
                >
                  <span className="w-9 h-9 rounded-[8px] border border-black/[0.08] bg-white shadow-2xs grid place-items-center shrink-0 mt-0.5">
                    <span
                      className={`w-6 h-6 rounded-[6px] grid place-items-center ${card.iconBg} ${card.iconColor}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>
                  </span>
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-[14.5px] font-semibold text-[#111315] tracking-[-0.01em] leading-snug">
                      {lang === 'en' ? card.titleEn : card.titleEs}
                    </h3>
                    <p className="text-[13px] text-[#525866] leading-relaxed">
                      {lang === 'en' ? card.descEn : card.descEs}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
