import React, { useId, useState } from 'react';
import bielaSketch from '../assets/biela-sketch.webp';
import { Lang } from '../types/bielify';

interface WorkshopHubSectionProps {
  lang: Lang;
}

/* ==================== REAL-WORLD WORKSHOP TOOL & APP MARKS ==================== */

const AudatexMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const gradId = useId();
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <rect width="28" height="28" rx="7" fill={`url(#${gradId})`} />
      <path
        d="M14 5.5L21.5 21.5H17.9L16.35 17.95H11.65L10.1 21.5H6.5L14 5.5ZM15.2 15.1L14 12.15L12.8 15.1H15.2Z"
        fill="#FFFFFF"
      />
      <defs>
        <linearGradient id={gradId} x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1D4ED8" />
          <stop offset="1" stopColor="#0F2C7A" />
        </linearGradient>
      </defs>
    </svg>
  );
};

const GtMotiveMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const gradId = useId();
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <rect width="28" height="28" rx="7" fill={`url(#${gradId})`} />
      <text
        x="14"
        y="18.2"
        textAnchor="middle"
        fill="#FFFFFF"
        fontFamily="Outfit, system-ui, sans-serif"
        fontWeight="800"
        fontSize="12.5"
        letterSpacing="-0.4"
      >
        GT
      </text>
      <defs>
        <linearGradient id={gradId} x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F97316" />
          <stop offset="1" stopColor="#C2410C" />
        </linearGradient>
      </defs>
    </svg>
  );
};

const WhatsAppMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    <rect width="28" height="28" rx="7" fill="#25D366" />
    <path
      d="M14.1 6.5C10.05 6.5 6.75 9.75 6.75 13.78C6.75 15.16 7.14 16.45 7.82 17.56L6.8 21.5L10.85 20.49C11.9 21.05 13.09 21.37 14.35 21.37H14.36C18.4 21.37 21.7 18.12 21.7 14.09C21.7 10.06 18.15 6.5 14.1 6.5Z"
      fill="#FFFFFF"
    />
    <path
      d="M17.35 15.9C17.16 15.8 16.22 15.35 16.05 15.28C15.88 15.22 15.75 15.19 15.62 15.38C15.5 15.56 15.14 15.99 15.03 16.12C14.92 16.24 14.81 16.26 14.62 16.17C14.43 16.07 13.82 15.88 13.1 15.24C12.54 14.74 12.16 14.13 12.05 13.94C11.94 13.75 12.04 13.65 12.13 13.56C12.22 13.47 12.32 13.34 12.42 13.23C12.51 13.12 12.55 13.04 12.61 12.91C12.67 12.79 12.64 12.68 12.59 12.58C12.55 12.49 12.17 11.56 12.01 11.18C11.86 10.82 11.7 10.87 11.58 10.86H11.21C11.08 10.86 10.88 10.91 10.71 11.1C10.54 11.28 10.05 11.74 10.05 12.67C10.05 13.6 10.73 14.5 10.82 14.62C10.91 14.75 12.15 16.65 14.04 17.46C14.49 17.65 14.84 17.77 15.11 17.85C15.56 17.99 15.97 17.97 16.29 17.93C16.65 17.87 17.4 17.48 17.56 17.04C17.72 16.6 17.72 16.22 17.67 16.14C17.62 16.06 17.53 16 17.35 15.9Z"
      fill="#25D366"
    />
  </svg>
);

const PdfDocumentMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    <path
      d="M6.5 3.5H16.8L22 8.7V23C22 24.1 21.1 25 20 25H8C6.9 25 6 24.1 6 23V5.5C6 4.4 6.5 3.5 6.5 3.5Z"
      fill="#FFFFFF"
      stroke="#E2E8F0"
      strokeWidth="1.2"
    />
    <path d="M16.5 3.5V9H22L16.5 3.5Z" fill="#FCA5A5" />
    <rect x="4" y="13.5" width="20" height="8.5" rx="2.5" fill="#DC2626" />
    <text
      x="14"
      y="19.6"
      textAnchor="middle"
      fill="#FFFFFF"
      fontFamily="Outfit, system-ui, sans-serif"
      fontWeight="700"
      fontSize="7"
      letterSpacing="0.4"
    >
      PDF
    </text>
  </svg>
);

const SpanishPlateMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    <rect
      x="1.5"
      y="7"
      width="25"
      height="14"
      rx="3"
      fill="#FFFFFF"
      stroke="#1E293B"
      strokeWidth="1.5"
    />
    <path d="M2.25 10C2.25 8.76 3.26 7.75 4.5 7.75H7.2V20.25H4.5C3.26 20.25 2.25 19.24 2.25 18V10Z" fill="#1D4ED8" />
    <circle cx="4.75" cy="11.2" r="1.25" stroke="#FACC15" strokeWidth="0.7" strokeDasharray="0.9 0.9" />
    <text
      x="4.75"
      y="17.8"
      textAnchor="middle"
      fill="#FFFFFF"
      fontFamily="Outfit, system-ui, sans-serif"
      fontWeight="700"
      fontSize="4.6"
    >
      E
    </text>
    <rect x="9.6" y="11.5" width="7.2" height="2.2" rx="1" fill="#0F172A" />
    <rect x="18.2" y="11.5" width="5.6" height="2.2" rx="1" fill="#0F172A" />
    <rect x="9.6" y="15.1" width="14.2" height="1.5" rx="0.75" fill="#94A3B8" />
  </svg>
);

const InspectionsAppMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    <rect width="28" height="28" rx="7" fill="#EFF6FF" />
    <rect x="6" y="6" width="16" height="17" rx="3" fill="#2563EB" />
    <rect x="10" y="4" width="8" height="4" rx="1.5" fill="#1E3A8A" />
    <rect x="9" y="11.5" width="7" height="1.8" rx="0.9" fill="#BFDBFE" />
    <rect x="9" y="15.2" width="5.5" height="1.8" rx="0.9" fill="#BFDBFE" />
    <rect x="15.5" y="15.5" width="8.5" height="8.5" rx="2.8" fill="#16A34A" stroke="#FFFFFF" strokeWidth="1.4" />
    <path d="M17.8 19.7L19.2 21.1L21.9 18.2" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const OrdersBoxMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    <path d="M14 4L23.5 9.2L14 14.4L4.5 9.2L14 4Z" fill="#FBBF24" />
    <path d="M4.5 9.2L14 14.4V24.5L4.5 19.3V9.2Z" fill="#D97706" />
    <path d="M23.5 9.2L14 14.4V24.5L23.5 19.3V9.2Z" fill="#F59E0B" />
    <path d="M9.4 6.5L18.9 11.7L16.3 13.1L6.8 7.9L9.4 6.5Z" fill="#FEF3C7" />
  </svg>
);

const BodyworkBlueprintMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => {
  const gradId = useId();
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <rect width="28" height="28" rx="7" fill={`url(#${gradId})`} />
      <path
        d="M7 11.5C7 9.8 8.3 8.6 10.1 8.4L14 8L17.9 8.4C19.7 8.6 21 9.8 21 11.5V16.8C21 18.5 19.6 19.8 17.8 19.9L14 20.2L10.2 19.9C8.4 19.8 7 18.5 7 16.8V11.5Z"
        fill="#FFFFFF"
        fillOpacity="0.16"
        stroke="#FFFFFF"
        strokeWidth="1.4"
      />
      <rect x="9.6" y="10.8" width="8.8" height="6.4" rx="2" fill="#93C5FD" fillOpacity="0.45" stroke="#FFFFFF" strokeWidth="1.1" />
      <path d="M7.2 11.5H10V16.8H7.2" fill="#38BDF8" fillOpacity="0.7" />
      <defs>
        <linearGradient id={gradId} x1="2" y1="2" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4F46E5" />
          <stop offset="1" stopColor="#312E81" />
        </linearGradient>
      </defs>
    </svg>
  );
};

const CalendarAppMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    <rect x="2.5" y="3.5" width="23" height="21.5" rx="5.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
    <path d="M2.5 9C2.5 5.96 4.96 3.5 8 3.5H20C23.04 3.5 25.5 5.96 25.5 9V10.5H2.5V9Z" fill="#E11D48" />
    <text
      x="14"
      y="20.6"
      textAnchor="middle"
      fill="#0F172A"
      fontFamily="Outfit, system-ui, sans-serif"
      fontWeight="800"
      fontSize="10.5"
    >
      24
    </text>
  </svg>
);

const AnalyticsAppMark: React.FC<{ className?: string }> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
    <rect width="28" height="28" rx="7" fill="#0F766E" />
    <rect x="6" y="15.5" width="4" height="7" rx="1.4" fill="#99F6E4" />
    <rect x="12" y="11" width="4" height="11.5" rx="1.4" fill="#5EEAD4" />
    <rect x="18" y="6.5" width="4" height="16" rx="1.4" fill="#FFFFFF" />
  </svg>
);

/* ==================== NODE & CARD CONFIGURATION ==================== */

interface HubNode {
  id: string;
  labelEs: string;
  labelEn: string;
  mark: React.ComponentType<{ className?: string }>;
  accent: string;
}

interface HubCard {
  id: string;
  links: string[];
  mark: React.ComponentType<{ className?: string }>;
  titleEs: string;
  titleEn: string;
  descEs: string;
  descEn: string;
}

const LEFT_NODES: HubNode[] = [
  {
    id: 'audatex',
    labelEs: 'Audatex',
    labelEn: 'Audatex',
    mark: AudatexMark,
    accent: '#2563eb',
  },
  {
    id: 'gtmotive',
    labelEs: 'GT Motive',
    labelEn: 'GT Motive',
    mark: GtMotiveMark,
    accent: '#ea580c',
  },
  {
    id: 'whatsapp',
    labelEs: 'WhatsApp',
    labelEn: 'WhatsApp',
    mark: WhatsAppMark,
    accent: '#16a34a',
  },
  {
    id: 'pdf',
    labelEs: 'Peritaciones PDF',
    labelEn: 'PDF Appraisals',
    mark: PdfDocumentMark,
    accent: '#dc2626',
  },
  {
    id: 'plates',
    labelEs: 'Matrículas ES',
    labelEn: 'Plates & Fleet',
    mark: SpanishPlateMark,
    accent: '#1d4ed8',
  },
];

const RIGHT_NODES: HubNode[] = [
  {
    id: 'inspections',
    labelEs: 'Inspecciones',
    labelEn: 'Inspections',
    mark: InspectionsAppMark,
    accent: '#2563eb',
  },
  {
    id: 'orders',
    labelEs: 'Pedidos',
    labelEn: 'Parts Orders',
    mark: OrdersBoxMark,
    accent: '#d97706',
  },
  {
    id: 'workarea',
    labelEs: 'Área de trabajo',
    labelEn: 'Work area',
    mark: BodyworkBlueprintMark,
    accent: '#4f46e5',
  },
  {
    id: 'calendar',
    labelEs: 'Calendario 24 h',
    labelEn: '24h Calendar',
    mark: CalendarAppMark,
    accent: '#e11d48',
  },
  {
    id: 'analytics',
    labelEs: 'Análisis €',
    labelEn: 'Savings & KPIs',
    mark: AnalyticsAppMark,
    accent: '#0d9488',
  },
];

const HUB_CARDS: HubCard[] = [
  {
    id: 'card-appraisals',
    links: ['audatex', 'gtmotive', 'pdf', 'inspections'],
    mark: AudatexMark,
    titleEs: 'Audatex, GT Motive y PDF',
    titleEn: 'Audatex, GT Motive & PDFs',
    descEs: 'Sube la peritación en PDF y crea la ficha del coche y sus piezas en segundos.',
    descEn: 'Drop an appraisal PDF and build the vehicle dossier and full parts list in seconds.',
  },
  {
    id: 'card-orders',
    links: ['plates', 'orders'],
    mark: OrdersBoxMark,
    titleEs: 'Recambistas y pedidos',
    titleEn: 'Suppliers & parts orders',
    descEs: 'Compara tarifas con descuento e IVA y controla cada pieza agrupada por matrícula.',
    descEn: 'Compare net + VAT supplier quotes and track every ordered part grouped by plate.',
  },
  {
    id: 'card-whatsapp',
    links: ['whatsapp', 'orders'],
    mark: WhatsAppMark,
    titleEs: 'WhatsApp a clientes y recambios',
    titleEn: 'Client & supplier WhatsApp',
    descEs: 'Reclama retrasos de +5 días o avisa al cliente cuando el coche está listo en 1 clic.',
    descEn: 'Chase +5-day supplier delays or send pickup messages to clients in 1 click.',
  },
  {
    id: 'card-plates',
    links: ['plates', 'inspections'],
    mark: SpanishPlateMark,
    titleEs: 'Todos los coches en una pantalla',
    titleEn: 'Every car on one screen',
    descEs: 'Matrícula, cliente, ubicación de bahía, llave y todas sus piezas sin buscar papeles.',
    descEn: 'Plate, client, bay location, key tag, and every part with zero paper hunting.',
  },
  {
    id: 'card-workarea',
    links: ['workarea', 'plates'],
    mark: BodyworkBlueprintMark,
    titleEs: 'Chapa, pintura y hojas A4',
    titleEn: 'Bodywork & A4 sheets',
    descEs: 'Esquema de 18 zonas, difuminados de 0,5 pieza y orden limpia para cabina.',
    descEn: '18-zone car schematic, 0.5-panel blends, and clean 1-page printable sheets.',
  },
  {
    id: 'card-calendar',
    links: ['calendar', 'analytics'],
    mark: CalendarAppMark,
    titleEs: 'Calendario 24 h y ahorro real',
    titleEn: '24h calendar & real savings',
    descEs: 'Citas en horario europeo, carga por técnico y ahorro exacto medido por pieza.',
    descEn: 'European 24h scheduling, technician workload, and exact savings measured per part.',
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
              ? 'Audatex, GT Motive, WhatsApp, appraisals, orders, and bodywork — every tool your workshop already uses flows through Bielify on one clear screen.'
              : 'Audatex, GT Motive, WhatsApp, peritaciones, pedidos y carrocería — las herramientas que tu taller ya usa, conectadas en Bielify en una sola pantalla.'}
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
                  const d = `M 196 ${y1} C 294 ${y1}, 312 ${y2}, 396 ${y2}`;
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
                  const d = `M 524 ${y1} C 608 ${y1}, 626 ${y2}, 724 ${y2}`;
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

              {/* Left 5 Interactive Real-Tool App Tiles */}
              <div className="absolute left-0 top-0 bottom-0 w-[196px] flex flex-col justify-between py-[10px]">
                {LEFT_NODES.map((node) => {
                  const Mark = node.mark;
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
                        className={`text-[12.5px] transition-colors whitespace-nowrap ${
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
                        <Mark className="w-7 h-7" />
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Central Bielify Core Tile — Option 3 Technical Biela Sketch */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10">
                <div
                  className="w-[128px] h-[128px] rounded-[24px] bg-white border border-black/[0.09] shadow-[0_14px_40px_-10px_rgba(15,23,42,0.14),0_2px_6px_rgba(15,23,42,0.05)] p-2.5 grid place-items-center overflow-hidden"
                  title="BIELIFY"
                >
                  <img
                    src={bielaSketch}
                    alt="BIELIFY"
                    className="w-full h-full object-contain select-none pointer-events-none"
                  />
                </div>
              </div>

              {/* Right 5 Interactive Module App Tiles */}
              <div className="absolute right-0 top-0 bottom-0 w-[196px] flex flex-col justify-between py-[10px]">
                {RIGHT_NODES.map((node) => {
                  const Mark = node.mark;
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
                        <Mark className="w-7 h-7" />
                      </span>
                      <span
                        className={`text-[12.5px] transition-colors whitespace-nowrap ${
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
                  const Mark = node.mark;
                  return (
                    <span
                      key={node.id}
                      className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-[12px] bg-white border border-black/[0.08] shadow-2xs text-[11.5px] font-medium text-[#3e434b]"
                    >
                      <Mark className="w-4 h-4 shrink-0" />
                      <span>{lang === 'en' ? node.labelEn : node.labelEs}</span>
                    </span>
                  );
                })}
              </div>

              <div className="flex flex-col items-center">
                <div className="w-px h-6 bg-gradient-to-b from-black/10 to-black/25" />
                <div
                  className="w-[96px] h-[96px] rounded-[20px] bg-white border border-black/[0.09] shadow-[0_10px_30px_-8px_rgba(15,23,42,0.12)] p-2 grid place-items-center overflow-hidden"
                  title="BIELIFY"
                >
                  <img
                    src={bielaSketch}
                    alt="BIELIFY"
                    className="w-full h-full object-contain select-none pointer-events-none"
                  />
                </div>
                <div className="w-px h-6 bg-gradient-to-b from-black/25 to-black/10" />
              </div>

              <div className="flex flex-wrap justify-center gap-2">
                {RIGHT_NODES.map((node) => {
                  const Mark = node.mark;
                  return (
                    <span
                      key={node.id}
                      className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-[12px] bg-white border border-black/[0.08] shadow-2xs text-[11.5px] font-medium text-[#3e434b]"
                    >
                      <Mark className="w-4 h-4 shrink-0" />
                      <span>{lang === 'en' ? node.labelEn : node.labelEs}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Hairline Divider inside Light Card */}
          <div className="border-t border-black/[0.07] mx-5 sm:mx-10" />

          {/* Structured 3×2 Connected Pillars Grid (Light Theme, Authentic App Marks) */}
          <div className="px-5 sm:px-10 py-8 sm:py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-7">
            {HUB_CARDS.map((card) => {
              const Mark = card.mark;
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
                    <Mark className="w-6 h-6" />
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
