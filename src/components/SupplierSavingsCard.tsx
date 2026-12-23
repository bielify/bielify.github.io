import React, { useMemo, useState } from 'react';
import { Award, Info, TrendingUp } from 'lucide-react';
import { PLANS } from '../data/plans';
import { Inspeccion, Lang, Pedido, PlanId } from '../types/bielify';
import { formatCount, formatEur, formatPct } from '../utils/format';
import { calculateOrderSavingsSummary } from '../utils/savings';

interface SupplierSavingsCardProps {
  inspecciones: Inspeccion[];
  pedidos: Pedido[];
  plan?: PlanId;
  lang: Lang;
}

export const SupplierSavingsCard: React.FC<SupplierSavingsCardProps> = ({
  inspecciones,
  pedidos,
  plan = 'pro',
  lang,
}) => {
  const [formulaOpen, setFormulaOpen] = useState(false);

  const planPriceNet = PLANS[plan]?.monthlyEur ?? PLANS.pro.monthlyEur;

  const stats = useMemo(
    () =>
      calculateOrderSavingsSummary({
        inspecciones,
        pedidos,
        planPriceNet,
      }),
    [inspecciones, pedidos, planPriceNet]
  );

  if (pedidos.length === 0) {
    return null;
  }

  const headlineSavedNet =
    stats.supplierDiscountSavedNet > 0
      ? stats.supplierDiscountSavedNet
      : stats.comparisonSavingsNet;

  const formulaTooltip =
    lang === 'en'
      ? 'Automatically totals the supplier discount off list price (PVP minus net, excl. VAT) across every ordered part, and ranks suppliers by total discount saved. “Plan paid X times” divides this total by the monthly plan price excl. VAT.'
      : 'Suma automáticamente el descuento sobre PVP (PVP menos neto, sin IVA) de cada pieza pedida y define el mejor proveedor según el ahorro total acumulado. «Plan pagado X veces» divide este total entre la cuota mensual del plan sin IVA.';

  const paybackText = formatCount(stats.planPaybackMultiplier, 'vez', lang, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  return (
    <section className="tarjeta p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
      {/* Left: Best Supplier (defined by discounts across all ordered parts) */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
          <Award className="w-4 h-4 text-[var(--accent)]" />
          <span>
            {lang === 'en'
              ? 'Best supplier by discounts'
              : 'Mejor proveedor por descuentos'}
          </span>
        </div>

        {stats.topWinner ? (
          <>
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-[20px] font-bold tracking-[-0.02em] text-[var(--ink)]">
                {stats.topWinner.nombre}
              </span>
              {stats.topWinner.effectiveDiscountPct > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-[var(--ink)] font-data text-[12.5px] font-semibold tabular">
                  <span className="w-2 h-2 rounded-full bg-[var(--sig-ok)] shrink-0" aria-hidden="true" />
                  {formatPct(stats.topWinner.effectiveDiscountPct, lang, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}{' '}
                  {lang === 'en' ? 'effective disc.' : 'dto. efectivo'}
                </span>
              ) : stats.topWinner.winRate > 0 ? (
                <span className="inline-flex items-center gap-1.5 text-[var(--ink)] font-data text-[12.5px] font-semibold tabular">
                  <span className="w-2 h-2 rounded-full bg-[var(--sig-ok)] shrink-0" aria-hidden="true" />
                  {formatPct(stats.topWinner.winRate, lang, { maximumFractionDigits: 0 })}{' '}
                  {lang === 'en' ? 'win rate' : 'mejor precio'}
                </span>
              ) : null}
            </div>
            <p className="text-[13px] text-[var(--muted)] leading-snug">
              {stats.topWinner.discountSavedNet > 0
                ? lang === 'en'
                  ? `Saved ${formatEur(stats.topWinner.discountSavedNet, 'en')} excl. VAT in discounts across ${formatCount(
                      stats.topWinner.ordersCount,
                      'pedido',
                      'en'
                    )}${
                      stats.topWinner.wins > 0
                        ? ` · best price in ${stats.topWinner.wins} of ${formatCount(
                            stats.topWinner.comparisons,
                            'comparativa',
                            'en'
                          )}.`
                        : '.'
                    }`
                  : `Ahorro de ${formatEur(stats.topWinner.discountSavedNet, 'es')} sin IVA en descuentos (${formatCount(
                      stats.topWinner.ordersCount,
                      'pedido',
                      'es'
                    )})${
                      stats.topWinner.wins > 0
                        ? ` · mejor precio en ${stats.topWinner.wins} de ${formatCount(
                            stats.topWinner.comparisons,
                            'comparativa',
                            'es'
                          )}.`
                        : '.'
                    }`
                : stats.topWinner.wins > 0
                ? lang === 'en'
                  ? `Won best price in ${stats.topWinner.wins} of ${formatCount(
                      stats.topWinner.comparisons,
                      'comparativa',
                      'en'
                    )}, saving ${formatEur(stats.topWinner.savedNet, 'en')} excl. VAT vs highest quotes.`
                  : `Ganó el mejor precio en ${stats.topWinner.wins} de ${formatCount(
                      stats.topWinner.comparisons,
                      'comparativa',
                      'es'
                    )}, ahorrando ${formatEur(stats.topWinner.savedNet, 'es')} sin IVA frente a la tarifa más alta.`
                : lang === 'en'
                ? `${formatCount(stats.topWinner.ordersCount, 'pedido', 'en')} placed (add supplier discounts to track savings automatically).`
                : `${formatCount(stats.topWinner.ordersCount, 'pedido', 'es')} registrados (añade el descuento de proveedor para calcular el ahorro automáticamente).`}
            </p>
          </>
        ) : (
          <p className="text-[13px] text-[var(--muted)] leading-snug">
            {lang === 'en'
              ? 'Place parts orders with supplier discounts to identify your best supplier automatically.'
              : 'Registra pedidos con descuento de proveedor para identificar automáticamente tu mejor recambista.'}
          </p>
        )}
      </div>

      {/* Right: All Ordered Part Discounts vs. Subscription Cost */}
      <div className="md:border-l md:border-[var(--line-soft)] md:pl-6 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
            <TrendingUp className="w-4 h-4 text-[var(--st-ok)]" />
            <span>
              {lang === 'en'
                ? 'Savings vs. subscription cost'
                : 'Ahorro real frente a la suscripción'}
            </span>
          </div>

          <div className="relative group/formula">
            <button
              type="button"
              onClick={() => setFormulaOpen((v) => !v)}
              onBlur={() => setFormulaOpen(false)}
              aria-expanded={formulaOpen}
              aria-label={
                lang === 'en'
                  ? 'How savings and best supplier are calculated'
                  : 'Cómo se calculan el ahorro y el mejor proveedor'
              }
              className="inline-flex items-center justify-center w-6 h-6 rounded-full text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            >
              <Info className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <div
              role="tooltip"
              className={`no-print absolute right-0 bottom-full mb-2 z-40 w-72 sm:w-80 rounded-[12px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_12px_28px_rgba(13,15,18,0.14)] px-3.5 py-2.5 text-[12px] leading-snug text-[var(--ink-secondary)] font-normal normal-case tracking-normal transition-all duration-150 ${
                formulaOpen
                  ? 'opacity-100 translate-y-0 pointer-events-auto'
                  : 'opacity-0 translate-y-1 pointer-events-none group-hover/formula:opacity-100 group-hover/formula:translate-y-0 group-focus-within/formula:opacity-100 group-focus-within/formula:translate-y-0'
              }`}
            >
              {formulaTooltip}
            </div>
          </div>
        </div>

        <div className="flex items-baseline gap-2.5 flex-wrap">
          <span className="font-data text-[24px] font-bold tracking-tight text-[var(--st-ok)] tabular leading-none">
            {formatEur(headlineSavedNet, lang)}
          </span>
          <span className="text-[12px] text-[var(--muted)] font-medium">
            {lang === 'en' ? 'excl. VAT' : 'sin IVA'}
          </span>
          {stats.planPaybackMultiplier >= 1 && (
            <span className="inline-flex items-center gap-1.5 text-[var(--ink)] text-[12.5px] font-semibold">
              <span className="w-2 h-2 rounded-full bg-[var(--sig-ok)] shrink-0" aria-hidden="true" />
              {lang === 'en'
                ? `Plan paid ${paybackText}`
                : `Plan pagado ${paybackText}`}
            </span>
          )}
        </div>

        <div className="space-y-1 text-[13px] text-[var(--muted)] leading-snug">
          <p>
            {stats.supplierDiscountSavedNet > 0
              ? lang === 'en'
                ? `Discounts across ${formatCount(
                    stats.orderedPartsCount,
                    'piezaPedida',
                    'en'
                  )} (plan: ${formatEur(stats.planPriceNet, 'en')}/mo excl. VAT).`
                : `Descuentos acumulados en ${formatCount(
                    stats.orderedPartsCount,
                    'piezaPedida',
                    'es'
                  )} (plan: ${formatEur(stats.planPriceNet, 'es')}/mes sin IVA).`
              : stats.orderedMultiQuoteCount > 0
              ? lang === 'en'
                ? `Comparing quotes across ${formatCount(
                    stats.orderedMultiQuoteCount,
                    'piezaPedida',
                    'en'
                  )} (plan: ${formatEur(stats.planPriceNet, 'en')}/mo excl. VAT).`
                : `Comparando presupuestos en ${formatCount(
                    stats.orderedMultiQuoteCount,
                    'piezaPedida',
                    'es'
                  )} (plan: ${formatEur(stats.planPriceNet, 'es')}/mes sin IVA).`
              : lang === 'en'
              ? 'Add supplier discounts or compare quotes on ordered parts to measure savings automatically.'
              : 'Añade descuentos de proveedor o compara presupuestos en tus pedidos para medir el ahorro automáticamente.'}
          </p>
          {stats.supplierDiscountSavedNet > 0 &&
            stats.orderedMultiQuoteCount > 0 &&
            stats.comparisonSavingsNet > 0 && (
              <p className="text-[12px] text-[var(--faint)]">
                {lang === 'en'
                  ? `Quote comparisons (${formatCount(
                      stats.orderedMultiQuoteCount,
                      'piezaPedida',
                      'en'
                    )}): `
                  : `Comparando presupuestos (${formatCount(
                      stats.orderedMultiQuoteCount,
                      'piezaPedida',
                      'es'
                    )}): `}
                <span className="font-data font-medium text-[var(--ink-secondary)] tabular">
                  {formatEur(stats.comparisonSavingsNet, lang)}
                </span>{' '}
                {lang === 'en' ? 'excl. VAT vs highest quotes' : 'sin IVA menos que la tarifa más alta'}
              </p>
            )}
        </div>
      </div>
    </section>
  );
};
