import { NavSection } from '../types/bielify';

export type TipId =
  | 'inicio.dossier'
  | 'inicio.attention'
  | 'inspecciones.pdf_import'
  | 'inspecciones.compare_quotes'
  | 'pedidos.receive_and_claim'
  | 'trabajos.a4_sheet'
  | 'calendario.to_inspection'
  | 'analisis.erp_export';

export type TipIconName =
  | 'file-text'
  | 'zap'
  | 'file-up'
  | 'scale'
  | 'package-check'
  | 'printer'
  | 'calendar-plus'
  | 'bar-chart';

export type TipInvalidationReason =
  | 'actionPerformed'
  | 'tipClosed'
  | 'displayCountExceeded';

export interface TipLiveContext {
  activeVehiclesCount?: number;
  attentionCount?: number;
  inspectionsCount?: number;
  pendingOrdersCount?: number;
  workOrdersCount?: number;
}

export interface TipRuleContext {
  events: Record<string, number>;
  isInvalidated: (id: TipId) => boolean;
  live: TipLiveContext;
}

export interface TipDefinition {
  id: TipId;
  section: NavSection;
  /** Lower numbers appear first when multiple tips in a section are eligible. */
  priority: number;
  icon: TipIconName;
  titleEs: string;
  titleEn: string;
  messageEs: string;
  messageEn: string;
  actionLabelEs?: string;
  actionLabelEn?: string;
  /** Automatically retire tip after being shown this many distinct sessions if ignored. */
  maxDisplayCount?: number;
  /** Declarative behavioral rule deciding whether this tip should surface right now. */
  isEligible: (ctx: TipRuleContext) => boolean;
}

export const BIELIFY_TIPS: TipDefinition[] = [
  {
    id: 'inicio.dossier',
    section: 'inicio',
    priority: 10,
    icon: 'file-text',
    titleEs: 'Abre la ficha completa de cualquier coche',
    titleEn: 'Open any vehicle’s unified dossier',
    messageEs:
      'Pulsa cualquier vehículo de la tabla para gestionar ubicación, llave, WhatsApp al cliente y exportación CSV.',
    messageEn:
      'Click any vehicle row to manage bay location, key tag, 1-click client WhatsApp, and ERP CSV export.',
    maxDisplayCount: 12,
    isEligible: ({ live }) => (live.activeVehiclesCount ?? 0) > 0,
  },
  {
    id: 'inicio.attention',
    section: 'inicio',
    priority: 20,
    icon: 'zap',
    titleEs: 'Salta directo a lo urgente desde «Requiere atención»',
    titleEn: 'Jump straight to urgent work from here',
    messageEs:
      'Cada fila te lleva al punto exacto para pedir precio, confirmar el recambio o reclamar un pedido retrasado.',
    messageEn:
      'Each row takes you directly to quote a part, confirm an order, or follow up on a delayed shipment.',
    maxDisplayCount: 10,
    isEligible: ({ events, isInvalidated, live }) =>
      (live.attentionCount ?? 0) > 0 &&
      (isInvalidated('inicio.dossier') || (events['section.visit.inicio'] ?? 0) >= 2),
  },
  {
    id: 'inspecciones.pdf_import',
    section: 'inspecciones',
    priority: 10,
    icon: 'file-up',
    titleEs: 'Ahorra tecleo importando la peritación en PDF',
    titleEn: 'Skip manual entry with PDF appraisal import',
    messageEs:
      'Sube un parte de Audatex o GT Motive para extraer piezas y trabajos de carrocería, manteniendo aparte las tarifas del perito.',
    messageEn:
      'Drop an Audatex or GT Motive PDF to extract parts and bodywork while keeping adjuster rates separate from supplier quotes.',
    actionLabelEs: 'Importar PDF',
    actionLabelEn: 'Import PDF',
    maxDisplayCount: 10,
    isEligible: () => true,
  },
  {
    id: 'inspecciones.compare_quotes',
    section: 'inspecciones',
    priority: 20,
    icon: 'scale',
    titleEs: 'Compara recambistas con IVA y pide en un toque',
    titleEn: 'Compare supplier quotes with VAT & order in 1 click',
    messageEs:
      'Despliega un coche para anotar descuentos por proveedor y pulsa «Pedir» para pasar el mejor precio a Pedidos.',
    messageEn:
      'Expand any vehicle to compare supplier discounts with VAT, then click “Order” to move the winner to Orders.',
    maxDisplayCount: 12,
    isEligible: ({ live }) => (live.inspectionsCount ?? 0) > 0,
  },
  {
    id: 'pedidos.receive_and_claim',
    section: 'pedidos',
    priority: 10,
    icon: 'package-check',
    titleEs: 'Marca entregas en un toque y reclama retrasos',
    titleEn: 'Mark deliveries & claim delays via WhatsApp',
    messageEs:
      'Pulsa «Recibido» cuando entre el paquete. Si una pieza supera 5 días en camino, Bielify prepara el WhatsApp al proveedor.',
    messageEn:
      'Tap “Received” when the box arrives. Orders delayed over 5 days are flagged with a ready-to-send supplier WhatsApp.',
    maxDisplayCount: 12,
    isEligible: () => true,
  },
  {
    id: 'trabajos.a4_sheet',
    section: 'trabajos',
    priority: 10,
    icon: 'printer',
    titleEs: 'Imprime una hoja A4 limpia para chapa y cabina',
    titleEn: 'Print a clean 1-page A4 sheet for the bay',
    messageEs:
      'Pulsa «Ver hoja» en cualquier vehículo para imprimir o guardar su PDF A4. Los paneles solo difuminados cuentan como 0,5.',
    messageEn:
      'Tap “View sheet” on any car to preview or save a single-page A4 bay PDF. Blend-only panels automatically count as 0.5.',
    maxDisplayCount: 12,
    isEligible: ({ live }) => (live.workOrdersCount ?? 0) > 0,
  },
  {
    id: 'calendario.to_inspection',
    section: 'calendario',
    priority: 10,
    icon: 'calendar-plus',
    titleEs: 'Pasa de cita a inspección sin volver a escribir',
    titleEn: 'Turn arriving appointments into inspections in 1 click',
    messageEs:
      'Pulsa cualquier día o franja para agendar un coche. Al llegar al taller, usa «Crear inspección» con matrícula y cliente listos.',
    messageEn:
      'Tap any day or time slot to book a drop-off. When the car arrives, click “Create inspection” with plate and client pre-filled.',
    maxDisplayCount: 12,
    isEligible: () => true,
  },
  {
    id: 'analisis.erp_export',
    section: 'analisis',
    priority: 10,
    icon: 'bar-chart',
    titleEs: 'Desglosa descuentos reales y exporta a tu gestoría',
    titleEn: 'Inspect real supplier discounts & export for billing',
    messageEs:
      'Despliega cualquier cabecera para ver el gasto por proveedor y piezas por técnico (difuminado = 0,5), o exporta el CSV.',
    messageEn:
      'Expand any section header to inspect spend per supplier and panels per technician (blend = 0.5), or export the CSV.',
    actionLabelEs: 'Exportar CSV',
    actionLabelEn: 'Export CSV',
    maxDisplayCount: 10,
    isEligible: () => true,
  },
];

export const TIPS_BY_ID: Record<TipId, TipDefinition> = BIELIFY_TIPS.reduce(
  (acc, tip) => {
    acc[tip.id] = tip;
    return acc;
  },
  {} as Record<TipId, TipDefinition>
);
