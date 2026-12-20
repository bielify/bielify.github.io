import React, { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react';
import { Lang } from '../types/bielify';
import { Matricula } from './Matricula';
import {
  PastelTone,
  RampDotLoader,
  RampOrbitalBackdrop,
  useContainerScrollMotion,
  usePrefersReducedMotion,
} from './RampMotion';

interface LandingHeroProps {
  lang: Lang;
  onEnterApp: () => void;
  onOpenSignUp: () => void;
  onScrollToProducts?: () => void;
}

const PROOF_QUOTES = [
  {
    supplier: 'Recambios Levante',
    disc: '-20%',
    lead: '24 h',
    net: '276,00 €',
    total: '333,96 €',
    diff: '',
    best: true,
  },
  {
    supplier: 'AutoParts Iberia',
    disc: '-14%',
    lead: '24 h',
    net: '301,00 €',
    total: '364,21 €',
    diff: '+30,25 €',
    best: false,
  },
  {
    supplier: 'Recambios Oficial VAG',
    disc: '-10%',
    lead: '48 h',
    net: '315,00 €',
    total: '381,15 €',
    diff: '+47,19 €',
    best: false,
  },
];

const METRIC_BG: Record<PastelTone, string> = {
  stone: 'bg-[var(--pastel-stone)]',
  sky: 'bg-[var(--pastel-sky)]',
  sage: 'bg-[var(--pastel-sage)]',
  sand: 'bg-[var(--pastel-sand)]',
  lilac: 'bg-[var(--pastel-lilac)]',
};

const ProofMetricTile: React.FC<{
  value: string;
  title: string;
  detail: string;
  tone: PastelTone;
  accent?: boolean;
  delayMs: number;
}> = ({ value, title, detail, tone, accent, delayMs }) => {
  const { ref, outerStyle } = useContainerScrollMotion(delayMs);

  return (
    <div ref={ref} style={outerStyle}>
      <div
        className={`ramp-card h-full px-6 py-6 flex flex-col justify-between gap-2 ${METRIC_BG[tone]}`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 ramp-dot-grid opacity-40 [mask-image:linear-gradient(to_bottom,#000_0%,transparent_100%)]"
        />
        <div className="relative z-10 space-y-2">
          <div
            className={`font-heading font-data text-[34px] sm:text-[40px] font-bold tracking-[-0.02em] tabular leading-none ${
              accent ? 'text-[var(--st-ok)]' : 'text-[var(--ink)]'
            }`}
          >
            {value}
          </div>
          <div className="text-[15px] font-semibold text-[var(--ink)] leading-snug">
            {title}
          </div>
          <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">
            {detail}
          </p>
        </div>
      </div>
    </div>
  );
};

export const LandingHero: React.FC<LandingHeroProps> = ({
  lang,
  onEnterApp,
  onOpenSignUp,
}) => {
  const reduced = usePrefersReducedMotion();
  // Live Ramp-style animation cycle: 0 = comparing quotes (dot loaders), 1 = best quote resolved, 2 = savings toast floating
  const [heroPhase, setHeroPhase] = useState(1);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reduced || paused) return;
    const id = window.setInterval(() => {
      setHeroPhase((prev) => (prev + 1) % 3);
    }, 2600);
    return () => window.clearInterval(id);
  }, [paused, reduced]);

  const { ref: stageRef, outerStyle: stageStyle, innerParallaxStyle: stageParallax } =
    useContainerScrollMotion(60);

  const proofMetrics: {
    value: string;
    tone: PastelTone;
    accent: boolean;
    title: string;
    detail: string;
  }[] = [
    {
      value: '250+',
      tone: 'stone',
      accent: false,
      title: lang === 'en' ? 'Client inspections' : 'Inspecciones de clientes',
      detail:
        lang === 'en'
          ? 'Real client cars managed from intake to delivery'
          : 'Coches reales gestionados de la recepción a la entrega',
    },
    {
      value: '400+',
      tone: 'sky',
      accent: false,
      title: lang === 'en' ? 'Parts ordered' : 'Piezas pedidas',
      detail:
        lang === 'en'
          ? 'Quoted across suppliers and tracked by license plate'
          : 'Presupuestadas entre recambistas y controladas por matrícula',
    },
    {
      value: '20 000+ €',
      tone: 'sage',
      accent: true,
      title: lang === 'en' ? 'Saved on parts' : 'Ahorrados en recambios',
      detail:
        lang === 'en'
          ? 'Saved in 6 months using live supplier price comparison'
          : 'Ahorrados en 6 meses comparando precios de proveedores',
    },
  ];

  const isResolved = reduced || heroPhase >= 1;
  const showToast = reduced || heroPhase === 2;

  return (
    <section className="relative bg-[var(--surface)] pt-10 sm:pt-14 lg:pt-16 pb-16 sm:pb-24 overflow-hidden">
      {/* Subtle Ramp-style radial dot-matrix canvas backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] ramp-hero-dots"
      />

      <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* ============================================================
            FIRST SCREEN: 2-COLUMN EDITORIAL HERO + ANIMATED PASTEL STAGE
           ============================================================ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Editorial Eyebrow + Two-Tone H1 + CTAs */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="text-[11.5px] font-semibold uppercase tracking-[0.07em] text-[var(--muted)]">
                  {lang === 'en'
                    ? 'Software for body, paint & mechanical shops'
                    : 'Programa para talleres de chapa, pintura y mecánica'}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--pastel-sage)] font-data text-[11.5px] font-semibold text-[var(--st-ok)] tabular">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--sig-ok)]" aria-hidden="true" />
                  {lang === 'en' ? '€20,000+ saved in 6 mo' : '+20 000 € ahorrados en 6 meses'}
                </span>
              </div>

              <h1 className="font-heading text-[40px] sm:text-[50px] lg:text-[56px] font-bold tracking-[-0.028em] leading-[1.04] balance">
                <span className="text-[var(--ink)]">
                  {lang === 'en' ? 'Every car in your shop,' : 'Cada coche de tu taller,'}
                </span>{' '}
                <span className="text-[var(--muted)] font-semibold">
                  {lang === 'en' ? 'under control.' : 'bajo control.'}
                </span>
              </h1>
            </div>

            <p className="max-w-[500px] text-[16.5px] sm:text-[18px] text-[var(--ink-secondary)] leading-[1.55] font-normal">
              {lang === 'en'
                ? 'From intake to delivery: you know what’s happening with every car and pay less for every part.'
                : 'Desde la recepción hasta la entrega: sabes qué pasa con cada coche y pagas menos por cada pieza.'}
            </p>

            {/* Primary Metallic CTA + Warm-Stone Secondary Pill CTA */}
            <div className="pt-1 space-y-3.5">
              <div className="flex flex-wrap items-center gap-3">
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
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-[var(--pastel-stone)] hover:bg-[var(--surface-subtle)] text-[14.5px] font-semibold text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap group"
                >
                  <span>
                    {lang === 'en'
                      ? 'Try demo without sign-up'
                      : 'Ver demo sin registro'}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[var(--muted)] group-hover:text-[var(--ink)] transition-all group-hover:translate-x-0.5" />
                </button>
              </div>

              <p className="text-[13px] text-[var(--muted)] leading-relaxed">
                {lang === 'en'
                  ? 'We’ll help you set it up · Works alongside your invoicing · No lock-in'
                  : 'Te ayudamos a configurarlo · Funciona junto a tu facturación · Sin permanencia'}
              </p>
            </div>
          </div>

          {/* Right Column: Ramp-Style Warm-Stone Pastel Stage + Animated 3-Supplier Proof Window */}
          <div
            ref={stageRef}
            style={stageStyle}
            className="lg:col-span-6"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
          >
            <div className="ramp-card bg-[var(--pastel-stone)] p-4 sm:p-6">
              {/* Subtle dot grid & orbital arcs */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 ramp-dot-grid opacity-55 [mask-image:linear-gradient(to_bottom,#000_0%,rgba(0,0,0,0.45)_60%,transparent_100%)]"
              />
              <RampOrbitalBackdrop className="text-[var(--ink)] opacity-[0.14]" />

              {/* Stage Header + Top-Right Floating White ↗ Button */}
              <div className="relative z-10 flex items-center justify-between gap-3 pb-4">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="status-led-pill !text-[12px]">
                    <span
                      className={`status-led-dot ${
                        isResolved ? 'bg-[var(--sig-ok)]' : 'bg-[var(--sig-act)]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-[var(--ink)]">
                      {isResolved
                        ? lang === 'en'
                          ? 'Best quote matched'
                          : 'Mejor tarifa detectada'
                        : lang === 'en'
                        ? 'Comparing 3 suppliers…'
                        : 'Comparando 3 recambistas…'}
                    </span>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onEnterApp}
                  aria-label={lang === 'en' ? 'Open interactive demo' : 'Abrir demo interactiva'}
                  title={lang === 'en' ? 'Try in demo' : 'Ver en la demo'}
                  className="w-8 h-8 rounded-[8px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_1px_3px_rgba(21,24,36,0.06)] grid place-items-center text-[var(--ink)] shrink-0 transition-transform duration-200 hover:-translate-y-0.5 hover:translate-x-0.5 cursor-pointer"
                >
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>

              {/* Scroll-Linked Parallax Floating Pure-White Proof Window */}
              <div style={stageParallax} className="relative z-10">
                <div className="ramp-window rounded-[14px] overflow-hidden">
                  {/* Top Metadata Strip */}
                  <div className="px-5 py-3 border-b border-[var(--line-soft)] flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Matricula valor="6612 HVB" tamano="sm" />
                      <span className="text-[13px] font-semibold text-[var(--ink)] truncate">
                        Cupra Formentor VZ
                      </span>
                    </div>
                    <span className="text-[11.5px] font-data font-medium text-[var(--muted)] tabular">
                      OEM 5FF807217GRU
                    </span>
                  </div>

                  {/* Part Header + Live Savings Indicator */}
                  <div className="px-5 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-[17px] font-bold tracking-[-0.015em] text-[var(--ink)] leading-snug">
                        {lang === 'en' ? 'Front bumper' : 'Paragolpes delantero'}
                      </div>
                      <div className="text-[12.5px] text-[var(--muted)] mt-0.5">
                        {lang === 'en'
                          ? '3 supplier quotes compared'
                          : '3 precios de recambistas comparados'}
                      </div>
                    </div>

                    <span
                      className={`status-led-pill font-data font-semibold tabular shrink-0 transition-all duration-300 ${
                        isResolved ? 'text-[var(--st-ok)] opacity-100' : 'text-[var(--muted)] opacity-70'
                      }`}
                    >
                      {isResolved ? (
                        <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
                      ) : (
                        <RampDotLoader className="text-[var(--accent)]" />
                      )}
                      <span>
                        {isResolved
                          ? lang === 'en'
                            ? 'Save €47'
                            : 'Ahorras 47 €'
                          : lang === 'en'
                          ? 'Calculating…'
                          : 'Calculando…'}
                      </span>
                    </span>
                  </div>

                  {/* 3 Supplier Quotes List */}
                  <div className="px-5 pb-4 space-y-1.5">
                    {PROOF_QUOTES.map((q, idx) => {
                      const highlight = q.best && isResolved;
                      return (
                        <div
                          key={q.supplier}
                          className={`px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 rounded-[10px] transition-all duration-500 ${
                            highlight
                              ? 'bg-[var(--pastel-sage)] border border-[var(--sig-ok)]/25'
                              : idx === 2
                              ? 'border-t border-[var(--line-soft)] rounded-none'
                              : ''
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-4 h-4 rounded-full border-2 grid place-items-center shrink-0 transition-all duration-300 ${
                                highlight
                                  ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                                  : 'border-[var(--field-border)] bg-[var(--surface)]'
                              }`}
                            >
                              {highlight && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
                            </span>
                            <div className="min-w-0">
                              <div
                                className={`text-[13.5px] leading-snug truncate ${
                                  highlight
                                    ? 'font-bold text-[var(--ink)]'
                                    : 'font-medium text-[var(--ink-secondary)]'
                                }`}
                              >
                                {q.supplier}
                              </div>
                              <div className="text-[11.5px] font-data text-[var(--muted)] tabular">
                                {q.disc} {lang === 'en' ? 'discount' : 'dto.'} · {q.lead}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-6 sm:pl-0">
                            {q.best ? (
                              highlight ? (
                                <span className="status-led-pill !text-[12px]">
                                  <span
                                    className="status-led-dot bg-[var(--sig-ok)]"
                                    aria-hidden="true"
                                  />
                                  <span className="font-semibold text-[var(--ink)]">
                                    {lang === 'en' ? 'Best offer' : 'Mejor oferta'}
                                  </span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--muted)]">
                                  <RampDotLoader className="text-[var(--muted)]" />
                                  <span>{lang === 'en' ? 'Checking' : 'Revisando'}</span>
                                </span>
                              )
                            ) : (
                              <span className="font-data text-[12px] text-[var(--muted)] whitespace-nowrap tabular">
                                {q.diff}
                              </span>
                            )}

                            <div className="text-right min-w-[88px]">
                              <div
                                className={`font-data text-[15px] tabular leading-tight ${
                                  highlight
                                    ? 'font-bold text-[var(--ink)]'
                                    : 'font-medium text-[var(--ink-secondary)]'
                                }`}
                              >
                                {q.total}
                              </div>
                              <div className="font-data text-[11px] text-[var(--muted)] tabular mt-0.5">
                                {q.net} {lang === 'en' ? 'excl. VAT' : 'sin IVA'}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Footer Payoff Strip + Floating Confirmation Toast */}
                  <div className="bg-[var(--surface)] border-t border-[var(--line-soft)] px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                    <span
                      className={`inline-flex items-center gap-2 font-medium transition-colors duration-300 ${
                        showToast ? 'text-[var(--ink)]' : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      {showToast && (
                        <span className="ramp-toast-in w-4 h-4 rounded-full bg-[var(--pastel-sage)] text-[var(--st-ok)] grid place-items-center shrink-0">
                          <Check className="w-3 h-3" strokeWidth={2.8} />
                        </span>
                      )}
                      <span>
                        {lang === 'en'
                          ? 'Save on one part and the month (€19) pays for itself.'
                          : 'Ahorra en una sola pieza y el mes (19 €) ya está pagado.'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={onEnterApp}
                      className="font-semibold text-[var(--ink)] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {lang === 'en' ? 'Try in demo →' : 'Ver en la demo →'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================
            OPEN EDITORIAL 6-MONTH PROOF & 3 PASTEL METRIC CONTAINERS
           ============================================================ */}
        <div className="mt-16 sm:mt-20 pt-10 sm:pt-12 border-t border-[var(--line)] space-y-8">
          <div className="max-w-[820px] space-y-2.5">
            <div className="status-led-pill !text-[12px] uppercase tracking-[0.06em] text-[var(--ink-secondary)]">
              <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
              <span>
                {lang === 'en'
                  ? 'Built & proven daily over 6 months on a real shop floor'
                  : 'Creado y probado día a día durante 6 meses en un taller real'}
              </span>
            </div>
            <h2 className="font-heading text-[24px] sm:text-[28px] lg:text-[32px] font-bold tracking-[-0.022em] leading-[1.18] balance">
              <span className="text-[var(--ink)]">
                {lang === 'en'
                  ? '5× faster from car intake to parts ordered.'
                  : '5× más rápido de la recepción al pedido.'}
              </span>{' '}
              <span className="text-[var(--muted)] font-semibold">
                {lang === 'en'
                  ? 'Every repair, supplier quote, and work order on one screen.'
                  : 'Cada coche, precio de recambio y orden de trabajo en una sola pantalla.'}
              </span>
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
            {proofMetrics.map((item, idx) => (
              <ProofMetricTile
                key={item.value}
                value={item.value}
                title={item.title}
                detail={item.detail}
                tone={item.tone}
                accent={item.accent}
                delayMs={idx * 90}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
