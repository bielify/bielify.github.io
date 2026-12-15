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

export const BASIC_MONTHLY_EUR = 19;
export const PRO_MONTHLY_EUR = 39;
export const TRIAL_DAYS = 30;
// Yearly billing gives 2 full months free (10 months billed for 12 months of access)
export const ANNUAL_FREE_MONTHS = 2;

export const BASIC_FEATURES: PlanFeatureItem[] = [
  {
    labelEs: 'Coches, inspección y esquema visual de daños (18 zonas)',
    labelEn: 'Cars, intake inspection & visual damage diagram (18 zones)',
    included: true,
  },
  {
    labelEs: 'Piezas + comparativa de precios y descuentos de proveedores',
    labelEn: 'Parts + supplier price and discount comparison',
    included: true,
  },
  {
    labelEs: 'Órdenes de trabajo A4 y ficha con contactos de clientes',
    labelEn: 'Printable A4 work orders & customer contacts',
    included: true,
  },
  {
    labelEs: 'Analítica básica: trabajo realizado por mes',
    labelEn: 'Basic analytics: work done per month',
    included: true,
  },
  {
    labelEs: 'Hasta 3 técnicos en el sistema',
    labelEn: 'Up to 3 technicians in the system',
    included: true,
  },
];

export const PRO_FEATURES: PlanFeatureItem[] = [
  {
    labelEs: 'Todo lo incluido en Basic + técnicos ilimitados',
    labelEn: 'Everything in Basic + unlimited technicians',
    included: true,
  },
  {
    labelEs: 'Cálculo automático de nómina por técnico y tipo de trabajo',
    labelEn: 'Automatic payroll calculation by technician & work type',
    included: true,
  },
  {
    labelEs: 'Exportación de resúmenes para tu gestoría (CSV)',
    labelEn: 'Summary export for your accountant (CSV)',
    included: true,
  },
  {
    labelEs: 'Estadísticas de proveedores, mejor precio y ahorro mensual',
    labelEn: 'Supplier statistics, best-price winners & monthly savings',
    included: true,
  },
  {
    labelEs: 'Analítica avanzada por técnico, proveedor y tendencias',
    labelEn: 'Advanced analytics by technician, supplier & trends',
    included: true,
  },
  {
    labelEs: 'Avisos a clientes por WhatsApp y SMS en 1 clic',
    labelEn: 'Customer notifications via WhatsApp & SMS in 1 click',
    included: true,
  },
  {
    labelEs: 'Fotos de daños en la recepción del coche',
    labelEn: 'Damage photos attached at car intake',
    included: true,
  },
];

export const PLANS: Record<PlanId, PlanDefinition> = {
  starter: {
    id: 'starter',
    nameEs: 'Basic',
    nameEn: 'Basic',
    audienceEs: 'Taller pequeño, 1–3 técnicos. Todo lo esencial con comparativa de precios.',
    audienceEn: 'Small shop, 1–3 technicians. Full car cycle with supplier price comparison.',
    monthlyEur: BASIC_MONTHLY_EUR,
    recommended: false,
    features: BASIC_FEATURES,
  },
  pro: {
    id: 'pro',
    nameEs: 'Pro',
    nameEn: 'Pro',
    audienceEs: 'Taller con equipo. Nómina automática, analítica de ahorro, avisos y fotos.',
    audienceEn: 'Shop with a team. Automatic payroll, savings analytics, notifications & photos.',
    monthlyEur: PRO_MONTHLY_EUR,
    recommended: true,
    features: PRO_FEATURES,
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
    featureEs: 'Para quién es',
    featureEn: 'Who it is for',
    starterEs: 'Taller pequeño, 1–3 técnicos',
    starterEn: 'Small shop, 1–3 technicians',
    proEs: 'Taller con equipo',
    proEn: 'Shop with a team',
    starterIncluded: true,
  },
  {
    featureEs: 'Coches, inspección y esquema de daños',
    featureEn: 'Cars, inspection, damage diagram',
    starterEs: 'Incluido',
    starterEn: 'Included',
    proEs: 'Incluido',
    proEn: 'Included',
    starterIncluded: true,
  },
  {
    featureEs: 'Piezas + comparativa de precios y descuentos',
    featureEn: 'Parts + supplier price and discount comparison',
    starterEs: 'Incluido',
    starterEn: 'Included',
    proEs: 'Incluido',
    proEn: 'Included',
    starterIncluded: true,
  },
  {
    featureEs: 'Órdenes de trabajo y contactos de clientes',
    featureEn: 'Work orders, customer contacts',
    starterEs: 'Incluido',
    starterEn: 'Included',
    proEs: 'Incluido',
    proEn: 'Included',
    starterIncluded: true,
  },
  {
    featureEs: 'Analítica',
    featureEn: 'Analytics',
    starterEs: 'Básica: trabajo por mes',
    starterEn: 'Basic: work done per month',
    proEs: 'Avanzada: técnico, proveedor, tendencias',
    proEn: 'Advanced: by technician, supplier, trends',
    starterIncluded: true,
  },
  {
    featureEs: 'Técnicos en el sistema',
    featureEn: 'Technicians in the system',
    starterEs: 'Hasta 3',
    starterEn: 'Up to 3',
    proEs: 'Ilimitados',
    proEn: 'Unlimited',
    starterIncluded: true,
  },
  {
    featureEs: 'Cálculo automático de nómina',
    featureEn: 'Automatic payroll calculation',
    starterEs: '—',
    starterEn: '—',
    proEs: 'Incluido',
    proEn: 'Included',
    starterIncluded: false,
  },
  {
    featureEs: 'Exportación de resúmenes para gestoría',
    featureEn: 'Summary export for the accountant',
    starterEs: '—',
    starterEn: '—',
    proEs: 'Incluido',
    proEn: 'Included',
    starterIncluded: false,
  },
  {
    featureEs: 'Estadísticas de proveedores y ahorro real',
    featureEn: 'Supplier statistics and money saved',
    starterEs: '—',
    starterEn: '—',
    proEs: 'Incluido',
    proEn: 'Included',
    starterIncluded: false,
  },
  {
    featureEs: 'Avisos a clientes (WhatsApp / SMS)',
    featureEn: 'Customer notifications (WhatsApp / SMS)',
    starterEs: '—',
    starterEn: '—',
    proEs: 'Incluido',
    proEn: 'Included',
    starterIncluded: false,
  },
  {
    featureEs: 'Fotos de daños al recibir el coche',
    featureEn: 'Damage photos at car intake',
    starterEs: '—',
    starterEn: '—',
    proEs: 'Incluido',
    proEn: 'Included',
    starterIncluded: false,
  },
];

export function getPlanPrice(planId: PlanId = 'pro', cycle: BillingCycle = 'monthly') {
  const def = PLANS[planId] || PLANS.pro;
  const baseMonthly = def.monthlyEur;

  if (cycle === 'annual') {
    // 2 months free => 10 months billed per year
    const subtotal = baseMonthly * (12 - ANNUAL_FREE_MONTHS);
    const effectiveMonthly = Math.round((subtotal / 12) * 100) / 100;
    const vat = Math.round(subtotal * 0.21 * 100) / 100;
    const total = Math.round((subtotal + vat) * 100) / 100;
    const annualSavings = baseMonthly * ANNUAL_FREE_MONTHS;
    return {
      baseMonthly,
      effectiveMonthly,
      subtotal,
      vat,
      total,
      annualSavings,
    };
  }

  const subtotal = baseMonthly;
  const effectiveMonthly = baseMonthly;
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

export function getPlanLabel(planId: PlanId, lang: Lang): string {
  const def = PLANS[planId] || PLANS.pro;
  return lang === 'en' ? def.nameEn : def.nameEs;
}
