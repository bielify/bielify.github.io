import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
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
  const [formulaPinned, setFormulaPinned] = useState(false);
  const [formulaHovered, setFormulaHovered] = useState(false);
  const formulaOpen = formulaPinned || formulaHovered;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number } | null>(null);

  const updateTooltipPos = useCallback(() => {
    const triggerEl = triggerRef.current;
    if (!triggerEl || typeof window === 'undefined') return;
    const triggerRect = triggerEl.getBoundingClientRect();
    const tipRect = tooltipRef.current?.getBoundingClientRect();
    const margin = 12;
    const gap = 8;
    const maxAllowedWidth = Math.max(180, window.innerWidth - margin * 2);
    const width =
      tipRect && tipRect.width > 0 ? tipRect.width : Math.min(320, maxAllowedWidth);
    const height = tipRect && tipRect.height > 0 ? tipRect.height : 96;

    const maxLeft = Math.max(margin, window.innerWidth - width - margin);
    const left = Math.max(margin, Math.min(triggerRect.right - width, maxLeft));

    const spaceAbove = triggerRect.top - margin;
    const spaceBelow = window.innerHeight - triggerRect.bottom - margin;
    const placeAbove = spaceAbove >= height + gap || spaceAbove >= spaceBelow;
    const rawTop = placeAbove ? triggerRect.top - height - gap : triggerRect.bottom + gap;
    const maxTop = Math.max(margin, window.innerHeight - height - margin);
    const top = Math.max(margin, Math.min(rawTop, maxTop));

    setTooltipPos({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (!formulaOpen) {
      setTooltipPos(null);
      return;
    }
    updateTooltipPos();
  }, [formulaOpen, updateTooltipPos]);

  useEffect(() => {
    if (!formulaOpen || typeof window === 'undefined') return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        (triggerRef.current?.contains(target) || tooltipRef.current?.contains(target))
      ) {
        return;
      }
      setFormulaPinned(false);
      setFormulaHovered(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFormulaPinned(false);
        setFormulaHovered(false);
      }
    };
    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', updateTooltipPos, true);
    window.addEventListener('resize', updateTooltipPos);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', updateTooltipPos, true);
      window.removeEventListener('resize', updateTooltipPos);
    };
  }, [formulaOpen, updateTooltipPos]);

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
    <section className="tarjeta tarjeta-sin-inset p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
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
                <span className="status-led-pill font-data font-semibold tabular">
                  <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
                  <span>
                    {formatPct(stats.topWinner.effectiveDiscountPct, lang, {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })}{' '}
                    {lang === 'en' ? 'effective disc.' : 'dto. efectivo'}
                  </span>
                </span>
              ) : stats.topWinner.winRate > 0 ? (
                <span className="status-led-pill font-data font-semibold tabular">
                  <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
                  <span>
                    {formatPct(stats.topWinner.winRate, lang, { maximumFractionDigits: 0 })}{' '}
                    {lang === 'en' ? 'win rate' : 'mejor precio'}
                  </span>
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
      <div className="border-t border-[var(--line)] md:border-t-0 md:border-l pt-4 md:pt-0 md:pl-6 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
            <TrendingUp className="w-4 h-4 text-[var(--st-ok)]" />
            <span>
              {lang === 'en'
                ? 'Savings vs. subscription cost'
                : 'Ahorro real frente a la suscripción'}
            </span>
          </div>

          <div
            className="relative"
            onMouseEnter={() => setFormulaHovered(true)}
            onMouseLeave={() => setFormulaHovered(false)}
          >
            <button
              ref={triggerRef}
              type="button"
              data-compact-control=""
              onClick={() => setFormulaPinned((v) => !v)}
              aria-expanded={formulaOpen}
              aria-label={
                lang === 'en'
                  ? 'How savings and best supplier are calculated'
                  : 'Cómo se calculan el ahorro y el mejor proveedor'
              }
              className={`inline-flex items-center justify-center w-6 h-6 rounded-full transition-colors cursor-pointer ${
                formulaOpen
                  ? 'text-[var(--ink)] bg-[var(--surface-subtle)]'
                  : 'text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)]'
              }`}
            >
              <Info className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            {formulaOpen &&
              typeof document !== 'undefined' &&
              createPortal(
                <div
                  ref={tooltipRef}
                  role="tooltip"
                  style={{
                    position: 'fixed',
                    zIndex: 60,
                    top: tooltipPos ? `${tooltipPos.top}px` : 0,
                    left: tooltipPos ? `${tooltipPos.left}px` : 0,
                    visibility: tooltipPos ? 'visible' : 'hidden',
                  }}
                  className="no-print w-72 sm:w-80 max-w-[calc(100vw-24px)] rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-popover)] px-3.5 py-2.5 text-[12px] leading-snug text-[var(--ink-secondary)] font-normal normal-case tracking-normal animate-fade-in"
                >
                  {formulaTooltip}
                </div>,
                document.body
              )}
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
            <span className="status-led-pill font-semibold">
              <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
              <span>
                {lang === 'en'
                  ? `Plan paid ${paybackText}`
                  : `Plan pagado ${paybackText}`}
              </span>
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
