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
  onScrollToProducts?: () => void;
}

const PROOF_QUOTES = [
  {
    supplier: 'Recambios Levante',
    precio: 345,
    descuento: 20,
    disc: '-20%',
    lead: '24 h',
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
    lead: '24 h',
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
    lead: '48 h',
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
}) => {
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
    <section className="bg-[#FFFFFF] pt-10 sm:pt-14 lg:pt-18 pb-16 sm:pb-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* ============================================================
            FIRST SCREEN: 2-COLUMN HERO (HEADLINE + CTAs LEFT | PROOF CARD RIGHT)
           ============================================================ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Eyebrow, Headline, Subheadline, Primary CTA + Secondary Text Link */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3.5">
              <p className="text-[12.5px] font-semibold uppercase tracking-[0.07em] text-[var(--ink-secondary)]">
                {lang === 'en'
                  ? 'Software for body, paint & mechanical shops'
                  : 'Programa para talleres de chapa, pintura y mecánica'}
              </p>
              <h1 className="font-heading text-[38px] sm:text-[48px] lg:text-[54px] font-bold tracking-[-0.025em] leading-[1.06] text-[var(--ink)] balance">
                {lang === 'en'
                  ? 'Every car in your shop, under control'
                  : 'Cada coche de tu taller, bajo control'}
              </h1>
            </div>

            <p className="max-w-[510px] text-[16.5px] sm:text-[18px] text-[var(--ink-secondary)] leading-[1.55] font-normal">
              {lang === 'en'
                ? 'From intake to delivery: you know what’s happening with every car and pay less for every part.'
                : 'Desde la recepción hasta la entrega: sabes qué pasa con cada coche y pagas menos por cada pieza.'}
            </p>

            {/* Primary CTA Button + Secondary Lighter Inline Text Link */}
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
                  onClick={onEnterApp}
                  className="inline-flex items-center gap-1.5 text-[14.5px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap group"
                >
                  <span className="underline decoration-[var(--field-border)] underline-offset-4 group-hover:decoration-[var(--ink)] transition-colors">
                    {lang === 'en'
                      ? 'Try demo without sign-up'
                      : 'Ver demo sin registro'}
                  </span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>

              <p className="text-[13px] text-[var(--muted)] leading-relaxed">
                {lang === 'en'
                  ? 'We’ll help you set it up · Works alongside your invoicing · No lock-in'
                  : 'Te ayudamos a configurarlo · Funciona junto a tu facturación · Sin permanencia'}
              </p>
            </div>
          </div>

          {/* Right Column: Elevated Single-Card 3-Supplier Proof Dossier */}
          <div className="lg:col-span-6">
            <div className="rounded-[16px] bg-[var(--surface)] border border-[#E6E6E6] shadow-[0_12px_36px_rgba(0,0,0,.07)] overflow-hidden">
              {/* Top Metadata Strip */}
              <div className="bg-[var(--surface-subtle)] border-b border-[var(--line)] px-5 py-3 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Matricula valor="6612 HVB" tamano="sm" />
                  <span className="text-[13px] font-semibold text-[var(--ink)] truncate">
                    Cupra Formentor VZ
                  </span>
                </div>
                <span className="text-[12px] font-data font-medium text-[var(--muted)] tabular">
                  OEM 5FF807217GRU
                </span>
              </div>

              {/* Part Header + Prominent Savings Callout */}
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

                <span className="status-led-pill font-data font-semibold text-[var(--ink)] tabular shrink-0">
                  <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
                  <span>
                    {lang === 'en'
                      ? `Save ${formatCompactSavingsEur(HERO_SAVINGS_NET, 'en')} excl. VAT`
                      : `Ahorras ${formatCompactSavingsEur(HERO_SAVINGS_NET, 'es')} sin IVA`}
                  </span>
                </span>
              </div>

              {/* 3 Supplier Quotes List */}
              <div className="px-5 pb-4 space-y-1.5">
                {(() => {
                  const bestVat = withVat(
                    netPrice(PROOF_QUOTES[0].precio, PROOF_QUOTES[0].descuento)
                  );
                  return PROOF_QUOTES.map((q, idx) => {
                    const qNet = netPrice(q.precio, q.descuento);
                    const qVat = withVat(qNet);
                    const deltaVat = Math.max(0, qVat - bestVat);
                    return (
                  <div
                    key={q.supplier}
                    className={`px-3.5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 ${
                      q.best
                        ? 'bg-[var(--surface-subtle)] border border-[var(--accent)] rounded-[10px]'
                        : idx === 2
                        ? 'border-t border-[var(--line-soft)]'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-4 h-4 rounded-full border-2 grid place-items-center shrink-0 ${
                          q.best
                            ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                            : 'border-[var(--field-border)] bg-[var(--surface)]'
                        }`}
                      >
                        {q.best && (
                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div
                          className={`text-[13.5px] leading-snug truncate ${
                            q.best
                              ? 'font-bold text-[var(--ink)]'
                              : 'font-medium text-[var(--ink-secondary)]'
                          }`}
                        >
                          {q.supplier}
                        </div>
                        <div className="text-[12px] font-data text-[var(--muted)] tabular">
                          -{formatPct(q.descuento, lang)} {lang === 'en' ? 'discount' : 'dto.'} · {q.lead}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pl-6 sm:pl-0">
                      {q.best ? (
                        <span className="status-led-pill">
                          <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
                          <span className="font-semibold text-[var(--ink)]">
                            {lang === 'en' ? 'Best offer' : 'Mejor oferta'}
                          </span>
                        </span>
                      ) : (
                        <span className="font-data text-[12px] text-[var(--muted)] whitespace-nowrap tabular">
                          +{formatEur(deltaVat, lang)}
                        </span>
                      )}

                      <div className="text-right min-w-[88px]">
                        <div
                          className={`font-data text-[15px] tabular leading-tight ${
                            q.best
                              ? 'font-bold text-[var(--ink)]'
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

              {/* Footer Payoff Strip */}
              <div className="bg-[var(--surface-subtle)] border-t border-[var(--line)] px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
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
