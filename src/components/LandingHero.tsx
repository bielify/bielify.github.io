import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { netPrice, withVat } from '../data/seedData';
import { Lang } from '../types/bielify';
import { formatEur, formatPct } from '../utils/format';
import {
  calculatePartComparisonSavings,
  formatCompactSavingsEur,
} from '../utils/savings';
import { Matricula } from './Matricula';

interface LandingHeroProps {
  lang: Lang;
  onEnterApp: () => void;
  onOpenSignUp: () => void;
  onOpenSignIn: () => void;
  onScrollToProducts?: () => void;
}

type FocusPillar = 'all' | 'cars' | 'parts' | 'team';

interface HeroQuote {
  supplier: string;
  precio: number;
  descuento: number;
}

interface HeroCar {
  plate: string;
  model: string;
  statusEs: string;
  statusEn: string;
  dotClass: string;
  tech: string;
  stageEs: string;
  stageEn: string;
  partEs: string;
  partEn: string;
  oem: string;
  quotes: readonly HeroQuote[];
}

const HERO_CARS: readonly HeroCar[] = [
  {
    plate: '6612 HVB',
    model: 'Cupra Formentor VZ',
    statusEs: 'Comparando piezas',
    statusEn: 'Comparing quotes',
    dotClass: 'bg-[var(--sig-warn)]',
    tech: 'Carlos M.',
    stageEs: 'Chapa · 3 paneles',
    stageEn: 'Bodywork · 3 panels',
    partEs: 'Paragolpes delantero',
    partEn: 'Front bumper',
    oem: '5FF807217GRU',
    quotes: [
      { supplier: 'Recambios Levante', precio: 345, descuento: 20 },
      { supplier: 'AutoParts Iberia', precio: 350, descuento: 14 },
      { supplier: 'Oficial VAG', precio: 350, descuento: 10 },
    ],
  },
  {
    plate: '4821 KLM',
    model: 'Volkswagen Golf VIII',
    statusEs: 'En cabina de pintura',
    statusEn: 'In paint booth',
    dotClass: 'bg-[var(--sig-act)]',
    tech: 'David R.',
    stageEs: 'Pintura · 2 paneles',
    stageEn: 'Paint · 2 panels',
    partEs: 'Faro LED derecho',
    partEn: 'Right LED headlight',
    oem: '5H1941006C',
    quotes: [
      { supplier: 'AutoDistribución Sur', precio: 500, descuento: 24 },
      { supplier: 'Recambios Levante', precio: 500, descuento: 18 },
      { supplier: 'Oficial VAG', precio: 500, descuento: 8 },
    ],
  },
  {
    plate: '7390 HPR',
    model: 'Seat León FR',
    statusEs: 'Listo para entregar',
    statusEn: 'Ready for pickup',
    dotClass: 'bg-[var(--sig-ok)]',
    tech: 'Ana L.',
    stageEs: 'Finalizado · 2 paneles',
    stageEn: 'Completed · 2 panels',
    partEs: 'Aleta delantera izq.',
    partEn: 'Front left fender',
    oem: '5FA821105',
    quotes: [
      { supplier: 'Recambios Levante', precio: 200, descuento: 22 },
      { supplier: 'AutoParts Iberia', precio: 200, descuento: 15 },
      { supplier: 'Oficial SEAT', precio: 200, descuento: 10 },
    ],
  },
];

const HERO_WORKERS = [
  { name: 'Carlos M.', parts: 28, pct: 100 },
  { name: 'David R.', parts: 22, pct: 79 },
  { name: 'Ana L.', parts: 17, pct: 61 },
] as const;

const MONTH_BARS = [
  { mEs: 'Jul', mEn: 'Jul', pct: 46 },
  { mEs: 'Ago', mEn: 'Aug', pct: 38 },
  { mEs: 'Sep', mEn: 'Sep', pct: 58 },
  { mEs: 'Oct', mEn: 'Oct', pct: 64 },
  { mEs: 'Nov', mEn: 'Nov', pct: 72 },
  { mEs: 'Dic', mEn: 'Dec', pct: 88 },
] as const;

const PILLAR_TABS: readonly { id: FocusPillar; es: string; en: string }[] = [
  { id: 'all', es: 'Todo unido', en: 'All in one' },
  { id: 'cars', es: '1. Coches', en: '1. Cars' },
  { id: 'parts', es: '2. Piezas y ahorro', en: '2. Parts & savings' },
  { id: 'team', es: '3. Equipo', en: '3. Team stats' },
];

const MONTHLY_SAVINGS_EUR = 1420;
const MONTHLY_SHOP_PARTS = 67;

export const LandingHero: React.FC<LandingHeroProps> = ({
  lang,
  onEnterApp,
  onOpenSignUp,
  onOpenSignIn,
}) => {
  const [selectedCarIdx, setSelectedCarIdx] = useState(0);
  const [focusPillar, setFocusPillar] = useState<FocusPillar>('all');

  const activeCar = HERO_CARS[selectedCarIdx] ?? HERO_CARS[0];

  const computedQuotes = activeCar.quotes.map((q) => {
    const net = netPrice(q.precio, q.descuento);
    const vat = withVat(net);
    return { ...q, net, vat };
  });

  const bestQuote = computedQuotes.reduce((best, q) =>
    q.net < best.net ? q : best
  );

  const activeSavingsNet = calculatePartComparisonSavings(
    activeCar.quotes,
    bestQuote.net
  );

  const monthlySavingsFormatted = formatEur(MONTHLY_SAVINGS_EUR, lang, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  const dimClass = (pillar: Exclude<FocusPillar, 'all'>) =>
    focusPillar === 'all' || focusPillar === pillar
      ? 'opacity-100 border-[var(--line)]'
      : 'opacity-45 border-[var(--line-soft)]';

  const proofMetrics = [
    {
      value: '250+',
      accent: false,
      label: lang === 'en' ? 'Cars managed' : 'Coches gestionados',
    },
    {
      value: '400+',
      accent: false,
      label: lang === 'en' ? 'Parts compared' : 'Piezas comparadas',
    },
    {
      value: lang === 'en' ? '€20,000+' : '20 000+ €',
      accent: true,
      label: lang === 'en' ? 'Saved on parts' : 'Ahorrados en piezas',
    },
  ];

  return (
    <section className="bg-[var(--surface)] pt-10 sm:pt-14 lg:pt-16 pb-16 sm:pb-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10 sm:space-y-12">
        {/* ============================================================
            1. TOP EDITORIAL HEADER: HONEST, ANTI-BLOAT POSITIONING
           ============================================================ */}
        <div className="max-w-[780px] mx-auto text-center space-y-5">
          <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--ink-secondary)]">
            <span className="status-led-dot bg-[var(--ink)]" aria-hidden="true" />
            <span>
              {lang === 'en'
                ? 'No invoicing · No insurance portals · Built strictly for the shop floor'
                : 'Sin facturación · Sin aseguradoras · Hecho solo para el día a día del taller'}
            </span>
          </div>

          <h1 className="font-heading text-[38px] sm:text-[50px] lg:text-[56px] font-bold tracking-[-0.03em] leading-[1.04] text-[var(--ink)] balance">
            {lang === 'en'
              ? 'Every car in your shop, under control'
              : 'Cada coche de tu taller, bajo control'}
          </h1>

          <p className="max-w-[660px] mx-auto text-[16px] sm:text-[18px] text-[var(--ink-secondary)] leading-[1.55]">
            {lang === 'en'
              ? 'From intake to delivery: know what’s happening with every car and pay less for every part. No 100-menu bloat — just your cars, supplier price comparison with real savings, and your team’s workflow and monthly stats in one calm place.'
              : 'Desde la recepción hasta la entrega: sabes qué pasa con cada coche y pagas menos por cada pieza. Sin 100 menús que nadie usa: solo tus coches, comparativa de precios con ahorro real y el trabajo y estadísticas de tu equipo en un solo lugar.'}
          </p>

          <div className="pt-1 space-y-3">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenSignUp}
                className="btn-brand inline-flex items-center justify-center gap-2.5 h-12 px-7 rounded-full text-[15px] font-semibold transition-colors whitespace-nowrap"
              >
                <span>
                  {lang === 'en' ? 'Start 30 days free' : 'Empieza gratis 30 días'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onEnterApp}
                className="inline-flex items-center justify-center h-12 px-6 rounded-full bg-[var(--surface)] border border-[var(--field-border)] hover:bg-[var(--surface-subtle)] text-[var(--ink)] text-[15px] font-medium transition-colors whitespace-nowrap"
              >
                {lang === 'en' ? 'Try interactive demo' : 'Probar la demo'}
              </button>
            </div>

            <p className="text-[13px] text-[var(--muted)] leading-relaxed">
              {lang === 'en'
                ? 'Works alongside your invoicing · No lock-in · Already have an account? '
                : 'Funciona junto a tu facturación · Sin permanencia · ¿Ya tienes cuenta? '}
              <button
                type="button"
                onClick={onOpenSignIn}
                data-compact-control=""
                className="font-semibold text-[var(--ink)] underline decoration-[var(--field-border)] underline-offset-4 hover:decoration-[var(--ink)] transition-colors"
              >
                {lang === 'en' ? 'Sign in' : 'Inicia sesión'}
              </button>
            </p>
          </div>
        </div>

        {/* ============================================================
            2. ARCHITECTURAL RECESSED PRODUCT STAGE (3 LIVE PILLARS)
           ============================================================ */}
        <div className="rounded-[20px] bg-[var(--bg)] border border-[var(--line)] p-3 sm:p-4 space-y-3">
          {/* Stage Bar */}
          <div className="px-2 py-1 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-logo text-[18px] text-[var(--ink)] leading-none">
                BIELIFY
              </span>
              <span
                className="h-3.5 w-px bg-[var(--field-border)]"
                aria-hidden="true"
              />
              <span className="text-[12px] font-medium text-[var(--muted)]">
                {lang === 'en'
                  ? 'Workshop overview · Click any car to inspect'
                  : 'Vista del taller · Pulsa cualquier coche'}
              </span>
            </div>

            <div
              role="tablist"
              aria-label={
                lang === 'en' ? 'Workshop pillars' : 'Pilares del taller'
              }
              className="inline-flex flex-wrap items-center p-0.5 rounded-full bg-[var(--surface)] border border-[var(--line)] text-[12px]"
            >
              {PILLAR_TABS.map((tab) => {
                const active = focusPillar === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-compact-control=""
                    onClick={() => setFocusPillar(tab.id)}
                    className={`px-3 py-1 rounded-full transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[var(--accent-soft)] text-[var(--ink)] font-semibold'
                        : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                    }`}
                  >
                    {lang === 'en' ? tab.en : tab.es}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3-Pillar Unified Bento Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* PILLAR 1 (Left, 5 cols): CARS IN WORKSHOP */}
            <div
              className={`lg:col-span-5 tarjeta tarjeta-sin-inset overflow-hidden shadow-none flex flex-col justify-between transition-opacity ${dimClass(
                'cars'
              )}`}
            >
              <div>
                <div className="px-5 py-3.5 border-b border-[var(--line-soft)] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
                      {lang === 'en'
                        ? '01 · Cars in workshop'
                        : '01 · Coches en taller'}
                    </div>
                    <div className="text-[15px] font-semibold text-[var(--ink)] mt-0.5">
                      {lang === 'en'
                        ? 'Every car, stage & owner at a glance'
                        : 'Cada coche, fase y técnico de un vistazo'}
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)] text-[12px] font-data font-semibold tabular text-[var(--ink)] shrink-0">
                    {lang === 'en'
                      ? `${HERO_CARS.length} active`
                      : `${HERO_CARS.length} activos`}
                  </span>
                </div>

                <div className="divide-y divide-[var(--line-soft)]">
                  {HERO_CARS.map((c, idx) => {
                    const active = idx === selectedCarIdx;
                    return (
                      <button
                        key={c.plate}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSelectedCarIdx(idx)}
                        className={`w-full text-left px-5 py-3.5 flex items-center justify-between gap-3 transition-colors ${
                          active
                            ? 'bg-[var(--surface-subtle)]'
                            : 'bg-[var(--surface)] hover:bg-[var(--surface-hover)]'
                        }`}
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Matricula valor={c.plate} tamano="sm" />
                            <span className="text-[14px] font-semibold text-[var(--ink)] truncate">
                              {c.model}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[12px] text-[var(--muted)]">
                            <span className="status-led-pill">
                              <span
                                className={`status-led-dot ${c.dotClass}`}
                                aria-hidden="true"
                              />
                              <span>
                                {lang === 'en' ? c.statusEn : c.statusEs}
                              </span>
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{c.tech}</span>
                          </div>
                        </div>

                        <span
                          className={`text-[12px] font-semibold shrink-0 ${
                            active
                              ? 'text-[var(--ink)]'
                              : 'text-[var(--faint)]'
                          }`}
                        >
                          {active
                            ? lang === 'en'
                              ? 'Viewing'
                              : 'Activo'
                            : '→'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="px-5 py-3 bg-[var(--surface-subtle)] border-t border-[var(--line-soft)] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--ink-secondary)]">
                <span>
                  {lang === 'en'
                    ? 'Connected to parts & work order'
                    : 'Conectado con piezas y hoja de trabajo'}
                </span>
                <span className="font-data font-semibold text-[var(--ink)] tabular">
                  {lang === 'en' ? activeCar.stageEn : activeCar.stageEs}
                </span>
              </div>
            </div>

            {/* RIGHT COLUMN (7 cols): PILLAR 2 + PILLAR 3 */}
            <div className="lg:col-span-7 flex flex-col gap-3">
              {/* PILLAR 2: PARTS, BEST PRICE & SAVINGS */}
              <div
                className={`tarjeta tarjeta-sin-inset overflow-hidden shadow-none transition-opacity ${dimClass(
                  'parts'
                )}`}
              >
                <div className="px-5 py-3.5 border-b border-[var(--line-soft)] flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
                      {lang === 'en'
                        ? '02 · Parts, best price & savings'
                        : '02 · Recambios, mejor precio y ahorro'}
                    </div>
                    <div className="text-[15px] font-semibold text-[var(--ink)] mt-0.5 flex flex-wrap items-center gap-2">
                      <span>
                        {lang === 'en' ? activeCar.partEn : activeCar.partEs}
                      </span>
                      <span className="text-[12px] font-data font-normal text-[var(--muted)] tabular">
                        Ref. {activeCar.oem}
                      </span>
                    </div>
                  </div>

                  <div className="px-3 py-1.5 rounded-full bg-[var(--st-ok-bg)] text-[var(--st-ok)] text-[12px] font-data font-semibold tabular inline-flex items-center gap-1.5 shrink-0">
                    <span
                      className="status-led-dot bg-[var(--sig-ok)]"
                      aria-hidden="true"
                    />
                    <span>
                      {lang === 'en'
                        ? `Save ${formatCompactSavingsEur(
                            activeSavingsNet,
                            'en'
                          )} on this part`
                        : `Ahorras ${formatCompactSavingsEur(
                            activeSavingsNet,
                            'es'
                          )} en esta pieza`}
                    </span>
                  </div>
                </div>

                <div className="p-4 space-y-2">
                  {computedQuotes.map((q) => {
                    const isBest = q.supplier === bestQuote.supplier;
                    const deltaVat = Math.max(0, q.vat - bestQuote.vat);
                    return (
                      <div
                        key={q.supplier}
                        className={`px-3.5 py-2.5 rounded-[10px] flex flex-wrap items-center justify-between gap-2 ${
                          isBest
                            ? 'bg-[var(--surface-subtle)] border border-[var(--ink)]'
                            : 'bg-[var(--surface)] border border-[var(--line-soft)]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-4 h-4 rounded-full border-2 grid place-items-center shrink-0 ${
                              isBest
                                ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                                : 'border-[var(--field-border)] bg-[var(--surface)]'
                            }`}
                            aria-hidden="true"
                          >
                            {isBest && (
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />
                            )}
                          </span>
                          <span
                            className={`text-[13px] truncate ${
                              isBest
                                ? 'font-semibold text-[var(--ink)]'
                                : 'font-medium text-[var(--ink-secondary)]'
                            }`}
                          >
                            {q.supplier}
                          </span>
                          <span className="text-[12px] font-data text-[var(--muted)] tabular shrink-0">
                            -{formatPct(q.descuento, lang)}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 font-data tabular shrink-0">
                          {isBest ? (
                            <span className="status-led-pill">
                              <span
                                className="status-led-dot bg-[var(--sig-ok)]"
                                aria-hidden="true"
                              />
                              <span className="font-semibold text-[var(--ink)]">
                                {lang === 'en' ? 'Best price' : 'Mejor precio'}
                              </span>
                            </span>
                          ) : (
                            <span className="text-[12px] text-[var(--muted)] whitespace-nowrap">
                              +{formatEur(deltaVat, lang)}
                            </span>
                          )}

                          <span
                            className={`text-[14px] min-w-[78px] text-right whitespace-nowrap ${
                              isBest
                                ? 'font-semibold text-[var(--ink)]'
                                : 'font-medium text-[var(--ink-secondary)]'
                            }`}
                          >
                            {formatEur(q.vat, lang)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="px-5 py-2.5 bg-[var(--surface-subtle)] border-t border-[var(--line-soft)] flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  <span className="text-[var(--ink-secondary)]">
                    {lang === 'en'
                      ? 'Total saved comparing suppliers this month'
                      : 'Ahorro total comparando proveedores este mes'}
                  </span>
                  <span className="font-data font-bold text-[var(--st-ok)] text-[14px] tabular">
                    {lang === 'en'
                      ? `+${monthlySavingsFormatted} saved`
                      : `+${monthlySavingsFormatted} ahorrados`}
                  </span>
                </div>
              </div>

              {/* PILLAR 3: WORKFLOW & WORKER STATS */}
              <div
                className={`tarjeta tarjeta-sin-inset overflow-hidden shadow-none p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-5 transition-opacity ${dimClass(
                  'team'
                )}`}
              >
                <div className="space-y-2.5 flex-1 min-w-0">
                  <div>
                    <div className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
                      {lang === 'en'
                        ? '03 · Workflow & worker stats'
                        : '03 · Trabajo y estadísticas del equipo'}
                    </div>
                    <div className="text-[14px] font-semibold text-[var(--ink)] mt-0.5">
                      {lang === 'en'
                        ? 'Monthly panels completed per technician'
                        : 'Piezas completadas al mes por operario'}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {HERO_WORKERS.map((w) => {
                      const highlight = w.name === activeCar.tech;
                      return (
                        <div
                          key={w.name}
                          className="flex items-center gap-3 text-[12px]"
                        >
                          <span
                            className={`w-[74px] shrink-0 ${
                              highlight
                                ? 'font-semibold text-[var(--ink)]'
                                : 'font-medium text-[var(--ink-secondary)]'
                            }`}
                          >
                            {w.name}
                          </span>
                          <div className="flex-1 h-2 rounded-full bg-[var(--accent-soft)] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-colors ${
                                highlight
                                  ? 'bg-[var(--ink)]'
                                  : 'bg-[var(--field-border)]'
                              }`}
                              style={{ width: `${w.pct}%` }}
                            />
                          </div>
                          <span
                            className={`w-[66px] text-right font-data tabular shrink-0 ${
                              highlight
                                ? 'font-semibold text-[var(--ink)]'
                                : 'text-[var(--muted)]'
                            }`}
                          >
                            {w.parts} {lang === 'en' ? 'parts' : 'pzas'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Mini 6-month shop output bar chart */}
                <div className="sm:w-[190px] sm:pl-5 sm:border-l sm:border-[var(--line-soft)] shrink-0 space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[12px] text-[var(--muted)]">
                      {lang === 'en' ? 'Shop output' : 'Ritmo taller'}
                    </span>
                    <span className="text-[14px] font-data font-semibold text-[var(--ink)] tabular">
                      {MONTHLY_SHOP_PARTS} {lang === 'en' ? 'parts' : 'pzas'}
                    </span>
                  </div>
                  <div
                    className="h-[72px] flex items-end gap-2 pt-2"
                    aria-label={
                      lang === 'en'
                        ? '6-month workshop output trend'
                        : 'Evolución mensual de piezas del taller'
                    }
                  >
                    {MONTH_BARS.map((b, i) => {
                      const isCurrent = i === MONTH_BARS.length - 1;
                      const label = lang === 'en' ? b.mEn : b.mEs;
                      return (
                        <div
                          key={b.mEn}
                          title={label}
                          className="flex-1 flex flex-col items-center gap-1 h-full"
                        >
                          <div className="w-full flex-1 flex items-end">
                            <div
                              className={`w-full rounded-t-[4px] transition-colors ${
                                isCurrent
                                  ? 'bg-[var(--brand)]'
                                  : 'bg-[var(--field-border)]'
                              }`}
                              style={{ height: `${b.pct}%` }}
                            />
                          </div>
                          <span className="text-[12px] leading-none text-[var(--faint)]">
                            {label.slice(0, 1)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================
            3. QUIET BOTTOM 6-MONTH PROOF BAR
           ============================================================ */}
        <div className="pt-8 border-t border-[var(--line)] grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-5">
            <p className="text-[15px] font-semibold text-[var(--ink)] leading-snug">
              {lang === 'en'
                ? 'Proven over 6 months on a real workshop floor.'
                : 'Probado durante 6 meses en un taller real.'}
            </p>
            <p className="text-[13px] text-[var(--muted)] mt-1 leading-relaxed">
              {lang === 'en'
                ? 'Simple enough to use from day one — zero onboarding bloat.'
                : 'Tan sencillo que lo usas desde el primer día, sin meses de configuración.'}
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5 sm:gap-0 sm:divide-x sm:divide-[var(--line)]">
            {proofMetrics.map((item, idx) => (
              <div
                key={item.value}
                className={
                  idx === 0
                    ? 'sm:pr-5'
                    : idx === 1
                    ? 'sm:px-5'
                    : 'sm:pl-5'
                }
              >
                <div
                  className={`font-heading font-data text-[28px] sm:text-[34px] font-bold tracking-[-0.025em] tabular leading-none ${
                    item.accent ? 'text-[var(--st-ok)]' : 'text-[var(--ink)]'
                  }`}
                >
                  {item.value}
                </div>
                <div className="text-[12px] sm:text-[13px] text-[var(--muted)] mt-1 leading-snug">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
