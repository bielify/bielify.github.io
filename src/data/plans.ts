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

export const SINGLE_PLAN_MONTHLY_EUR = 20;
export const ANNUAL_DISCOUNT_RATE = 0;

export const SINGLE_PLAN_FEATURES: PlanFeatureItem[] = [
  {
    labelEs: 'Tablero diario «Hoy», ubicaciones y control de llaves',
    labelEn: 'Daily "Today" board, bay locations & key tracking',
    included: true,
  },
  {
    labelEs: 'Inspecciones ilimitadas y comparativa de recambistas con IVA',
    labelEn: 'Unlimited inspections & supplier quote comparison incl. VAT',
    included: true,
  },
  {
    labelEs: 'Pedidos agrupados por vehículo con alertas de retraso (+5 días)',
    labelEn: 'Parts orders grouped by car with overdue (+5d) alerts',
    included: true,
  },
  {
    labelEs: 'Hojas A4 de chapa y pintura (esquema 18 zonas y difuminado 0,5)',
    labelEn: 'A4 bodywork sheets (18-zone car schematic & 0.5 blend)',
    included: true,
  },
  {
    labelEs: 'Importación automática de peritaciones PDF (Audatex, GT Motive)',
    labelEn: 'AI insurance appraisal PDF import (Audatex, GT Motive)',
    included: true,
  },
  {
    labelEs: 'Avisos por WhatsApp en 1 clic a clientes y recambistas',
    labelEn: '1-click WhatsApp updates for clients & suppliers',
    included: true,
  },
  {
    labelEs: 'Calendario europeo 24 h, análisis completo y exportación CSV para ERP',
    labelEn: '24h European calendar, full analytics & ERP billing CSV export',
    included: true,
  },
  {
    labelEs: 'Sin límites de coches ni usuarios · Copias de seguridad incluidas',
    labelEn: 'Unlimited cars & team members · Backups included',
    included: true,
  },
];

const UNIFIED_PLAN: PlanDefinition = {
  id: 'pro',
  nameEs: 'Plan Único Taller',
  nameEn: 'All-in-One Workshop',
  audienceEs: 'Todo Bielify desbloqueado por una tarifa plana mensual, sin permanencia.',
  audienceEn: 'Every Bielify feature unlocked for one flat monthly price, cancel anytime.',
  monthlyEur: SINGLE_PLAN_MONTHLY_EUR,
  recommended: true,
  features: SINGLE_PLAN_FEATURES,
};

// Backwards-compatible map so legacy saved plans ('starter' | 'pro') both resolve to the single €20 plan
export const PLANS: Record<PlanId, PlanDefinition> = {
  starter: UNIFIED_PLAN,
  pro: UNIFIED_PLAN,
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

export const PLAN_COMPARISON_ROWS: ComparisonRow[] = [];

export function getPlanPrice(_planId: PlanId = 'pro', _cycle: BillingCycle = 'monthly') {
  const baseMonthly = SINGLE_PLAN_MONTHLY_EUR;
  const effectiveMonthly = baseMonthly;
  const subtotal = baseMonthly;
  const vat = Math.round(subtotal * 0.21 * 100) / 100;
  const total = Math.round((subtotal + vat) * 100) / 100;

  return {
    baseMonthly,
    effectiveMonthly,
    subtotal,
    vat,
    total,
    annualSavings: 0,
  };
}

export function getPlanLabel(_planId: PlanId, lang: Lang): string {
  return lang === 'en' ? UNIFIED_PLAN.nameEn : UNIFIED_PLAN.nameEs;
}
