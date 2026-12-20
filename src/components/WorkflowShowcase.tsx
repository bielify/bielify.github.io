import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FileText,
  FileUp,
  MessageSquare,
  Search,
  ShoppingCart,
  Wrench,
} from 'lucide-react';
import { Lang } from '../types/bielify';
import { Matricula } from './Matricula';
import {
  RampDotLoader,
  RampOrbitalBackdrop,
  RampShowcaseCard,
  useContainerScrollMotion,
  usePrefersReducedMotion,
} from './RampMotion';

interface WorkflowShowcaseProps {
  lang: Lang;
  onOpenProPlan: () => void;
  onEnterApp?: () => void;
}

function useCycleStep(count: number, intervalMs: number, paused = false): number {
  const reduced = usePrefersReducedMotion();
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

/* ==================== BENTO CARD 1: SUPPLIER QUOTE COMPARISON (RAMP MACOS FRAME) ==================== */
const AnimatedQuotesVisual: React.FC<{ lang: Lang }> = ({ lang }) => {
  // 0: comparing (dot loaders), 1: best price resolved, 2: Pedir -> Pedido!
  const phase = useCycleStep(3, 2300);

  return (
    <div className="ramp-window rounded-t-[14px] border-b-0 overflow-hidden">
      {/* Subtle macOS window chrome like Ramp's Procure to pay */}
      <div className="px-4 py-2.5 border-b border-[var(--line-soft)] flex items-center justify-between gap-2 bg-[var(--surface)]">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="w-2 h-2 rounded-full bg-[var(--line)]" />
          <span className="w-2 h-2 rounded-full bg-[var(--line)]" />
          <span className="w-2 h-2 rounded-full bg-[var(--line)]" />
        </div>
        <span className="text-[11px] font-medium text-[var(--muted)]">
          Bielify · {lang === 'en' ? 'Inspections' : 'Inspecciones'}
        </span>
        <span className="w-8" aria-hidden="true" />
      </div>

      <div className="p-4 sm:p-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--line-soft)]">
          <div className="min-w-0">
            <div className="text-[13.5px] font-semibold text-[var(--ink)] truncate">
              {lang === 'en' ? 'Front right Full LED headlight' : 'Faro delantero derecho Full LED'}
            </div>
            <div className="text-[11px] font-data text-[var(--muted)]">
              6612 HVB · Ref. 5FF941008B
            </div>
          </div>
          <span className="status-led-pill !text-[11.5px] shrink-0">
            {phase === 0 ? (
              <RampDotLoader className="text-[var(--accent)]" />
            ) : (
              <span
                className={`status-led-dot ${
                  phase === 2 ? 'bg-[var(--sig-ok)]' : 'bg-[var(--sig-act)]'
                }`}
              />
            )}
            <span>
              {phase === 2
                ? lang === 'en'
                  ? 'Ordered'
                  : 'En Pedidos'
                : phase === 1
                ? lang === 'en'
                  ? 'Best quote picked'
                  : 'Mejor oferta elegida'
                : lang === 'en'
                ? 'Comparing 3 quotes'
                : 'Comparando 3 tarifas'}
            </span>
          </span>
        </div>

        {/* Quote Row 1 (Best price) */}
        <div
          className={`px-3 py-2.5 rounded-[10px] flex items-center justify-between gap-2 transition-all duration-400 ${
            phase >= 1
              ? 'bg-[var(--pastel-sage)] border border-[var(--sig-ok)]/25'
              : 'bg-[var(--surface)] border border-[var(--line-soft)]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-3.5 h-3.5 rounded-full border-2 grid place-items-center shrink-0 transition-all duration-300 ${
                phase >= 1
                  ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                  : 'border-[var(--field-border)] bg-[var(--surface)]'
              }`}
            >
              {phase >= 1 && <span className="w-1 h-1 rounded-full bg-current" />}
            </span>
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[var(--ink)] truncate">
                Recambios Levante
              </div>
              <div className="text-[10.5px] font-data text-[var(--muted)]">
                -15% {lang === 'en' ? 'disc.' : 'dto.'}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 shrink-0">
            {phase >= 1 ? (
              <span className="status-led-pill !text-[11px] font-semibold text-[var(--st-ok)]">
                <span className="status-led-dot bg-[var(--sig-ok)]" />
                <span>{lang === 'en' ? 'Best offer' : 'Mejor oferta'}</span>
              </span>
            ) : (
              <RampDotLoader className="text-[var(--muted)]" />
            )}

            <div className="text-right shrink-0 min-w-[78px]">
              <div className="font-data text-[13px] font-bold text-[var(--ink)] tabular">
                431,97 €
              </div>
              <div className="font-data text-[10.5px] text-[var(--muted)] tabular">
                357,00 € {lang === 'en' ? 'net' : 'sin IVA'}
              </div>
            </div>
          </div>
        </div>

        {/* Quote Row 2 */}
        <div className="px-3 py-2 rounded-[10px] border border-[var(--line-soft)] flex items-center justify-between gap-2 opacity-85">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-[var(--field-border)] bg-[var(--surface)] shrink-0" />
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-[var(--ink-secondary)] truncate">
                AutoParts Iberia
              </div>
              <div className="text-[10.5px] font-data text-[var(--faint)]">
                -10% {lang === 'en' ? 'disc.' : 'dto.'}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2.5 shrink-0">
            <span className="font-data text-[11px] text-[var(--muted)] whitespace-nowrap">
              +33,88 €
            </span>
            <div className="text-right shrink-0 min-w-[78px]">
              <div className="font-data text-[12px] font-medium text-[var(--ink-secondary)] tabular">
                465,85 €
              </div>
              <div className="font-data text-[10.5px] text-[var(--faint)] tabular">
                385,00 € {lang === 'en' ? 'net' : 'sin IVA'}
              </div>
            </div>
          </div>
        </div>

        {/* Action row inside card */}
        <div className="pt-1.5 flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-data text-[var(--st-ok)] font-semibold tabular">
            {lang === 'en'
              ? 'Saves €66.36 — pays for 3+ months'
              : 'Ahorra 66,36 € — paga más de 3 meses'}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 h-7 px-3.5 rounded-full text-[11.5px] font-semibold transition-all duration-300 ${
              phase === 2
                ? 'bg-[var(--pastel-sage)] text-[var(--st-ok)]'
                : phase === 1
                ? 'btn-brand scale-95'
                : 'btn-brand'
            }`}
          >
            {phase === 2 ? (
              <>
                <Check className="w-3 h-3 text-[var(--sig-ok)]" />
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

/* ==================== BENTO CARD 2: WHATSAPP SUPPLIER ORDERS ==================== */
const AnimatedWhatsAppOrderVisual: React.FC<{ lang: Lang }> = ({ lang }) => {
  const phase = useCycleStep(2, 2400);

  return (
    <div className="ramp-window rounded-t-[14px] border-b-0 overflow-hidden">
      <div className="px-4 py-2.5 border-b border-[var(--line-soft)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="w-2 h-2 rounded-full bg-[var(--line)]" />
          <span className="w-2 h-2 rounded-full bg-[var(--line)]" />
          <span className="w-2 h-2 rounded-full bg-[var(--line)]" />
        </div>
        <span className="text-[11px] font-medium text-[var(--muted)]">
          Bielify · {lang === 'en' ? 'Orders' : 'Pedidos'}
        </span>
        <span className="w-8" aria-hidden="true" />
      </div>

      <div className="p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--line-soft)]">
          <div className="min-w-0">
            <div className="text-[13.5px] font-semibold text-[var(--ink)] truncate">
              Recambios Levante
            </div>
            <div className="text-[11px] font-data text-[var(--muted)]">
              {lang === 'en' ? '2 parts · 2 cars grouped automatically' : '2 piezas · 2 coches agrupados'}
            </div>
          </div>
          <span className="status-led-pill !text-[11.5px] text-[var(--st-ok)] font-semibold shrink-0">
            <span className="status-led-dot bg-[var(--sig-ok)]" />
            <span>WhatsApp</span>
          </span>
        </div>

        <div className="space-y-2 text-[12px]">
          <div className="px-3 py-2.5 rounded-[10px] bg-[var(--pastel-stone)]/75 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Matricula valor="6612 HVB" tamano="sm" />
              <span className="font-medium text-[var(--ink)] truncate">
                {lang === 'en' ? 'Front bumper' : 'Paragolpes delantero'}
              </span>
            </div>
            <span className="font-data text-[11px] text-[var(--muted)] shrink-0">
              5FF807217GRU
            </span>
          </div>

          <div className="px-3 py-2.5 rounded-[10px] bg-[var(--pastel-stone)]/75 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Matricula valor="1945 MNP" tamano="sm" />
              <span className="font-medium text-[var(--ink)] truncate">
                {lang === 'en' ? 'Full LED headlight' : 'Faro Full LED'}
              </span>
            </div>
            <span className="font-data text-[11px] text-[var(--muted)] shrink-0">
              92102N7110
            </span>
          </div>
        </div>

        <div className="pt-1 flex items-center justify-between gap-2">
          <span className="text-[11.5px] text-[var(--muted)]">
            {phase === 1
              ? lang === 'en'
                ? 'Ready in supplier chat'
                : 'Listo en el chat del proveedor'
              : lang === 'en'
              ? 'Plate + OEM ref formatted'
              : 'Matrícula y ref. OEM listas'}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 h-7 px-3.5 rounded-full text-[11.5px] font-semibold transition-all duration-300 ${
              phase === 1
                ? 'bg-[var(--pastel-sage)] text-[var(--st-ok)]'
                : 'btn-brand'
            }`}
          >
            {phase === 1 ? (
              <>
                <Check className="w-3 h-3 text-[var(--sig-ok)]" />
                <span>{lang === 'en' ? 'Sent' : 'Enviado'}</span>
              </>
            ) : (
              <>
                <MessageSquare className="w-3 h-3" />
                <span>{lang === 'en' ? 'Send via WhatsApp' : 'Enviar por WhatsApp'}</span>
              </>
            )}
          </span>
        </div>
      </div>
    </div>
  );
};

/* ==================== BENTO CARD 3: TECHNICIAN WORKLOAD ==================== */
const AnimatedTeamVisual: React.FC<{ lang: Lang }> = ({ lang }) => {
  const activeIdx = useCycleStep(3, 2100);
  const techs = [
    {
      initials: 'MA',
      name: 'Miguel Ángel',
      panelsEs: '42,5 pzas',
      panelsEn: '42.5 parts',
      roleEs: 'Pintor · Preparador',
      roleEn: 'Paint · Prep',
      pct: '88%',
    },
    {
      initials: 'CR',
      name: 'Carlos Ruiz',
      panelsEs: '36,0 pzas',
      panelsEn: '36.0 parts',
      roleEs: 'Chapista',
      roleEn: 'Body repair',
      pct: '74%',
    },
    {
      initials: 'RM',
      name: 'Raúl Martín',
      panelsEs: '27,0 pzas',
      panelsEn: '27.0 parts',
      roleEs: 'Mecánica',
      roleEn: 'Mechanical',
      pct: '56%',
    },
  ];

  return (
    <div className="ramp-window rounded-t-[14px] border-b-0 overflow-hidden">
      <div className="px-4 py-2.5 border-b border-[var(--line-soft)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="w-2 h-2 rounded-full bg-[var(--line)]" />
          <span className="w-2 h-2 rounded-full bg-[var(--line)]" />
          <span className="w-2 h-2 rounded-full bg-[var(--line)]" />
        </div>
        <span className="text-[11px] font-medium text-[var(--muted)]">
          Bielify · {lang === 'en' ? 'Analytics' : 'Análisis'}
        </span>
        <span className="w-8" aria-hidden="true" />
      </div>

      <div className="p-4 sm:p-5 space-y-2.5">
        {techs.map((tech, idx) => {
          const active = idx === activeIdx;
          return (
            <div
              key={tech.name}
              className={`px-3.5 py-2.5 rounded-[10px] transition-all duration-400 space-y-1.5 ${
                active
                  ? 'bg-[var(--pastel-sand)] border border-[var(--line)]'
                  : 'border border-transparent'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-7 h-7 rounded-full grid place-items-center text-[11px] font-bold shrink-0 transition-colors ${
                      active
                        ? 'btn-brand'
                        : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {tech.initials}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-semibold text-[var(--ink)] truncate">
                      {tech.name}
                    </div>
                    <div className="text-[11px] text-[var(--muted)] truncate">
                      {lang === 'en' ? tech.roleEn : tech.roleEs}
                    </div>
                  </div>
                </div>

                <span className="font-data text-[13px] font-bold text-[var(--ink)] tabular shrink-0">
                  {lang === 'en' ? tech.panelsEn : tech.panelsEs}
                </span>
              </div>

              <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--brand)] transition-all duration-500"
                  style={{ width: tech.pct }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ==================== BENTO CARD 4: 5-SECOND INSTANT SEARCH ==================== */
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
        dot: 'bg-[var(--sig-act)]',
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
        dot: 'bg-[var(--sig-warn)]',
      },
      {
        q: 'A. Ruiz',
        plate: '6612 HVB',
        titleEs: 'Cupra Formentor VZ',
        titleEn: 'Cupra Formentor VZ',
        metaEs: 'Mutua Madrileña · 3 piezas',
        metaEn: 'Mutua Madrileña · 3 parts',
        badgeEs: 'Listo para montar',
        badgeEn: 'Ready to fit',
        dot: 'bg-[var(--sig-ok)]',
      },
    ],
    [lang]
  );

  const idx = useCycleStep(queries.length, 2300);
  const current = queries[idx];

  return (
    <div className="ramp-window rounded-t-[14px] border-b-0 overflow-hidden">
      <div className="px-4 py-2.5 border-b border-[var(--line-soft)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5" aria-hidden="true">
          <span className="w-2 h-2 rounded-full bg-[var(--line)]" />
          <span className="w-2 h-2 rounded-full bg-[var(--line)]" />
          <span className="w-2 h-2 rounded-full bg-[var(--line)]" />
        </div>
        <span className="text-[11px] font-medium text-[var(--muted)]">
          Bielify · {lang === 'en' ? 'Global search' : 'Búsqueda rápida'}
        </span>
        <span className="w-8" aria-hidden="true" />
      </div>

      <div className="p-4 sm:p-5 space-y-3">
        {/* TopBar pill search bar */}
        <div className="h-10 px-3.5 rounded-full bg-[var(--pastel-sky)] flex items-center gap-2.5">
          <Search className="w-3.5 h-3.5 text-[var(--st-act)] shrink-0" />
          <span className="text-[13px] font-semibold text-[var(--ink)] truncate">
            {current.q}
          </span>
          <span className="ml-auto font-data text-[11px] font-semibold text-[var(--st-ok)] shrink-0">
            {lang === 'en' ? '< 5 sec' : '< 5 seg'}
          </span>
        </div>

        {/* Instant Matched Card */}
        <div
          key={idx}
          className="rounded-[10px] border border-[var(--line-soft)] p-3.5 space-y-2.5 animate-fade-in"
        >
          <div className="flex items-center justify-between gap-2">
            <Matricula valor={current.plate} tamano="sm" />
            <span className="status-led-pill !text-[11.5px]">
              <span className={`status-led-dot ${current.dot}`} />
              <span>{lang === 'en' ? current.badgeEn : current.badgeEs}</span>
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <div className="text-[13.5px] font-semibold text-[var(--ink)] truncate">
              {lang === 'en' ? current.titleEn : current.titleEs}
            </div>
            <div className="text-[11.5px] font-data text-[var(--muted)] shrink-0">
              {lang === 'en' ? current.metaEn : current.metaEs}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== MAIN WORKFLOW SHOWCASE (3-STEP + RAMP 2×2 PASTEL BENTO) ==================== */
export const WorkflowShowcase: React.FC<WorkflowShowcaseProps> = ({
  lang,
  onOpenProPlan,
  onEnterApp,
}) => {
  const [activeStep, setActiveStep] = useState(0);
  const microPhase = useCycleStep(2, 2200);
  const { ref: switcherRef, outerStyle: switcherStyle, innerParallaxStyle: switcherParallax } =
    useContainerScrollMotion(50);

  const steps = useMemo(
    () => [
      {
        id: 'intake',
        bg: 'bg-[var(--pastel-stone)]',
        titleEs: 'Anota un coche completo en menos de 1 minuto',
        titleEn: 'Log a full vehicle in under 1 minute',
        descEs:
          'Sube la peritación en PDF de Audatex o GT Motive, o anota matrícula, cliente y piezas en una sola ficha — sin folios sueltos.',
        descEn:
          'Drop an Audatex or GT Motive PDF appraisal, or enter plate, client, and parts in one quick sheet — zero loose papers.',
      },
      {
        id: 'quotes',
        bg: 'bg-[var(--pastel-sky)]',
        titleEs: 'Compara proveedores y controla cada pedido',
        titleEn: 'Compare net quotes and track every order',
        descEs:
          'Enfrenta precios reales con descuento e IVA 21 %, pulsa «Pedir» en un clic y recibe alertas automáticas si una pieza supera 5 días.',
        descEn:
          'Compare supplier rates with discounts and 21% VAT, click Order in one tap, and catch overdue deliveries over 5 days automatically.',
      },
      {
        id: 'handoff',
        bg: 'bg-[var(--pastel-sage)]',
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

  const openDemo = onEnterApp || onOpenProPlan;

  return (
    <div id="products" className="scroll-mt-20 bg-[var(--surface)]">
      {/* PART 1: 3-STEP INTERACTIVE PROCESS SWITCHER */}
      <section className="border-t border-[var(--line)] py-20 sm:py-28">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-[780px]">
            <h2 className="font-heading text-[32px] sm:text-[42px] font-bold tracking-[-0.025em] leading-[1.06] balance">
              <span className="text-[var(--ink)]">
                {lang === 'en'
                  ? 'From car intake to finished work.'
                  : 'De la recepción al trabajo terminado.'}
              </span>{' '}
              <span className="text-[var(--muted)] font-semibold">
                {lang === 'en'
                  ? '5× faster in three steps.'
                  : '5× más rápido en tres pasos.'}
              </span>
            </h2>
          </div>

          <div className="mt-10 sm:mt-12 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
            {/* Left Column: 3 Interactive Step Cards */}
            <div className="lg:col-span-5 flex flex-col justify-between gap-6">
              <div className="space-y-2.5">
                {steps.map((s, idx) => {
                  const isActive = idx === activeStep;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setActiveStep(idx)}
                      className={`relative w-full text-left rounded-[16px] px-6 py-5 overflow-hidden transition-all duration-300 cursor-pointer ${
                        isActive
                          ? `${s.bg} border border-[var(--pastel-border)]`
                          : 'bg-[var(--surface)] border border-transparent hover:bg-[var(--pastel-stone)]/60'
                      }`}
                    >
                      <div className="flex items-baseline gap-2.5">
                        <span className="font-data text-[12px] font-semibold text-[var(--faint)]">
                          0{idx + 1}
                        </span>
                        <div
                          className={`font-heading text-[17px] font-semibold tracking-[-0.015em] transition-colors ${
                            isActive ? 'text-[var(--ink)]' : 'text-[var(--muted)]'
                          }`}
                        >
                          {lang === 'en' ? s.titleEn : s.titleEs}
                        </div>
                      </div>

                      {isActive && (
                        <p className="mt-2 pl-6 text-[14px] text-[var(--ink-secondary)] leading-relaxed animate-fade-in">
                          {lang === 'en' ? s.descEn : s.descEs}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="px-2 text-[13.5px] text-[var(--muted)] leading-relaxed">
                <strong className="font-semibold text-[var(--ink)]">
                  {lang === 'en' ? 'Zero paper hunting.' : 'Cero papeles perdidos.'}
                </strong>{' '}
                {lang === 'en'
                  ? 'Every vehicle, part, price, and supplier stays grouped by license plate — ready in 5 seconds whenever the phone rings.'
                  : 'Cada coche, pieza, precio y proveedor queda agrupado por matrícula — listo en 5 segundos cada vez que suena el teléfono.'}
              </div>
            </div>

            {/* Right Column: Ramp Pastel Morphing Stage with Scroll Parallax */}
            <div ref={switcherRef} style={switcherStyle} className="lg:col-span-7">
              <div
                className={`ramp-card h-full p-5 sm:p-8 flex flex-col justify-between min-h-[390px] sm:min-h-[440px] transition-colors duration-500 ${steps[activeStep].bg}`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 ramp-dot-grid opacity-55 [mask-image:linear-gradient(to_bottom,#000_0%,rgba(0,0,0,0.4)_65%,transparent_100%)]"
                />
                <RampOrbitalBackdrop className="text-[var(--ink)] opacity-[0.14]" />

                {/* Top stage bar */}
                <div className="relative z-10 flex items-center justify-between gap-2 text-[12px] font-semibold text-[var(--ink-secondary)]">
                  <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--surface)] text-[var(--ink)]">
                    <span className="font-data text-[var(--st-act)]">0{activeStep + 1}</span>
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

                  <button
                    type="button"
                    onClick={openDemo}
                    aria-label={lang === 'en' ? 'Open demo' : 'Abrir demo'}
                    className="w-8 h-8 rounded-[8px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_1px_3px_rgba(21,24,36,0.06)] grid place-items-center text-[var(--ink)] shrink-0 transition-transform duration-200 hover:-translate-y-0.5 hover:translate-x-0.5 cursor-pointer"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Live Animated Preview Card per Step */}
                <div style={switcherParallax} className="relative z-10 my-5">
                  <div key={activeStep} className="animate-fade-in">
                    {activeStep === 0 && (
                      <div className="ramp-window rounded-[14px] p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--line-soft)]">
                          <div className="flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-[8px] bg-[var(--pastel-sky)] text-[var(--st-act)] grid place-items-center">
                              <FileUp className="w-4 h-4" />
                            </span>
                            <div>
                              <div className="text-[13.5px] font-semibold text-[var(--ink)]">
                                Audatex_6612HVB.pdf
                              </div>
                              <div className="text-[11.5px] text-[var(--muted)]">
                                {microPhase === 0
                                  ? lang === 'en'
                                    ? 'Extracting plate, OEM refs & zones…'
                                    : 'Extrayendo matrícula, ref. OEM y zonas…'
                                  : lang === 'en'
                                  ? '3 parts + 3 panels ready in 1 click'
                                  : '3 piezas + 3 zonas listas en 1 clic'}
                              </div>
                            </div>
                          </div>
                          <span className="status-led-pill !text-[12px]">
                            {microPhase === 0 ? (
                              <RampDotLoader className="text-[var(--accent)]" />
                            ) : (
                              <span className="status-led-dot bg-[var(--sig-ok)]" />
                            )}
                            <span>
                              {microPhase === 0
                                ? lang === 'en'
                                  ? 'Reading PDF'
                                  : 'Leyendo PDF'
                                : lang === 'en'
                                ? 'Imported'
                                : 'Importado'}
                            </span>
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                          <Matricula valor="6612 HVB" tamano="sm" />
                          <span className="text-[13.5px] font-semibold text-[var(--ink)]">
                            Cupra Formentor VZ
                          </span>
                          <span className="text-[12px] text-[var(--muted)]">
                            · Alejandro Ruiz · Mutua Madrileña
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[12px]">
                          {[
                            { name: lang === 'en' ? 'Front bumper' : 'Paragolpes del.', ref: '5FF807217GRU' },
                            { name: lang === 'en' ? 'Full LED headlight' : 'Faro Full LED', ref: '5FF941008B' },
                            { name: lang === 'en' ? 'FL fender' : 'Aleta del. izq.', ref: '5FF821105' },
                          ].map((pt) => (
                            <div
                              key={pt.ref}
                              className="px-3 py-2 rounded-[8px] bg-[var(--pastel-stone)]/75"
                            >
                              <div className="font-semibold text-[var(--ink)] truncate">{pt.name}</div>
                              <div className="font-data text-[10.5px] text-[var(--muted)] mt-0.5">
                                {pt.ref}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeStep === 1 && (
                      <div className="ramp-window rounded-[14px] p-5 space-y-3.5">
                        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--line-soft)]">
                          <div>
                            <div className="text-[14px] font-semibold text-[var(--ink)]">
                              {lang === 'en' ? 'Front bumper · 6612 HVB' : 'Paragolpes delantero · 6612 HVB'}
                            </div>
                            <div className="text-[11.5px] font-data text-[var(--muted)]">
                              OEM 5FF807217GRU · 3 {lang === 'en' ? 'quotes' : 'tarifas'}
                            </div>
                          </div>
                          <span className="font-data text-[12.5px] font-bold text-[var(--st-ok)]">
                            {lang === 'en' ? 'Save €47' : 'Ahorras 47 €'}
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <div className="px-3.5 py-2.5 rounded-[10px] bg-[var(--pastel-sage)] border border-[var(--sig-ok)]/25 flex items-center justify-between gap-2">
                            <span className="text-[13px] font-semibold text-[var(--ink)]">
                              Recambios Levante{' '}
                              <span className="font-data text-[11px] text-[var(--muted)] font-normal">
                                (-20%)
                              </span>
                            </span>
                            <div className="flex items-center gap-3">
                              <span className="status-led-pill !text-[11.5px] font-semibold text-[var(--st-ok)]">
                                <span className="status-led-dot bg-[var(--sig-ok)]" />
                                <span>{lang === 'en' ? 'Best offer' : 'Mejor oferta'}</span>
                              </span>
                              <span className="font-data text-[14px] font-bold text-[var(--ink)] tabular">
                                333,96 €
                              </span>
                            </div>
                          </div>
                          <div className="px-3.5 py-2 rounded-[10px] border border-[var(--line-soft)] flex items-center justify-between gap-2 opacity-80">
                            <span className="text-[12.5px] text-[var(--ink-secondary)]">
                              AutoParts Iberia <span className="font-data text-[11px] text-[var(--muted)]">(-14%)</span>
                            </span>
                            <span className="font-data text-[13px] text-[var(--ink-secondary)] tabular">
                              364,21 €
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="text-[11.5px] text-[var(--muted)]">
                            {lang === 'en'
                              ? 'Automatic overdue alert after 5 days'
                              : 'Aviso automático si supera 5 días'}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 h-7 px-3.5 rounded-full text-[11.5px] font-semibold transition-all duration-300 ${
                              microPhase === 1
                                ? 'bg-[var(--pastel-sage)] text-[var(--st-ok)]'
                                : 'btn-brand'
                            }`}
                          >
                            {microPhase === 1 ? (
                              <>
                                <Check className="w-3 h-3 text-[var(--sig-ok)]" />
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
                      <div className="ramp-window rounded-[14px] p-5 space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <Matricula valor="6612 HVB" tamano="sm" />
                            <span className="text-[13.5px] font-semibold text-[var(--ink)]">
                              Cupra Formentor VZ
                            </span>
                          </div>
                          <span className="status-led-pill !text-[12px]">
                            <span className="status-led-dot bg-[var(--sig-ok)]" />
                            <span>{lang === 'en' ? '2.5 panels · Ready' : '2,5 piezas · Listo'}</span>
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12px]">
                          <div
                            className={`p-3.5 rounded-[10px] transition-all duration-300 space-y-1 ${
                              microPhase === 0 ? 'bg-[var(--pastel-sky)]' : 'bg-[var(--pastel-stone)]/70'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
                              <span>{lang === 'en' ? 'Printable A4 sheet' : 'Hoja A4 taller'}</span>
                              <FileText className="w-3.5 h-3.5 text-[var(--st-act)]" />
                            </div>
                            <div className="font-semibold text-[var(--ink)]">
                              {lang === 'en' ? 'Body, prep & paint · 3 zones' : 'Chapa, prep. y pintura · 3 zonas'}
                            </div>
                            <div className="text-[var(--muted)]">
                              {lang === 'en' ? 'Blend (0.5) & polish included' : 'Difuminado (0,5) y pulir incl.'}
                            </div>
                          </div>

                          <div
                            className={`p-3.5 rounded-[10px] transition-all duration-300 space-y-1 ${
                              microPhase === 1 ? 'bg-[var(--pastel-sage)]' : 'bg-[var(--pastel-stone)]/70'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.05em] text-[var(--st-ok)]">
                              <span>{lang === 'en' ? 'Client WhatsApp' : 'WhatsApp cliente'}</span>
                              <MessageSquare className="w-3.5 h-3.5" />
                            </div>
                            <div className="font-semibold text-[var(--ink)]">
                              {lang === 'en' ? '1-click pickup notice' : 'Aviso listo para recoger'}
                            </div>
                            <div className="text-[var(--ink-secondary)] italic truncate">
                              {lang === 'en' ? '“Your Cupra is ready…”' : '“Tu Cupra ya está listo…”'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--muted)]">
                            <Wrench className="w-3.5 h-3.5 text-[var(--accent)]" />
                            {lang === 'en' ? 'Tech: Miguel Ángel' : 'Técnico: Miguel Ángel'}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 h-7 px-3 rounded-full bg-[var(--pastel-stone)] text-[11.5px] font-semibold text-[var(--ink)]">
                              <FileText className="w-3 h-3" />
                              <span>{lang === 'en' ? 'View A4' : 'Ver hoja'}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 h-7 px-3 rounded-full btn-brand text-[11.5px] font-semibold">
                              <Check className="w-3 h-3" />
                              <span>{lang === 'en' ? 'Finish' : 'Terminar'}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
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
                        idx === activeStep
                          ? 'w-7 bg-[var(--brand)]'
                          : 'w-1.5 bg-[var(--ink)]/20 hover:bg-[var(--ink)]/40'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PART 2: RAMP-STYLE 2×2 PASTEL ANIMATED BENTO SHOWCASE */}
      <section className="border-t border-[var(--line)] py-20 sm:py-28">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="max-w-[720px] space-y-4">
              <h2 className="font-heading text-[32px] sm:text-[44px] font-bold tracking-[-0.025em] leading-[1.06] balance">
                <span className="text-[var(--ink)]">
                  {lang === 'en'
                    ? 'One platform for every job on the shop floor.'
                    : 'Un solo programa para todo el taller.'}
                </span>{' '}
                <span className="text-[var(--muted)] font-semibold">
                  {lang === 'en'
                    ? 'Built to run every bay, every day.'
                    : 'Cada coche, pieza y técnico al día.'}
                </span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto shrink-0">
              <button
                type="button"
                onClick={onOpenProPlan}
                className="btn-brand inline-flex items-center gap-1.5 h-10 px-5 rounded-full text-[13.5px] font-semibold transition-all whitespace-nowrap cursor-pointer"
              >
                <span>{lang === 'en' ? 'Start 30 days free' : 'Empieza 30 días gratis'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={openDemo}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-[var(--pastel-stone)] hover:bg-[var(--surface-subtle)] text-[13.5px] font-semibold text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>{lang === 'en' ? 'View demo' : 'Ver demo'}</span>
              </button>
            </div>
          </div>

          {/* 2×2 Tall Pastel Bento Grid with Scroll-Linked Parallax & Top-Right ↗ Action */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <RampShowcaseCard
              tone="stone"
              titlePrimary={
                lang === 'en' ? 'Supplier comparison' : 'Comparativa de recambios'
              }
              titleMuted={
                lang === 'en' ? 'that pays for itself on one part' : 'que paga el mes sola'
              }
              onAction={openDemo}
              delayMs={0}
              stageClassName="pt-3"
            >
              <AnimatedQuotesVisual lang={lang} />
            </RampShowcaseCard>

            <RampShowcaseCard
              tone="sage"
              titlePrimary={
                lang === 'en' ? 'WhatsApp supplier orders' : 'Pedidos por WhatsApp'
              }
              titleMuted={
                lang === 'en' ? 'grouped and ready in one tap' : 'agrupados en un solo clic'
              }
              onAction={openDemo}
              delayMs={90}
              stageClassName="pt-3"
            >
              <AnimatedWhatsAppOrderVisual lang={lang} />
            </RampShowcaseCard>

            <RampShowcaseCard
              tone="sand"
              titlePrimary={
                lang === 'en' ? 'Technician productivity' : 'Productividad por técnico'
              }
              titleMuted={
                lang === 'en' ? 'tracked automatically by role' : 'calculada sola por rol'
              }
              onAction={openDemo}
              delayMs={0}
              stageClassName="pt-3"
            >
              <AnimatedTeamVisual lang={lang} />
            </RampShowcaseCard>

            <RampShowcaseCard
              tone="sky"
              titlePrimary={
                lang === 'en' ? '5-second global search' : 'Búsqueda en 5 segundos'
              }
              titleMuted={
                lang === 'en' ? 'while the client is on the phone' : 'mientras hablas al teléfono'
              }
              onAction={openDemo}
              delayMs={90}
              stageClassName="pt-3"
            >
              <AnimatedInstantSearchVisual lang={lang} />
            </RampShowcaseCard>
          </div>
        </div>
      </section>
    </div>
  );
};
