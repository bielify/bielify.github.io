import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Menu,
  X,
} from 'lucide-react';
import {
  getLegalHref,
  LEGAL_PAGES,
  LEGAL_SLUGS,
  LegalSlug,
  TERMS_VERSION,
} from '../data/legal';
import {
  getPlanPrice,
  PLAN_COMPARISON_ROWS,
  PLANS,
} from '../data/plans';
import { formatEur } from '../data/seedData';
import { LandingHero } from './LandingHero';
import { KeyArgumentsSection } from './KeyArgumentsSection';
import { Checkbox } from './Checkbox';
import {
  BillingCycle,
  Lang,
  PlanId,
  WorkshopAccount,
} from '../types/bielify';

const RevealBlock: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mq =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mq?.matches || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
      } ${className}`}
    >
      {children}
    </div>
  );
};

interface LandingPageProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  currentPlan: PlanId;
  account: WorkshopAccount;
  cloudEnabled?: boolean;
  onEnterApp: () => void;
  onOpenPayment: (plan: PlanId, cycle: BillingCycle) => void;
  onOpenLegal?: (slug: LegalSlug) => void;
  onAuthComplete: (payload: {
    mode: 'signin' | 'signup';
    email: string;
    password: string;
    workshopName: string;
    operatorName: string;
    plan: PlanId;
    goToPayment: boolean;
    termsAcceptedAt?: string;
    termsVersion?: string;
  }) => Promise<void> | void;
}

const inputCls =
  'mt-1 w-full h-10 px-3 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[14px] text-[var(--ink)] placeholder:text-[var(--faint)]';

export const LandingPage: React.FC<LandingPageProps> = ({
  lang,
  onChangeLang,
  currentPlan,
  account,
  cloudEnabled = false,
  onEnterApp,
  onOpenPayment,
  onOpenLegal,
  onAuthComplete,
}) => {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Auth modal state
  const [authModal, setAuthModal] = useState<'signin' | 'signup' | null>(null);
  const [authEmail, setAuthEmail] = useState(account.email || 'admin@tallerbielify.es');
  const [authPassword, setAuthPassword] = useState('');
  const [authWorkshop, setAuthWorkshop] = useState(
    account.workshopName || (lang === 'en' ? 'Bielify Auto Workshop' : 'Talleres Bielify')
  );
  const [authOperator, setAuthOperator] = useState('Javi');
  const [authPlan, setAuthPlan] = useState<PlanId>('pro');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  useEffect(() => {
    if (!authModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAuthModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [authModal]);

  const openAuth = (mode: 'signin' | 'signup', presetPlan?: PlanId) => {
    setAuthError(null);
    setAuthPassword('');
    setAcceptedTerms(false);
    if (presetPlan) setAuthPlan(presetPlan);
    setAuthModal(mode);
    setMobileNavOpen(false);
  };

  const scrollToSection = (id: string) => {
    setMobileNavOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAuthSubmit = async (e: React.FormEvent, goToPayment = false) => {
    e.preventDefault();
    if (authSubmitting) return;
    setAuthError(null);

    if (!authEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authEmail.trim())) {
      setAuthError(
        lang === 'en'
          ? 'Enter a valid email address.'
          : 'Introduce un correo electrónico válido.'
      );
      return;
    }

    if (authPassword.trim().length < 4) {
      setAuthError(
        lang === 'en'
          ? 'Enter a password of at least 4 characters.'
          : 'Introduce una contraseña de al menos 4 caracteres.'
      );
      return;
    }

    if (authModal === 'signup' && !authWorkshop.trim()) {
      setAuthError(
        lang === 'en'
          ? 'Enter your workshop name.'
          : 'Introduce el nombre de tu taller.'
      );
      return;
    }

    if (authModal === 'signup' && !acceptedTerms) {
      setAuthError(
        lang === 'en'
          ? 'You must accept the terms and confirm you have read the privacy policy.'
          : 'Debes aceptar las condiciones y confirmar que has leído la política de privacidad.'
      );
      return;
    }

    const mode = authModal || 'signin';
    const termsAcceptedAt = mode === 'signup' ? new Date().toISOString() : undefined;
    const termsVersion = mode === 'signup' ? TERMS_VERSION : undefined;

    setAuthSubmitting(true);
    try {
      await onAuthComplete({
        mode,
        email: authEmail.trim(),
        password: authPassword,
        workshopName:
          authWorkshop.trim() ||
          (lang === 'en' ? 'Bielify Auto Workshop' : 'Talleres Bielify'),
        operatorName: authOperator.trim() || 'Javi',
        plan: mode === 'signup' ? authPlan : currentPlan,
        goToPayment,
        termsAcceptedAt,
        termsVersion,
      });
      setAuthModal(null);
    } catch (err: any) {
      setAuthError(
        err?.message ||
          (lang === 'en'
            ? 'Could not complete authentication.'
            : 'No se pudo completar el acceso.')
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const starterPricing = getPlanPrice('starter', billingCycle);
  const proPricing = getPlanPrice('pro', billingCycle);
  const formatPlanHeaderPrice = (amount: number) =>
    formatEur(amount, lang, {
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      maximumFractionDigits: 2,
    });

  const navCopy =
    lang === 'en'
      ? {
          features: 'Features',
          pricing: 'Pricing',
          contact: 'Contact',
          signIn: 'Sign In',
          startFree: 'Start free',
        }
      : {
          features: 'Funciones',
          pricing: 'Precios',
          contact: 'Contacto',
          signIn: 'Iniciar sesión',
          startFree: 'Empieza gratis',
        };

  return (
    <div className="min-h-screen bg-[var(--surface)] text-[var(--ink)] flex flex-col">
      {/* Full-Width Edge-to-Edge Navigation Bar with Bottom Divider */}
      <header className="sticky top-0 z-40 bg-[var(--surface)]/95 backdrop-blur-md border-b border-[var(--line)]">
        <div className="max-w-[1200px] mx-auto h-16 sm:h-[72px] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Bold Heavy Wordmark */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="font-logo text-[30px] sm:text-[36px] text-[var(--ink)] leading-none">
              BIELIFY
            </span>
          </button>

          {/* Center: 3 Clean Navigation Links (Funciones · Precios · Contacto) */}
          <nav
            className="hidden md:flex items-center gap-1"
            aria-label={lang === 'en' ? 'Primary navigation' : 'Navegación principal'}
          >
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="px-3.5 py-1.5 rounded-full text-[13.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {navCopy.features}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="px-3.5 py-1.5 rounded-full text-[13.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {navCopy.pricing}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="px-3.5 py-1.5 rounded-full text-[13.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {navCopy.contact}
            </button>
          </nav>

          {/* Right: Language switch + Sign In + Empieza gratis */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="hidden sm:inline-flex items-center gap-0.5 p-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)] text-[12px] font-medium text-[var(--muted)]"
              role="group"
              aria-label={lang === 'en' ? 'Language' : 'Idioma'}
            >
              <button
                type="button"
                onClick={() => onChangeLang('es')}
                aria-pressed={lang === 'es'}
                className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                  lang === 'es'
                    ? 'font-semibold text-[var(--ink)] bg-[var(--surface)] border border-[var(--line)]'
                    : 'border border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                aria-pressed={lang === 'en'}
                className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'font-semibold text-[var(--ink)] bg-[var(--surface)] border border-[var(--line)]'
                    : 'border border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                EN
              </button>
            </div>

            <button
              type="button"
              onClick={() => openAuth('signin')}
              className="hidden sm:inline-flex px-3.5 py-2 rounded-full text-[13px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {navCopy.signIn}
            </button>
            <button
              type="button"
              onClick={() => openAuth('signup')}
              className="btn-brand px-4 sm:px-5 py-2 rounded-full text-[13px] font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              {navCopy.startFree}
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-full text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] cursor-pointer"
              aria-label={lang === 'en' ? 'Open menu' : 'Abrir menú'}
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer (flush edge-to-edge) */}
        {mobileNavOpen && (
          <div className="md:hidden bg-[var(--surface)] border-t border-[var(--line)] px-4 py-3 space-y-1">
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="w-full text-left px-3.5 py-2 rounded-full text-[14px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
            >
              {navCopy.features}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="w-full text-left px-3.5 py-2 rounded-full text-[14px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
            >
              {navCopy.pricing}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="w-full text-left px-3.5 py-2 rounded-full text-[14px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
            >
              {navCopy.contact}
            </button>
            <button
              type="button"
              onClick={() => openAuth('signin')}
              className="sm:hidden w-full text-left px-3.5 py-2 rounded-full text-[14px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-hover)]"
            >
              {navCopy.signIn}
            </button>
            <div className="sm:hidden pt-2 mt-1 border-t border-[var(--line-soft)] flex items-center justify-between px-3 py-1.5">
              <span className="text-[12px] font-medium text-[var(--muted)]">
                {lang === 'en' ? 'Language' : 'Idioma'}
              </span>
              <div
                className="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)] text-[12px] font-medium text-[var(--muted)]"
                role="group"
                aria-label={lang === 'en' ? 'Language' : 'Idioma'}
              >
                <button
                  type="button"
                  onClick={() => {
                    onChangeLang('es');
                    setMobileNavOpen(false);
                  }}
                  aria-pressed={lang === 'es'}
                  className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                    lang === 'es'
                      ? 'font-semibold text-[var(--ink)] bg-[var(--surface)] border border-[var(--line)]'
                      : 'border border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  ES
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChangeLang('en');
                    setMobileNavOpen(false);
                  }}
                  aria-pressed={lang === 'en'}
                  className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                    lang === 'en'
                      ? 'font-semibold text-[var(--ink)] bg-[var(--surface)] border border-[var(--line)]'
                      : 'border border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* HERO SECTION — Headline Left | 3-Supplier Proof Card Right + Combined 6-Month Proof */}
        <LandingHero
          lang={lang}
          onEnterApp={onEnterApp}
          onOpenSignUp={() => openAuth('signup')}
          onOpenSignIn={() => openAuth('signin')}
          onScrollToProducts={() => scrollToSection('about')}
        />

        {/* SELF-PLAYING 4-STEP ANIMATED WALKTHROUGH + QUIET EDITORIAL COLUMNS */}
        <KeyArgumentsSection lang={lang} onEnterApp={onEnterApp} />

        {/* PRICING SECTION — Basic €19 & Pro €39 + Yearly (2 Months Free) */}
        <section
          id="pricing"
          className="border-t border-[var(--line)] bg-[var(--surface)] py-20 sm:py-28 scroll-mt-20"
        >
          <RevealBlock className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <h2 className="text-[30px] sm:text-[40px] font-bold tracking-[-0.025em] text-[var(--ink)] leading-[1.08] balance">
                  {lang === 'en'
                    ? 'Transparent plans. First month free on Pro.'
                    : 'Precios claros. Primer mes gratis con todo Pro.'}
                </h2>
                <p className="text-[15.5px] text-[var(--ink-secondary)] leading-relaxed">
                  {lang === 'en'
                    ? 'Supplier price comparison is included in Basic because one saved part pays for the month. Start with 30 days on Pro — if you do not upgrade, you automatically move to Basic (€19/mo).'
                    : 'La comparativa de proveedores viene en Basic porque ahorrar en una sola pieza paga el mes. Empieza 30 días con todo Pro — si no cambias, pasas a Basic (19 €/mes) automáticamente.'}
                </p>
              </div>

              {/* Monthly / Yearly (2 months free) Toggle */}
              <div
                className="inline-flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)] self-start lg:self-auto shrink-0"
                role="group"
                aria-label={lang === 'en' ? 'Billing cycle' : 'Ciclo de facturación'}
              >
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  aria-pressed={billingCycle === 'monthly'}
                  className={`px-4 py-1.5 rounded-full text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    billingCycle === 'monthly'
                      ? 'bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] font-semibold'
                      : 'border border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                  }`}
                >
                  {lang === 'en' ? 'Monthly' : 'Mensual'}
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  aria-pressed={billingCycle === 'annual'}
                  className={`px-4 py-1.5 rounded-full text-[13px] transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                    billingCycle === 'annual'
                      ? 'bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] font-semibold'
                      : 'border border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                  }`}
                >
                  <span>{lang === 'en' ? 'Yearly' : 'Anual'}</span>
                  <span className="text-[12px] font-semibold text-[var(--st-ok)]">
                    · {lang === 'en' ? '2 months free' : '2 meses gratis'}
                  </span>
                </button>
              </div>
            </div>

            {/* Two Plan Cards: Basic €19 & Pro €39 (each includes 30-day free trial) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
              {(['starter', 'pro'] as PlanId[]).map((planKey) => {
                const plan = PLANS[planKey];
                const pricing = getPlanPrice(planKey, billingCycle);
                const isPro = planKey === 'pro';

                return (
                  <section
                    key={planKey}
                    className={`tarjeta p-7 sm:p-8 flex flex-col justify-between gap-7 transition-colors ${
                      isPro ? 'border-[var(--brand)]' : ''
                    }`}
                  >
                    <div className="space-y-6">
                      <div>
                        <div className="flex items-baseline justify-between gap-3">
                          <h3 className="text-[25px] font-bold tracking-[-0.02em] text-[var(--ink)]">
                            {lang === 'en' ? plan.nameEn : plan.nameEs}
                          </h3>
                          <span className="text-[12.5px] font-medium text-[var(--ink-secondary)]">
                            {isPro
                              ? lang === 'en'
                                ? 'Shop with a team'
                                : 'Taller con equipo'
                              : lang === 'en'
                              ? 'Small shop · 1–3 techs'
                              : 'Taller pequeño · 1–3 técnicos'}
                          </span>
                        </div>
                        <p className="text-[14px] text-[var(--ink-secondary)] mt-1.5 leading-relaxed">
                          {lang === 'en' ? plan.audienceEn : plan.audienceEs}
                        </p>
                      </div>

                      <div className="pb-6 border-b border-[var(--line)]">
                        <div className="flex items-baseline gap-2">
                          <span className="font-data text-[44px] font-bold tracking-[-0.01em] text-[var(--ink)] tabular leading-none">
                            {formatEur(pricing.effectiveMonthly, lang)}
                          </span>
                          <span className="text-[14px] text-[var(--muted)]">
                            {lang === 'en' ? '/ month excl. VAT' : '/ mes + IVA'}
                          </span>
                        </div>
                        <div className="text-[12.5px] text-[var(--muted)] mt-2 font-data tabular">
                          {billingCycle === 'annual'
                            ? lang === 'en'
                              ? `Billed yearly (${formatEur(pricing.subtotal, 'en')} + VAT) · Save ${formatEur(pricing.annualSavings, 'en')} (2 months free)`
                              : `Pago anual (${formatEur(pricing.subtotal, 'es')} + IVA) · Ahorras ${formatEur(pricing.annualSavings, 'es')} (2 meses gratis)`
                            : lang === 'en'
                            ? `Total with 21% VAT: ${formatEur(pricing.total, 'en')}/mo · 30-day free trial included`
                            : `Total con IVA 21 %: ${formatEur(pricing.total, 'es')}/mes · Incluye 30 días gratis`}
                        </div>
                      </div>

                      <ul className="space-y-3">
                        {plan.features.map((feat) => (
                          <li
                            key={feat.labelEn}
                            className="flex items-start gap-2.5 text-[13.5px] text-[var(--ink-secondary)] leading-snug"
                          >
                            <Check className="w-4 h-4 text-[var(--sig-ok)] shrink-0 mt-0.5" strokeWidth={2.5} />
                            <span>{lang === 'en' ? feat.labelEn : feat.labelEs}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenPayment(planKey, billingCycle)}
                        className={`w-full inline-flex items-center justify-center px-6 h-12 rounded-full text-[14px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                          isPro
                            ? 'btn-brand'
                            : 'bg-[var(--surface)] border border-[var(--field-border)] text-[var(--ink)] hover:bg-[var(--surface-hover)]'
                        }`}
                      >
                        {lang === 'en' ? 'Start free month' : 'Empezar mes gratis'}
                      </button>
                      <p className="text-[12px] text-[var(--muted)] text-center">
                        {lang === 'en'
                          ? 'Month 1 runs with full Pro features + setup help.'
                          : 'Mes 1 con todo Pro + ayuda para meter tus primeros coches.'}
                      </p>
                    </div>
                  </section>
                );
              })}
            </div>

            {/* Clean Side-by-Side Comparison Table */}
            <div className="tarjeta tarjeta-sin-inset overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--line)] bg-[var(--surface-subtle)] text-[12.5px] font-semibold text-[var(--ink-secondary)]">
                      <th className="py-3.5 px-5 sm:px-6">
                        {lang === 'en' ? 'Feature' : 'Función'}
                      </th>
                      <th className="py-3.5 px-4 sm:px-6 w-48 font-data tabular">
                        {lang === 'en' ? PLANS.starter.nameEn : PLANS.starter.nameEs} —{' '}
                        {formatPlanHeaderPrice(starterPricing.effectiveMonthly)}
                      </th>
                      <th className="py-3.5 px-4 sm:px-6 w-56 text-[var(--ink)] font-data tabular">
                        {lang === 'en' ? PLANS.pro.nameEn : PLANS.pro.nameEs} —{' '}
                        {formatPlanHeaderPrice(proPricing.effectiveMonthly)}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line-soft)] text-[13.5px]">
                    {PLAN_COMPARISON_ROWS.map((row) => (
                      <tr key={row.featureEn}>
                        <td className="py-3 px-5 sm:px-6 font-medium text-[var(--ink)]">
                          {lang === 'en' ? row.featureEn : row.featureEs}
                        </td>
                        <td
                          className={`py-3 px-4 sm:px-6 ${
                            row.starterIncluded ? 'text-[var(--ink-secondary)]' : 'text-[var(--faint)]'
                          }`}
                        >
                          {row.starterEs === 'Incluido' ? (
                            <span className="inline-flex items-center gap-1.5 text-[var(--st-ok)] font-medium">
                              <Check className="w-4 h-4" strokeWidth={2.5} />
                              <span>{lang === 'en' ? 'Included' : 'Incluido'}</span>
                            </span>
                          ) : (
                            <span>{lang === 'en' ? row.starterEn : row.starterEs}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 sm:px-6 text-[var(--ink)] font-medium">
                          {row.proEs === 'Incluido' ? (
                            <span className="inline-flex items-center gap-1.5 text-[var(--st-ok)] font-medium">
                              <Check className="w-4 h-4" strokeWidth={2.5} />
                              <span>{lang === 'en' ? 'Included' : 'Incluido'}</span>
                            </span>
                          ) : (
                            <span>{lang === 'en' ? row.proEn : row.proEs}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </RevealBlock>
        </section>

        {/* CONTACT / DEMO SECTION */}
        <section
          id="contact"
          className="border-t border-[var(--line)] bg-[var(--surface)] py-16 sm:py-20 scroll-mt-16"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="tarjeta p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h2 className="font-heading text-[24px] sm:text-[30px] font-bold tracking-[-0.02em] text-[var(--ink)] leading-tight">
                  {lang === 'en'
                    ? 'Want to see it with a real car from your bay?'
                    : '¿Quieres verlo con un coche real de tu taller?'}
                </h2>
                <p className="text-[14.5px] text-[var(--ink-secondary)] leading-relaxed">
                  {lang === 'en'
                    ? 'Start your 30-day free trial and we will help you enter your first cars and set everything up — or try the live demo right now.'
                    : 'Empieza tus 30 días gratis y te ayudamos a meter tus primeros coches y dejarlo todo listo — o prueba la demo interactiva ahora mismo.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-3 shrink-0">
                <button
                  type="button"
                  onClick={() => openAuth('signup')}
                  className="btn-brand inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full text-[14.5px] font-semibold transition-all whitespace-nowrap cursor-pointer"
                >
                  <span>
                    {lang === 'en' ? 'Start 30 days free' : 'Empieza gratis 30 días'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onEnterApp}
                  className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer group"
                >
                  <span className="underline decoration-[var(--field-border)] underline-offset-4 group-hover:decoration-[var(--ink)] transition-colors">
                    {lang === 'en' ? 'Try demo without sign-up' : 'Ver demo sin registro'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </button>
                <a
                  href="mailto:soporte@bielify.com?subject=Bielify%20-%20Demo%2010%20min"
                  className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors whitespace-nowrap"
                >
                  {lang === 'en' ? 'Book a 10-min demo' : 'Agenda una demo de 10 min'}
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-[var(--line)] bg-[var(--surface)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="font-logo text-[24px] text-[var(--ink)]">
                BIELIFY
              </span>
              <span className="text-[12px] text-[var(--muted)]">
                © {new Date().getFullYear()} Bielify Workshop Systems
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-[13px] text-[var(--muted)]">
              <button
                type="button"
                onClick={() => scrollToSection('about')}
                className="hover:text-[var(--ink)] transition-colors cursor-pointer"
              >
                {navCopy.features}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('pricing')}
                className="hover:text-[var(--ink)] transition-colors cursor-pointer"
              >
                {navCopy.pricing}
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('contact')}
                className="hover:text-[var(--ink)] transition-colors cursor-pointer"
              >
                {navCopy.contact}
              </button>
              <button
                type="button"
                onClick={() => onChangeLang(lang === 'es' ? 'en' : 'es')}
                className="font-semibold text-[var(--ink)] hover:opacity-75 transition-opacity cursor-pointer"
              >
                {lang === 'es' ? 'EN' : 'ES'}
              </button>
            </div>
          </div>

          <nav
            aria-label={lang === 'en' ? 'Legal information' : 'Información legal'}
            className="pt-4 border-t border-[var(--line-soft)] flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-[var(--muted)]"
          >
            {LEGAL_SLUGS.map((slug) => {
              const item = LEGAL_PAGES[slug];
              return (
                <a
                  key={slug}
                  href={getLegalHref(slug)}
                  onClick={(e) => {
                    if (
                      !onOpenLegal ||
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0
                    ) {
                      return;
                    }
                    e.preventDefault();
                    onOpenLegal(slug);
                  }}
                  className="hover:text-[var(--ink)] transition-colors"
                >
                  {lang === 'en' ? item.shortLabelEn : item.shortLabelEs}
                </a>
              );
            })}
          </nav>
        </div>
      </footer>

      {/* SIGN IN / SIGN UP MODAL */}
      {authModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bielify-auth-title"
        >
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            onClick={() => setAuthModal(null)}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-md max-h-[90vh] overflow-y-auto bg-[var(--surface)] rounded-[var(--radius-card)] border border-[var(--line)] shadow-[var(--shadow-popover)] animate-fade-in">
            <div className="sticky top-0 z-10 px-6 py-4 bg-[var(--surface)] border-b border-[var(--line)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-logo text-[24px] text-[var(--ink)]">
                  BIELIFY
                </span>
                <span className="text-[var(--faint)]" aria-hidden="true">
                  /
                </span>
                <h2
                  id="bielify-auth-title"
                  className="text-[14px] font-semibold text-[var(--ink)]"
                >
                  {authModal === 'signin' ? navCopy.signIn : navCopy.startFree}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setAuthModal(null)}
                className="p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] cursor-pointer"
                aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form noValidate onSubmit={(e) => handleAuthSubmit(e, false)} className="p-6 space-y-4">
              {/* Mode Switch Tabs */}
              <div className="grid grid-cols-2 p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthModal('signin');
                    setAuthError(null);
                  }}
                  aria-pressed={authModal === 'signin'}
                  className={`py-1.5 rounded-full text-[13px] transition-colors cursor-pointer ${
                    authModal === 'signin'
                      ? 'bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] font-semibold'
                      : 'border border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                  }`}
                >
                  {navCopy.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthModal('signup');
                    setAcceptedTerms(false);
                    setAuthError(null);
                  }}
                  aria-pressed={authModal === 'signup'}
                  className={`py-1.5 rounded-full text-[13px] transition-colors cursor-pointer ${
                    authModal === 'signup'
                      ? 'bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] font-semibold'
                      : 'border border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                  }`}
                >
                  {navCopy.startFree}
                </button>
              </div>

              {authModal === 'signup' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
                      {lang === 'en' ? 'Workshop name' : 'Nombre del taller'}
                    </span>
                    <input
                      type="text"
                      value={authWorkshop}
                      onChange={(e) => setAuthWorkshop(e.target.value)}
                      className={inputCls}
                      placeholder={
                        lang === 'en' ? 'e.g. Auto Taller Sur' : 'ej. Talleres Norte'
                      }
                    />
                  </label>
                  <label className="block">
                    <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
                      {lang === 'en' ? 'Your name' : 'Tu nombre'}
                    </span>
                    <input
                      type="text"
                      value={authOperator}
                      onChange={(e) => setAuthOperator(e.target.value)}
                      className={inputCls}
                      placeholder="Javi"
                    />
                  </label>
                </div>
              )}

              <label className="block">
                <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
                  {lang === 'en' ? 'Work email' : 'Correo electrónico'}
                </span>
                <input
                  type="email"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className={inputCls}
                  placeholder="admin@tutaller.es"
                />
              </label>

              <label className="block">
                <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
                  {lang === 'en' ? 'Password' : 'Contraseña'}
                </span>
                <input
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className={inputCls}
                  placeholder="••••••••"
                />
              </label>

              {authModal === 'signup' && (
                <Checkbox
                  id="bielify-auth-terms"
                  checked={acceptedTerms}
                  onChange={(checked) => {
                    setAcceptedTerms(checked);
                    if (checked) setAuthError(null);
                  }}
                  className="!items-start text-[12.5px] text-[var(--ink-secondary)] leading-snug pt-0.5 [&>span:first-of-type]:mt-0.5"
                  label={
                    lang === 'en' ? (
                      <>
                        I accept the{' '}
                        <a
                          href={getLegalHref('condiciones')}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[var(--ink)] underline underline-offset-2 hover:opacity-80"
                        >
                          terms
                        </a>{' '}
                        and have read the{' '}
                        <a
                          href={getLegalHref('privacidad')}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[var(--ink)] underline underline-offset-2 hover:opacity-80"
                        >
                          privacy policy
                        </a>
                      </>
                    ) : (
                      <>
                        Acepto las{' '}
                        <a
                          href={getLegalHref('condiciones')}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[var(--ink)] underline underline-offset-2 hover:opacity-80"
                        >
                          condiciones
                        </a>{' '}
                        y he leído la{' '}
                        <a
                          href={getLegalHref('privacidad')}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-[var(--ink)] underline underline-offset-2 hover:opacity-80"
                        >
                          política de privacidad
                        </a>
                      </>
                    )
                  }
                />
              )}

              {authError && (
                <p role="alert" className="text-[13px] font-medium text-[var(--st-late)]">
                  {authError}
                </p>
              )}

              <div className="pt-2 space-y-2">
                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="btn-brand w-full py-2.5 px-5 rounded-full text-[13.5px] font-semibold transition-all disabled:opacity-60 cursor-pointer"
                >
                  {authSubmitting
                    ? lang === 'en'
                      ? 'Connecting…'
                      : 'Conectando…'
                    : authModal === 'signin'
                    ? lang === 'en'
                      ? 'Sign in to workshop'
                      : 'Entrar al taller'
                    : lang === 'en'
                    ? 'Create workshop account'
                    : 'Crear cuenta de taller'}
                </button>
              </div>

              <p className="text-[12px] text-[var(--faint)] text-center">
                {cloudEnabled
                  ? lang === 'en'
                    ? 'Synced with your workshop Supabase account across all devices.'
                    : 'Sincronizado con la cuenta Supabase de tu taller en todos los dispositivos.'
                  : lang === 'en'
                  ? 'Interactive preview session — saved locally in your browser.'
                  : 'Sesión interactiva de prueba — se guarda en tu navegador.'}
              </p>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
