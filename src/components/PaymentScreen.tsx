import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CreditCard,
  Landmark,
  Lock,
  ShieldCheck,
} from 'lucide-react';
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
  onComplete: (payload: {
    plan: PlanId;
    cycle: BillingCycle;
    workshopName: string;
    email: string;
  }) => void;
}

const inputCls =
  'mt-1 w-full h-10 px-3 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[14px] text-[var(--ink)] placeholder:text-[var(--faint)]';

export const PaymentScreen: React.FC<PaymentScreenProps> = ({
  lang,
  onChangeLang,
  initialPlan,
  initialCycle,
  currentPlan,
  account,
  returnTarget,
  onBack,
  onComplete,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<PlanId>(initialPlan);
  const [cycle, setCycle] = useState<BillingCycle>(initialCycle);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'sepa'>('card');

  const [workshopName, setWorkshopName] = useState(
    account.workshopName || (lang === 'en' ? 'Bielify Auto Workshop' : 'Talleres Bielify')
  );
  const [email, setEmail] = useState(account.email || 'admin@tallerbielify.es');
  const [taxId, setTaxId] = useState('');
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('09 / 28');
  const [cardCvc, setCardCvc] = useState('424');
  const [iban, setIban] = useState('ES91 2100 0418 4502 0005 1332');
  const [formError, setFormError] = useState<string | null>(null);

  const planDef = PLANS[selectedPlan];
  const pricing = getPlanPrice(selectedPlan, cycle);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!workshopName.trim()) {
      setFormError(
        lang === 'en'
          ? 'Please enter your workshop name.'
          : 'Introduce el nombre de tu taller.'
      );
      return;
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError(
        lang === 'en'
          ? 'Please enter a valid billing email address.'
          : 'Introduce un correo de facturación válido.'
      );
      return;
    }

    onComplete({
      plan: selectedPlan,
      cycle,
      workshopName: workshopName.trim(),
      email: email.trim(),
    });
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
      {/* Clean Top Bar */}
      <header className="h-16 border-b border-[var(--line)] bg-[var(--surface)]/95 sticky top-0 z-30">
        <div className="max-w-[1160px] h-full mx-auto px-5 sm:px-8 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onBack}
            className="font-plate text-[22px] font-bold tracking-[0.06em] text-[var(--ink)] whitespace-nowrap shrink-0"
          >
            BIELIFY
          </button>

          <div className="flex items-center gap-5 shrink-0">
            <div className="inline-flex items-center gap-1.5 text-[12px] text-[var(--muted)]">
              <button
                type="button"
                onClick={() => onChangeLang('es')}
                className={`transition-colors ${
                  lang === 'es'
                    ? 'text-[var(--ink)] font-semibold'
                    : 'hover:text-[var(--ink)]'
                }`}
              >
                ES
              </button>
              <span aria-hidden="true">/</span>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`transition-colors ${
                  lang === 'en'
                    ? 'text-[var(--ink)] font-semibold'
                    : 'hover:text-[var(--ink)]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] whitespace-nowrap transition-colors"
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

      {/* Main Checkout Content */}
      <main className="flex-1 w-full max-w-[1160px] mx-auto px-5 sm:px-8 py-10 sm:py-14">
        <div className="mb-8">
          <h1 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] text-[var(--ink)] leading-tight">
            {lang === 'en' ? 'Payment screen' : 'Pantalla de pago'}
          </h1>
          <p className="text-[14px] text-[var(--muted)] mt-1.5 max-w-2xl">
            {lang === 'en'
              ? 'Choose your Bielify workshop plan and billing cadence. Your selected features activate immediately inside the app.'
              : 'Elige tu plan de Bielify y la frecuencia de facturación. Las funciones incluidas se activan al instante dentro del taller.'}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          {/* Left Column: Plan, Billing & Payment Details */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1: Select Plan */}
            <section className="bg-[var(--surface)] border border-[var(--line)] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                  {lang === 'en' ? '01. Select your plan' : '01. Selecciona tu plan'}
                </h2>

                <div
                  className="inline-flex items-center p-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--line)]"
                  role="tablist"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={cycle === 'monthly'}
                    onClick={() => setCycle('monthly')}
                    className={`px-3 py-1 rounded-md text-[12px] whitespace-nowrap transition-colors ${
                      cycle === 'monthly'
                        ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {lang === 'en' ? 'Monthly' : 'Mensual'}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={cycle === 'annual'}
                    onClick={() => setCycle('annual')}
                    className={`px-3 py-1 rounded-md text-[12px] whitespace-nowrap transition-colors ${
                      cycle === 'annual'
                        ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {lang === 'en' ? 'Annual (-15%)' : 'Anual (-15%)'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(['starter', 'pro'] as PlanId[]).map((id) => {
                  const item = PLANS[id];
                  const itemPrice = getPlanPrice(id, cycle);
                  const active = selectedPlan === id;
                  const isCurrent = currentPlan === id && account.signedIn;

                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSelectedPlan(id)}
                      className={`p-4 rounded-xl border text-left transition-colors ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)]/35'
                          : 'border-[var(--line)] bg-[var(--surface)] hover:border-[var(--field-border)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[15px] font-semibold text-[var(--ink)]">
                          {lang === 'en' ? item.nameEn : item.nameEs}
                        </span>
                        <span
                          className={`w-4 h-4 rounded-full border grid place-items-center shrink-0 ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--on-brand)]'
                              : 'border-[var(--field-border)] bg-[var(--surface)]'
                          }`}
                          aria-hidden="true"
                        >
                          {active && (
                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                          )}
                        </span>
                      </div>

                      <div className="mt-2 font-data text-[22px] font-semibold text-[var(--ink)] tabular">
                        {formatEur(itemPrice.effectiveMonthly)}
                        <span className="text-[12px] font-normal text-[var(--muted)]">
                          {lang === 'en' ? ' / mo' : ' / mes'}
                        </span>
                      </div>

                      <p className="mt-1.5 text-[12px] text-[var(--muted)] leading-snug">
                        {lang === 'en' ? item.audienceEn : item.audienceEs}
                      </p>

                      {isCurrent && (
                        <div className="mt-2 text-[11px] font-semibold text-[var(--st-ok)]">
                          {lang === 'en' ? 'Currently active' : 'Plan activo actual'}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Workshop Billing Details */}
            <section className="bg-[var(--surface)] border border-[var(--line)] rounded-xl p-6 space-y-4">
              <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                {lang === 'en' ? '02. Workshop details' : '02. Datos del taller'}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
                  {lang === 'en' ? 'Workshop name' : 'Nombre del taller'} *
                  <input
                    type="text"
                    required
                    value={workshopName}
                    onChange={(e) => setWorkshopName(e.target.value)}
                    placeholder="Talleres Bielify S.L."
                    className={inputCls}
                  />
                </label>

                <label className="text-[13px] font-medium text-[var(--ink-secondary)]">
                  {lang === 'en' ? 'Billing email' : 'Correo de facturación'} *
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@tutaller.es"
                    className={inputCls}
                  />
                </label>
              </div>

              <label className="block text-[13px] font-medium text-[var(--ink-secondary)]">
                {lang === 'en' ? 'VAT / Tax ID (optional)' : 'CIF / NIF (opcional)'}
                <input
                  type="text"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  placeholder="B12345678"
                  className={`${inputCls} font-data uppercase max-w-xs`}
                />
              </label>
            </section>

            {/* Step 3: Payment Method (Interactive Preview) */}
            <section className="bg-[var(--surface)] border border-[var(--line)] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                  {lang === 'en' ? '03. Payment method' : '03. Método de pago'}
                </h2>
                <span className="text-[12px] text-[var(--muted)]">
                  {lang === 'en'
                    ? 'Interactive preview · No real charge'
                    : 'Vista previa interactiva · Sin cobro real'}
                </span>
              </div>

              <div className="inline-flex items-center p-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[13px] whitespace-nowrap transition-colors ${
                    paymentMethod === 'card'
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Card' : 'Tarjeta'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('sepa')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[13px] whitespace-nowrap transition-colors ${
                    paymentMethod === 'sepa'
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Landmark className="w-3.5 h-3.5" />
                  <span>SEPA</span>
                </button>
              </div>

              {paymentMethod === 'card' ? (
                <div className="grid grid-cols-1 sm:grid-cols-6 gap-4">
                  <label className="sm:col-span-6 text-[13px] font-medium text-[var(--ink-secondary)]">
                    {lang === 'en' ? 'Card number' : 'Número de tarjeta'}
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className={`${inputCls} font-data`}
                    />
                  </label>
                  <label className="sm:col-span-3 text-[13px] font-medium text-[var(--ink-secondary)]">
                    {lang === 'en' ? 'Expiration' : 'Caducidad'}
                    <input
                      type="text"
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      className={`${inputCls} font-data`}
                    />
                  </label>
                  <label className="sm:col-span-3 text-[13px] font-medium text-[var(--ink-secondary)]">
                    CVC
                    <input
                      type="text"
                      value={cardCvc}
                      onChange={(e) => setCardCvc(e.target.value)}
                      className={`${inputCls} font-data`}
                    />
                  </label>
                </div>
              ) : (
                <label className="block text-[13px] font-medium text-[var(--ink-secondary)]">
                  IBAN (SEPA)
                  <input
                    type="text"
                    value={iban}
                    onChange={(e) => setIban(e.target.value)}
                    className={`${inputCls} font-data uppercase`}
                  />
                </label>
              )}

              {formError && (
                <p role="alert" className="text-[13px] font-medium text-[var(--st-late)]">
                  {formError}
                </p>
              )}
            </section>
          </div>

          {/* Right Column: Order Summary & Feature Access */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-[var(--surface)] border border-[var(--line)] rounded-xl p-6 space-y-5">
            <div>
              <div className="text-[12px] text-[var(--muted)]">
                {lang === 'en' ? 'Order summary' : 'Resumen de suscripción'}
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2">
                <h2 className="text-[18px] font-semibold text-[var(--ink)]">
                  Bielify {lang === 'en' ? planDef.nameEn : planDef.nameEs}
                </h2>
                <span className="text-[12px] text-[var(--muted)]">
                  {cycle === 'annual'
                    ? lang === 'en'
                      ? 'Billed annually'
                      : 'Facturación anual'
                    : lang === 'en'
                    ? 'Billed monthly'
                    : 'Facturación mensual'}
                </span>
              </div>
            </div>

            <div className="py-4 border-y border-[var(--line)] space-y-2.5 text-[13px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--muted)]">
                  {cycle === 'annual'
                    ? lang === 'en'
                      ? `12 months × ${formatEur(pricing.effectiveMonthly)}`
                      : `12 meses × ${formatEur(pricing.effectiveMonthly)}`
                    : lang === 'en'
                    ? 'Monthly base (excl. VAT)'
                    : 'Base mensual (sin IVA)'}
                </span>
                <span className="font-data text-[var(--ink)] tabular">
                  {formatEur(pricing.subtotal)}
                </span>
              </div>

              {pricing.annualSavings > 0 && (
                <div className="flex items-center justify-between gap-2 text-[var(--st-ok)]">
                  <span>
                    {lang === 'en' ? 'Annual discount (15%)' : 'Ahorro anual (15%)'}
                  </span>
                  <span className="font-data tabular">
                    -{formatEur(pricing.annualSavings)}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--muted)]">
                  {lang === 'en' ? 'VAT (21%)' : 'IVA (21%)'}
                </span>
                <span className="font-data text-[var(--ink)] tabular">
                  {formatEur(pricing.vat)}
                </span>
              </div>

              <div className="pt-2.5 border-t border-[var(--line-soft)] flex items-baseline justify-between gap-2">
                <span className="text-[14px] font-semibold text-[var(--ink)]">
                  {lang === 'en' ? 'Total due today' : 'Total con IVA'}
                </span>
                <span className="font-data text-[20px] font-semibold text-[var(--ink)] tabular">
                  {formatEur(pricing.total)}
                </span>
              </div>
            </div>

            {/* Exact Feature Access List */}
            <div className="space-y-2">
              <div className="text-[12px] font-semibold text-[var(--ink)]">
                {lang === 'en'
                  ? 'Access in your workshop'
                  : 'Acceso en tu taller'}
              </div>
              <ul className="space-y-1.5">
                {planDef.features.map((f) => (
                  <li
                    key={f.labelEn}
                    className={`flex items-start gap-2 text-[12px] ${
                      f.included ? 'text-[var(--ink-secondary)]' : 'text-[var(--faint)]'
                    }`}
                  >
                    {f.included ? (
                      <Check className="w-3.5 h-3.5 text-[var(--st-ok)] shrink-0 mt-0.5" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[var(--faint)] shrink-0 mt-0.5" />
                    )}
                    <span>{lang === 'en' ? f.labelEn : f.labelEs}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-lg bg-[var(--brand)] text-[var(--on-brand)] text-[14px] font-semibold hover:bg-[var(--brand-hover)] transition-colors"
            >
              {lang === 'en'
                ? `Activate ${planDef.nameEn} & enter workshop`
                : `Activar ${planDef.nameEs} y entrar al taller`}
            </button>

            <div className="flex items-center gap-2 text-[11px] text-[var(--muted)]">
              <ShieldCheck className="w-4 h-4 text-[var(--muted)] shrink-0" />
              <span>
                {lang === 'en'
                  ? 'You can switch between Starter and Pro at any time to test locked and unlocked modules.'
                  : 'Puedes cambiar entre Taller Base y Taller Pro en cualquier momento para probar los módulos.'}
              </span>
            </div>
          </aside>
        </form>
      </main>
    </div>
  );
};
