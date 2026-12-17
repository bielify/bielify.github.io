import React, { useState } from 'react';
import { ArrowLeft, Check, CreditCard, Loader2, ShieldCheck, Tag } from 'lucide-react';
import { getPlanPrice, PLANS } from '../data/plans';
import { formatEur } from '../data/seedData';
import type { RedeemPromoResult } from '../services/supabase';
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
  onEnterApp?: () => void;
  onActivatePlan?: (plan: PlanId, cycle: BillingCycle, promoCode?: string) => void;
  onRedeemPromo?: (code: string) => Promise<RedeemPromoResult>;
}

export const PaymentScreen: React.FC<PaymentScreenProps> = ({
  lang,
  onChangeLang,
  initialPlan,
  initialCycle,
  account,
  returnTarget,
  onBack,
  onEnterApp,
  onActivatePlan,
  onRedeemPromo,
}) => {
  const [selectedPlan, setSelectedPlan] = useState<PlanId>(initialPlan || 'pro');
  const [cycle, setCycle] = useState<BillingCycle>(initialCycle || 'monthly');
  const [showPromo, setShowPromo] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [redeemedResult, setRedeemedResult] = useState<RedeemPromoResult | null>(null);
  const [cardHolder, setCardHolder] = useState(account.workshopName || '');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvc, setCardCvc] = useState('');
  const [activated, setActivated] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const normalizedPromo = promoCode.trim().toUpperCase();
  const selectedDef = PLANS[selectedPlan];
  const selectedPricing = getPlanPrice(selectedPlan, cycle);

  const handleRedeemPromo = async () => {
    setPromoError(null);
    setErrorMsg(null);
    if (normalizedPromo.length < 4) {
      setPromoError(
        lang === 'en'
          ? 'Enter a valid access code.'
          : 'Introduce un código de acceso válido.'
      );
      return;
    }
    if (!onRedeemPromo) {
      setPromoError(
        lang === 'en'
          ? 'Sign in to your workshop account first to redeem a private code.'
          : 'Inicia sesión en tu taller primero para canjear un código privado.'
      );
      return;
    }

    setCheckingPromo(true);
    try {
      const res = await onRedeemPromo(normalizedPromo);
      if (res.ok) {
        setRedeemedResult(res);
        setActivated(true);
      } else if (res.error === 'not_authenticated' || res.error === 'not_configured') {
        setPromoError(
          lang === 'en'
            ? 'Sign in to your workshop account first to redeem a private code.'
            : 'Inicia sesión primero en tu taller para canjear un código privado.'
        );
      } else if (res.error === 'rpc_missing') {
        setPromoError(
          lang === 'en'
            ? 'Promo code validation is not enabled on Supabase yet.'
            : 'La validación de códigos aún no está activada en Supabase.'
        );
      } else {
        setPromoError(
          lang === 'en'
            ? 'Invalid or expired code.'
            : 'Código no válido o caducado.'
        );
      }
    } finally {
      setCheckingPromo(false);
    }
  };

  const handleStartTrial = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setPromoError(null);

    if (showPromo && normalizedPromo.length > 0) {
      await handleRedeemPromo();
      return;
    }

    const digits = cardNumber.replace(/\D/g, '');
    if (digits.length < 12) {
      setErrorMsg(
        lang === 'en'
          ? 'Enter a valid card number to start your free 30-day trial, or redeem a private access code.'
          : 'Introduce un número de tarjeta válido para empezar tus 30 días gratis, o canjea un código de acceso.'
      );
      return;
    }

    setActivated(true);
    onActivatePlan?.(selectedPlan, cycle);
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
      {/* Clean Top Bar */}
      <header className="h-16 border-b border-[var(--line)] bg-[var(--surface)]/95 sticky top-0 z-30">
        <div className="max-w-[1160px] h-full mx-auto px-5 sm:px-8 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onBack}
            className="font-logo text-[28px] sm:text-[32px] text-[var(--ink)] leading-none whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
          >
            BIELIFY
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
      <main className="flex-1 w-full max-w-[1160px] mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div>
            <h1 className="text-[28px] sm:text-[36px] font-bold tracking-[-0.025em] text-[var(--ink)] leading-tight">
              {lang === 'en'
                ? 'Start your free month on Pro'
                : 'Empieza tu mes gratis en Pro'}
            </h1>
            <p className="text-[14.5px] text-[var(--muted)] mt-1.5 max-w-2xl">
              {lang === 'en'
                ? 'Your first 30 days include full Pro features with guided setup. At the end of the trial, pick your plan — if you do nothing, you move to Basic (€19/mo) automatically.'
                : 'Los primeros 30 días incluyen todas las funciones Pro con ayuda para arrancar. Al terminar el mes eliges plan — si no eliges, pasas a Basic (19 €/mes) automáticamente.'}
            </p>
          </div>

          {/* Monthly / Yearly (2 months free) Toggle */}
          <div
            className="inline-flex items-center p-1 rounded-full bg-[var(--surface)] border border-[var(--line)] self-start sm:self-auto shrink-0"
            role="group"
            aria-label={lang === 'en' ? 'Billing cycle' : 'Ciclo de facturación'}
          >
            <button
              type="button"
              onClick={() => setCycle('monthly')}
              className={`px-4 py-1.5 rounded-full text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                cycle === 'monthly'
                  ? 'bg-[var(--brand)] text-[var(--on-brand)] font-semibold'
                  : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
              }`}
            >
              {lang === 'en' ? 'Monthly' : 'Mensual'}
            </button>
            <button
              type="button"
              onClick={() => setCycle('annual')}
              className={`px-4 py-1.5 rounded-full text-[13px] transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                cycle === 'annual'
                  ? 'bg-[var(--brand)] text-[var(--on-brand)] font-semibold'
                  : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
              }`}
            >
              <span>{lang === 'en' ? 'Yearly' : 'Anual'}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                  cycle === 'annual'
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--st-ok-bg)] text-[var(--st-ok)]'
                }`}
              >
                {lang === 'en' ? '2 months free' : '2 meses gratis'}
              </span>
            </button>
          </div>
        </div>

        {/* Two Plan Cards (Basic €19 & Pro €39 — each includes 30-day free trial) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(['starter', 'pro'] as PlanId[]).map((planKey) => {
            const def = PLANS[planKey];
            const pr = getPlanPrice(planKey, cycle);
            const active = selectedPlan === planKey;

            return (
              <div
                key={planKey}
                onClick={() => setSelectedPlan(planKey)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedPlan(planKey);
                  }
                }}
                className={`tarjeta p-6 sm:p-7 flex flex-col justify-between gap-6 transition-all cursor-pointer ${
                  active
                    ? 'ring-2 ring-[var(--brand)] shadow-[0_14px_38px_-14px_rgba(13,15,18,0.16)]'
                    : 'ring-1 ring-black/[0.08] hover:ring-black/[0.16]'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[var(--ink)]">
                        {lang === 'en' ? def.nameEn : def.nameEs}
                      </h2>
                      <p className="text-[13.5px] text-[var(--muted)] mt-1">
                        {lang === 'en' ? def.audienceEn : def.audienceEs}
                      </p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full border-2 grid place-items-center shrink-0 mt-1 ${
                        active
                          ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                          : 'border-[var(--field-border)] bg-[var(--surface)]'
                      }`}
                    >
                      {active && <Check className="w-3 h-3" strokeWidth={3} />}
                    </span>
                  </div>

                  <div className="pb-4 border-b border-[var(--line-soft)]">
                    <div className="flex items-baseline gap-2">
                      <span className="font-data text-[36px] font-bold tracking-[-0.01em] text-[var(--ink)] tabular leading-none">
                        {formatEur(pr.effectiveMonthly)}
                      </span>
                      <span className="text-[13px] text-[var(--muted)]">
                        {lang === 'en' ? '/ mo excl. VAT' : '/ mes + IVA'}
                      </span>
                    </div>
                    <div className="mt-1.5 text-[12px] text-[var(--muted)] font-data tabular">
                      {cycle === 'annual'
                        ? lang === 'en'
                          ? `${formatEur(pr.subtotal)}/yr billed annually · Save ${formatEur(pr.annualSavings)}`
                          : `${formatEur(pr.subtotal)}/año facturado anual · Ahorras ${formatEur(pr.annualSavings)}`
                        : lang === 'en'
                        ? `Total with 21% VAT: ${formatEur(pr.total)}/mo after free month`
                        : `Total con IVA 21 %: ${formatEur(pr.total)}/mes tras el mes gratis`}
                    </div>
                  </div>

                  <ul className="space-y-2.5">
                    {def.features.map((feat) => (
                      <li
                        key={feat.labelEn}
                        className="flex items-start gap-2.5 text-[13.5px] text-[var(--ink-secondary)] leading-snug"
                      >
                        <span className="w-4.5 h-4.5 rounded-full bg-[var(--st-ok-bg)] text-[var(--st-ok)] grid place-items-center shrink-0 mt-0.5">
                          <Check className="w-3 h-3" strokeWidth={2.5} />
                        </span>
                        <span>{lang === 'en' ? feat.labelEn : feat.labelEs}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedPlan(planKey);
                    document
                      .getElementById('bielify-trial-checkout')
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  className={`w-full h-11 px-5 rounded-full text-[14px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)]'
                      : 'border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[var(--ink)]'
                  }`}
                >
                  {lang === 'en' ? 'Start free month' : 'Empezar mes gratis'}
                </button>
              </div>
            );
          })}
        </div>

        {/* Trial Activation & Card / Meeting Promo Code Form */}
        <section
          id="bielify-trial-checkout"
          className="tarjeta p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          {activated ? (
            <div className="lg:col-span-12 py-6 text-center max-w-lg mx-auto space-y-4">
              <div className="w-12 h-12 rounded-full bg-[var(--st-ok-bg)] text-[var(--st-ok)] grid place-items-center mx-auto">
                <Check className="w-6 h-6" strokeWidth={2.5} />
              </div>
              <h2 className="text-[22px] font-bold text-[var(--ink)]">
                {redeemedResult?.unlimited
                  ? lang === 'en'
                    ? 'Full Pro access is active!'
                    : '¡Acceso Pro completo activado!'
                  : lang === 'en'
                  ? 'Your free Pro trial is active!'
                  : '¡Tu mes gratis en Pro ya está activo!'}
              </h2>
              <p className="text-[14px] text-[var(--muted)] leading-relaxed">
                {redeemedResult
                  ? redeemedResult.unlimited
                    ? lang === 'en'
                      ? 'Private access code applied — full Pro access unlocked on your workshop with no card required.'
                      : 'Código privado aplicado — acceso completo en Pro activado en tu taller sin tarjeta.'
                    : lang === 'en'
                    ? `Private code applied — ${redeemedResult.grantsDays ?? 30} days of full Pro unlocked with no card required today.`
                    : `Código privado aplicado — ${redeemedResult.grantsDays ?? 30} días gratis en Pro activados sin tarjeta.`
                  : lang === 'en'
                  ? `€0.00 charged today. Selected plan after trial: ${selectedDef.nameEn} (${formatEur(selectedPricing.effectiveMonthly)}/mo + VAT). We’ll send a reminder email before your trial ends.`
                  : `0,00 € cobrados hoy. Plan elegido tras el mes gratis: ${selectedDef.nameEs} (${formatEur(selectedPricing.effectiveMonthly)}/mes + IVA). Te enviaremos un recordatorio por email antes de finalizar.`}
              </p>
              <button
                type="button"
                onClick={onEnterApp || onBack}
                className="inline-flex items-center justify-center h-11 px-7 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[14px] font-semibold cursor-pointer"
              >
                {lang === 'en' ? 'Enter my workshop' : 'Entrar a mi taller'}
              </button>
            </div>
          ) : (
            <>
              <form onSubmit={handleStartTrial} className="lg:col-span-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[18px] font-bold text-[var(--ink)]">
                      {lang === 'en'
                        ? 'Activate 30-day free trial'
                        : 'Activar 30 días gratis'}
                    </h2>
                    <p className="text-[13px] text-[var(--muted)] mt-0.5">
                      {lang === 'en'
                        ? '€0.00 charged today. Reminder email sent before your free month ends.'
                        : '0,00 € hoy. Te enviamos un aviso por correo antes de que acabe el mes gratis.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowPromo((v) => !v);
                      setPromoError(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer"
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'en'
                        ? 'Have a promo code?'
                        : '¿Tienes un código promo?'}
                    </span>
                  </button>
                </div>

                {showPromo && (
                  <div className="p-4 rounded-[12px] bg-[var(--surface)] border border-[var(--line)] space-y-2.5">
                    <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                      {lang === 'en'
                        ? 'Private access / promo code (no card needed)'
                        : 'Código privado de acceso o promoción (sin tarjeta)'}
                      <div className="mt-1.5 flex items-center gap-2">
                        <input
                          type="text"
                          value={promoCode}
                          onChange={(e) => {
                            setPromoCode(e.target.value);
                            if (promoError) setPromoError(null);
                          }}
                          placeholder={
                            lang === 'en' ? 'Enter your code' : 'Introduce tu código'
                          }
                          autoComplete="off"
                          className="flex-1 h-9 px-3 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13.5px] font-data uppercase text-[var(--ink)]"
                        />
                        <button
                          type="button"
                          onClick={() => void handleRedeemPromo()}
                          disabled={checkingPromo || normalizedPromo.length < 4}
                          className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[12.5px] font-semibold disabled:opacity-45 transition-colors cursor-pointer shrink-0"
                        >
                          {checkingPromo && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>
                            {checkingPromo
                              ? lang === 'en'
                                ? 'Checking…'
                                : 'Validando…'
                              : lang === 'en'
                              ? 'Apply code'
                              : 'Canjear'}
                          </span>
                        </button>
                      </div>
                    </label>
                    {promoError && (
                      <div className="text-[12px] font-medium text-[var(--st-late)]">
                        {promoError}
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-3.5">
                  <label className="block text-[13px] font-medium text-[var(--ink-secondary)]">
                    {lang === 'en' ? 'Cardholder / Workshop name' : 'Titular o nombre del taller'}
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder={lang === 'en' ? 'Bielify Auto Workshop' : 'Talleres Bielify SL'}
                      className="mt-1 w-full h-10 px-3 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[14px] text-[var(--ink)]"
                    />
                  </label>

                  <label className="block text-[13px] font-medium text-[var(--ink-secondary)]">
                    {lang === 'en' ? 'Card number' : 'Número de tarjeta'}
                    <div className="relative mt-1">
                      <CreditCard className="w-4 h-4 text-[var(--faint)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        inputMode="numeric"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4532 •••• •••• 1234"
                        className="w-full h-10 pl-9 pr-3 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[14px] font-data text-[var(--ink)]"
                      />
                    </div>
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block text-[13px] font-medium text-[var(--ink-secondary)]">
                      {lang === 'en' ? 'Expiry' : 'Caducidad'}
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="MM / AA"
                        className="mt-1 w-full h-10 px-3 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[14px] font-data text-[var(--ink)]"
                      />
                    </label>
                    <label className="block text-[13px] font-medium text-[var(--ink-secondary)]">
                      CVC
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        placeholder="123"
                        className="mt-1 w-full h-10 px-3 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[14px] font-data text-[var(--ink)]"
                      />
                    </label>
                  </div>
                </div>

                {errorMsg && (
                  <p className="text-[13px] font-medium text-[var(--st-late)]">{errorMsg}</p>
                )}

                <button
                  type="submit"
                  disabled={checkingPromo}
                  className="w-full h-11 px-6 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[14px] font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {lang === 'en'
                    ? 'Start free month · €0.00 today'
                    : 'Empezar mes gratis · 0,00 € hoy'}
                </button>
              </form>

              {/* Right Column: Clear Summary */}
              <aside className="lg:col-span-5 rounded-[12px] bg-[var(--surface)] border border-[var(--line)] p-5 space-y-4">
                <div className="flex items-baseline justify-between gap-2">
                  <div>
                    <div className="text-[12px] text-[var(--muted)]">
                      {lang === 'en' ? 'Selected plan after trial' : 'Plan tras el mes gratis'}
                    </div>
                    <h3 className="text-[18px] font-bold text-[var(--ink)] mt-0.5">
                      Bielify {lang === 'en' ? selectedDef.nameEn : selectedDef.nameEs}
                    </h3>
                  </div>
                  <span className="text-[12px] font-medium text-[var(--muted)]">
                    {cycle === 'annual'
                      ? lang === 'en'
                        ? 'Yearly (2 mos free)'
                        : 'Anual (2 meses gratis)'
                      : lang === 'en'
                      ? 'Monthly'
                      : 'Mensual'}
                  </span>
                </div>

                <div className="py-3.5 border-y border-[var(--line-soft)] space-y-2 text-[13px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--muted)]">
                      {lang === 'en' ? 'First 30 days (full Pro)' : 'Primeros 30 días (Pro completo)'}
                    </span>
                    <span className="font-data font-semibold text-[var(--st-ok)] tabular">
                      0,00 €
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--muted)]">
                      {cycle === 'annual'
                        ? lang === 'en'
                          ? 'Then yearly base (excl. VAT)'
                          : 'Después base anual (+ IVA)'
                        : lang === 'en'
                        ? 'Then monthly base (excl. VAT)'
                        : 'Después base mensual (+ IVA)'}
                    </span>
                    <span className="font-data font-medium text-[var(--ink)] tabular">
                      {formatEur(selectedPricing.subtotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--muted)]">
                      {lang === 'en' ? 'VAT (21%)' : 'IVA (21 %)'}
                    </span>
                    <span className="font-data font-medium text-[var(--ink)] tabular">
                      {formatEur(selectedPricing.vat)}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[var(--line-soft)] flex items-baseline justify-between gap-2">
                    <span className="font-semibold text-[var(--ink)]">
                      {lang === 'en' ? 'Due today' : 'Total hoy'}
                    </span>
                    <span className="font-data text-[22px] font-bold text-[var(--ink)] tabular">
                      0,00 €
                    </span>
                  </div>
                </div>

                <div className="flex items-start gap-2 text-[12px] text-[var(--muted)] leading-relaxed">
                  <ShieldCheck className="w-4 h-4 text-[var(--st-ok)] shrink-0 mt-0.5" />
                  <span>
                    {lang === 'en'
                      ? 'Month 1 runs with all Pro features (payroll, analytics, photos & WhatsApp/SMS). Cancel or switch anytime — defaults to Basic €19 if unchanged.'
                      : 'El mes 1 incluye todo Pro (nómina, analítica, fotos y avisos). Cancela o cambia cuando quieras — si no eliges, pasas a Basic 19 €.'}
                  </span>
                </div>
              </aside>
            </>
          )}
        </section>
      </main>
    </div>
  );
};
