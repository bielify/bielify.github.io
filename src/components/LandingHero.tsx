import React from 'react';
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

const PROOF_QUOTES = [
  {
    supplier: 'Recambios Levante',
    precio: 345,
    descuento: 20,
    disc: '-20%',
    net: '276,00 €',
    total: '333,96 €',
    diff: '',
    best: true,
  },
  {
    supplier: 'AutoParts Iberia',
    precio: 350,
    descuento: 14,
    disc: '-14%',
    net: '301,00 €',
    total: '364,21 €',
    diff: '+30,25 €',
    best: false,
  },
  {
    supplier: 'Recambios Oficial VAG',
    precio: 350,
    descuento: 10,
    disc: '-10%',
    net: '315,00 €',
    total: '381,15 €',
    diff: '+47,19 €',
    best: false,
  },
];

const HERO_SAVINGS_NET = calculatePartComparisonSavings(
  PROOF_QUOTES,
  netPrice(PROOF_QUOTES[0].precio, PROOF_QUOTES[0].descuento)
);

export const LandingHero: React.FC<LandingHeroProps> = ({
  lang,
  onEnterApp,
  onOpenSignUp,
  onOpenSignIn,
}) => {
  const proofMetrics = [
    {
      value: '250+',
      accent: false,
      label: lang === 'en' ? 'Client cars managed' : 'Coches gestionados',
    },
    {
      value: '400+',
      accent: false,
      label: lang === 'en' ? 'Parts quoted & ordered' : 'Piezas comparadas y pedidas',
    },
    {
      value: lang === 'en' ? '€20,000+' : '20 000+ €',
      accent: true,
      label: lang === 'en' ? 'Saved on parts' : 'Ahorrados en recambios',
    },
  ];

  return (
    <section className="bg-[var(--surface)] pt-12 sm:pt-16 lg:pt-20 pb-16 sm:pb-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* ============================================================
            FIRST SCREEN: 2-COLUMN HERO (HEADLINE + CTAs LEFT | QUOTE PROOF RIGHT)
           ============================================================ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Direct Headline, Short Subheadline, CTAs */}
          <div className="lg:col-span-6 space-y-6">
            <h1 className="font-heading text-[40px] sm:text-[50px] lg:text-[56px] font-bold tracking-[-0.03em] leading-[1.04] text-[var(--ink)] balance">
              {lang === 'en'
                ? 'Every car in your shop, under control'
                : 'Cada coche de tu taller, bajo control'}
            </h1>

            <p className="max-w-[490px] text-[16.5px] sm:text-[18px] text-[var(--ink-secondary)] leading-[1.55] font-normal">
              {lang === 'en'
                ? 'From intake to delivery: know what’s happening with every car and pay less for every part.'
                : 'Desde la recepción hasta la entrega: sabes qué pasa con cada coche y pagas menos por cada pieza.'}
            </p>

            {/* Primary CTA Button + Secondary Sign-In Action for Existing Accounts */}
            <div className="pt-1 space-y-3">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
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
                  onClick={onOpenSignIn}
                  className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap group"
                >
                  <span className="underline decoration-[var(--field-border)] underline-offset-4 group-hover:decoration-[var(--ink)] transition-colors">
                    {lang === 'en'
                      ? 'Already have an account? Sign in'
                      : '¿Ya tienes cuenta? Inicia sesión'}
                  </span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>

              <p className="text-[13px] text-[var(--muted)] leading-relaxed">
                {lang === 'en'
                  ? 'Works alongside your invoicing · No lock-in'
                  : 'Funciona junto a tu facturación · Sin permanencia'}
              </p>
            </div>
          </div>

          {/* Right Column: In-App .tarjeta 3-Supplier Quote Comparison Card */}
          <div className="lg:col-span-6">
            <div className="tarjeta rounded-[var(--radius-card)] border border-[var(--line)] shadow-none overflow-hidden">
              {/* Top Metadata Strip (pure white, matches in-app Inspecciones card header) */}
              <div className="px-5 py-3.5 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Matricula valor="6612 HVB" tamano="sm" />
                  <span className="text-[14px] font-semibold text-[var(--ink)] truncate">
                    Cupra Formentor VZ
                  </span>
                </div>
                <span className="text-[12px] font-data font-medium text-[var(--muted)] tabular">
                  Ref. 5FF807217GRU
                </span>
              </div>

              {/* Part Header + Savings Callout */}
              <div className="px-5 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--ink)] leading-snug">
                    {lang === 'en' ? 'Front bumper' : 'Paragolpes delantero'}
                  </div>
                  <div className="text-[12px] text-[var(--muted)] mt-0.5">
                    {lang === 'en'
                      ? 'Supplier quotes (incl. VAT)'
                      : 'Precios de proveedor (con IVA)'}
                  </div>
                </div>

                <span className="status-led-pill font-data font-semibold text-[var(--ink)] tabular shrink-0">
                  <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
                  <span>
                    {lang === 'en'
                      ? `Save ${formatCompactSavingsEur(HERO_SAVINGS_NET, 'en')} excl. VAT`
                      : `Ahorras ${formatCompactSavingsEur(HERO_SAVINGS_NET, 'es')} sin IVA`}
                  </span>
                </span>
              </div>

              {/* 3 Supplier Quotes List — exact in-app InspeccionesView quote row style */}
              <div className="px-5 pb-4 space-y-2">
                {(() => {
                  const bestVat = withVat(
                    netPrice(PROOF_QUOTES[0].precio, PROOF_QUOTES[0].descuento)
                  );
                  return PROOF_QUOTES.map((q) => {
                    const qNet = netPrice(q.precio, q.descuento);
                    const qVat = withVat(qNet);
                    const deltaVat = Math.max(0, qVat - bestVat);
                    return (
                      <div
                        key={q.supplier}
                        className={`w-full flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 px-3.5 py-2.5 rounded-[8px] text-left transition-all ${
                          q.best
                            ? 'bg-[var(--surface-subtle)] border border-[var(--accent)]'
                            : 'bg-[var(--surface)] border border-[var(--line)]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-4 h-4 rounded-full border-2 grid place-items-center shrink-0 ${
                              q.best
                                ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                                : 'border-[var(--field-border)] bg-[var(--surface)]'
                            }`}
                            aria-hidden="true"
                          >
                            {q.best && (
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div
                              className={`text-[13px] leading-snug truncate ${
                                q.best
                                  ? 'font-semibold text-[var(--ink)]'
                                  : 'font-medium text-[var(--ink-secondary)]'
                              }`}
                            >
                              {q.supplier}
                            </div>
                            <div className="text-[12px] font-data text-[var(--muted)] tabular leading-tight mt-0.5">
                              -{formatPct(q.descuento, lang)} {lang === 'en' ? 'off' : 'dto.'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-2.5 sm:gap-3 shrink-0 pl-6 sm:pl-0">
                          {q.best ? (
                            <span className="status-led-pill">
                              <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
                              <span className="font-semibold text-[var(--ink)]">
                                {lang === 'en' ? 'Best offer' : 'Mejor oferta'}
                              </span>
                            </span>
                          ) : (
                            <span className="font-data text-[12px] font-medium text-[var(--muted)] whitespace-nowrap tabular">
                              +{formatEur(deltaVat, lang)}
                            </span>
                          )}

                          <div className="text-right shrink-0 whitespace-nowrap min-w-[96px]">
                            <div
                              className={`font-data text-[15px] tabular leading-tight whitespace-nowrap ${
                                q.best
                                  ? 'font-semibold text-[var(--ink)]'
                                  : 'font-medium text-[var(--ink-secondary)]'
                              }`}
                            >
                              {formatEur(qVat, lang)}
                            </div>
                            <div className="font-data text-[12px] text-[var(--muted)] tabular mt-0.5">
                              {formatEur(qNet, lang)} {lang === 'en' ? 'excl. VAT' : 'sin IVA'}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>

              {/* Footer Strip (pure white, matches in-app card footer bar) */}
              <div className="border-t border-[var(--line-soft)] px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
                <span className="text-[var(--ink-secondary)] font-medium">
                  {lang === 'en'
                    ? 'Save on one part and the month (€19) pays for itself.'
                    : 'Ahorra en una sola pieza y el mes (19 €) ya está pagado.'}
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

        {/* ============================================================
            SINGLE-PHRASE 6-MONTH PROOF + 3 CLEAN METRICS
           ============================================================ */}
        <div className="mt-16 sm:mt-20 pt-10 sm:pt-12 border-t border-[var(--line)] space-y-8">
          <p className="max-w-[740px] font-heading text-[20px] sm:text-[24px] font-semibold tracking-[-0.02em] text-[var(--ink)] leading-[1.3] balance">
            {lang === 'en'
              ? 'Proven over 6 months on a real shop floor — 5× faster from car intake to parts ordered.'
              : 'Probado durante 6 meses en un taller real — 5 veces más rápido desde la recepción hasta el pedido.'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-0 sm:divide-x sm:divide-[var(--line)]">
            {proofMetrics.map((item, idx) => (
              <div
                key={item.value}
                className={`flex flex-col gap-1 ${
                  idx === 0
                    ? 'sm:pr-8 lg:pr-10'
                    : idx === 1
                    ? 'sm:px-8 lg:px-10'
                    : 'sm:pl-8 lg:pl-10'
                }`}
              >
                <div
                  className={`font-heading font-data text-[34px] sm:text-[40px] font-bold tracking-[-0.025em] tabular leading-none ${
                    item.accent ? 'text-[var(--st-ok)]' : 'text-[var(--ink)]'
                  }`}
                >
                  {item.value}
                </div>
                <div className="text-[13.5px] font-medium text-[var(--muted)] leading-snug">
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
