import React from 'react';
import { ArrowLeft, Check, Clock } from 'lucide-react';
import { getPlanPrice, PLANS } from '../data/plans';
import { formatEur } from '../data/seedData';
import {
  BillingCycle,
  Lang,
  PlanId,
  WorkshopAccount,
} from '../types/bielify';

interface PaymentScreenProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  initialPlan: PlanId;
  initialCycle: BillingCycle;
  currentPlan: PlanId;
  account: WorkshopAccount;
  returnTarget: 'landing' | 'app';
  onBack: () => void;
}

export const PaymentScreen: React.FC<PaymentScreenProps> = ({
  lang,
  onChangeLang,
  returnTarget,
  onBack,
}) => {
  const planDef = PLANS.pro;
  const pricing = getPlanPrice('pro', 'monthly');

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
      {/* Clean Top Bar */}
      <header className="h-16 border-b border-[var(--line)] bg-[var(--surface)]/95 sticky top-0 z-30">
        <div className="max-w-[1160px] h-full mx-auto px-5 sm:px-8 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onBack}
            className="font-heading text-[22px] font-bold tracking-[-0.025em] text-[var(--ink)] whitespace-nowrap shrink-0 cursor-pointer hover:underline underline-offset-4"
          >
            Bielify
          </button>

          <div className="flex items-center gap-5 shrink-0">
            <div className="inline-flex items-center gap-1.5 text-[12px] text-[var(--muted)]">
              <button
                type="button"
                onClick={() => onChangeLang('es')}
                className={`px-2 py-1 rounded-full transition-colors cursor-pointer ${
                  lang === 'es'
                    ? 'text-[var(--ink)] font-semibold bg-[var(--surface-subtle)]'
                    : 'hover:text-[var(--ink)]'
                }`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2 py-1 rounded-full transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'text-[var(--ink)] font-semibold bg-[var(--surface-subtle)]'
                    : 'hover:text-[var(--ink)]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] whitespace-nowrap transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>
                {returnTarget === 'app'
                  ? lang === 'en'
                    ? 'Back to workshop'
                    : 'Volver al taller'
                  : lang === 'en'
                  ? 'Back to home'
                  : 'Volver al inicio'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1160px] mx-auto px-5 sm:px-8 py-10 sm:py-14">
        <div className="mb-8">
          <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.025em] text-[var(--ink)] leading-tight">
            {lang === 'en' ? 'One simple subscription' : 'Una única suscripción'}
          </h1>
          <p className="text-[14.5px] text-[var(--muted)] mt-1.5 max-w-2xl">
            {lang === 'en'
              ? 'Test everything in the free demo first. When you are ready, one flat monthly plan includes every feature with no limits.'
              : 'Prueba todo primero en la demo gratuita. Cuando quieras usarlo en tu taller, una sola cuota mensual incluye todas las funciones sin límites.'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Included features & billing notice */}
          <div className="lg:col-span-7 space-y-6">
            <section className="tarjeta p-6 sm:p-7 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center h-6 px-3 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                    {lang === 'en' ? 'All features included' : 'Todo incluido'}
                  </span>
                  <h2 className="text-[22px] font-bold text-[var(--ink)] mt-3">
                    {lang === 'en' ? planDef.nameEn : planDef.nameEs}
                  </h2>
                  <p className="text-[13.5px] text-[var(--muted)] mt-1">
                    {lang === 'en' ? planDef.audienceEn : planDef.audienceEs}
                  </p>
                </div>
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--line-soft)]">
                {planDef.features.map((feat) => (
                  <li
                    key={feat.labelEn}
                    className="flex items-start gap-2.5 text-[13.5px] text-[var(--ink-secondary)]"
                  >
                    <span className="w-5 h-5 rounded-full bg-[var(--st-ok-bg)] text-[var(--st-ok)] grid place-items-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3" strokeWidth={2.5} />
                    </span>
                    <span>{lang === 'en' ? feat.labelEn : feat.labelEs}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Online payment notice */}
            <section role="note" className="tarjeta p-6 space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--accent)] shrink-0" />
                <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                  {lang === 'en' ? 'Online payment: coming soon' : 'Pago online: muy pronto'}
                </h2>
              </div>
              <p className="text-[14px] text-[var(--muted)] leading-relaxed">
                {lang === 'en'
                  ? 'You can’t subscribe online yet. We’re finishing the connection with a secure payment provider. Until then, Bielify won’t ask you for card or bank details and won’t charge you anything.'
                  : 'Todavía no se puede contratar online. Estamos terminando la conexión con un proveedor de pagos seguro. Hasta entonces, Bielify no te pedirá datos de tarjeta ni de banco y no te cobrará nada.'}
              </p>
            </section>
          </div>

          {/* Right Column: Flat €20 Summary */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 tarjeta p-6 sm:p-7 space-y-5">
            <div>
              <div className="text-[12px] text-[var(--muted)]">
                {lang === 'en' ? 'Monthly summary' : 'Resumen mensual'}
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <h2 className="text-[18px] font-bold text-[var(--ink)]">
                  Bielify · {lang === 'en' ? planDef.nameEn : planDef.nameEs}
                </h2>
                <span className="text-[12px] text-[var(--muted)]">
                  {lang === 'en' ? 'Monthly' : 'Mensual'}
                </span>
              </div>
            </div>

            <div className="py-4 border-y border-[var(--line)] space-y-2.5 text-[13.5px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--muted)]">
                  {lang === 'en' ? 'Base monthly fee' : 'Cuota mensual base'}
                </span>
                <span className="font-data font-medium text-[var(--ink)] tabular">
                  {formatEur(pricing.subtotal)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--muted)]">
                  {lang === 'en' ? 'VAT (21%)' : 'IVA (21 %)'}
                </span>
                <span className="font-data font-medium text-[var(--ink)] tabular">
                  {formatEur(pricing.vat)}
                </span>
              </div>
              <div className="pt-2.5 border-t border-[var(--line-soft)] flex items-baseline justify-between gap-2">
                <span className="font-semibold text-[var(--ink)]">
                  {lang === 'en' ? 'Total per month' : 'Total al mes'}
                </span>
                <span className="font-data text-[24px] font-bold text-[var(--ink)] tabular">
                  {formatEur(pricing.total)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onBack}
              className="w-full h-11 px-5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[14px] font-semibold transition-colors cursor-pointer"
            >
              {returnTarget === 'app'
                ? lang === 'en'
                  ? 'Continue testing in demo'
                  : 'Seguir probando en la demo'
                : lang === 'en'
                ? 'Back to landing page'
                : 'Volver a la portada'}
            </button>

            <p className="text-[12px] text-[var(--muted)] text-center leading-relaxed">
              {lang === 'en'
                ? 'No lock-in contract · Cancel anytime · Unlimited cars & team users'
                : 'Sin permanencia · Cancela cuando quieras · Coches y usuarios ilimitados'}
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
};
