import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Download,
  FileSpreadsheet,
  FileUp,
  KeyRound,
  MapPin,
  MessageSquare,
  ShoppingCart,
  Wrench,
} from 'lucide-react';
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
  // 0: comparing, 1: best price highlighted, 2: ordered!
  const phase = useCycleStep(3, 2400);

  return (
    <div className="w-full max-w-[440px] space-y-2.5">
      {/* Header mini bar */}
      <div className="rounded-2xl bg-white ring-1 ring-black/[0.07] shadow-[0_2px_10px_rgba(13,15,18,0.04)] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#eff1f4]">
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-[#111315] truncate">
              {lang === 'en' ? 'Front right LED headlight' : 'Faro delantero derecho Full LED'}
            </div>
            <div className="text-[11px] font-data text-[#69707b]">
              4821 MKL · Ref. 5FA941008B
            </div>
          </div>
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all duration-300 shrink-0 ${
              phase === 2
                ? 'bg-[#eefbf3] text-[#15803d]'
                : 'bg-[#f4f4f5] text-[#3e434b]'
            }`}
          >
            {phase === 2
              ? lang === 'en'
                ? '✓ Ordered'
                : '✓ En Pedidos'
              : phase === 1
              ? lang === 'en'
                ? 'Best quote ready'
                : 'Mejor oferta lista'
              : lang === 'en'
              ? 'Comparing 2 quotes'
              : 'Comparando 2 tarifas'}
          </span>
        </div>

        {/* Quote Row 1 (Winner) */}
        <div
          className={`px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition-all duration-300 ${
            phase >= 1
              ? 'bg-white ring-1 ring-[#1d4ed8] shadow-[0_3px_12px_rgba(29,78,216,0.10)]'
              : 'bg-[#f7f8fa] ring-1 ring-black/[0.05]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-4 h-4 rounded-full grid place-items-center text-[10px] shrink-0 transition-colors duration-300 ${
                phase >= 1
                  ? 'bg-[#1d4ed8] text-white'
                  : 'border border-[#d0d5dd] bg-white'
              }`}
            >
              {phase >= 1 && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
            </span>
            <span className="text-[12.5px] font-semibold text-[#111315] truncate">
              Recambios Levante
            </span>
          </div>

          <span
            className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold whitespace-nowrap transition-opacity duration-300 ${
              phase >= 1
                ? 'opacity-100 bg-[#eefbf3] text-[#15803d]'
                : 'opacity-40 bg-[#f4f4f5] text-[#69707b]'
            }`}
          >
            {lang === 'en' ? '✓ Best price' : '✓ Mejor precio'}
          </span>

          <div className="text-right shrink-0">
            <div className="font-data text-[13px] font-semibold text-[#111315] tabular">
              431,97 €
            </div>
            <div className="font-data text-[10.5px] text-[#69707b] tabular">
              357,00 € {lang === 'en' ? 'net' : 'sin IVA'}
            </div>
          </div>
        </div>

        {/* Quote Row 2 */}
        <div className="px-3 py-2 rounded-xl bg-[#f7f8fa] ring-1 ring-black/[0.04] flex items-center justify-between gap-2 opacity-80">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-4 h-4 rounded-full border border-[#d0d5dd] bg-white shrink-0" />
            <span className="text-[12.5px] font-medium text-[#3e434b] truncate">
              Recambios Oficial VAG
            </span>
          </div>
          <span className="font-data text-[11px] text-[#69707b] whitespace-nowrap">
            +49,25 €
          </span>
          <div className="text-right shrink-0">
            <div className="font-data text-[12.5px] font-medium text-[#3e434b] tabular">
              481,22 €
            </div>
            <div className="font-data text-[10.5px] text-[#98a0ab] tabular">
              397,70 € {lang === 'en' ? 'net' : 'sin IVA'}
            </div>
          </div>
        </div>
      </div>

      {/* Animated Action Footer Pill */}
      <div className="flex items-center justify-between px-1">
        <span className="text-[11.5px] font-data text-[#69707b] tabular">
          {lang === 'en' ? 'Saving: €49.25 vs OEM' : 'Ahorro real: 49,25 € en esta pieza'}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[11.5px] font-semibold transition-all duration-300 ${
            phase === 2
              ? 'bg-[#eefbf3] text-[#15803d] ring-1 ring-[#15803d]/25'
              : 'bg-[#111315] text-white'
          }`}
        >
          {phase === 2 ? (
            <>
              <Check className="w-3 h-3" />
              <span>{lang === 'en' ? 'Order created' : 'Pedido creado'}</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-3 h-3" />
              <span>{lang === 'en' ? 'Order · 1 click' : 'Pedir · 1 clic'}</span>
            </>
          )}
        </span>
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
  const activeIdx = useCycleStep(bays.length, 2100);

  return (
    <div className="w-full max-w-[280px] rounded-2xl bg-white ring-1 ring-black/[0.07] shadow-[0_2px_10px_rgba(13,15,18,0.04)] p-4 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <Matricula valor="6612 HVB" tamano="sm" />
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#f4f4f5] font-data text-[11.5px] font-semibold text-[#111315]">
          <KeyRound className="w-3 h-3 text-[#69707b]" />
          #04
        </span>
      </div>

      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#f7f8fa] ring-1 ring-black/[0.05]">
        <MapPin className="w-3.5 h-3.5 text-[#1d4ed8] shrink-0" />
        <span className="text-[12.5px] font-semibold text-[#111315] transition-all">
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
                  ? 'bg-[#111315] text-white font-semibold scale-[1.03]'
                  : 'bg-[#f4f4f5] text-[#69707b] font-medium'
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

/* ==================== BENTO CARD 3: TECHNICIAN WORKLOAD (ROUND ROBIN STYLE) ==================== */
const AnimatedTeamVisual: React.FC<{ lang: Lang }> = ({ lang }) => {
  const activeIdx = useCycleStep(3, 2200);
  const techs = [
    { initials: 'MA', name: 'Miguel', panelsEs: '7,5 pzas', panelsEn: '7.5 panels', roleEs: 'Pintura', roleEn: 'Paint' },
    { initials: 'RL', name: 'Raúl', panelsEs: '5 pzas', panelsEn: '5 panels', roleEs: 'Chapa', roleEn: 'Body' },
    { initials: 'EL', name: 'Elena', panelsEs: '4 pzas', panelsEn: '4 panels', roleEs: 'Recepción', roleEn: 'Desk' },
  ];

  return (
    <div className="w-full max-w-[290px] space-y-4">
      <div className="grid grid-cols-3 gap-3 items-start justify-items-center">
        {techs.map((tech, idx) => {
          const active = idx === activeIdx;
          return (
            <div key={tech.name} className="flex flex-col items-center text-center">
              <div
                className={`relative w-14 h-14 rounded-full grid place-items-center text-[15px] font-bold transition-all duration-300 ${
                  active
                    ? 'bg-[#111315] text-white ring-4 ring-[#1d4ed8]/15 scale-105'
                    : 'bg-white text-[#3e434b] ring-1 ring-black/[0.10]'
                }`}
              >
                {tech.initials}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-[#f4f4f5] transition-all duration-300 ${
                    active ? 'bg-[#1d4ed8] scale-100' : 'bg-[#d0d5dd] scale-75 opacity-50'
                  }`}
                />
              </div>
              <div className="mt-2 text-[12.5px] font-semibold text-[#111315]">
                {tech.name}
              </div>
              <div className="font-data text-[11px] text-[#69707b] tabular">
                {lang === 'en' ? tech.panelsEn : tech.panelsEs}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl bg-white ring-1 ring-black/[0.06] px-3 py-2 flex items-center justify-between text-[11.5px]">
        <span className="text-[#69707b]">
          {lang === 'en' ? 'Active bay load' : 'Asignación activa'}
        </span>
        <span className="font-semibold text-[#111315]">
          {techs[activeIdx].name} · {lang === 'en' ? techs[activeIdx].roleEn : techs[activeIdx].roleEs}
        </span>
      </div>
    </div>
  );
};

/* ==================== BENTO CARD 4: WHATSAPP & +5D DELAY WORKFLOW ==================== */
const AnimatedWorkflowNodesVisual: React.FC<{ lang: Lang }> = ({ lang }) => {
  // 0: trigger highlighted, 1: drafting template, 2: sent via WhatsApp
  const phase = useCycleStep(3, 2400);

  return (
    <div className="w-full max-w-[390px] flex flex-col items-center">
      {/* Node 1: Trigger */}
      <div
        className={`w-full rounded-2xl bg-white p-3.5 transition-all duration-300 ${
          phase === 0
            ? 'ring-1 ring-[#c8231c]/40 shadow-[0_4px_14px_rgba(200,35,28,0.08)]'
            : 'ring-1 ring-black/[0.07] shadow-[0_2px_8px_rgba(13,15,18,0.03)]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-[#111315] text-white grid place-items-center shrink-0">
              <AlertTriangle className="w-3.5 h-3.5" />
            </span>
            <span className="text-[13px] font-semibold text-[#111315] truncate">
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

      {/* Vertical Hairline Connector */}
      <div className="h-5 w-px bg-[#d0d5dd] relative">
        <span
          className={`absolute left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-[#1d4ed8] transition-all duration-500 ${
            phase === 1 ? 'top-3 opacity-100' : 'top-0 opacity-0'
          }`}
        />
      </div>

      {/* Node 2: Action */}
      <div
        className={`w-full rounded-2xl bg-white p-3.5 transition-all duration-300 ${
          phase >= 1
            ? 'ring-1 ring-[#111315]/15 shadow-[0_6px_18px_rgba(13,15,18,0.07)]'
            : 'ring-1 ring-black/[0.07] shadow-[0_2px_8px_rgba(13,15,18,0.03)]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-[#15803d] text-white grid place-items-center shrink-0">
              <MessageSquare className="w-3.5 h-3.5" />
            </span>
            <span className="text-[13px] font-semibold text-[#111315] truncate">
              {lang === 'en' ? 'Open WhatsApp follow-up' : 'Reclamar o avisar por WhatsApp'}
            </span>
          </div>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all duration-300 ${
              phase === 2
                ? 'bg-[#eefbf3] text-[#15803d]'
                : 'bg-[#f4f4f5] text-[#69707b]'
            }`}
          >
            {phase === 2
              ? lang === 'en'
                ? '✓ Ready to send'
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
  // Cycles 1 panel -> 2 panels -> 2.5 panels (blend)
  const step = useCycleStep(3, 2300);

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
      weight: '1',
    },
    {
      nameEs: 'Paragolpes delantero',
      nameEn: 'Front bumper',
      opEs: 'REP · PINT',
      opEn: 'REP · PAINT',
      weight: '1',
    },
    {
      nameEs: 'Puerta del. izquierda',
      nameEn: 'Front left door',
      opEs: 'DIFUM · 0,5',
      opEn: 'BLEND · 0.5',
      weight: '0,5',
    },
  ];

  const runningTotal = step === 0 ? '1' : step === 1 ? '2' : lang === 'en' ? '2.5' : '2,5';

  return (
    <div className="w-full max-w-[540px] grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
      {/* Left: Real Top-Down Schematic */}
      <div className="sm:col-span-6 rounded-2xl bg-white ring-1 ring-black/[0.07] p-3.5">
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

      {/* Right: A4 Live Operations List */}
      <div className="sm:col-span-6 rounded-2xl bg-white ring-1 ring-black/[0.07] p-3.5 space-y-2">
        <div className="flex items-center justify-between pb-1.5 border-b border-[#eff1f4]">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#69707b]">
            {lang === 'en' ? 'A4 Bay sheet' : 'Hoja A4 imprimible'}
          </span>
          <span className="font-data text-[11px] text-[#111315] font-semibold">
            6612 HVB
          </span>
        </div>
        <div className="space-y-1.5">
          {rows.map((r, idx) => {
            const visible = idx <= step;
            return (
              <div
                key={r.nameEs}
                className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg text-[11.5px] transition-all duration-300 ${
                  visible
                    ? 'bg-[#f7f8fa] opacity-100 translate-y-0'
                    : 'bg-transparent opacity-30'
                }`}
              >
                <span className="font-medium text-[#111315] truncate">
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

/* ==================== BENTO CARD 6: BILLING / ERP EXPORT ==================== */
const AnimatedErpExportVisual: React.FC<{ lang: Lang }> = ({ lang }) => {
  const phase = useCycleStep(3, 2300);

  return (
    <div className="w-full max-w-[270px] rounded-2xl bg-white ring-1 ring-black/[0.07] shadow-[0_2px_10px_rgba(13,15,18,0.04)] p-4 text-center space-y-3">
      <div className="w-11 h-11 mx-auto rounded-2xl bg-[#f4f4f5] ring-1 ring-black/[0.06] grid place-items-center text-[#111315]">
        <FileSpreadsheet className="w-5 h-5 text-[#1d4ed8]" />
      </div>

      <div>
        <div className="text-[13.5px] font-semibold text-[#111315]">
          6612 HVB · {lang === 'en' ? 'Billing pack' : 'Pack facturación'}
        </div>
        <div className="mt-0.5 font-data text-[11.5px] text-[#69707b] tabular">
          275,64 € IVA · {lang === 'en' ? '2.5 panels' : '2,5 piezas'}
        </div>
      </div>

      <div className="flex items-center justify-center gap-1 text-[10.5px] font-medium text-[#69707b]">
        <span className="px-2 py-0.5 rounded-md bg-[#f4f4f5]">GestFuturo</span>
        <span className="px-2 py-0.5 rounded-md bg-[#f4f4f5]">Excel</span>
        <span className="px-2 py-0.5 rounded-md bg-[#f4f4f5]">
          {lang === 'en' ? 'Accountant' : 'Gestoría'}
        </span>
      </div>

      <div
        className={`h-8 rounded-full px-3.5 inline-flex items-center justify-center gap-1.5 text-[12px] font-semibold transition-all duration-300 ${
          phase === 2
            ? 'bg-[#eefbf3] text-[#15803d] ring-1 ring-[#15803d]/25'
            : phase === 1
            ? 'bg-[#111315] text-white'
            : 'bg-[#f4f4f5] text-[#3e434b]'
        }`}
      >
        {phase === 2 ? (
          <>
            <Check className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'CSV ready to bill' : 'CSV listo para facturar'}</span>
          </>
        ) : (
          <>
            <Download className="w-3.5 h-3.5" />
            <span>
              {phase === 1
                ? lang === 'en'
                  ? 'Packing CSV…'
                  : 'Generando CSV…'
                : lang === 'en'
                ? 'Export for ERP'
                : 'Exportar para ERP'}
            </span>
          </>
        )}
      </div>
    </div>
  );
};

/* ==================== MAIN WORKFLOW SHOWCASE (3-STEP + ASYMMETRIC BENTO) ==================== */
export const WorkflowShowcase: React.FC<WorkflowShowcaseProps> = ({
  lang,
  onOpenProPlan,
}) => {
  const reducedMotion = useReducedMotion();
  const [activeStep, setActiveStep] = useState(0);
  const [paused, setPaused] = useState(false);

  const steps = useMemo(
    () => [
      {
        id: 'intake',
        titleEs: 'Entra el coche y se abre ficha en segundos',
        titleEn: 'Check in any car in seconds',
        descEs:
          'Sube la peritación en PDF de Audatex o GT Motive, o anota la matrícula, la ubicación en taller y el nº de llave.',
        descEn:
          'Drop an Audatex or GT Motive PDF appraisal, or log the plate, bay location, and key tag in one quick sheet.',
      },
      {
        id: 'quotes',
        titleEs: 'Compara proveedores y persigue cada retraso',
        titleEn: 'Compare net quotes and catch every delay',
        descEs:
          'Enfrenta precios reales con descuento e IVA 21 %, pasa el mejor presupuesto a Pedidos y reclama por WhatsApp si supera 5 días.',
        descEn:
          'Compare supplier rates with discounts and 21% VAT, convert the winner to an order in one click, and follow up via WhatsApp.',
      },
      {
        id: 'handoff',
        titleEs: 'Lleva la chapa a cabina y exporta a tu ERP',
        titleEn: 'Print A4 bay sheets and hand off to billing',
        descEs:
          'Marca piezas con difuminado (0,5), imprime la hoja A4 en una página, avisa al cliente y descarga el CSV listo para facturar.',
        descEn:
          'Mark panels with 0.5 blend weights, print single-page A4 work orders, message the client, and export a clean billing CSV.',
      },
    ],
    []
  );

  // Auto-advance the 3-step showcase like Cal.com (pauses while hovering)
  useEffect(() => {
    if (reducedMotion || paused) return;
    const id = window.setInterval(() => {
      setActiveStep((s) => (s + 1) % steps.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, [paused, reducedMotion, steps.length]);

  return (
    <div id="products" className="scroll-mt-20 bg-white">
      {/* PART 1: CAL.COM-STYLE 3-STEP ANIMATED PROCESS SWITCHER */}
      <section className="border-t border-[#eff1f4] py-16 sm:py-24">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-[740px] space-y-3">
            <span className="inline-flex items-center h-7 px-3 rounded-lg border border-[#e4e6ea] bg-white text-[12px] font-semibold text-[#3e434b]">
              {lang === 'en' ? 'How Bielify works' : 'Cómo funciona Bielify'}
            </span>
            <h2 className="text-[30px] sm:text-[42px] font-bold tracking-[-0.03em] text-[#111315] leading-[1.09] balance">
              {lang === 'en'
                ? 'Coordinating a car used to take ten calls and sticky notes. Now it is three steps.'
                : 'Coordinar un coche llevaba diez llamadas y papeles sueltos. Ahora son tres pasos.'}
            </h2>
          </div>

          <div
            className="mt-10 sm:mt-12 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            {/* Left Column: 3 Interactive Rounded-3xl Step Cards */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                {steps.map((s, idx) => {
                  const isActive = idx === activeStep;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveStep(idx)}
                      className={`relative w-full text-left rounded-3xl px-6 py-5 overflow-hidden transition-all duration-300 cursor-pointer ${
                        isActive
                          ? 'bg-white ring-1 ring-black/[0.09] shadow-[0_6px_22px_rgba(13,15,18,0.05)]'
                          : 'bg-[#f4f4f5] hover:bg-[#eceef1]'
                      }`}
                    >
                      {/* Cal.com top subtle progress bar on active step */}
                      {isActive && (
                        <div className="absolute top-0 left-6 right-6 h-[2.5px] bg-[#eceef2] rounded-full overflow-hidden">
                          <div
                            key={`${activeStep}-${paused ? 'p' : 'r'}`}
                            className="h-full bg-[#111315] rounded-full"
                            style={{
                              width: paused || reducedMotion ? '45%' : '100%',
                              animation:
                                paused || reducedMotion
                                  ? 'none'
                                  : 'bielifyStepProgress 5.5s linear forwards',
                            }}
                          />
                        </div>
                      )}

                      <div
                        className={`text-[17px] font-semibold tracking-[-0.015em] transition-colors ${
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
                  {lang === 'en' ? 'Zero ERP migration.' : 'Sin migrar tu facturación.'}
                </strong>{' '}
                {lang === 'en'
                  ? 'Keep your current VeriFactu / accounting tool for invoices and run daily workshop movement in Bielify.'
                  : 'Conserva GestFuturo, Gemicar o tu gestoría para facturar y controla la operativa diaria desde cualquier navegador.'}
              </div>
            </div>

            {/* Right Column: Dynamic Rounded-3xl Visual Stage */}
            <div className="lg:col-span-7 rounded-3xl bg-[#f4f4f5] ring-1 ring-black/[0.06] p-5 sm:p-8 flex flex-col justify-between min-h-[380px] sm:min-h-[430px] relative overflow-hidden">
              {/* Subtle top stage tag */}
              <div className="flex items-center justify-between gap-2 text-[11.5px] font-semibold text-[#69707b]">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white ring-1 ring-black/[0.06] text-[#111315]">
                  <span className="font-data text-[#1d4ed8]">0{activeStep + 1}</span>
                  <span>
                    {activeStep === 0
                      ? lang === 'en'
                        ? 'Reception & PDF Intake'
                        : 'Recepción y peritación PDF'
                      : activeStep === 1
                      ? lang === 'en'
                        ? 'Parts & Supplier Control'
                        : 'Compras y retrasos'
                      : lang === 'en'
                      ? 'Bodywork & ERP Handoff'
                      : 'Cabina A4 y cierre ERP'}
                  </span>
                </span>
                <span className="font-data text-[11px] uppercase tracking-[0.06em] text-[#98a0ab]">
                  {lang === 'en' ? 'Live workflow' : 'Flujo real'}
                </span>
              </div>

              {/* Floating Animated Micro-UI Card */}
              <div
                key={activeStep}
                className="my-auto py-5 animate-fade-in w-full max-w-[540px] mx-auto"
              >
                {activeStep === 0 && (
                  <div className="rounded-2xl bg-white ring-1 ring-black/[0.08] shadow-[0_14px_34px_rgba(13,15,18,0.08)] p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-9 h-9 rounded-xl bg-[#eff4ff] text-[#1d4ed8] grid place-items-center shrink-0">
                          <FileUp className="w-4 h-4" />
                        </span>
                        <div>
                          <div className="text-[13.5px] font-semibold text-[#111315]">
                            Valoracion_Audatex_1945MNP.pdf
                          </div>
                          <div className="text-[11.5px] text-[#69707b]">
                            AXA Seguros · {lang === 'en' ? 'Claim' : 'Sin.'} AXA-2026-904518
                          </div>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#eefbf3] text-[#15803d] text-[11px] font-semibold shrink-0">
                        {lang === 'en' ? '6 parts extracted' : '6 piezas leídas'}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-[#f7f8fa] ring-1 ring-black/[0.05] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Matricula valor="1945 MNP" tamano="sm" />
                        <span className="text-[13px] font-semibold text-[#111315]">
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
                            <span className="font-medium text-[#111315]">{row.p}</span>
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
                  <div className="rounded-2xl bg-white ring-1 ring-black/[0.08] shadow-[0_14px_34px_rgba(13,15,18,0.08)] p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Matricula valor="7390 JTR" tamano="sm" />
                        <span className="text-[13.5px] font-semibold text-[#111315]">
                          VW Golf 8 2.0 TDI
                        </span>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#eff4ff] text-[#1e40af] text-[11px] font-semibold">
                        {lang === 'en' ? '2 quotes compared' : '2 precios comparados'}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="p-3 rounded-xl bg-white ring-1 ring-[#1d4ed8] shadow-[0_3px_12px_rgba(29,78,216,0.08)] flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[13px] font-semibold text-[#111315]">
                            Grupo AD Centro
                          </div>
                          <div className="text-[11.5px] text-[#69707b]">
                            Kit embrague + bimasa · -28%
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-[#eefbf3] text-[#15803d] text-[11px] font-semibold">
                          ✓ {lang === 'en' ? 'Best price' : 'Mejor precio'}
                        </span>
                        <div className="text-right font-data tabular">
                          <div className="text-[13.5px] font-semibold text-[#111315]">
                            557,57 €
                          </div>
                          <div className="text-[10.5px] text-[#69707b]">460,80 € base</div>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[#f7f8fa] flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[13px] font-medium text-[#3e434b]">
                            AutoParts Iberia
                          </div>
                          <div className="text-[11.5px] text-[#98a0ab]">
                            Kit embrague + bimasa · -22%
                          </div>
                        </div>
                        <span className="font-data text-[11px] text-[#69707b]">+22,87 €</span>
                        <div className="text-right font-data tabular">
                          <div className="text-[13px] font-medium text-[#3e434b]">
                            580,44 €
                          </div>
                          <div className="text-[10.5px] text-[#98a0ab]">479,70 € base</div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-1 flex items-center justify-between text-[12px] text-[#69707b]">
                      <span>
                        {lang === 'en'
                          ? 'Auto-alerts if delivery exceeds 5 days'
                          : 'Aviso automático si tarda más de 5 días'}
                      </span>
                      <span className="font-semibold text-[#111315]">
                        {lang === 'en' ? 'WhatsApp follow-up →' : 'Reclamar por WhatsApp →'}
                      </span>
                    </div>
                  </div>
                )}

                {activeStep === 2 && (
                  <div className="rounded-2xl bg-white ring-1 ring-black/[0.08] shadow-[0_14px_34px_rgba(13,15,18,0.08)] p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Matricula valor="6612 HVB" tamano="sm" />
                        <span className="text-[13.5px] font-semibold text-[#111315]">
                          Cupra Formentor VZ
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#eefbf3] text-[#15803d] text-[11px] font-semibold">
                        <Wrench className="w-3 h-3" />
                        {lang === 'en' ? '2.5 panels · Ready' : '2,5 piezas · Listo'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 text-[12px]">
                      <div className="p-3 rounded-xl bg-[#f7f8fa] space-y-1">
                        <div className="text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#69707b]">
                          {lang === 'en' ? 'Printable A4 sheet' : 'Hoja A4 taller'}
                        </div>
                        <div className="font-semibold text-[#111315]">
                          {lang === 'en' ? 'Bay: Paint booth · #04' : 'Cabina pintura · #04'}
                        </div>
                        <div className="text-[#69707b]">
                          {lang === 'en' ? 'Includes 0.5 blend calc' : 'Difuminado 0,5 pieza incl.'}
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[#f7f8fa] space-y-1">
                        <div className="text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[#69707b]">
                          {lang === 'en' ? 'ERP billing export' : 'Salida para facturar'}
                        </div>
                        <div className="font-data font-semibold text-[#111315]">
                          bielify-6612HVB-erp.csv
                        </div>
                        <div className="text-[#15803d] font-medium">
                          {lang === 'en' ? '✓ Parts + VAT + Bodywork' : '✓ Piezas + IVA + Chapa'}
                        </div>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl bg-[#eefbf3]/70 ring-1 ring-[#15803d]/20 flex items-center justify-between gap-2 text-[12px]">
                      <span className="text-[#15803d] font-medium truncate">
                        {lang === 'en'
                          ? 'WhatsApp ready: “Your Cupra Formentor is ready for pickup.”'
                          : 'WhatsApp listo: “Tu Cupra Formentor ya está listo para recoger.”'}
                      </span>
                      <MessageSquare className="w-4 h-4 text-[#15803d] shrink-0" />
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Step Dots */}
              <div className="flex items-center justify-center gap-1.5">
                {steps.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    aria-label={`${lang === 'en' ? 'Step' : 'Paso'} ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === activeStep ? 'w-6 bg-[#111315]' : 'w-1.5 bg-black/15 hover:bg-black/30'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PART 2: CAL.COM-STYLE ASYMMETRIC ANIMATED BENTO GRID ([2+1], [1+2], [2+1]) */}
      <section className="border-t border-[#eff1f4] py-16 sm:py-24">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-[660px] space-y-3">
              <span className="inline-flex items-center h-7 px-3 rounded-lg border border-[#e4e6ea] bg-white text-[12px] font-semibold text-[#3e434b]">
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
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#e4e6ea] bg-white hover:bg-[#f7f8fa] text-[13.5px] font-semibold text-[#111315] transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer"
            >
              <span>{lang === 'en' ? 'See Taller Pro' : 'Ver Taller Pro'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 3-Column Bento Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Row 1, Left (col-span-2): Supplier Quote Comparison */}
            <article className="lg:col-span-2 rounded-3xl bg-white ring-1 ring-black/[0.08] p-2 flex flex-col">
              <div className="rounded-2xl bg-[#f4f4f5] p-5 sm:p-6 min-h-[250px] flex items-center justify-center overflow-hidden">
                <AnimatedQuotesVisual lang={lang} />
              </div>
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
            <article className="lg:col-span-1 rounded-3xl bg-white ring-1 ring-black/[0.08] p-2 flex flex-col">
              <div className="rounded-2xl bg-[#f4f4f5] p-5 sm:p-6 min-h-[250px] flex items-center justify-center overflow-hidden">
                <AnimatedBayVisual lang={lang} />
              </div>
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
            <article className="lg:col-span-1 rounded-3xl bg-white ring-1 ring-black/[0.08] p-2 flex flex-col">
              <div className="rounded-2xl bg-[#f4f4f5] p-5 sm:p-6 min-h-[250px] flex items-center justify-center overflow-hidden">
                <AnimatedTeamVisual lang={lang} />
              </div>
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
            <article className="lg:col-span-2 rounded-3xl bg-white ring-1 ring-black/[0.08] p-2 flex flex-col">
              <div className="rounded-2xl bg-[#f4f4f5] p-5 sm:p-6 min-h-[250px] flex items-center justify-center overflow-hidden">
                <AnimatedWorkflowNodesVisual lang={lang} />
              </div>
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
            <article className="lg:col-span-2 rounded-3xl bg-white ring-1 ring-black/[0.08] p-2 flex flex-col">
              <div className="rounded-2xl bg-[#f4f4f5] p-5 sm:p-6 min-h-[250px] flex items-center justify-center overflow-hidden">
                <AnimatedBodyworkVisual lang={lang} />
              </div>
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

            {/* Row 3, Right (col-span-1): ERP Billing Handoff */}
            <article className="lg:col-span-1 rounded-3xl bg-white ring-1 ring-black/[0.08] p-2 flex flex-col">
              <div className="rounded-2xl bg-[#f4f4f5] p-5 sm:p-6 min-h-[250px] flex items-center justify-center overflow-hidden">
                <AnimatedErpExportVisual lang={lang} />
              </div>
              <div className="px-4 pt-5 pb-4 space-y-1">
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#111315]">
                  {lang === 'en' ? '1-click ERP billing export' : 'Exportación para tu ERP'}
                </h3>
                <p className="text-[14px] text-[#69707b] leading-relaxed">
                  {lang === 'en'
                    ? 'Export parts, net costs, VAT, and bodywork per license plate straight into GestFuturo, Excel, or your accountant.'
                    : 'Descarga por matrícula el resumen de recambios, IVA y carrocería listo para pasar a GestFuturo, Excel o tu gestoría.'}
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>
  );
};
