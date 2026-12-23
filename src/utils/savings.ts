import { netPrice } from '../data/seedData';
import { Inspeccion, Lang, Pedido, PiezaInspeccion } from '../types/bielify';
import { plateKey } from './companion';

export interface QuotePriceLike {
  precio: number;
  descuento: number;
  proveedor?: string;
}

export interface SupplierWinStat {
  nombre: string;
  /** Number of ordered parts placed with this supplier. */
  ordersCount: number;
  /** Sum of list prices (PVP, excl. VAT) across this supplier's orders. */
  grossNet: number;
  /** Sum of net prices (excl. VAT) across this supplier's orders. */
  netTotal: number;
  /** Total supplier discount saved (PVP - net, excl. VAT) across all ordered parts from this supplier. */
  discountSavedNet: number;
  /** Weighted effective discount percentage across all ordered parts from this supplier. */
  effectiveDiscountPct: number;
  wins: number;
  comparisons: number;
  winRate: number;
  /** Net comparison savings (excl. VAT) achieved on ordered multi-quote parts where this supplier was chosen. */
  savedNet: number;
}

export interface OrderSavingsSummary {
  /** Sum of (highest quote received - chosen supplier price), both excl. VAT, across ordered parts with 2+ quotes. */
  comparisonSavingsNet: number;
  /** Number of actually ordered parts that had 2 or more quotes. */
  orderedMultiQuoteCount: number;
  /** Total number of ordered parts evaluated. */
  orderedPartsCount: number;
  /** Total supplier discounts saved (PVP - net, excl. VAT) across ALL ordered parts. */
  supplierDiscountSavedNet: number;
  /** Monthly plan price (excl. VAT) used to compute plan payback. */
  planPriceNet: number;
  /** Payback multiplier based on ordered part discounts (falls back to comparison savings when orders have 0% discount). */
  planPaybackMultiplier: number;
  /** Suppliers ranked by total discount saved across all ordered parts (with multi-quote wins and effective discount as tie-breakers). */
  topWinners: SupplierWinStat[];
  topWinner: SupplierWinStat | null;
}

function roundCents(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function foldPartName(value?: string): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function foldPartRef(value?: string): string {
  return (value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function isOrderedInspectionStatus(status?: string): boolean {
  return status === 'pedido' || status === 'en-pedido';
}

function hasAtLeastTwoValidQuotes(pz: PiezaInspeccion): boolean {
  let valid = 0;
  for (const q of pz.precios) {
    if (Number.isFinite(Number(q.precio)) && Number(q.precio) > 0) {
      valid += 1;
      if (valid >= 2) return true;
    }
  }
  return false;
}

/**
 * Shared part-comparison savings formula:
 * - Only parts with 2 or more valid quotes produce comparison savings; a single quote gives 0.
 * - Savings = highest quote received minus chosen supplier's price, both without IVA (net).
 * - Clamped at >= 0 (never negative if a higher-priced quote was chosen).
 */
export function calculatePartComparisonSavings(
  quotes: readonly QuotePriceLike[],
  chosenNetPrice?: number
): number {
  const validNets = quotes
    .filter((q) => Number.isFinite(Number(q.precio)) && Number(q.precio) > 0)
    .map((q) => netPrice(q.precio, q.descuento));

  if (validNets.length < 2) return 0;

  const highestNet = Math.max(...validNets);
  const chosenNet =
    chosenNetPrice !== undefined && Number.isFinite(chosenNetPrice)
      ? chosenNetPrice
      : Math.min(...validNets);

  return Math.max(0, roundCents(highestNet - chosenNet));
}

/**
 * Total supplier discount figure (descuento sobre PVP, excl. VAT) across all ordered parts.
 */
export function calculateSupplierDiscountSaved(
  pedidos: readonly Pick<Pedido, 'precio' | 'descuento'>[]
): number {
  const total = pedidos.reduce((sum, p) => {
    const pvp = Number(p.precio) || 0;
    const net = netPrice(p.precio, p.descuento);
    return sum + Math.max(0, pvp - net);
  }, 0);
  return roundCents(total);
}

/**
 * Calculates "Plan pagado X veces" from net savings and the monthly plan price without IVA.
 */
export function calculatePlanPayback(
  savingsNet: number,
  planPriceNet: number
): number {
  if (
    !Number.isFinite(savingsNet) ||
    savingsNet <= 0 ||
    !Number.isFinite(planPriceNet) ||
    planPriceNet <= 0
  ) {
    return 0;
  }
  return savingsNet / planPriceNet;
}

/**
 * Formats a compact euro savings amount (e.g. "39 €" / "€39" for whole euros, "54,84 €" / "€54.84" with cents).
 */
export function formatCompactSavingsEur(amount: number, lang: Lang): string {
  const rounded = roundCents(Math.max(0, amount));
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 0.005;
  if (lang === 'en') {
    const num = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: isWhole ? 0 : 2,
      maximumFractionDigits: isWhole ? 0 : 2,
    }).format(rounded);
    return `€${num}`;
  }
  const num = new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  }).format(rounded);
  return `${num} €`;
}

/**
 * Computes workshop-wide savings across ALL ordered parts (counting every ordered part's
 * discount off PVP, excl. VAT), best-supplier ranking based on all ordered discounts,
 * plan payback, and multi-quote comparison insight.
 */
export function calculateOrderSavingsSummary({
  inspecciones,
  pedidos,
  planPriceNet,
}: {
  inspecciones: readonly Inspeccion[];
  pedidos: readonly Pedido[];
  planPriceNet: number;
}): OrderSavingsSummary {
  // Primary index: exact (inspId, piezaId) -> PiezaInspeccion
  const byExactKey = new Map<string, PiezaInspeccion>();
  // Tier 1 fallback: inspection parts marked ordered ('pedido' or legacy 'en-pedido')
  const orderedByPlateName = new Map<string, PiezaInspeccion[]>();
  const orderedByPlateRef = new Map<string, PiezaInspeccion[]>();
  // Tier 2 fallback: quoted inspection parts still 'pendiente' (e.g. order created manually in Pedidos)
  const quotedByPlateName = new Map<string, PiezaInspeccion[]>();
  const quotedByPlateRef = new Map<string, PiezaInspeccion[]>();

  const pushToIndex = (
    index: Map<string, PiezaInspeccion[]>,
    key: string,
    pz: PiezaInspeccion
  ) => {
    const list = index.get(key) || [];
    list.push(pz);
    index.set(key, list);
  };

  for (const insp of inspecciones) {
    const pKey = plateKey(insp.matricula);
    for (const pz of insp.piezas) {
      byExactKey.set(`${insp.id}::${pz.id}`, pz);
      if (!pKey) continue;

      const nameFold = foldPartName(pz.nombre);
      const refFold = foldPartRef(pz.referencia);

      if (isOrderedInspectionStatus(pz.estado)) {
        if (nameFold) pushToIndex(orderedByPlateName, `${pKey}::${nameFold}`, pz);
        if (refFold) pushToIndex(orderedByPlateRef, `${pKey}::${refFold}`, pz);
      } else if (hasAtLeastTwoValidQuotes(pz)) {
        if (nameFold) pushToIndex(quotedByPlateName, `${pKey}::${nameFold}`, pz);
        if (refFold) pushToIndex(quotedByPlateRef, `${pKey}::${refFold}`, pz);
      }
    }
  }

  const consumedPiezas = new Set<PiezaInspeccion>();
  const takeFirstUnused = (candidates?: PiezaInspeccion[]): PiezaInspeccion | undefined => {
    if (!candidates || candidates.length === 0) return undefined;
    const match = candidates.find((c) => !consumedPiezas.has(c));
    if (match) consumedPiezas.add(match);
    return match;
  };

  const supplierStats = new Map<
    string,
    {
      nombre: string;
      ordersCount: number;
      grossNet: number;
      netTotal: number;
      discountSavedNet: number;
      wins: number;
      comparisons: number;
      savedNet: number;
    }
  >();

  const getOrCreateSupplier = (rawName: string) => {
    const clean = rawName.trim();
    if (!clean) return null;
    const key = clean.toLowerCase();
    let entry = supplierStats.get(key);
    if (!entry) {
      entry = {
        nombre: clean,
        ordersCount: 0,
        grossNet: 0,
        netTotal: 0,
        discountSavedNet: 0,
        wins: 0,
        comparisons: 0,
        savedNet: 0,
      };
      supplierStats.set(key, entry);
    }
    return entry;
  };

  let comparisonSavingsNet = 0;
  let orderedMultiQuoteCount = 0;

  for (const pedido of pedidos) {
    const pvp = Number(pedido.precio) || 0;
    const chosenNet = netPrice(pvp, pedido.descuento);
    const orderDiscountSaved = Math.max(0, pvp - chosenNet);

    // Count EVERY ordered part and its discount toward its supplier
    const chosenName = (pedido.proveedor || '').trim();
    const chosenEntry = chosenName ? getOrCreateSupplier(chosenName) : null;
    if (chosenEntry) {
      chosenEntry.ordersCount += 1;
      chosenEntry.grossNet = roundCents(chosenEntry.grossNet + pvp);
      chosenEntry.netTotal = roundCents(chosenEntry.netTotal + chosenNet);
      chosenEntry.discountSavedNet = roundCents(
        chosenEntry.discountSavedNet + orderDiscountSaved
      );
    }

    let linkedPieza: PiezaInspeccion | undefined;
    if (pedido.inspId && pedido.piezaId) {
      const exact = byExactKey.get(`${pedido.inspId}::${pedido.piezaId}`);
      if (exact && !consumedPiezas.has(exact)) {
        linkedPieza = exact;
        consumedPiezas.add(exact);
      }
    }
    if (!linkedPieza) {
      const pKey = plateKey(pedido.matricula);
      if (pKey) {
        const nameFold = foldPartName(pedido.pieza);
        const refFold = foldPartRef(pedido.referencia);
        linkedPieza =
          (nameFold ? takeFirstUnused(orderedByPlateName.get(`${pKey}::${nameFold}`)) : undefined) ||
          (refFold ? takeFirstUnused(orderedByPlateRef.get(`${pKey}::${refFold}`)) : undefined) ||
          (nameFold ? takeFirstUnused(quotedByPlateName.get(`${pKey}::${nameFold}`)) : undefined) ||
          (refFold ? takeFirstUnused(quotedByPlateRef.get(`${pKey}::${refFold}`)) : undefined);
      }
    }

    if (!linkedPieza) continue;

    const validQuotes = linkedPieza.precios.filter(
      (q) => Number.isFinite(Number(q.precio)) && Number(q.precio) > 0
    );
    if (validQuotes.length < 2) continue;

    const partSavings = calculatePartComparisonSavings(validQuotes, chosenNet);

    orderedMultiQuoteCount += 1;
    comparisonSavingsNet = roundCents(comparisonSavingsNet + partSavings);

    const lowestNet = Math.min(...validQuotes.map((q) => netPrice(q.precio, q.descuento)));
    const seenSuppliers = new Set<string>();
    const winningKeys = new Set<string>();

    for (const qt of validQuotes) {
      const cleanName = qt.proveedor.trim();
      if (!cleanName) continue;
      const key = cleanName.toLowerCase();
      if (!seenSuppliers.has(key)) {
        seenSuppliers.add(key);
        const entry = getOrCreateSupplier(cleanName);
        if (entry) entry.comparisons += 1;
      }
      if (netPrice(qt.precio, qt.descuento) <= lowestNet + 0.005) {
        winningKeys.add(key);
      }
    }

    if (chosenName && chosenEntry) {
      const chosenKey = chosenName.toLowerCase();
      if (!seenSuppliers.has(chosenKey)) {
        seenSuppliers.add(chosenKey);
        chosenEntry.comparisons += 1;
      }
      chosenEntry.savedNet = roundCents(chosenEntry.savedNet + partSavings);
      if (chosenNet <= lowestNet + 0.005) {
        winningKeys.add(chosenKey);
      }
    }

    for (const winKey of winningKeys) {
      const entry = supplierStats.get(winKey);
      if (entry) entry.wins += 1;
    }
  }

  const topWinners: SupplierWinStat[] = Array.from(supplierStats.values())
    .filter((v) => v.ordersCount > 0 || v.wins > 0)
    .map((v) => ({
      nombre: v.nombre,
      ordersCount: v.ordersCount,
      grossNet: roundCents(v.grossNet),
      netTotal: roundCents(v.netTotal),
      discountSavedNet: roundCents(v.discountSavedNet),
      effectiveDiscountPct:
        v.grossNet > 0 ? Math.round((v.discountSavedNet / v.grossNet) * 1000) / 10 : 0,
      wins: v.wins,
      comparisons: v.comparisons,
      winRate: v.comparisons > 0 ? Math.round((v.wins / v.comparisons) * 100) : 0,
      savedNet: roundCents(v.savedNet),
    }))
    .sort(
      (a, b) =>
        b.discountSavedNet - a.discountSavedNet ||
        b.wins - a.wins ||
        b.effectiveDiscountPct - a.effectiveDiscountPct ||
        b.ordersCount - a.ordersCount
    );

  const supplierDiscountSavedNet = calculateSupplierDiscountSaved(pedidos);
  const paybackBaseNet =
    supplierDiscountSavedNet > 0 ? supplierDiscountSavedNet : comparisonSavingsNet;
  const planPaybackMultiplier = calculatePlanPayback(paybackBaseNet, planPriceNet);

  return {
    comparisonSavingsNet,
    orderedMultiQuoteCount,
    orderedPartsCount: pedidos.length,
    supplierDiscountSavedNet,
    planPriceNet,
    planPaybackMultiplier,
    topWinners,
    topWinner: topWinners[0] || null,
  };
}
