import { IVA_RATE, netPrice, withVat } from '../data/seedData';
import { CotizacionProveedor, EstadoPiezaInsp, Inspeccion } from '../types/bielify';
import { calculatePartComparisonSavings } from './savings';

export interface InspectionBudgetLine {
  piezaId: string;
  nombre: string;
  referencia?: string;
  nota?: string;
  estado: EstadoPiezaInsp;
  hasQuote: boolean;
  chosenQuote: CotizacionProveedor | null;
  quoteCount: number;
  pvp: number;
  descuento: number;
  net: number;
  vat: number;
  totalVat: number;
  comparisonSavingsNet: number;
}

export interface InspectionBudget {
  lines: InspectionBudgetLine[];
  totalParts: number;
  quotedCount: number;
  unquotedCount: number;
  grossSubtotal: number;
  discountTotal: number;
  netSubtotal: number;
  vatRate: number;
  vatAmount: number;
  totalWithVat: number;
  comparisonSavingsNet: number;
}

function roundCents(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

/**
 * Single source of truth for an inspection's parts total & budget breakdown.
 * Uses the user's selected quote per part (if any) or the lowest net quote by default.
 * Totals follow Spanish quote/invoice rounding:
 *   Base imponible = sum of net line amounts (rounded to cents)
 *   IVA (21 %)     = round(Base imponible * 0.21)
 *   Total con IVA  = Base imponible + IVA
 */
export function calculateInspectionBudget(
  insp: Pick<Inspeccion, 'piezas'>,
  selectedQuotesByPart: Record<string, string> = {}
): InspectionBudget {
  const lines: InspectionBudgetLine[] = [];
  let quotedCount = 0;
  let grossSubtotal = 0;
  let discountTotal = 0;
  let netSubtotal = 0;
  let comparisonSavingsNet = 0;

  for (const pz of insp.piezas) {
    const validQuotes = pz.precios
      .filter((q) => Number.isFinite(Number(q.precio)) && Number(q.precio) > 0)
      .sort((a, b) => netPrice(a.precio, a.descuento) - netPrice(b.precio, b.descuento));

    const selectedId = selectedQuotesByPart[pz.id];
    const chosenQuote =
      validQuotes.find((q) => q.id === selectedId) || validQuotes[0] || null;

    if (!chosenQuote) {
      lines.push({
        piezaId: pz.id,
        nombre: pz.nombre,
        referencia: pz.referencia,
        nota: pz.nota,
        estado: pz.estado,
        hasQuote: false,
        chosenQuote: null,
        quoteCount: 0,
        pvp: 0,
        descuento: 0,
        net: 0,
        vat: 0,
        totalVat: 0,
        comparisonSavingsNet: 0,
      });
      continue;
    }

    const pvp = roundCents(Number(chosenQuote.precio) || 0);
    const descuento = Number(chosenQuote.descuento) || 0;
    const net = roundCents(netPrice(pvp, descuento));
    const totalVat = roundCents(withVat(net));
    const vat = roundCents(totalVat - net);
    const partSavings = calculatePartComparisonSavings(validQuotes, net);

    quotedCount += 1;
    grossSubtotal = roundCents(grossSubtotal + pvp);
    discountTotal = roundCents(discountTotal + Math.max(0, pvp - net));
    netSubtotal = roundCents(netSubtotal + net);
    comparisonSavingsNet = roundCents(comparisonSavingsNet + partSavings);

    lines.push({
      piezaId: pz.id,
      nombre: pz.nombre,
      referencia: pz.referencia,
      nota: pz.nota,
      estado: pz.estado,
      hasQuote: true,
      chosenQuote,
      quoteCount: validQuotes.length,
      pvp,
      descuento,
      net,
      vat,
      totalVat,
      comparisonSavingsNet: partSavings,
    });
  }

  const vatAmount = roundCents(netSubtotal * IVA_RATE);
  const totalWithVat = roundCents(netSubtotal + vatAmount);

  return {
    lines,
    totalParts: insp.piezas.length,
    quotedCount,
    unquotedCount: insp.piezas.length - quotedCount,
    grossSubtotal,
    discountTotal,
    netSubtotal,
    vatRate: IVA_RATE,
    vatAmount,
    totalWithVat,
    comparisonSavingsNet,
  };
}
