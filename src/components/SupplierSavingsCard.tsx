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

  if (
    stats.orderedMultiQuoteCount === 0 &&
    stats.supplierDiscountSavedNet <= 0 &&
    pedidos.length === 0
  ) {
    return null;
  }

  const formulaTooltip =
    lang === 'en'
      ? 'Counts only parts actually ordered with 2+ supplier quotes: highest quote received minus the chosen supplier’s price, both excl. VAT. Single-quote parts count as €0. Discounts off list price are shown separately and never added. “Plan paid X times” divides this total by the monthly plan price excl. VAT.'
      : 'Solo cuenta piezas realmente pedidas con 2 o más presupuestos: presupuesto más alto recibido menos precio del proveedor elegido, ambos sin IVA. Con 1 solo presupuesto el ahorro es 0 €. Los descuentos sobre PVP se muestran aparte y nunca se suman. «Plan pagado X veces» divide este total entre la cuota mensual del plan sin IVA.';

  const paybackText = formatCount(stats.planPaybackMultiplier, 'vez', lang, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  return (
    <section className="tarjeta p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
      {/* Left: Best-Price Supplier Winner (same ordered-only excl.-VAT formula) */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
          <Award className="w-4 h-4 text-[var(--accent)]" />
          <span>
            {lang === 'en'
              ? 'Most frequent best-price supplier'
              : 'Proveedor con mejor precio más frecuente'}
          </span>
        </div>

        {stats.topWinner ? (
          <>
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-[20px] font-bold tracking-[-0.02em] text-[var(--ink)]">
                {stats.topWinner.nombre}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--ink)] font-data text-[12.5px] font-semibold tabular">
                <span className="w-2 h-2 rounded-full bg-[var(--sig-ok)] shrink-0" aria-hidden="true" />
                {formatPct(stats.topWinner.winRate, lang, { maximumFractionDigits: 0 })}{' '}
                {lang === 'en' ? 'win rate' : 'mejor precio'}
              </span>
            </div>
            <p className="text-[13px] text-[var(--muted)] leading-snug">
              {lang === 'en'
                ? `Won best price in ${stats.topWinner.wins} of ${formatCount(
                    stats.topWinner.comparisons,
                    'comparativa',
                    'en'
                  )}, saving ${formatEur(stats.topWinner.savedNet, 'en')} excl. VAT vs highest quotes.`
                : `Ganó el mejor precio en ${stats.topWinner.wins} de ${formatCount(
                    stats.topWinner.comparisons,
                    'comparativa',
                    'es'
                  )}, ahorrando ${formatEur(stats.topWinner.savedNet, 'es')} sin IVA frente a la tarifa más alta.`}
            </p>
          </>
        ) : (
          <p className="text-[13px] text-[var(--muted)] leading-snug">
            {lang === 'en'
              ? 'Order parts with 2+ supplier quotes in Inspections to see which supplier gives the best price most often.'
              : 'Pide piezas con 2 o más presupuestos en Inspecciones para ver qué recambista te da mejor precio más a menudo.'}
          </p>
        )}
      </div>

      {/* Right: Real Comparison Savings vs. Subscription Cost */}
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
                  ? 'How comparison savings are calculated'
                  : 'Cómo se calcula el ahorro real'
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
            {formatEur(stats.comparisonSavingsNet, lang)}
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
            {stats.orderedMultiQuoteCount > 0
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
              ? 'Order parts with 2+ supplier quotes to measure comparison savings (single-quote parts count as €0).'
              : 'Pide piezas con 2 o más presupuestos para medir el ahorro por comparativa (con 1 presupuesto es 0 €).'}
          </p>
          {stats.supplierDiscountSavedNet > 0 && (
            <p className="text-[12px] text-[var(--faint)]">
              {lang === 'en'
                ? `Supplier discounts off list price (separate, not included above): `
                : `Descuento sobre PVP (aparte, no sumado arriba): `}
              <span className="font-data font-medium text-[var(--ink-secondary)] tabular">
                {formatEur(stats.supplierDiscountSavedNet, lang)}
              </span>{' '}
              {lang === 'en' ? 'excl. VAT' : 'sin IVA'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
};
