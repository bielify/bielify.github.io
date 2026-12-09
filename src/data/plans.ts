import { BillingCycle, Lang, PlanId } from '../types/bielify';

export interface PlanFeatureItem {
  labelEs: string;
  labelEn: string;
  included: boolean;
}

export interface PlanDefinition {
  id: PlanId;
  nameEs: string;
  nameEn: string;
  audienceEs: string;
  audienceEn: string;
  monthlyEur: number; // Base price excl. VAT
  recommended?: boolean;
  features: PlanFeatureItem[];
}

export const ANNUAL_DISCOUNT_RATE = 0.15;

export const PLANS: Record<PlanId, PlanDefinition> = {
  starter: {
    id: 'starter',
    nameEs: 'Taller Base',
    nameEn: 'Starter',
    audienceEs: 'Para talleres independientes que organizan su día a día',
    audienceEn: 'For independent workshops organizing daily operations',
    monthlyEur: 19,
    features: [
      {
        labelEs: 'Resumen diario e Inspecciones de vehículos',
        labelEn: 'Daily overview & Vehicle inspections',
        included: true,
      },
      {
        labelEs: 'Comparativa de precios de proveedores con IVA',
        labelEn: 'Supplier quote comparison incl. VAT',
        included: true,
      },
      {
        labelEs: 'Pedidos de recambios con archivo por año y mes',
        labelEn: 'Parts orders with year & month archive',
        included: true,
      },
      {
        labelEs: 'Hojas de trabajo de chapa y esquema del vehículo',
        labelEn: 'Bodywork work orders & 18-zone car schematic',
        included: true,
      },
      {
        labelEs: 'Calendario europeo 24 h y copias de seguridad',
        labelEn: '24-hour workshop calendar & local backups',
        included: true,
      },
      {
        labelEs: 'Análisis de gastos, descuentos y rendimiento',
        labelEn: 'Spend, supplier discount & worker analytics',
        included: false,
      },
      {
        labelEs: 'Importación automática de peritaciones PDF con IA',
        labelEn: 'AI insurance appraisal PDF import',
        included: false,
      },
      {
        labelEs: 'Exportación de resúmenes financieros en CSV',
        labelEn: 'Financial summary CSV export',
        included: false,
      },
    ],
  },
  pro: {
    id: 'pro',
    nameEs: 'Taller Pro',
    nameEn: 'Pro',
    audienceEs: 'Para talleres con aseguradoras y control total de márgenes',
    audienceEn: 'For bodyshops working with insurers and tracking margins',
    monthlyEur: 35,
    recommended: true,
    features: [
      {
        labelEs: 'Todo lo incluido en Taller Base sin límites',
        labelEn: 'Everything in Starter with full access',
        included: true,
      },
      {
        labelEs: 'Análisis completo: gasto en piezas y descuentos reales',
        labelEn: 'Full Analytics: total parts spend & supplier discounts',
        included: true,
      },
      {
        labelEs: 'Estadísticas detalladas por proveedor, pieza y trabajador',
        labelEn: 'Per-supplier, per-part & technician bodywork stats',
        included: true,
      },
      {
        labelEs: 'Importación automática de peritaciones PDF (Audatex, GT Motive)',
        labelEn: 'AI insurance appraisal PDF import (Audatex, GT Motive)',
        included: true,
      },
      {
        labelEs: 'Creación automática de Hoja de trabajo desde el PDF',
        labelEn: 'Automatic bodywork work order from appraisal PDF',
        included: true,
      },
      {
        labelEs: 'Exportación de resúmenes financieros en CSV',
        labelEn: 'Financial summary CSV export',
        included: true,
      },
    ],
  },
};

export interface ComparisonRow {
  featureEs: string;
  featureEn: string;
  starterEs: string;
  starterEn: string;
  proEs: string;
  proEn: string;
  starterIncluded: boolean;
}

export const PLAN_COMPARISON_ROWS: ComparisonRow[] = [
  {
    featureEs: 'Inspecciones y comparativa de proveedores',
    featureEn: 'Inspections & supplier quote comparison',
    starterEs: 'Incluido',
    starterEn: 'Included',
    proEs: 'Incluido',
    proEn: 'Included',
    starterIncluded: true,
  },
  {
    featureEs: 'Pedidos de recambios y archivo histórico (año/mes)',
    featureEn: 'Parts orders & historical archive (year/month)',
    starterEs: 'Incluido',
    starterEn: 'Included',
    proEs: 'Incluido',
    proEn: 'Included',
    starterIncluded: true,
  },
  {
    featureEs: 'Hojas de trabajo con esquema de 18 zonas',
    featureEn: 'Work orders with 18-zone bodywork schematic',
    starterEs: 'Incluido',
    starterEn: 'Included',
    proEs: 'Incluido',
    proEn: 'Included',
    starterIncluded: true,
  },
  {
    featureEs: 'Calendario europeo 24 h (08:00–20:00)',
    featureEn: '24-hour European calendar (08:00–20:00)',
    starterEs: 'Incluido',
    starterEn: 'Included',
    proEs: 'Incluido',
    proEn: 'Included',
    starterIncluded: true,
  },
  {
    featureEs: 'Análisis de gasto, descuentos y proveedores',
    featureEn: 'Spend, discount & supplier analytics',
    starterEs: 'Bloqueado',
    starterEn: 'Locked',
    proEs: 'Completo',
    proEn: 'Full access',
    starterIncluded: false,
  },
  {
    featureEs: 'Estadísticas por pieza y chapa por trabajador',
    featureEn: 'Per-part stats & bodywork by technician',
    starterEs: 'Bloqueado',
    starterEn: 'Locked',
    proEs: 'Completo',
    proEn: 'Full access',
    starterIncluded: false,
  },
  {
    featureEs: 'Importación automática de peritaciones PDF (IA)',
    featureEn: 'AI insurance appraisal PDF import',
    starterEs: 'Bloqueado',
    starterEn: 'Locked',
    proEs: 'Ilimitado',
    proEn: 'Unlimited',
    starterIncluded: false,
  },
  {
    featureEs: 'Exportación de resúmenes en CSV',
    featureEn: 'Analytics CSV summary export',
    starterEs: 'Bloqueado',
    starterEn: 'Locked',
    proEs: 'Incluido',
    proEn: 'Included',
    starterIncluded: false,
  },
];

export function getPlanPrice(planId: PlanId, cycle: BillingCycle) {
  const baseMonthly = PLANS[planId].monthlyEur;
  const effectiveMonthly =
    cycle === 'annual'
      ? Math.round(baseMonthly * (1 - ANNUAL_DISCOUNT_RATE) * 100) / 100
      : baseMonthly;
  const subtotal =
    cycle === 'annual'
      ? Math.round(effectiveMonthly * 12 * 100) / 100
      : effectiveMonthly;
  const vat = Math.round(subtotal * 0.21 * 100) / 100;
  const total = Math.round((subtotal + vat) * 100) / 100;
  const annualSavings =
    cycle === 'annual'
      ? Math.round((baseMonthly * 12 - subtotal) * 100) / 100
      : 0;

  return {
    baseMonthly,
    effectiveMonthly,
    subtotal,
    vat,
    total,
    annualSavings,
  };
}

export function getPlanLabel(planId: PlanId, lang: Lang): string {
  return lang === 'en' ? PLANS[planId].nameEn : PLANS[planId].nameEs;
}
