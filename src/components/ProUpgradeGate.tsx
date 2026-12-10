import React from 'react';
import { ArrowRight, Check, Lock } from 'lucide-react';
import { PLANS } from '../data/plans';
import { formatEur } from '../data/seedData';
import { Lang } from '../types/bielify';

interface ProUpgradeGateProps {
  lang: Lang;
  feature: 'analytics' | 'pdf-import';
  onUpgrade: () => void;
  onDismiss?: () => void;
}

export const ProUpgradeGate: React.FC<ProUpgradeGateProps> = ({
  lang,
  feature,
  onUpgrade,
  onDismiss,
}) => {
  const pro = PLANS.pro;

  const title =
    feature === 'analytics'
      ? lang === 'en'
        ? 'Analytics is included in Bielify Pro'
        : 'Análisis está incluido en Bielify Pro'
      : lang === 'en'
      ? 'AI Insurance Appraisal PDF Import requires Bielify Pro'
      : 'La importación de peritaciones PDF requiere Bielify Pro';

  const subtitle =
    feature === 'analytics'
      ? lang === 'en'
        ? 'Your current Starter plan covers daily inspections, parts orders, bodywork sheets, and calendar. Upgrade to Pro to unlock full cost, discount, supplier, and worker analytics.'
        : 'Tu plan actual Taller Base cubre inspecciones, pedidos, hojas de trabajo y calendario. Pasa a Taller Pro para desbloquear el análisis completo de gastos, descuentos, proveedores y operarios.'
      : lang === 'en'
      ? 'Upgrade to Pro to automatically extract vehicle data, insurer claims, OEM part numbers, and bodywork sheets directly from Audatex, GT Motive, or SilverDAT PDFs.'
      : 'Pasa a Taller Pro para extraer automáticamente matrícula, datos del seguro, recambios con referencia OEM y hojas de chapa desde PDFs de Audatex, GT Motive o SilverDAT.';

  const highlights =
    lang === 'en'
      ? [
          'Total parts spend breakdown (list price, net base, 21% VAT)',
          'Effective supplier discount tracking & per-supplier statistics',
          'Per-car-part purchase history & average unit cost',
          'Bodywork completed and active workload by technician',
          'AI insurance appraisal PDF import + CSV summary export',
        ]
      : [
          'Desglose completo de gasto en recambios (PVP, base neta e IVA 21%)',
          'Descuento efectivo por proveedor y estadísticas detalladas por recambista',
          'Histórico de compra y coste medio por tipo de pieza',
          'Carga y volumen de chapa y pintura por trabajador',
          'Importación automática de peritaciones PDF + exportación CSV',
        ];

  return (
    <div className="max-w-2xl mx-auto py-6 sm:py-10 animate-fade-in">
      <section className="bg-[var(--surface)] border border-[var(--line)] rounded-xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-[12px] font-medium text-[var(--muted)]">
            <Lock className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>
              {lang === 'en'
                ? 'Current plan: Starter (€19/mo) · Pro feature'
                : 'Plan actual: Taller Base (19 €/mes) · Función Pro'}
            </span>
          </div>
          <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.02em] text-[var(--ink)] leading-tight balance">
            {title}
          </h1>
          <p className="text-[14px] text-[var(--muted)] leading-relaxed">
            {subtitle}
          </p>
        </div>

        <div className="pt-4 border-t border-[var(--line)] space-y-2.5">
          <div className="text-[13px] font-semibold text-[var(--ink)]">
            {lang === 'en'
              ? 'Included when you switch to Pro'
              : 'Lo que desbloqueas al pasar a Taller Pro'}
          </div>
          <ul className="space-y-2">
            {highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-[13px] text-[var(--ink-secondary)]"
              >
                <Check className="w-4 h-4 text-[var(--st-ok)] shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-5 border-t border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="font-data text-[22px] font-semibold text-[var(--ink)] tabular">
              {formatEur(pro.monthlyEur)}
              <span className="text-[13px] font-normal text-[var(--muted)]">
                {lang === 'en' ? ' / month excl. VAT' : ' / mes + IVA'}
              </span>
            </div>
            <div className="text-[12px] text-[var(--muted)]">
              {lang === 'en'
                ? 'Activates immediately in your workshop workspace.'
                : 'Se activa al instante sin perder ninguno de tus datos.'}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {onDismiss && (
              <button
                type="button"
                onClick={onDismiss}
                className="px-3.5 py-2 rounded-full text-[13px] font-medium text-[var(--muted)] hover:text-[var(--ink)] whitespace-nowrap"
              >
                {lang === 'en' ? 'Not now' : 'Ahora no'}
              </button>
            )}
            <button
              type="button"
              onClick={onUpgrade}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] transition-colors whitespace-nowrap"
            >
              <span>
                {lang === 'en' ? 'Upgrade to Pro' : 'Pasar a Taller Pro'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
