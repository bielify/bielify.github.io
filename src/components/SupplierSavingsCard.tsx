import React, { useMemo } from 'react';
import { Award, TrendingUp } from 'lucide-react';
import { PRO_MONTHLY_EUR } from '../data/plans';
import { formatEur, netPrice, withVat } from '../data/seedData';
import { Inspeccion, Lang, Pedido } from '../types/bielify';

interface SupplierSavingsCardProps {
  inspecciones: Inspeccion[];
  pedidos: Pedido[];
  lang: Lang;
}

export const SupplierSavingsCard: React.FC<SupplierSavingsCardProps> = ({
  inspecciones,
  pedidos,
  lang,
}) => {
  const stats = useMemo(() => {
    const winCounts = new Map<string, { wins: number; comparisons: number; savedVat: number }>();
    let totalComparedParts = 0;
    let totalQuoteSpreadSaved = 0;

    for (const insp of inspecciones) {
      for (const pz of insp.piezas) {
        if (pz.precios.length < 2) continue;
        totalComparedParts += 1;
        const ranked = [...pz.precios].sort(
          (a, b) => netPrice(a.precio, a.descuento) - netPrice(b.precio, b.descuento)
        );
        const best = ranked[0];
        const worst = ranked[ranked.length - 1];
        const spreadVat = Math.max(
          0,
          withVat(netPrice(worst.precio, worst.descuento)) -
            withVat(netPrice(best.precio, best.descuento))
        );
        totalQuoteSpreadSaved += spreadVat;

        const seenInPart = new Set<string>();
        for (const qt of ranked) {
          const name = qt.proveedor.trim();
          if (!name || seenInPart.has(name)) continue;
          seenInPart.add(name);
          const entry = winCounts.get(name) || { wins: 0, comparisons: 0, savedVat: 0 };
          entry.comparisons += 1;
          winCounts.set(name, entry);
        }

        const winnerEntry = winCounts.get(best.proveedor.trim());
        if (winnerEntry) {
          winnerEntry.wins += 1;
          winnerEntry.savedVat += spreadVat;
        }
      }
    }

    const topWinners = Array.from(winCounts.entries())
      .map(([nombre, v]) => ({
        nombre,
        wins: v.wins,
        comparisons: v.comparisons,
        winRate: v.comparisons > 0 ? Math.round((v.wins / v.comparisons) * 100) : 0,
        savedVat: v.savedVat,
      }))
      .sort((a, b) => b.wins - a.wins || b.winRate - a.winRate);

    // Discount savings from actual orders (current month & all orders)
    const currentMonth = new Date().toISOString().slice(0, 7);
    const monthDiscountSaved = pedidos
      .filter((p) => (p.fechaPedido || '').startsWith(currentMonth))
      .reduce((sum, p) => sum + Math.max(0, p.precio - netPrice(p.precio, p.descuento)), 0);

    const allDiscountSaved = pedidos.reduce(
      (sum, p) => sum + Math.max(0, p.precio - netPrice(p.precio, p.descuento)),
      0
    );

    const effectiveSaved = totalQuoteSpreadSaved + allDiscountSaved;

    const roiMultiplier = effectiveSaved > 0 ? effectiveSaved / PRO_MONTHLY_EUR : 0;

    return {
      topWinner: topWinners[0] || null,
      topWinners: topWinners.slice(0, 3),
      totalComparedParts,
      totalQuoteSpreadSaved,
      monthDiscountSaved,
      allDiscountSaved,
      effectiveSaved,
      roiMultiplier,
    };
  }, [inspecciones, pedidos]);

  if (stats.totalComparedParts === 0 && stats.allDiscountSaved <= 0) return null;

  return (
    <section className="tarjeta p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
      {/* Left: Best-Price Supplier Winner */}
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
              <span className="inline-flex items-center gap-1.5 text-[var(--st-ok)] font-data text-[12.5px] font-semibold tabular">
                <span className="w-2 h-2 rounded-full bg-[var(--sig-ok)] shrink-0" aria-hidden="true" />
                {stats.topWinner.winRate}% {lang === 'en' ? 'win rate' : 'mejor precio'}
              </span>
            </div>
            <p className="text-[13px] text-[var(--muted)] leading-snug">
              {lang === 'en'
                ? `Won best price in ${stats.topWinner.wins} of ${stats.topWinner.comparisons} multi-quote comparisons, saving ${formatEur(stats.topWinner.savedVat)} vs highest quotes.`
                : `Ganó el mejor precio en ${stats.topWinner.wins} de ${stats.topWinner.comparisons} comparativas, ahorrando ${formatEur(stats.topWinner.savedVat)} frente a la tarifa más alta.`}
            </p>
          </>
        ) : (
          <p className="text-[13px] text-[var(--muted)] leading-snug">
            {lang === 'en'
              ? 'Add 2+ supplier quotes to a part in Inspections to track which supplier gives the best price most often.'
              : 'Añade 2 o más precios a una pieza en Inspecciones para ver qué recambista te da mejor precio más a menudo.'}
          </p>
        )}
      </div>

      {/* Right: Savings & Subscription Payback */}
      <div className="md:border-l md:border-[var(--line-soft)] md:pl-6 space-y-2.5">
        <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)]">
          <TrendingUp className="w-4 h-4 text-[var(--st-ok)]" />
          <span>
            {lang === 'en'
              ? 'Savings vs. subscription cost'
              : 'Ahorro real frente a la suscripción'}
          </span>
        </div>

        <div className="flex items-baseline gap-2.5 flex-wrap">
          <span className="font-data text-[24px] font-bold tracking-tight text-[var(--st-ok)] tabular leading-none">
            {formatEur(stats.effectiveSaved)}
          </span>
          {stats.roiMultiplier >= 1 && (
            <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)] text-[12.5px] font-semibold">
              <span className="w-2 h-2 rounded-full bg-[var(--sig-ok)] shrink-0" aria-hidden="true" />
              {lang === 'en'
                ? `Paid for Pro ${stats.roiMultiplier.toFixed(1)}× over`
                : `Plan Pro pagado ${stats.roiMultiplier.toFixed(1).replace('.', ',')}× veces`}
            </span>
          )}
        </div>

        <p className="text-[13px] text-[var(--muted)] leading-snug">
          {stats.totalQuoteSpreadSaved > 0
            ? lang === 'en'
              ? `${formatEur(stats.totalQuoteSpreadSaved)} saved comparing supplier quotes + ${formatEur(stats.allDiscountSaved)} in order discounts.`
              : `${formatEur(stats.totalQuoteSpreadSaved)} ahorrados comparando presupuestos + ${formatEur(stats.allDiscountSaved)} en descuentos de pedidos.`
            : lang === 'en'
            ? `Saved via supplier discounts across your orders — showing how Bielify pays for itself.`
            : `Ahorrado mediante descuentos de proveedores en tus pedidos — el software se paga solo.`}
        </p>
      </div>
    </section>
  );
};
