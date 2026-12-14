import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  FileText,
  FileUp,
  KeyRound,
  MapPin,
  MessageSquare,
  Search,
  ShoppingCart,
  Wrench,
} from 'lucide-react';
import desktopBackdrop from '../assets/desktop-backdrop.webp';
import { Lang } from '../types/bielify';
import { DIB, ZONAS_DIBUJO } from './dibujoCoche';
import { Matricula } from './Matricula';

interface WorkflowShowcaseProps {
  lang: Lang;
  onOpenProPlan: () => void;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return reduced;
}

function useCycleStep(count: number, intervalMs: number, paused = false): number {
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (reduced || paused) return;
    const id = window.setInterval(() => {
      setStep((s) => (s + 1) % count);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [count, intervalMs, paused, reduced]);

  return step;
}

/* ==================== AESTHETIC STUDIO BACKDROP WELL ==================== */
const BackdropWell: React.FC<{
  position?: string;
  tint?: string;
  className?: string;
  children: React.ReactNode;
}> = ({
  position = 'center',
  tint = 'from-white/30 via-white/10 to-[#1d4ed8]/[0.06]',
  className = '',
  children,
}) => (
  <div
    className={`relative rounded-[12px] overflow-hidden ring-1 ring-black/[0.06] bg-cover ${className}`}
    style={{
      backgroundImage: `url(${desktopBackdrop})`,
      backgroundPosition: position,
    }}
  >
    <div
      className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${tint}`}
      aria-hidden="true"
    />
    <div className="relative z-10 w-full h-full flex items-center justify-center">
      {children}
    </div>
  </div>
);

/* ==================== SVG HELPERS FOR REAL 18-ZONE SCHEMATIC ==================== */
function inTopViewBox(pts: { x: number; y: number }[]): boolean {
  return (
    pts.length > 1 &&
    pts.every((p) => p.x >= 195 && p.x <= 810 && p.y >= 220 && p.y <= 480)
  );
}

function toSvgPath(pts: { x: number; y: number }[], closed: boolean): string {
  return (
    'M' +
    pts
      .map((p) => `${Math.round(p.x * 10) / 10} ${Math.round(p.y * 10) / 10}`)
      .join('L') +
    (closed ? 'Z' : '')
  );
}

/* ==================== BENTO CARD 1: SUPPLIER QUOTE COMPARISON ==================== */
const AnimatedQuotesVisual: React.FC<{ lang: Lang }> = ({ lang }) => {
  // 0: comparing, 1: best price clicked/selected, 2: Pedir pressed -> Pedido!
  const phase = useCycleStep(3, 2200);

  return (
    <div className="w-full max-w-[440px] space-y-2.5">
      <div className="rounded-[12px] bg-white/95 backdrop-blur-xs ring-1 ring-black/[0.08] shadow-[0_12px_32px_rgba(13,15,18,0.10)] p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#eff1f4]">
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-[#0d0f12] truncate">
              {lang === 'en' ? 'Front right Full LED headlight' : 'Faro delantero derecho Full LED'}
            </div>
            <div className="text-[11px] font-data text-[#69707b]">
              6612 HVB · Ref. 5FF941008B
            </div>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all duration-300 shrink-0 ${
              phase === 2
                ? 'bg-[#eefbf3] text-[#15803d]'
                : 'bg-[#f3f4f6] text-[#3e434b]'
            }`}
          >
            {phase === 2
              ? lang === 'en'
                ? '✓ Ordered'
                : '✓ En Pedidos'
              : phase === 1
              ? lang === 'en'
                ? 'Best quote picked'
                : 'Mejor oferta elegida'
              : lang === 'en'
              ? 'Comparing 2 quotes'
              : 'Comparando 2 tarifas'}
          </span>
        </div>

        {/* Quote Row 1 (Exact InspeccionesView style) */}
        <div
          className={`px-3 py-2.5 rounded-[8px] flex items-center justify-between gap-2 transition-all duration-300 ${
            phase >= 1
              ? 'bg-white ring-1 ring-[#1d4ed8] shadow-[0_3px_12px_rgba(29,78,216,0.12)]'
              : 'bg-[#f7f8fa] ring-1 ring-black/[0.05]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 transition-all duration-300 ${
                phase >= 1
                  ? 'border-[#1d4ed8] bg-[#1d4ed8] shadow-[inset_0_0_0_2px_white]'
                  : 'border-[#d0d5dd] bg-white'
              }`}
            />
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[#0d0f12] truncate">
                Recambios Levante
              </div>
              <div className="text-[10.5px] font-data text-[#69707b]">-15% dto.</div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 shrink-0">
            <span
              className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold whitespace-nowrap transition-opacity duration-300 ${
                phase >= 1
                  ? 'opacity-100 bg-[#eefbf3] text-[#15803d]'
                  : 'opacity-45 bg-[#f3f4f6] text-[#69707b]'
              }`}
            >
              {lang === 'en' ? '✓ Best price' : '✓ Mejor precio'}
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
        </div>

        {/* Quote Row 2 */}
        <div className="px-3 py-2 rounded-[8px] bg-[#f7f8fa] ring-1 ring-black/[0.04] flex items-center justify-between gap-2 opacity-80">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-[#d0d5dd] bg-white shrink-0" />
            <div className="min-w-0">
              <div className="text-[12.5px] font-medium text-[#3e434b] truncate">
                Recambios Oficial VAG
              </div>
              <div className="text-[10.5px] font-data text-[#98a0ab]">-12% dto.</div>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2.5 shrink-0">
            <span className="px-2 py-0.5 rounded-full bg-[#f3f4f6] font-data text-[10.5px] text-[#69707b] whitespace-nowrap">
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
        </div>

        {/* Action row inside card */}
        <div className="pt-1 flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-data text-[#69707b] tabular">
            {lang === 'en' ? 'Saving: €66.36 on this part' : 'Ahorro real: 66,36 € en esta pieza'}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 h-7 px-3.5 rounded-full text-[11.5px] font-semibold transition-all duration-300 ${
              phase === 2
                ? 'bg-[#eefbf3] text-[#15803d] ring-1 ring-[#15803d]/25 scale-100'
                : phase === 1
                ? 'bg-[#0d0f12] text-white scale-95 ring-4 ring-[#1d4ed8]/20'
                : 'bg-[#0d0f12] text-white'
            }`}
          >
            {phase === 2 ? (
              <>
                <Check className="w-3 h-3" />
                <span>{lang === 'en' ? 'Ordered' : 'Pedido'}</span>
              </>
            ) : (
              <>
                <ShoppingCart className="w-3 h-3" />
                <span>{lang === 'en' ? 'Order' : 'Pedir'}</span>
              </>
            )}
          </span>
        </div>
      </div>
    </div>
  );
};

/* ==================== BENTO CARD 2: BAY & KEY TRACKING ==================== */
const AnimatedBayVisual: React.FC<{ lang: Lang }> = ({ lang }) => {
  const bays = useMemo(
    () => [
      { es: 'Recepción', en: 'Reception' },
      { es: 'Zona chapa', en: 'Body bay' },
      { es: 'Preparación', en: 'Prep bay' },
      { es: 'Cabina pintura', en: 'Paint booth' },
      { es: 'Listo entrega', en: 'Ready' },
    ],
    []
  );
  const activeIdx = useCycleStep(bays.length, 2000);

  return (
    <div className="w-full max-w-[280px] rounded-[12px] bg-white/95 backdrop-blur-xs ring-1 ring-black/[0.08] shadow-[0_12px_32px_rgba(13,15,18,0.10)] p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <Matricula valor="6612 HVB" tamano="sm" />
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[8px] bg-[#f3f4f6] font-data text-[11.5px] font-semibold text-[#0d0f12]">
          <KeyRound className="w-3 h-3 text-[#69707b]" />
          #04
        </span>
      </div>

      <div className="flex items-center gap-2 px-3 py-2 rounded-[8px] bg-[#f7f8fa] ring-1 ring-black/[0.05]">
        <MapPin className="w-3.5 h-3.5 text-[#1d4ed8] shrink-0" />
        <span className="text-[12.5px] font-semibold text-[#0d0f12] transition-all">
          {bays[activeIdx][lang]}
        </span>
        <span className="ml-auto w-2 h-2 rounded-full bg-[#15803d]" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {bays.map((b, idx) => {
          const active = idx === activeIdx;
          return (
            <span
              key={b.es}
              className={`px-2.5 py-1 rounded-full text-[11px] transition-all duration-300 ${
                active
                  ? 'bg-[#0d0f12] text-white font-semibold shadow-xs scale-[1.03]'
                  : 'bg-[#f3f4f6] text-[#69707b] font-medium'
              }`}
            >
              {b[lang]}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ==================== BENTO CARD 3: TECHNICIAN WORKLOAD ==================== */
const AnimatedTeamVisual: React.FC<{ lang: Lang }> = ({ lang }) => {
  const activeIdx = useCycleStep(3, 2100);
  const techs = [
    { initials: 'MA', name: 'Miguel', panelsEs: '7,5 pzas', panelsEn: '7.5 panels', roleEs: 'Pintura', roleEn: 'Paint' },
    { initials: 'RL', name: 'Raúl', panelsEs: '5 pzas', panelsEn: '5 panels', roleEs: 'Chapa', roleEn: 'Body' },
    { initials: 'EL', name: 'Elena', panelsEs: '4 pzas', panelsEn: '4 panels', roleEs: 'Recepción', roleEn: 'Desk' },
  ];

  return (
    <div className="w-full max-w-[285px] rounded-[12px] bg-white/95 backdrop-blur-xs ring-1 ring-black/[0.08] shadow-[0_12px_32px_rgba(13,15,18,0.10)] p-4 space-y-4">
      <div className="grid grid-cols-3 gap-2.5 items-start justify-items-center">
        {techs.map((tech, idx) => {
          const active = idx === activeIdx;
          return (
            <div key={tech.name} className="flex flex-col items-center text-center">
              <div
                className={`relative w-12 h-12 rounded-full grid place-items-center text-[14px] font-bold transition-all duration-300 ${
                  active
                    ? 'bg-[#0d0f12] text-white ring-4 ring-[#1d4ed8]/15 scale-105'
                    : 'bg-[#f3f4f6] text-[#3e434b] ring-1 ring-black/[0.06]'
                }`}
              >
                {tech.initials}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white transition-all duration-300 ${
                    active ? 'bg-[#1d4ed8] scale-100' : 'bg-[#d0d5dd] scale-75 opacity-60'
                  }`}
                />
              </div>
              <div className="mt-2 text-[12px] font-semibold text-[#0d0f12]">
                {tech.name}
              </div>
              <div className="font-data text-[11px] text-[#69707b] tabular">
                {lang === 'en' ? tech.panelsEn : tech.panelsEs}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-[8px] bg-[#f7f8fa] ring-1 ring-black/[0.05] px-3 py-2 flex items-center justify-between text-[11.5px]">
        <span className="text-[#69707b]">
          {lang === 'en' ? 'Active bay load' : 'Asignación activa'}
        </span>
        <span className="font-semibold text-[#0d0f12]">
          {techs[activeIdx].name} · {lang === 'en' ? techs[activeIdx].roleEn : techs[activeIdx].roleEs}
        </span>
      </div>
    </div>
  );
};

/* ==================== BENTO CARD 4: WHATSAPP & +5D DELAY WORKFLOW ==================== */
const AnimatedWorkflowNodesVisual: React.FC<{ lang: Lang }> = ({ lang }) => {
  const phase = useCycleStep(3, 2300);

  return (
    <div className="w-full max-w-[400px] flex flex-col items-center">
      {/* Node 1: Trigger */}
      <div
        className={`w-full rounded-[12px] bg-white/95 backdrop-blur-xs p-3.5 transition-all duration-300 ${
          phase === 0
            ? 'ring-1 ring-[#c8231c]/45 shadow-[0_10px_28px_rgba(200,35,28,0.12)]'
            : 'ring-1 ring-black/[0.08] shadow-[0_8px_22px_rgba(13,15,18,0.08)]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-[8px] bg-[#0d0f12] text-white grid place-items-center shrink-0">
              <AlertTriangle className="w-3.5 h-3.5" />
            </span>
            <span className="text-[13px] font-semibold text-[#0d0f12] truncate">
              {lang === 'en' ? 'Part overdue > 5 days' : 'Pedido con retraso (+5 días)'}
            </span>
          </div>
          <span className="font-data text-[11px] font-semibold text-[#c8231c] bg-[#fef2f2] px-2 py-0.5 rounded-full shrink-0">
            7d
          </span>
        </div>
        <div className="mt-1.5 pl-9.5 text-[12px] text-[#69707b] truncate">
          9043 LMN · AutoParts Iberia · {lang === 'en' ? 'Water pump' : 'Bomba de agua'}
        </div>
      </div>

      {/* Vertical Connector */}
      <div className="h-5 w-px bg-[#111315]/20 relative">
        <span
          className={`absolute left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#1d4ed8] transition-all duration-500 ${
            phase === 1 ? 'top-3 opacity-100' : 'top-0 opacity-0'
          }`}
        />
      </div>

      {/* Node 2: Action */}
      <div
        className={`w-full rounded-[12px] bg-white/95 backdrop-blur-xs p-3.5 transition-all duration-300 ${
          phase >= 1
            ? 'ring-1 ring-[#15803d]/35 shadow-[0_12px_30px_rgba(13,15,18,0.10)]'
            : 'ring-1 ring-black/[0.08] shadow-[0_8px_22px_rgba(13,15,18,0.08)]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-[8px] bg-[#15803d] text-white grid place-items-center shrink-0">
              <MessageSquare className="w-3.5 h-3.5" />
            </span>
            <span className="text-[13px] font-semibold text-[#0d0f12] truncate">
              {lang === 'en' ? 'Open WhatsApp follow-up' : 'Reclamar o avisar por WhatsApp'}
            </span>
          </div>
          <span
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all duration-300 ${
              phase === 2
                ? 'bg-[#eefbf3] text-[#15803d]'
                : 'bg-[#f3f4f6] text-[#69707b]'
            }`}
          >
            {phase === 2
              ? lang === 'en'
                ? '✓ Ready in 1 click'
                : '✓ Listo en 1 clic'
              : lang === 'en'
              ? 'Template filled'
              : 'Plantilla lista'}
          </span>
        </div>
        <p className="mt-2 pl-9.5 text-[12px] text-[#69707b] leading-snug">
          {lang === 'en'
            ? '“Hi AutoParts Iberia, checking ETA for electric water pump (9043 LMN)...”'
            : '“Hola AutoParts Iberia, consultamos por la bomba de agua del 9043 LMN...”'}
        </p>
      </div>
    </div>
  );
};

/* ==================== BENTO CARD 5: LIVE 18-ZONE SCHEMATIC & 0.5 BLEND ==================== */
const AnimatedBodyworkVisual: React.FC<{ lang: Lang }> = ({ lang }) => {
  const step = useCycleStep(3, 2200);

  const litSet = useMemo(() => {
    const s = new Set<string>(['aleta-del-izq']);
    if (step >= 1) s.add('paragolpes-del');
    if (step >= 2) s.add('puerta-del-izq');
    return s;
  }, [step]);

  const { panels, glassLines } = useMemo(() => {
    const outPanels: { key: string; id: string; d: string }[] = [];
    for (const id of ZONAS_DIBUJO) {
      const z = DIB.zonas[id];
      z.formas.forEach((f, idx) => {
        if (inTopViewBox(f)) {
          outPanels.push({ key: `${id}-${idx}`, id, d: toSvgPath(f, true) });
        }
      });
    }
    const outGlass: { key: string; d: string }[] = [];
    DIB.deco.forEach((d, idx) => {
      if ('pts' in d && inTopViewBox(d.pts)) {
        outGlass.push({ key: `g-${idx}`, d: toSvgPath(d.pts, d.cerrado) });
      }
    });
    return { panels: outPanels, glassLines: outGlass };
  }, []);

  const rows = [
    {
      nameEs: 'Aleta del. izquierda',
      nameEn: 'Front left fender',
      opEs: 'SUST · PINT',
      opEn: 'REPL · PAINT',
    },
    {
      nameEs: 'Paragolpes delantero',
      nameEn: 'Front bumper',
      opEs: 'REP · PINT',
      opEn: 'REP · PAINT',
    },
    {
      nameEs: 'Puerta del. izquierda',
      nameEn: 'Front left door',
      opEs: 'DIFUM · 0,5',
      opEn: 'BLEND · 0.5',
    },
  ];

  const runningTotal = step === 0 ? '1' : step === 1 ? '2' : lang === 'en' ? '2.5' : '2,5';

  return (
    <div className="w-full max-w-[540px] grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
      <div className="sm:col-span-6 rounded-[12px] bg-white/95 backdrop-blur-xs ring-1 ring-black/[0.08] shadow-[0_12px_30px_rgba(13,15,18,0.10)] p-3.5">
        <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#69707b] mb-2">
          <span>{lang === 'en' ? '18-zone schematic' : 'Esquema 18 zonas'}</span>
          <span className="font-data text-[#1d4ed8] tabular">
            {runningTotal} {lang === 'en' ? 'panels' : 'piezas'}
          </span>
        </div>
        <svg viewBox="194 218 616 264" className="w-full h-auto block" aria-hidden="true">
          {panels.map((p) => {
            const lit = litSet.has(p.id);
            return (
              <path
                key={p.key}
                d={p.d}
                fill={lit ? 'rgba(29, 78, 216, 0.16)' : '#ffffff'}
                stroke={lit ? '#1d4ed8' : '#111315'}
                strokeWidth={lit ? '1.6' : '0.95'}
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
                style={{ transition: 'fill 260ms ease, stroke 260ms ease' }}
              />
            );
          })}
          {glassLines.map((g) => (
            <path
              key={g.key}
              d={g.d}
              fill="#f3f4f6"
              stroke="#98a0ab"
              strokeWidth="0.85"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
      </div>

      <div className="sm:col-span-6 rounded-[12px] bg-white/95 backdrop-blur-xs ring-1 ring-black/[0.08] shadow-[0_12px_30px_rgba(13,15,18,0.10)] p-3.5 space-y-2">
        <div className="flex items-center justify-between pb-1.5 border-b border-[#eff1f4]">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#69707b]">
            {lang === 'en' ? 'A4 Bay sheet' : 'Hoja A4 imprimible'}
          </span>
          <span className="font-data text-[11px] text-[#0d0f12] font-semibold">
            6612 HVB
          </span>
        </div>
        <div className="space-y-1.5">
          {rows.map((r, idx) => {
            const visible = idx <= step;
            return (
              <div
                key={r.nameEs}
                className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[8px] text-[11.5px] transition-all duration-300 ${
                  visible
                    ? 'bg-[#f7f8fa] opacity-100 translate-y-0'
                    : 'bg-transparent opacity-30'
                }`}
              >
                <span className="font-medium text-[#0d0f12] truncate">
                  {idx + 1}. {lang === 'en' ? r.nameEn : r.nameEs}
                </span>
                <span className="font-data text-[10.5px] font-semibold text-[#1e40af] whitespace-nowrap shrink-0">
                  {lang === 'en' ? r.opEn : r.opEs}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ==================== BENTO CARD 6: 5-SECOND INSTANT SEARCH (REPLACES ERP CARD) ==================== */
const AnimatedInstantSearchVisual: React.FC<{ lang: Lang }> = ({ lang }) => {
  const queries = useMemo(
    () => [
      {
        q: '6612 HVB',
        plate: '6612 HVB',
        titleEs: 'Faro delantero derecho LED',
        titleEn: 'Front right LED headlight',
        metaEs: 'Recambios Levante · 431,97 €',
        metaEn: 'Recambios Levante · €431.97',
        badgeEs: 'Listo para pedir',
        badgeEn: 'Ready to order',
      },
      {
        q: lang === 'en' ? 'Fender' : 'Aleta',
        plate: '6612 HVB',
        titleEs: 'Aleta delantera izquierda',
        titleEn: 'Front left fender',
        metaEs: 'Oficial VAG · 275,64 €',
        metaEn: 'Oficial VAG · €275.64',
        badgeEs: 'En camino · 2d',
        badgeEn: 'In transit · 2d',
      },
      {
        q: 'A. Ruiz',
        plate: '6612 HVB',
        titleEs: 'Cupra Formentor VZ',
        titleEn: 'Cupra Formentor VZ',
        metaEs: 'Preparación · Llave #04',
        metaEn: 'Prep bay · Key #04',
        badgeEs: 'Entrega Hoy',
        badgeEn: 'Due Today',
      },
    ],
    [lang]
  );

  const idx = useCycleStep(queries.length, 2300);
  const current = queries[idx];

  return (
    <div className="w-full max-w-[285px] rounded-[12px] bg-white/95 backdrop-blur-xs ring-1 ring-black/[0.08] shadow-[0_12px_32px_rgba(13,15,18,0.10)] p-4 space-y-3">
      {/* Real TopBar pill search bar */}
      <div className="h-9 px-3 rounded-full bg-[#f3f4f6] ring-1 ring-[#1d4ed8]/30 flex items-center gap-2">
        <Search className="w-3.5 h-3.5 text-[#1d4ed8] shrink-0" />
        <span className="text-[12.5px] font-medium text-[#0d0f12] truncate">
          {current.q}
        </span>
        <span className="ml-auto font-data text-[10.5px] font-semibold text-[#15803d] bg-[#eefbf3] px-2 py-0.5 rounded-full shrink-0">
          {lang === 'en' ? '< 5 sec' : '< 5 seg'}
        </span>
      </div>

      {/* Instant Matched Card */}
      <div
        key={idx}
        className="rounded-[8px] bg-[#f7f8fa] ring-1 ring-black/[0.06] p-3 space-y-2 animate-fade-in"
      >
        <div className="flex items-center justify-between gap-2">
          <Matricula valor={current.plate} tamano="sm" />
          <span className="px-2 py-0.5 rounded-full bg-[#eff4ff] text-[#1e40af] text-[10.5px] font-semibold whitespace-nowrap">
            {lang === 'en' ? current.badgeEn : current.badgeEs}
          </span>
        </div>
        <div>
          <div className="text-[12.5px] font-semibold text-[#0d0f12] truncate">
            {lang === 'en' ? current.titleEn : current.titleEs}
          </div>
          <div className="text-[11px] font-data text-[#69707b] mt-0.5 truncate">
            {lang === 'en' ? current.metaEn : current.metaEs}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== MAIN WORKFLOW SHOWCASE (3-STEP + ASYMMETRIC BENTO) ==================== */
export const WorkflowShowcase: React.FC<WorkflowShowcaseProps> = ({
  lang,
  onOpenProPlan,
}) => {
  const [activeStep, setActiveStep] = useState(0);
  const microPhase = useCycleStep(2, 2200);

  const steps = useMemo(
    () => [
      {
        id: 'intake',
        titleEs: 'Anota un coche completo en menos de 1 minuto',
        titleEn: 'Log a full vehicle in under 1 minute',
        descEs:
          'Sube la peritación en PDF de Audatex o GT Motive, o anota matrícula, cliente, piezas y ubicación en una sola ficha — sin folios sueltos.',
        descEn:
          'Drop an Audatex or GT Motive PDF appraisal, or enter plate, client, parts, and bay in one quick sheet — zero loose papers.',
      },
      {
        id: 'quotes',
        titleEs: 'Compara proveedores y controla cada pedido',
        titleEn: 'Compare net quotes and track every order',
        descEs:
          'Enfrenta precios reales con descuento e IVA 21 %, pulsa «Pedir» en un clic y recibe alertas automáticas si una pieza supera 5 días.',
        descEn:
          'Compare supplier rates with discounts and 21% VAT, click Order in one tap, and catch overdue deliveries over 5 days automatically.',
      },
      {
        id: 'handoff',
        titleEs: 'Hoja A4 para cabina y aviso al cliente en 1 clic',
        titleEn: 'Print A4 bay sheets and notify clients in 1 click',
        descEs:
          'Marca piezas con difuminado (0,5) o pulir, imprime la hoja A4 en una página para el chapista y envía el WhatsApp ya redactado al cliente.',
        descEn:
          'Mark panels with 0.5 blend or polish ops, print a clean single-page A4 sheet for technicians, and message the client via WhatsApp.',
      },
    ],
    []
  );

  return (
    <div id="products" className="scroll-mt-20 bg-white">
      {/* PART 1: 3-STEP INTERACTIVE PROCESS SWITCHER */}
      <section className="border-t border-[#eff1f4] py-16 sm:py-24">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-[740px] space-y-3">
            <span className="inline-flex items-center h-7 px-3.5 rounded-full border border-[#e4e6ea] bg-white text-[12px] font-semibold text-[#3e434b]">
              {lang === 'en' ? 'How Bielify works' : 'Cómo funciona Bielify'}
            </span>
            <h2 className="text-[30px] sm:text-[42px] font-bold tracking-[-0.03em] text-[#111315] leading-[1.09] balance">
              {lang === 'en'
                ? 'Logging and finding parts used to cost half an hour. Now it takes three clear steps.'
                : 'Anotar y buscar piezas robaba media hora cada día. Ahora son tres pasos claros.'}
            </h2>
          </div>

          <div className="mt-10 sm:mt-12 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            {/* Left Column: 3 Interactive Step Cards */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                {steps.map((s, idx) => {
                  const isActive = idx === activeStep;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveStep(idx)}
                      className={`relative w-full text-left rounded-[16px] px-6 py-5 overflow-hidden transition-all duration-300 cursor-pointer ${
                        isActive
                          ? 'bg-white ring-1 ring-black/[0.09] shadow-[0_6px_22px_rgba(13,15,18,0.06)]'
                          : 'bg-[#f4f4f5]/80 hover:bg-[#eceef1]'
                      }`}
                    >
                      <div
                        className={`font-heading text-[17px] font-semibold tracking-[-0.015em] transition-colors ${
                          isActive ? 'text-[#111315]' : 'text-[#69707b]'
                        }`}
                      >
                        {lang === 'en' ? s.titleEn : s.titleEs}
                      </div>

                      {isActive && (
                        <p className="mt-2 text-[14px] text-[#69707b] leading-relaxed animate-fade-in">
                          {lang === 'en' ? s.descEn : s.descEs}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="px-1 text-[13.5px] text-[#69707b] leading-relaxed">
                <strong className="font-semibold text-[#111315]">
                  {lang === 'en' ? 'Zero paper hunting.' : 'Cero papeles perdidos.'}
                </strong>{' '}
                {lang === 'en'
                  ? 'Every vehicle, part, price, and supplier stays grouped by license plate — ready in 5 seconds whenever the phone rings.'
                  : 'Cada coche, pieza, precio y proveedor queda agrupado por matrícula — listo en 5 segundos cada vez que suena el teléfono.'}
              </div>
            </div>

            {/* Right Column: Aesthetic Studio Desktop Stage */}
            <div
              className="lg:col-span-7 rounded-[16px] ring-1 ring-black/[0.08] p-5 sm:p-8 flex flex-col justify-between min-h-[380px] sm:min-h-[430px] relative overflow-hidden bg-cover bg-center"
              style={{ backgroundImage: `url(${desktopBackdrop})` }}
            >
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/30 via-white/10 to-[#1d4ed8]/[0.08]"
                aria-hidden="true"
              />

              {/* Subtle top stage tag */}
              <div className="relative z-10 flex items-center justify-between gap-2 text-[11.5px] font-semibold text-[#3e434b]">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur-xs ring-1 ring-black/[0.07] text-[#0d0f12] shadow-xs">
                  <span className="font-data text-[#1d4ed8]">0{activeStep + 1}</span>
                  <span>
                    {activeStep === 0
                      ? lang === 'en'
                        ? 'Reception & PDF Intake'
                        : 'Recepción y peritación PDF'
                      : activeStep === 1
                      ? lang === 'en'
                        ? 'Quotes & Parts Control'
                        : 'Comparativa y pedidos'
                      : lang === 'en'
                      ? 'A4 Bay Sheet & WhatsApp'
                      : 'Hoja A4 y WhatsApp'}
                  </span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-white/80 backdrop-blur-xs font-data text-[11px] text-[#3e434b]">
                  {lang === 'en' ? 'Real UI' : 'Interfaz real'}
                </span>
              </div>

              {/* Floating Animated Real-UI Card */}
              <div
                key={activeStep}
                className="relative z-10 my-auto py-5 animate-fade-in w-full max-w-[540px] mx-auto"
              >
                {activeStep === 0 && (
                  <div className="rounded-[16px] bg-white/95 backdrop-blur-xs ring-1 ring-black/[0.08] shadow-[0_18px_44px_rgba(13,15,18,0.14)] p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-9 h-9 rounded-[8px] bg-[#eff4ff] text-[#1d4ed8] grid place-items-center shrink-0">
                          <FileUp className="w-4 h-4" />
                        </span>
                        <div>
                          <div className="text-[13.5px] font-semibold text-[#0d0f12]">
                            Valoracion_Audatex_1945MNP.pdf
                          </div>
                          <div className="text-[11.5px] text-[#69707b]">
                            AXA Seguros · {lang === 'en' ? 'Logged in 40 sec' : 'Anotado en 40 seg'}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 transition-all duration-300 ${
                          microPhase === 1
                            ? 'bg-[#eefbf3] text-[#15803d]'
                            : 'bg-[#eff4ff] text-[#1e40af]'
                        }`}
                      >
                        {microPhase === 1
                          ? lang === 'en'
                            ? '✓ 6 parts ready'
                            : '✓ 6 piezas listas'
                          : lang === 'en'
                          ? 'Reading PDF…'
                          : 'Leyendo PDF…'}
                      </span>
                    </div>

                    <div className="p-3 rounded-[8px] bg-[#f7f8fa] ring-1 ring-black/[0.05] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Matricula valor="1945 MNP" tamano="sm" />
                        <span className="text-[13px] font-semibold text-[#0d0f12]">
                          Hyundai Tucson N-Line
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[#3e434b] font-medium">
                        <MapPin className="w-3.5 h-3.5 text-[#1d4ed8]" />
                        {lang === 'en' ? 'Reception' : 'Recepción'} ·{' '}
                        <span className="font-data">#03</span>
                      </span>
                    </div>

                    <div className="divide-y divide-[#eff1f4] text-[12.5px]">
                      {[
                        {
                          p: lang === 'en' ? 'Front bumper primed' : 'Paragolpes delantero imprimado',
                          ref: '86511N7510',
                          eur: '412,50 €',
                        },
                        {
                          p: lang === 'en' ? 'Right Full LED headlight' : 'Faro delantero derecho Full LED',
                          ref: '92102N7110',
                          eur: '645,00 €',
                        },
                        {
                          p: lang === 'en' ? 'Front right fender' : 'Aleta delantera derecha',
                          ref: '66321N7000',
                          eur: '218,80 €',
                        },
                      ].map((row) => (
                        <div
                          key={row.ref}
                          className="py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <span className="font-medium text-[#0d0f12]">{row.p}</span>
                            <span className="ml-2 font-data text-[11px] text-[#98a0ab]">
                              {row.ref}
                            </span>
                          </div>
                          <span className="font-data text-[12px] text-[#69707b] tabular shrink-0">
                            {row.eur} {lang === 'en' ? 'ref.' : 'perito'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeStep === 1 && (
                  <div className="rounded-[16px] bg-white/95 backdrop-blur-xs ring-1 ring-black/[0.08] shadow-[0_18px_44px_rgba(13,15,18,0.14)] p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Matricula valor="6612 HVB" tamano="sm" />
                        <span className="text-[13.5px] font-semibold text-[#0d0f12]">
                          Cupra Formentor VZ
                        </span>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-colors ${
                          microPhase === 1
                            ? 'bg-[#eefbf3] text-[#15803d]'
                            : 'bg-[#eff4ff] text-[#1e40af]'
                        }`}
                      >
                        {microPhase === 1
                          ? lang === 'en'
                            ? '✓ Sent to Orders'
                            : '✓ Pasado a Pedidos'
                          : lang === 'en'
                          ? '2 quotes compared'
                          : '2 precios comparados'}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="p-3 rounded-[8px] bg-white ring-1 ring-[#1d4ed8] shadow-[0_3px_12px_rgba(29,78,216,0.10)] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-3.5 h-3.5 rounded-full border-2 border-[#1d4ed8] bg-[#1d4ed8] shadow-[inset_0_0_0_2px_white] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[#0d0f12] truncate">
                              Recambios Levante
                            </div>
                            <div className="text-[11px] text-[#69707b] font-data">-15% dto.</div>
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-2.5 shrink-0">
                          <span className="px-2 py-0.5 rounded-full bg-[#eefbf3] text-[#15803d] text-[10.5px] font-semibold shrink-0">
                            ✓ {lang === 'en' ? 'Best price' : 'Mejor precio'}
                          </span>
                          <div className="text-right font-data tabular shrink-0 min-w-[84px]">
                            <div className="text-[13.5px] font-semibold text-[#0d0f12]">431,97 €</div>
                            <div className="text-[10.5px] text-[#69707b]">357,00 € sin IVA</div>
                          </div>
                        </div>
                      </div>

                      <div className="p-3 rounded-[8px] bg-[#f7f8fa] flex items-center justify-between gap-2 opacity-80">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-3.5 h-3.5 rounded-full border-2 border-[#d0d5dd] bg-white shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[13px] font-medium text-[#3e434b] truncate">
                              Recambios Oficial VAG
                            </div>
                            <div className="text-[11px] text-[#98a0ab] font-data">-12% dto.</div>
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-2.5 shrink-0">
                          <span className="px-2 py-0.5 rounded-full bg-[#eef0f3] font-data text-[10.5px] text-[#69707b] shrink-0">+66,36 €</span>
                          <div className="text-right font-data tabular shrink-0 min-w-[84px]">
                            <div className="text-[13px] font-medium text-[#3e434b]">498,33 €</div>
                            <div className="text-[10.5px] text-[#98a0ab]">411,84 € sin IVA</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-1 flex items-center justify-between gap-2 text-[12px]">
                      <span className="text-[#69707b]">
                        {lang === 'en'
                          ? 'Auto-alerts if delivery exceeds 5 days'
                          : 'Aviso automático si supera 5 días'}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 h-7 px-3.5 rounded-full text-[11.5px] font-semibold transition-all duration-300 ${
                          microPhase === 1
                            ? 'bg-[#eefbf3] text-[#15803d] ring-1 ring-[#15803d]/25'
                            : 'bg-[#0d0f12] text-white'
                        }`}
                      >
                        {microPhase === 1 ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>{lang === 'en' ? 'Ordered' : 'Pedido'}</span>
                          </>
                        ) : (
                          <span>{lang === 'en' ? 'Order · 1 click' : 'Pedir · 1 clic'}</span>
                        )}
                      </span>
                    </div>
                  </div>
                )}

                {activeStep === 2 && (
                  <div className="rounded-[16px] bg-white/95 backdrop-blur-xs ring-1 ring-black/[0.08] shadow-[0_18px_44px_rgba(13,15,18,0.14)] p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Matricula valor="6612 HVB" tamano="sm" />
                        <span className="text-[13.5px] font-semibold text-[#0d0f12]">
                          Cupra Formentor VZ
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#eefbf3] text-[#15803d] text-[11px] font-semibold">
                        <Wrench className="w-3 h-3" />
                        {lang === 'en' ? '2.5 panels · Ready' : '2,5 piezas · Listo'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12px]">
                      <div
                        className={`p-3 rounded-[8px] transition-all duration-300 space-y-1 ${
                          microPhase === 0
                            ? 'bg-[#eff4ff]/80 ring-1 ring-[#1d4ed8]/30'
                            : 'bg-[#f7f8fa]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#69707b]">
                          <span>{lang === 'en' ? 'Printable A4 sheet' : 'Hoja A4 taller'}</span>
                          <FileText className="w-3.5 h-3.5 text-[#1d4ed8]" />
                        </div>
                        <div className="font-semibold text-[#0d0f12]">
                          {lang === 'en' ? 'Paint booth · Key #04' : 'Cabina pintura · #04'}
                        </div>
                        <div className="text-[#69707b]">
                          {lang === 'en' ? 'Blend (0.5) & polish included' : 'Difuminado (0,5) y pulir incl.'}
                        </div>
                      </div>

                      <div
                        className={`p-3 rounded-[8px] transition-all duration-300 space-y-1 ${
                          microPhase === 1
                            ? 'bg-[#eefbf3] ring-1 ring-[#15803d]/30'
                            : 'bg-[#f7f8fa]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#15803d]">
                          <span>{lang === 'en' ? 'Client WhatsApp' : 'WhatsApp cliente'}</span>
                          <MessageSquare className="w-3.5 h-3.5" />
                        </div>
                        <div className="font-semibold text-[#0d0f12]">
                          {lang === 'en' ? '1-click pickup notice' : 'Aviso listo para recoger'}
                        </div>
                        <div className="text-[#3e434b] italic truncate">
                          {lang === 'en' ? '“Your Cupra is ready…”' : '“Tu Cupra ya está listo…”'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[12px] text-[#69707b]">
                        {lang === 'en' ? 'Tech: Miguel Ángel' : 'Técnico: Miguel Ángel'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 h-7 px-3 rounded-full border border-[#d0d5dd] bg-white text-[11.5px] font-semibold text-[#0d0f12]">
                          <FileText className="w-3 h-3" />
                          <span>{lang === 'en' ? 'View A4' : 'Ver hoja'}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 h-7 px-3 rounded-full bg-[#0d0f12] text-white text-[11.5px] font-semibold">
                          <Check className="w-3 h-3" />
                          <span>{lang === 'en' ? 'Finish' : 'Terminar'}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Step Dots */}
              <div className="relative z-10 flex items-center justify-center gap-1.5">
                {steps.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    aria-label={`${lang === 'en' ? 'Step' : 'Paso'} ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === activeStep ? 'w-6 bg-[#0d0f12]' : 'w-1.5 bg-black/20 hover:bg-black/40'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PART 2: ASYMMETRIC ANIMATED BENTO GRID ([2+1], [1+2], [2+1]) */}
      <section className="border-t border-[#eff1f4] py-16 sm:py-24">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-[660px] space-y-3">
              <span className="inline-flex items-center h-7 px-3.5 rounded-full border border-[#e4e6ea] bg-white text-[12px] font-semibold text-[#3e434b]">
                {lang === 'en' ? 'Built for daily movement' : 'Diseñado para el movimiento diario'}
              </span>
              <h2 className="text-[30px] sm:text-[42px] font-bold tracking-[-0.03em] text-[#111315] leading-[1.09] balance">
                {lang === 'en'
                  ? 'One platform for every job on the shop floor.'
                  : 'Un solo espacio para cada proceso del taller.'}
              </h2>
            </div>

            <button
              type="button"
              onClick={onOpenProPlan}
              className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full border border-[#e4e6ea] bg-white hover:bg-[#f7f8fa] text-[13.5px] font-semibold text-[#111315] transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer"
            >
              <span>{lang === 'en' ? 'One plan · €20/mo' : 'Plan único · 20 €/mes'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 3-Column Bento Grid — Aesthetic Studio Backdrops, Zero Flat Gray, Zero ERP Card */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Row 1, Left (col-span-2): Supplier Quote Comparison */}
            <article className="lg:col-span-2 rounded-[16px] bg-white ring-1 ring-black/[0.08] p-2 flex flex-col">
              <BackdropWell
                position="left center"
                tint="from-white/30 via-transparent to-[#1d4ed8]/[0.08]"
                className="p-5 sm:p-6 min-h-[260px]"
              >
                <AnimatedQuotesVisual lang={lang} />
              </BackdropWell>
              <div className="px-4 pt-5 pb-4 space-y-1">
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111315]">
                  {lang === 'en' ? 'Live supplier comparison' : 'Comparativa real de recambistas'}
                </h3>
                <p className="text-[14px] text-[#69707b] leading-relaxed">
                  {lang === 'en'
                    ? 'Compare net prices, discounts, and 21% VAT across suppliers and turn the best quote into an order in one click.'
                    : 'Enfrenta tarifas con descuento e IVA 21 %, detecta al instante el mejor precio y conviértelo en pedido en un clic.'}
                </p>
              </div>
            </article>

            {/* Row 1, Right (col-span-1): Bay Location & Key Tag */}
            <article className="lg:col-span-1 rounded-[16px] bg-white ring-1 ring-black/[0.08] p-2 flex flex-col">
              <BackdropWell
                position="right top"
                tint="from-[#eff4ff]/45 via-white/15 to-[#0d0f12]/[0.05]"
                className="p-5 sm:p-6 min-h-[260px]"
              >
                <AnimatedBayVisual lang={lang} />
              </BackdropWell>
              <div className="px-4 pt-5 pb-4 space-y-1">
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111315]">
                  {lang === 'en' ? 'Bay & key location' : 'Ubicación y llaves'}
                </h3>
                <p className="text-[14px] text-[#69707b] leading-relaxed">
                  {lang === 'en'
                    ? 'Always know which lift, booth, or lot a car is parked in — and which hook holds its key.'
                    : 'Sabe al momento si el coche está en elevador, cabina o campa exterior, y qué gancho tiene su llave.'}
                </p>
              </div>
            </article>

            {/* Row 2, Left (col-span-1): Technician Load */}
            <article className="lg:col-span-1 rounded-[16px] bg-white ring-1 ring-black/[0.08] p-2 flex flex-col">
              <BackdropWell
                position="center bottom"
                tint="from-white/35 via-[#f3f4f6]/15 to-[#1d4ed8]/[0.08]"
                className="p-5 sm:p-6 min-h-[260px]"
              >
                <AnimatedTeamVisual lang={lang} />
              </BackdropWell>
              <div className="px-4 pt-5 pb-4 space-y-1">
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111315]">
                  {lang === 'en' ? 'Team panel balance' : 'Reparto por técnico'}
                </h3>
                <p className="text-[14px] text-[#69707b] leading-relaxed">
                  {lang === 'en'
                    ? 'Track open bodywork panels per technician, counting blend-only panels accurately as 0.5.'
                    : 'Controla las piezas asignadas a cada chapista o pintor, contando los difuminados como 0,5 pieza.'}
                </p>
              </div>
            </article>

            {/* Row 2, Right (col-span-2): Automated WhatsApp & Delay Alerts */}
            <article className="lg:col-span-2 rounded-[16px] bg-white ring-1 ring-black/[0.08] p-2 flex flex-col">
              <BackdropWell
                position="right center"
                tint="from-white/25 via-transparent to-[#15803d]/[0.07]"
                className="p-5 sm:p-6 min-h-[260px]"
              >
                <AnimatedWorkflowNodesVisual lang={lang} />
              </BackdropWell>
              <div className="px-4 pt-5 pb-4 space-y-1">
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111315]">
                  {lang === 'en' ? 'Delay alerts & WhatsApp updates' : 'Alertas de retraso y WhatsApp'}
                </h3>
                <p className="text-[14px] text-[#69707b] leading-relaxed">
                  {lang === 'en'
                    ? 'Parts waiting over 5 days flag automatically, with pre-filled WhatsApp messages for suppliers and clients.'
                    : 'Detecta automáticamente pedidos con más de 5 días y abre WhatsApp con el mensaje ya redactado para proveedor o cliente.'}
                </p>
              </div>
            </article>

            {/* Row 3, Left (col-span-2): Live 18-Zone Bodywork Schematic */}
            <article className="lg:col-span-2 rounded-[16px] bg-white ring-1 ring-black/[0.08] p-2 flex flex-col">
              <BackdropWell
                position="center"
                tint="from-white/30 via-white/10 to-[#1d4ed8]/[0.08]"
                className="p-5 sm:p-6 min-h-[260px]"
              >
                <AnimatedBodyworkVisual lang={lang} />
              </BackdropWell>
              <div className="px-4 pt-5 pb-4 space-y-1">
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111315]">
                  {lang === 'en' ? '18-zone bodywork & A4 sheets' : 'Esquema de 18 zonas y hoja A4'}
                </h3>
                <p className="text-[14px] text-[#69707b] leading-relaxed">
                  {lang === 'en'
                    ? 'Mark repair, replace, paint, blend, or polish directly on the schematic and print a clean single-page A4 sheet.'
                    : 'Marca reparar, sustituir, pintar, difuminar o pulir sobre el dibujo del coche e imprime una hoja A4 limpia para el taller.'}
                </p>
              </div>
            </article>

            {/* Row 3, Right (col-span-1): 5-Second Instant Search (replaces ERP card) */}
            <article className="lg:col-span-1 rounded-[16px] bg-white ring-1 ring-black/[0.08] p-2 flex flex-col">
              <BackdropWell
                position="left bottom"
                tint="from-[#eff4ff]/35 via-white/15 to-[#1d4ed8]/[0.09]"
                className="p-5 sm:p-6 min-h-[260px]"
              >
                <AnimatedInstantSearchVisual lang={lang} />
              </BackdropWell>
              <div className="px-4 pt-5 pb-4 space-y-1">
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111315]">
                  {lang === 'en' ? 'Find any part in 5 seconds' : 'Encuentra cualquier pieza en 5 seg'}
                </h3>
                <p className="text-[14px] text-[#69707b] leading-relaxed">
                  {lang === 'en'
                    ? 'Search by plate, part, or client while on the phone — no more flipping through stacks of paper.'
                    : 'Busca por matrícula, pieza o cliente mientras hablas por teléfono — sin volver a buscar entre montones de folios.'}
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
};
