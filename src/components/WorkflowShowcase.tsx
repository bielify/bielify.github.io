import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  FileText,
  FileUp,
  MessageSquare,
  Search,
  ShoppingCart,
  Wrench,
} from 'lucide-react';
import { BASIC_MONTHLY_EUR } from '../data/plans';
import { netPrice } from '../data/seedData';
import { Lang } from '../types/bielify';
import { formatCount } from '../utils/format';
import {
  calculatePartComparisonSavings,
  calculatePlanPayback,
  formatCompactSavingsEur,
} from '../utils/savings';
import { Matricula } from './Matricula';

const SHOWCASE_HEADLIGHT_QUOTES = [
  { proveedor: 'Recambios Levante', precio: 420, descuento: 15 }, // 357,00 € sin IVA
  { proveedor: 'AutoParts Iberia', precio: 385, descuento: 0 }, // 385,00 € sin IVA
  { proveedor: 'Recambios Oficial VAG', precio: 468, descuento: 12 }, // 411,84 € sin IVA
];

const SHOWCASE_HEADLIGHT_SAVINGS_NET = calculatePartComparisonSavings(
  SHOWCASE_HEADLIGHT_QUOTES,
  netPrice(SHOWCASE_HEADLIGHT_QUOTES[0].precio, SHOWCASE_HEADLIGHT_QUOTES[0].descuento)
);

const SHOWCASE_HEADLIGHT_MONTHS = calculatePlanPayback(
  SHOWCASE_HEADLIGHT_SAVINGS_NET,
  BASIC_MONTHLY_EUR
);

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

/* ==================== CLEAN SOFT-GRAY INTERFACE STAGE WELL ==================== */
const StageWell: React.FC<{
  className?: string;
  children: React.ReactNode;
}> = ({ className = '', children }) => (
  <div
    className={`relative rounded-[12px] overflow-hidden bg-[var(--surface-subtle)] ring-1 ring-black/[0.05] ${className}`}
  >
    <div className="relative z-10 w-full h-full flex items-center justify-center">
      {children}
    </div>
  </div>
);

/* ==================== BENTO CARD 1: SUPPLIER QUOTE COMPARISON ==================== */
const AnimatedQuotesVisual: React.FC<{ lang: Lang }> = ({ lang }) => {
  // 0: comparing, 1: best price clicked/selected, 2: Pedir pressed -> Pedido!
  const phase = useCycleStep(3, 2200);

  return (
    <div className="w-full max-w-[440px] space-y-2.5">
      <div className="rounded-[12px] bg-[var(--surface)]/95 backdrop-blur-xs ring-1 ring-black/[0.08] shadow-[0_12px_32px_rgba(13,15,18,0.10)] p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--line-soft)]">
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
              {lang === 'en' ? 'Front right Full LED headlight' : 'Faro delantero derecho Full LED'}
            </div>
            <div className="text-[12px] font-data text-[var(--muted)]">
              6612 HVB · Ref. 5FF941008B
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink)] transition-all duration-300 shrink-0">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                phase === 2 ? 'bg-[var(--sig-ok)]' : 'bg-[var(--sig-act)]'
              }`}
            />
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
        </div>

        {/* Quote Row 1 (Best price) */}
        <div
          className={`px-3 py-2 rounded-[8px] flex items-center justify-between gap-2 transition-all duration-300 ${
            phase >= 1
              ? 'bg-[var(--surface)] ring-1 ring-[var(--accent)] shadow-[0_3px_12px_rgba(13,15,18,0.08)]'
              : 'bg-[var(--bg)] ring-1 ring-black/[0.05]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 transition-all duration-300 ${
                phase >= 1
                  ? 'border-[var(--brand)] bg-[var(--brand)] shadow-[inset_0_0_0_2px_white]'
                  : 'border-[var(--field-border)] bg-[var(--surface)]'
              }`}
            />
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-[var(--ink)] truncate">
                Recambios Levante
              </div>
              <div className="text-[12px] font-data text-[var(--muted)]">
                -15% {lang === 'en' ? 'disc.' : 'dto.'}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1 text-[12px] font-semibold whitespace-nowrap transition-opacity duration-300 text-[var(--ink)] ${
                phase >= 1 ? 'opacity-100' : 'opacity-45'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--sig-ok)] shrink-0" />
              {lang === 'en' ? 'Best price' : 'Mejor precio'}
            </span>

            <div className="text-right shrink-0 min-w-[78px]">
              <div className="font-data text-[13px] font-semibold text-[var(--ink)] tabular">
                431,97 €
              </div>
              <div className="font-data text-[12px] text-[var(--muted)] tabular">
                357,00 € {lang === 'en' ? 'net' : 'sin IVA'}
              </div>
            </div>
          </div>
        </div>

        {/* Quote Row 2 */}
        <div className="px-3 py-1.5 rounded-[8px] bg-[var(--bg)] ring-1 ring-black/[0.04] flex items-center justify-between gap-2 opacity-85">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-[var(--field-border)] bg-[var(--surface)] shrink-0" />
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-[var(--ink-secondary)] truncate">
                AutoParts Iberia
              </div>
              <div className="text-[12px] font-data text-[var(--faint)]">
                -10% {lang === 'en' ? 'disc.' : 'dto.'}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 shrink-0">
            <span className="font-data text-[12px] text-[var(--muted)] whitespace-nowrap">
              +33,88 €
            </span>
            <div className="text-right shrink-0 min-w-[78px]">
              <div className="font-data text-[12px] font-medium text-[var(--ink-secondary)] tabular">
                465,85 €
              </div>
              <div className="font-data text-[12px] text-[var(--faint)] tabular">
                385,00 € {lang === 'en' ? 'net' : 'sin IVA'}
              </div>
            </div>
          </div>
        </div>

        {/* Quote Row 3 */}
        <div className="px-3 py-1.5 rounded-[8px] bg-[var(--bg)] ring-1 ring-black/[0.04] flex items-center justify-between gap-2 opacity-75">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-3.5 h-3.5 rounded-full border-2 border-[var(--field-border)] bg-[var(--surface)] shrink-0" />
            <div className="min-w-0">
              <div className="text-[12px] font-medium text-[var(--ink-secondary)] truncate">
                Recambios Oficial VAG
              </div>
              <div className="text-[12px] font-data text-[var(--faint)]">
                -12% {lang === 'en' ? 'disc.' : 'dto.'}
              </div>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 shrink-0">
            <span className="font-data text-[12px] text-[var(--muted)] whitespace-nowrap">
              +66,36 €
            </span>
            <div className="text-right shrink-0 min-w-[78px]">
              <div className="font-data text-[12px] font-medium text-[var(--ink-secondary)] tabular">
                498,33 €
              </div>
              <div className="font-data text-[12px] text-[var(--faint)] tabular">
                411,84 € {lang === 'en' ? 'net' : 'sin IVA'}
              </div>
            </div>
          </div>
        </div>

        {/* Action row inside card */}
        <div className="pt-1 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-data text-[var(--ink)] font-medium tabular">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--sig-ok)] shrink-0" aria-hidden="true" />
            <span>
              {lang === 'en'
                ? `Save ${formatCompactSavingsEur(SHOWCASE_HEADLIGHT_SAVINGS_NET, 'en')} excl. VAT — pays for ${formatCount(
                    SHOWCASE_HEADLIGHT_MONTHS,
                    'mes',
                    'en',
                    { minimumFractionDigits: 1, maximumFractionDigits: 1 }
                  )}`
                : `Ahorras ${formatCompactSavingsEur(SHOWCASE_HEADLIGHT_SAVINGS_NET, 'es')} sin IVA — paga ${formatCount(
                    SHOWCASE_HEADLIGHT_MONTHS,
                    'mes',
                    'es',
                    { minimumFractionDigits: 1, maximumFractionDigits: 1 }
                  )}`}
            </span>
          </span>
          <span
            className={`inline-flex items-center gap-1.5 h-7 px-3.5 rounded-full text-[12px] font-semibold transition-all duration-300 ${
              phase === 2
                ? 'border border-[var(--line)] bg-[var(--surface)] text-[var(--st-ok)] scale-100'
                : phase === 1
                ? 'btn-brand scale-95 ring-4 ring-black/10'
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
  // 0: grouped by supplier, 1: sent via WhatsApp
  const phase = useCycleStep(2, 2400);

  return (
    <div className="w-full max-w-[290px] rounded-[12px] bg-[var(--surface)]/95 backdrop-blur-xs ring-1 ring-black/[0.08] shadow-[0_12px_32px_rgba(13,15,18,0.10)] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--line-soft)]">
        <div className="min-w-0">
          <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
            Recambios Levante
          </div>
          <div className="text-[12px] font-data text-[var(--muted)]">
            {lang === 'en' ? '2 parts · 2 cars grouped' : '2 piezas · 2 coches'}
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink)] shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--sig-ok)] shrink-0" />
          WhatsApp
        </span>
      </div>

      <div className="space-y-1.5 text-[12px]">
        <div className="px-2.5 py-2 rounded-[8px] bg-[var(--bg)] ring-1 ring-black/[0.04] space-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-data font-semibold text-[var(--ink)]">6612 HVB</span>
            <span className="font-data text-[12px] text-[var(--muted)]">5FF807217GRU</span>
          </div>
          <div className="text-[var(--ink-secondary)] truncate">
            {lang === 'en' ? 'Front bumper' : 'Paragolpes delantero'}
          </div>
        </div>

        <div className="px-2.5 py-2 rounded-[8px] bg-[var(--bg)] ring-1 ring-black/[0.04] space-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-data font-semibold text-[var(--ink)]">1945 MNP</span>
            <span className="font-data text-[12px] text-[var(--muted)]">92102N7110</span>
          </div>
          <div className="text-[var(--ink-secondary)] truncate">
            {lang === 'en' ? 'Full LED headlight' : 'Faro Full LED'}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end">
        <span
          className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-[12px] font-semibold transition-all duration-300 ${
            phase === 1
              ? 'border border-[var(--line)] bg-[var(--surface)] text-[var(--st-ok)]'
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
    <div className="w-full max-w-[285px] rounded-[12px] bg-[var(--surface)]/95 backdrop-blur-xs ring-1 ring-black/[0.08] shadow-[0_12px_32px_rgba(13,15,18,0.10)] p-4 space-y-4">
      <div className="grid grid-cols-3 gap-2.5 items-start justify-items-center">
        {techs.map((tech, idx) => {
          const active = idx === activeIdx;
          return (
            <div key={tech.name} className="flex flex-col items-center text-center">
              <div
                className={`relative w-12 h-12 rounded-full grid place-items-center text-[14px] font-bold transition-all duration-300 ${
                  active
                    ? 'btn-brand ring-4 ring-black/10 scale-105'
                    : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] ring-1 ring-black/[0.06]'
                }`}
              >
                {tech.initials}
                <span
                  className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white transition-all duration-300 ${
                    active ? 'bg-[#111111] scale-100' : 'bg-[#D4D4D4] scale-75 opacity-60'
                  }`}
                />
              </div>
              <div className="mt-2 text-[12px] font-semibold text-[var(--ink)]">
                {tech.name}
              </div>
              <div className="font-data text-[12px] text-[var(--muted)] tabular">
                {lang === 'en' ? tech.panelsEn : tech.panelsEs}
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-[8px] bg-[var(--bg)] ring-1 ring-black/[0.05] px-3 py-2 flex items-center justify-between text-[12px]">
        <span className="text-[var(--muted)]">
          {lang === 'en' ? 'Monthly output' : 'Producción mensual'}
        </span>
        <span className="font-semibold text-[var(--ink)]">
          {techs[activeIdx].name} · {lang === 'en' ? techs[activeIdx].roleEn : techs[activeIdx].roleEs}
        </span>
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
        metaEs: 'Mutua Madrileña · 3 piezas',
        metaEn: 'Mutua Madrileña · 3 parts',
        badgeEs: 'Entrega Hoy',
        badgeEn: 'Due Today',
      },
    ],
    [lang]
  );

  const idx = useCycleStep(queries.length, 2300);
  const current = queries[idx];

  return (
    <div className="w-full max-w-[420px] rounded-[12px] bg-[var(--surface)] ring-1 ring-black/[0.08] shadow-[0_10px_28px_rgba(13,15,18,0.08)] p-4 space-y-3">
      {/* Real TopBar pill search bar */}
      <div className="h-9 px-3.5 rounded-full bg-[var(--surface-subtle)] ring-1 ring-[var(--sig-act)]/30 flex items-center gap-2">
        <Search className="w-3.5 h-3.5 text-[var(--st-act)] shrink-0" />
        <span className="text-[12.5px] font-medium text-[var(--ink)] truncate">
          {current.q}
        </span>
        <span className="ml-auto font-data text-[12px] font-semibold text-[var(--st-ok)] shrink-0">
          {lang === 'en' ? '< 5 sec' : '< 5 seg'}
        </span>
      </div>

      {/* Instant Matched Card */}
      <div
        key={idx}
        className="rounded-[8px] bg-[var(--bg)] ring-1 ring-black/[0.06] p-3.5 space-y-2 animate-fade-in"
      >
        <div className="flex items-center justify-between gap-2">
          <Matricula valor={current.plate} tamano="sm" />
          <span className="inline-flex items-center gap-1.5 text-[var(--ink)] text-[12px] font-medium whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--sig-act)] shrink-0" />
            {lang === 'en' ? current.badgeEn : current.badgeEs}
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
            {lang === 'en' ? current.titleEn : current.titleEs}
          </div>
          <div className="text-[12px] font-data text-[var(--muted)] shrink-0">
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
          'Sube la peritación en PDF de Audatex o GT Motive, o anota matrícula, cliente y piezas en una sola ficha — sin folios sueltos.',
        descEn:
          'Drop an Audatex or GT Motive PDF appraisal, or enter plate, client, and parts in one quick sheet — zero loose papers.',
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
    <div id="products" className="scroll-mt-20 bg-[var(--surface)]">
      {/* PART 1: 3-STEP INTERACTIVE PROCESS SWITCHER */}
      <section className="border-t border-[var(--line-soft)] py-16 sm:py-24">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-[740px]">
            <h2 className="text-[30px] sm:text-[40px] font-bold tracking-[-0.025em] text-[var(--ink)] leading-[1.09] balance">
              {lang === 'en'
                ? 'From car intake to finished work — 5× faster in three steps.'
                : 'De la recepción al trabajo terminado — 5× más rápido en tres pasos.'}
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
                          ? 'bg-[var(--surface)] border border-[#E6E6E6] shadow-[0_12px_36px_rgba(0,0,0,.07)]'
                          : 'bg-[#F7F7F7] border border-transparent hover:border-[#E6E6E6]'
                      }`}
                    >
                      <div
                        className={`font-heading text-[17px] font-semibold tracking-[-0.015em] transition-colors ${
                          isActive ? 'text-[var(--ink)]' : 'text-[var(--muted)]'
                        }`}
                      >
                        {lang === 'en' ? s.titleEn : s.titleEs}
                      </div>

                      {isActive && (
                        <p className="mt-2 text-[14px] text-[var(--muted)] leading-relaxed animate-fade-in">
                          {lang === 'en' ? s.descEn : s.descEs}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="px-1 text-[13.5px] text-[var(--muted)] leading-relaxed">
                <strong className="font-semibold text-[var(--ink)]">
                  {lang === 'en' ? 'Zero paper hunting.' : 'Cero papeles perdidos.'}
                </strong>{' '}
                {lang === 'en'
                  ? 'Every vehicle, part, price, and supplier stays grouped by license plate — ready in 5 seconds whenever the phone rings.'
                  : 'Cada coche, pieza, precio y proveedor queda agrupado por matrícula — listo en 5 segundos cada vez que suena el teléfono.'}
              </div>
            </div>

            {/* Right Column: Clean Flat #F7F7F7 Stage */}
            <div className="lg:col-span-7 rounded-[16px] bg-[#F7F7F7] border border-[#E6E6E6] p-5 sm:p-8 flex flex-col justify-between min-h-[380px] sm:min-h-[430px] relative overflow-hidden">
              {/* Subtle top stage tag */}
              <div className="relative z-10 flex items-center justify-between gap-2 text-[12px] font-semibold text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--surface-subtle)] text-[var(--ink)]">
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
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--surface-subtle)] font-data text-[12px] text-[var(--ink-secondary)]">
                  {lang === 'en' ? 'Real UI' : 'Interfaz real'}
                </span>
              </div>

              {/* Floating Animated Real-UI Card */}
              <div
                key={activeStep}
                className="relative z-10 my-auto py-5 animate-fade-in w-full max-w-[540px] mx-auto"
              >
                {activeStep === 0 && (
                  <div className="rounded-[16px] bg-[var(--surface)]/95 backdrop-blur-xs ring-1 ring-black/[0.08] shadow-[0_18px_44px_rgba(13,15,18,0.14)] p-5 space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <FileUp className="w-4 h-4 text-[var(--ink)] shrink-0" />
                        <div>
                          <div className="text-[13.5px] font-semibold text-[var(--ink)]">
                            Valoracion_Audatex_1945MNP.pdf
                          </div>
                          <div className="text-[12px] text-[var(--muted)]">
                            AXA Seguros · {lang === 'en' ? 'Logged in 40 sec' : 'Anotado en 40 seg'}
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink)] shrink-0 transition-all duration-300">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            microPhase === 1 ? 'bg-[var(--sig-ok)]' : 'bg-[var(--sig-act)]'
                          }`}
                        />
                        {microPhase === 1
                          ? lang === 'en'
                            ? '6 parts ready'
                            : '6 piezas listas'
                          : lang === 'en'
                          ? 'Reading PDF…'
                          : 'Leyendo PDF…'}
                      </span>
                    </div>

                    <div className="p-3 rounded-[8px] bg-[var(--bg)] ring-1 ring-black/[0.05] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Matricula valor="1945 MNP" tamano="sm" />
                        <span className="text-[13px] font-semibold text-[var(--ink)]">
                          Hyundai Tucson N-Line
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--ink-secondary)] font-medium font-data tabular">
                        {lang === 'en' ? '6 OEM parts · Today' : '6 piezas OEM · Hoy'}
                      </span>
                    </div>

                    <div className="divide-y divide-[var(--line-soft)] text-[12.5px]">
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
                            <span className="font-medium text-[var(--ink)]">{row.p}</span>
                            <span className="ml-2 font-data text-[12px] text-[var(--faint)]">
                              {row.ref}
                            </span>
                          </div>
                          <span className="font-data text-[12px] text-[var(--muted)] tabular shrink-0">
                            {row.eur} {lang === 'en' ? 'ref.' : 'perito'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeStep === 1 && (
                  <div className="rounded-[16px] bg-[var(--surface)]/95 backdrop-blur-xs ring-1 ring-black/[0.08] shadow-[0_18px_44px_rgba(13,15,18,0.14)] p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Matricula valor="6612 HVB" tamano="sm" />
                        <span className="text-[13.5px] font-semibold text-[var(--ink)]">
                          Cupra Formentor VZ
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink)] transition-colors">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            microPhase === 1 ? 'bg-[var(--sig-ok)]' : 'bg-[var(--sig-act)]'
                          }`}
                        />
                        {microPhase === 1
                          ? lang === 'en'
                            ? 'Sent to Orders'
                            : 'Pasado a Pedidos'
                          : lang === 'en'
                          ? '3 quotes compared'
                          : '3 precios comparados'}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="p-2.5 rounded-[8px] bg-[var(--surface)] ring-1 ring-[var(--accent)] shadow-[0_3px_12px_rgba(13,15,18,0.08)] flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-3.5 h-3.5 rounded-full border-2 border-[var(--brand)] bg-[var(--brand)] shadow-[inset_0_0_0_2px_white] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
                              Recambios Levante
                            </div>
                            <div className="text-[12px] text-[var(--muted)] font-data">
                              -15% {lang === 'en' ? 'disc.' : 'dto.'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-2.5 shrink-0">
                          <span className="inline-flex items-center gap-1 text-[var(--ink)] text-[12px] font-semibold shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--sig-ok)] shrink-0" />
                            {lang === 'en' ? 'Best price' : 'Mejor precio'}
                          </span>
                          <div className="text-right font-data tabular shrink-0 min-w-[84px]">
                            <div className="text-[13.5px] font-semibold text-[var(--ink)]">431,97 €</div>
                            <div className="text-[12px] text-[var(--muted)]">
                              357,00 € {lang === 'en' ? 'excl. VAT' : 'sin IVA'}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-[8px] bg-[var(--bg)] flex items-center justify-between gap-2 opacity-85">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-3.5 h-3.5 rounded-full border-2 border-[var(--field-border)] bg-[var(--surface)] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-medium text-[var(--ink-secondary)] truncate">
                              AutoParts Iberia
                            </div>
                            <div className="text-[12px] text-[var(--faint)] font-data">
                              -10% {lang === 'en' ? 'disc.' : 'dto.'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-2.5 shrink-0">
                          <span className="font-data text-[12px] text-[var(--muted)] shrink-0">+33,88 €</span>
                          <div className="text-right font-data tabular shrink-0 min-w-[84px]">
                            <div className="text-[12.5px] font-medium text-[var(--ink-secondary)]">465,85 €</div>
                            <div className="text-[12px] text-[var(--faint)]">
                              385,00 € {lang === 'en' ? 'excl. VAT' : 'sin IVA'}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-[8px] bg-[var(--bg)] flex items-center justify-between gap-2 opacity-75">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-3.5 h-3.5 rounded-full border-2 border-[var(--field-border)] bg-[var(--surface)] shrink-0" />
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-medium text-[var(--ink-secondary)] truncate">
                              Recambios Oficial VAG
                            </div>
                            <div className="text-[12px] text-[var(--faint)] font-data">
                              -12% {lang === 'en' ? 'disc.' : 'dto.'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-2.5 shrink-0">
                          <span className="font-data text-[12px] text-[var(--muted)] shrink-0">+66,36 €</span>
                          <div className="text-right font-data tabular shrink-0 min-w-[84px]">
                            <div className="text-[12.5px] font-medium text-[var(--ink-secondary)]">498,33 €</div>
                            <div className="text-[12px] text-[var(--faint)]">
                              411,84 € {lang === 'en' ? 'excl. VAT' : 'sin IVA'}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="pt-1 flex items-center justify-between gap-2 text-[12px]">
                      <span className="text-[var(--muted)]">
                        {lang === 'en'
                          ? 'Auto-alerts if delivery exceeds 5 days'
                          : 'Aviso automático si supera 5 días'}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 h-7 px-3.5 rounded-full text-[12px] font-semibold transition-all duration-300 ${
                          microPhase === 1
                            ? 'border border-[var(--line)] bg-[var(--surface)] text-[var(--st-ok)]'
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
                  <div className="rounded-[16px] bg-[var(--surface)]/95 backdrop-blur-xs ring-1 ring-black/[0.08] shadow-[0_18px_44px_rgba(13,15,18,0.14)] p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Matricula valor="6612 HVB" tamano="sm" />
                        <span className="text-[13.5px] font-semibold text-[var(--ink)]">
                          Cupra Formentor VZ
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[var(--ink)] text-[12px] font-medium">
                        <Wrench className="w-3.5 h-3.5 text-[var(--sig-ok)]" />
                        {lang === 'en' ? '2.5 panels · Ready' : '2,5 piezas · Listo'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[12px]">
                      <div
                        className={`p-3 rounded-[8px] transition-all duration-300 space-y-1 ${
                          microPhase === 0
                            ? 'bg-[#eff4ff]/80 ring-1 ring-[var(--sig-act)]/30'
                            : 'bg-[var(--bg)]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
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
                        className={`p-3 rounded-[8px] transition-all duration-300 space-y-1 ${
                          microPhase === 1
                            ? 'bg-[#eefbf3] ring-1 ring-[#15803d]/30'
                            : 'bg-[var(--bg)]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--st-ok)]">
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
                      <span className="text-[12px] text-[var(--muted)]">
                        {lang === 'en' ? 'Tech: Miguel Ángel' : 'Técnico: Miguel Ángel'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 h-7 px-3 rounded-full border border-[var(--field-border)] bg-[var(--surface)] text-[12px] font-semibold text-[var(--ink)]">
                          <FileText className="w-3 h-3" />
                          <span>{lang === 'en' ? 'View A4' : 'Ver hoja'}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 h-7 px-3 rounded-full btn-brand text-[12px] font-semibold">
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
                      idx === activeStep ? 'w-6 bg-[var(--brand)]' : 'w-1.5 bg-black/20 hover:bg-black/40'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PART 2: FOCUSED 4-CARD ANIMATED BENTO GRID ([2+1], [1+2]) */}
      <section className="border-t border-[var(--line-soft)] py-16 sm:py-24">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-[660px]">
              <h2 className="text-[30px] sm:text-[40px] font-bold tracking-[-0.025em] text-[var(--ink)] leading-[1.09] balance">
                {lang === 'en'
                  ? 'One program for every job on the shop floor.'
                  : 'Un solo programa para cada proceso del taller.'}
              </h2>
            </div>

            <button
              type="button"
              onClick={onOpenProPlan}
              className="inline-flex items-center gap-1.5 h-10 px-5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--bg)] text-[13.5px] font-semibold text-[var(--ink)] transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer"
            >
              <span>{lang === 'en' ? 'From €19/mo · Free month' : 'Desde 19 €/mes · Mes gratis'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Balanced 4-Card Bento Grid — Clean Soft-Gray Stages */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Row 1, Left (col-span-2): Supplier Quote Comparison */}
            <article className="lg:col-span-2 rounded-[16px] bg-[var(--surface)] border border-[#E6E6E6] shadow-[0_12px_36px_rgba(0,0,0,.07)] p-2 flex flex-col">
              <StageWell className="p-5 sm:p-6 min-h-[260px]">
                <AnimatedQuotesVisual lang={lang} />
              </StageWell>
              <div className="px-4 pt-5 pb-4 space-y-1">
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--ink)]">
                  {lang === 'en' ? 'Live supplier comparison' : 'Comparativa real de recambistas'}
                </h3>
                <p className="text-[14px] text-[var(--muted)] leading-relaxed">
                  {lang === 'en'
                    ? 'Compare net prices, discounts, and 21% VAT across suppliers and turn the best quote into an order in one click.'
                    : 'Enfrenta tarifas con descuento e IVA 21 %, detecta al instante el mejor precio y conviértelo en pedido en un clic.'}
                </p>
              </div>
            </article>

            {/* Row 1, Right (col-span-1): Grouped WhatsApp Supplier Orders */}
            <article className="lg:col-span-1 rounded-[16px] bg-[var(--surface)] border border-[#E6E6E6] shadow-[0_12px_36px_rgba(0,0,0,.07)] p-2 flex flex-col">
              <StageWell className="p-5 sm:p-6 min-h-[260px]">
                <AnimatedWhatsAppOrderVisual lang={lang} />
              </StageWell>
              <div className="px-4 pt-5 pb-4 space-y-1">
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--ink)]">
                  {lang === 'en' ? '1-click WhatsApp supplier orders' : 'Pedidos a proveedores por WhatsApp'}
                </h3>
                <p className="text-[14px] text-[var(--muted)] leading-relaxed">
                  {lang === 'en'
                    ? 'Bielify groups parts by supplier with plate, model, and OEM reference — copy or send via WhatsApp in one tap.'
                    : 'Agrupa automáticamente las piezas por proveedor con matrícula, modelo y referencia — copia o envía por WhatsApp en un clic.'}
                </p>
              </div>
            </article>

            {/* Row 2, Left (col-span-1): Technician Productivity by Role */}
            <article className="lg:col-span-1 rounded-[16px] bg-[var(--surface)] border border-[#E6E6E6] shadow-[0_12px_36px_rgba(0,0,0,.07)] p-2 flex flex-col">
              <StageWell className="p-5 sm:p-6 min-h-[260px]">
                <AnimatedTeamVisual lang={lang} />
              </StageWell>
              <div className="px-4 pt-5 pb-4 space-y-1">
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--ink)]">
                  {lang === 'en'
                    ? 'Technician productivity by role'
                    : 'Productividad por técnico y rol'}
                </h3>
                <p className="text-[14px] text-[var(--muted)] leading-relaxed">
                  {lang === 'en'
                    ? 'Automatically count completed parts and 0.5 blends per technician and role — without manual tally sheets at month-end.'
                    : 'Cuenta automáticamente las piezas terminadas y difuminados (0,5) por técnico y rol — sin sumar partes a mano.'}
                </p>
              </div>
            </article>

            {/* Row 2, Right (col-span-2): 5-Second Instant Search */}
            <article className="lg:col-span-2 rounded-[16px] bg-[var(--surface)] border border-[#E6E6E6] shadow-[0_12px_36px_rgba(0,0,0,.07)] p-2 flex flex-col">
              <StageWell className="p-5 sm:p-6 min-h-[260px]">
                <AnimatedInstantSearchVisual lang={lang} />
              </StageWell>
              <div className="px-4 pt-5 pb-4 space-y-1">
                <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--ink)]">
                  {lang === 'en' ? 'Find any part in 5 seconds' : 'Encuentra cualquier pieza en 5 seg'}
                </h3>
                <p className="text-[14px] text-[var(--muted)] leading-relaxed">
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
