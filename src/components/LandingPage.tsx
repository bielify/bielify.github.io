import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Menu,
  MessageCircle,
  X,
} from 'lucide-react';
import {
  getPlanPrice,
  PLAN_COMPARISON_ROWS,
  PLANS,
} from '../data/plans';
import { formatEur } from '../data/seedData';
import { LandingHero } from './LandingHero';
import { KeyArgumentsSection } from './KeyArgumentsSection';
import { WorkflowShowcase } from './WorkflowShowcase';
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
  onAuthComplete: (payload: {
    mode: 'signin' | 'signup';
    email: string;
    password: string;
    workshopName: string;
    operatorName: string;
    plan: PlanId;
    goToPayment: boolean;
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

    const mode = authModal || 'signin';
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

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    lang === 'en'
      ? 'Hi, I run a car workshop and would like to see a 10-minute Bielify demo / activate my 30-day free trial.'
      : 'Hola, tengo un taller y quiero ver una demo de 10 minutos de Bielify o activar mi mes gratis.'
  )}`;

  const navCopy =
    lang === 'en'
      ? {
          features: 'Features',
          pricing: 'Pricing',
          contact: 'Contact',
          whatsapp: 'WhatsApp us',
          signIn: 'Sign In',
          startFree: 'Start free',
        }
      : {
          features: 'Funciones',
          pricing: 'Precios',
          contact: 'Contacto',
          whatsapp: 'Escríbenos por WhatsApp',
          signIn: 'Iniciar sesión',
          startFree: 'Empieza gratis',
        };

  return (
    <div className="min-h-screen bg-white text-[#111315] flex flex-col">
      {/* Full-Width Edge-to-Edge Navigation Bar with Bottom Divider */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-black/[0.08]">
        <div className="max-w-[1200px] mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Wordmark */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="font-logo text-[21px] tracking-[0.01em] text-[#111315] leading-none">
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
              className="px-3.5 py-1.5 rounded-full text-[13.5px] font-medium text-[#525866] hover:text-[#111315] hover:bg-black/[0.04] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {navCopy.features}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="px-3.5 py-1.5 rounded-full text-[13.5px] font-medium text-[#525866] hover:text-[#111315] hover:bg-black/[0.04] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {navCopy.pricing}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="px-3.5 py-1.5 rounded-full text-[13.5px] font-medium text-[#525866] hover:text-[#111315] hover:bg-black/[0.04] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {navCopy.contact}
            </button>
          </nav>

          {/* Right: Language switch + WhatsApp Contact + Sign In + Empieza gratis */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="hidden sm:inline-flex items-center gap-0.5 p-0.5 rounded-full bg-[#f4f4f5] ring-1 ring-black/[0.06] text-[11.5px] font-medium text-[#69707b]"
              role="group"
              aria-label={lang === 'en' ? 'Language' : 'Idioma'}
            >
              <button
                type="button"
                onClick={() => onChangeLang('es')}
                className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                  lang === 'es'
                    ? 'font-semibold text-[#111315] bg-white shadow-2xs'
                    : 'text-[#69707b] hover:text-[#111315]'
                }`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'font-semibold text-[#111315] bg-white shadow-2xs'
                    : 'text-[#69707b] hover:text-[#111315]'
                }`}
              >
                EN
              </button>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13px] font-semibold text-[#15803d] bg-[#eefbf3] hover:bg-[#dcfce7] transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{navCopy.whatsapp}</span>
            </a>

            <button
              type="button"
              onClick={() => openAuth('signin')}
              className="hidden sm:inline-flex px-3.5 py-2 rounded-full text-[13px] font-semibold text-[#525866] hover:text-[#111315] hover:bg-black/[0.04] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {navCopy.signIn}
            </button>
            <button
              type="button"
              onClick={() => openAuth('signup')}
              className="px-3.5 sm:px-4.5 py-2 rounded-full bg-[#111315] text-white text-[13px] font-semibold hover:bg-[#23262b] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_1px_2px_rgba(17,19,21,0.18)]"
            >
              {navCopy.startFree}
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-full text-[#525866] hover:bg-black/[0.05] cursor-pointer"
              aria-label={lang === 'en' ? 'Open menu' : 'Abrir menú'}
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer (flush edge-to-edge) */}
        {mobileNavOpen && (
          <div className="md:hidden bg-white border-t border-black/[0.06] px-4 py-3 space-y-1">
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="w-full text-left px-3.5 py-2 rounded-full text-[14px] font-medium text-[#374151] hover:bg-[#f4f4f5]"
            >
              {navCopy.features}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="w-full text-left px-3.5 py-2 rounded-full text-[14px] font-medium text-[#374151] hover:bg-[#f4f4f5]"
            >
              {navCopy.pricing}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="w-full text-left px-3.5 py-2 rounded-full text-[14px] font-medium text-[#374151] hover:bg-[#f4f4f5]"
            >
              {navCopy.contact}
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileNavOpen(false)}
              className="flex items-center gap-2 w-full px-3.5 py-2 rounded-full text-[14px] font-semibold text-[#15803d] hover:bg-[#eefbf3]"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{navCopy.whatsapp}</span>
            </a>
            <button
              type="button"
              onClick={() => openAuth('signin')}
              className="sm:hidden w-full text-left px-3.5 py-2 rounded-full text-[14px] font-semibold text-[#111315] hover:bg-[#f4f4f5]"
            >
              {navCopy.signIn}
            </button>
            <div className="sm:hidden pt-2 mt-1 border-t border-black/[0.06] flex items-center justify-between px-3 py-1.5">
              <span className="text-[12px] font-medium text-[#69707b]">
                {lang === 'en' ? 'Language' : 'Idioma'}
              </span>
              <div className="inline-flex items-center gap-1 text-[12px]">
                <button
                  type="button"
                  onClick={() => {
                    onChangeLang('es');
                    setMobileNavOpen(false);
                  }}
                  className={`px-3 py-1 rounded-full ${
                    lang === 'es' ? 'font-semibold text-[#111315] bg-[#f4f4f5]' : 'text-[#69707b]'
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
                  className={`px-3 py-1 rounded-full ${
                    lang === 'en' ? 'font-semibold text-[#111315] bg-[#f4f4f5]' : 'text-[#69707b]'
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
        {/* HERO SECTION — 2-Column First Screen (Headline Left | 3-Supplier Proof Card Right) */}
        <LandingHero
          lang={lang}
          onEnterApp={onEnterApp}
          onOpenSignUp={() => openAuth('signup')}
          onScrollToProducts={() => scrollToSection('products')}
        />

        {/* FULL CAR CYCLE + MOVED LIVE INTERFACE + ACCOUNTING & PAYROLL */}
        <KeyArgumentsSection lang={lang} onEnterApp={onEnterApp} />

        {/* PRODUCTS SECTION — 3-Step Animated Switcher & 6-Card Animated Bento Grid */}
        <WorkflowShowcase
          lang={lang}
          onOpenProPlan={() => onOpenPayment('pro', billingCycle)}
        />

        {/* PRICING SECTION — Basic €19 & Pro €39 + Yearly (2 Months Free) */}
        <section
          id="pricing"
          className="border-t border-black/[0.06] bg-white py-20 sm:py-28 scroll-mt-20"
        >
          <RevealBlock className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <h2 className="text-[30px] sm:text-[40px] font-bold tracking-[-0.03em] text-[#111315] leading-[1.08] balance">
                  {lang === 'en'
                    ? 'Transparent plans. First month free on Pro.'
                    : 'Precios claros. Primer mes gratis con todo Pro.'}
                </h2>
                <p className="text-[15.5px] text-[#525866] leading-relaxed">
                  {lang === 'en'
                    ? 'Supplier price comparison is included in Basic because one saved part pays for the month. Start with 30 days on Pro — if you do not upgrade, you automatically move to Basic (€19/mo).'
                    : 'La comparativa de proveedores viene en Basic porque ahorrar en una sola pieza paga el mes. Empieza 30 días con todo Pro — si no cambias, pasas a Basic (19 €/mes) automáticamente.'}
                </p>
              </div>

              {/* Monthly / Yearly (2 months free) Toggle */}
              <div
                className="inline-flex items-center p-1 rounded-full bg-[#f4f4f5] ring-1 ring-black/[0.07] self-start lg:self-auto shrink-0"
                role="group"
                aria-label={lang === 'en' ? 'Billing cycle' : 'Ciclo de facturación'}
              >
                <button
                  type="button"
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-4 py-1.5 rounded-full text-[13px] transition-colors cursor-pointer whitespace-nowrap ${
                    billingCycle === 'monthly'
                      ? 'bg-[#111315] text-white font-semibold'
                      : 'text-[#525866] hover:text-[#111315] font-medium'
                  }`}
                >
                  {lang === 'en' ? 'Monthly' : 'Mensual'}
                </button>
                <button
                  type="button"
                  onClick={() => setBillingCycle('annual')}
                  className={`px-4 py-1.5 rounded-full text-[13px] transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
                    billingCycle === 'annual'
                      ? 'bg-[#111315] text-white font-semibold'
                      : 'text-[#525866] hover:text-[#111315] font-medium'
                  }`}
                >
                  <span>{lang === 'en' ? 'Yearly' : 'Anual'}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      billingCycle === 'annual'
                        ? 'bg-white/20 text-white'
                        : 'bg-[#e8f5ee] text-[#15803d]'
                    }`}
                  >
                    {lang === 'en' ? '2 months free' : '2 meses gratis'}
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
                    className={`rounded-[16px] bg-white p-7 sm:p-8 flex flex-col justify-between gap-7 transition-all ${
                      isPro
                        ? 'ring-2 ring-[#111315] shadow-[0_20px_50px_-24px_rgba(17,19,21,0.18)]'
                        : 'ring-1 ring-black/[0.09] shadow-[0_12px_36px_-22px_rgba(17,19,21,0.10)]'
                    }`}
                  >
                    <div className="space-y-6">
                      <div>
                        <div className="flex items-baseline justify-between gap-3">
                          <h3 className="text-[26px] font-bold tracking-[-0.025em] text-[#111315]">
                            {lang === 'en' ? plan.nameEn : plan.nameEs}
                          </h3>
                          <span className="text-[12.5px] font-medium text-[#525866]">
                            {isPro
                              ? lang === 'en'
                                ? 'Shop with a team'
                                : 'Taller con equipo'
                              : lang === 'en'
                              ? 'Small shop · 1–3 techs'
                              : 'Taller pequeño · 1–3 técnicos'}
                          </span>
                        </div>
                        <p className="text-[14px] text-[#525866] mt-1.5 leading-relaxed">
                          {lang === 'en' ? plan.audienceEn : plan.audienceEs}
                        </p>
                      </div>

                      <div className="pb-6 border-b border-black/[0.08]">
                        <div className="flex items-baseline gap-2">
                          <span className="font-data text-[44px] font-bold tracking-[-0.01em] text-[#111315] tabular leading-none">
                            {formatEur(pricing.effectiveMonthly)}
                          </span>
                          <span className="text-[14px] text-[#69707b]">
                            {lang === 'en' ? '/ month excl. VAT' : '/ mes + IVA'}
                          </span>
                        </div>
                        <div className="text-[12.5px] text-[#69707b] mt-2 font-data tabular">
                          {billingCycle === 'annual'
                            ? lang === 'en'
                              ? `Billed yearly (${formatEur(pricing.subtotal)} + VAT) · Save ${formatEur(pricing.annualSavings)} (2 months free)`
                              : `Pago anual (${formatEur(pricing.subtotal)} + IVA) · Ahorras ${formatEur(pricing.annualSavings)} (2 meses gratis)`
                            : lang === 'en'
                            ? `Total with 21% VAT: ${formatEur(pricing.total)}/mo · 30-day free trial included`
                            : `Total con IVA 21 %: ${formatEur(pricing.total)}/mes · Incluye 30 días gratis`}
                        </div>
                      </div>

                      <ul className="space-y-3">
                        {plan.features.map((feat) => (
                          <li
                            key={feat.labelEn}
                            className="flex items-start gap-2.5 text-[13.5px] text-[#272b33] leading-snug"
                          >
                            <span className="w-5 h-5 rounded-full bg-[#e8f5ee] text-[#15803d] grid place-items-center shrink-0 mt-0.5">
                              <Check className="w-3 h-3" strokeWidth={2.5} />
                            </span>
                            <span>{lang === 'en' ? feat.labelEn : feat.labelEs}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenPayment(planKey, billingCycle)}
                        className={`w-full inline-flex items-center justify-center px-6 h-12 rounded-full text-[14px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          isPro
                            ? 'bg-[#111315] text-white hover:bg-[#23262b] shadow-[0_1px_2px_rgba(17,19,21,0.18)]'
                            : 'bg-white ring-1 ring-black/[0.14] text-[#111315] hover:bg-[#f7f8fa]'
                        }`}
                      >
                        {lang === 'en' ? 'Start free month' : 'Empezar mes gratis'}
                      </button>
                      <p className="text-[11.5px] text-[#69707b] text-center">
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
            <div className="rounded-[16px] bg-white ring-1 ring-black/[0.08] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-black/[0.07] bg-[#f8f9fb] text-[12.5px] font-semibold text-[#525866]">
                      <th className="py-3.5 px-5 sm:px-6">
                        {lang === 'en' ? 'Feature' : 'Función'}
                      </th>
                      <th className="py-3.5 px-4 sm:px-6 w-48">
                        Basic — 19 €
                      </th>
                      <th className="py-3.5 px-4 sm:px-6 w-56 text-[#111315]">
                        Pro — 39 €
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.06] text-[13.5px]">
                    {PLAN_COMPARISON_ROWS.map((row) => (
                      <tr key={row.featureEn}>
                        <td className="py-3 px-5 sm:px-6 font-medium text-[#111315]">
                          {lang === 'en' ? row.featureEn : row.featureEs}
                        </td>
                        <td
                          className={`py-3 px-4 sm:px-6 ${
                            row.starterIncluded ? 'text-[#272b33]' : 'text-[#98a0ab]'
                          }`}
                        >
                          {row.starterEs === 'Incluido' ? (
                            <span className="inline-flex items-center gap-1.5 text-[#15803d] font-medium">
                              <Check className="w-4 h-4" strokeWidth={2.5} />
                              <span>{lang === 'en' ? 'Included' : 'Incluido'}</span>
                            </span>
                          ) : (
                            <span>{lang === 'en' ? row.starterEn : row.starterEs}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 sm:px-6 text-[#111315] font-medium">
                          {row.proEs === 'Incluido' ? (
                            <span className="inline-flex items-center gap-1.5 text-[#15803d] font-medium">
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

        {/* CONTACT / WHATSAPP DEMO SECTION */}
        <section
          id="contact"
          className="border-t border-black/[0.06] bg-[#fafafa] py-16 sm:py-20 scroll-mt-16"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-[20px] bg-white ring-1 ring-black/[0.08] p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h2 className="font-heading text-[24px] sm:text-[30px] font-bold tracking-[-0.025em] text-[#111315] leading-tight">
                  {lang === 'en'
                    ? 'Want to see it with a real car from your bay?'
                    : '¿Quieres verlo con un coche real de tu taller?'}
                </h2>
                <p className="text-[14.5px] text-[#525866] leading-relaxed">
                  {lang === 'en'
                    ? 'Message us on WhatsApp for a 10-minute walkthrough — we help you enter your first cars and set everything up.'
                    : 'Escríbenos por WhatsApp para una demo de 10 minutos — te ayudamos a meter tus primeros coches y dejarlo todo listo.'}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-[#15803d] hover:bg-[#166534] text-white text-[14.5px] font-semibold transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>{navCopy.whatsapp}</span>
                </a>
                <button
                  type="button"
                  onClick={() => openAuth('signup')}
                  className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-[#111315] hover:bg-[#23262b] text-white text-[14.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>
                    {lang === 'en' ? 'Start 30 days free' : 'Empieza gratis 30 días'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-black/[0.07] bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-logo text-[18px] tracking-[0.01em] text-[#111315]">
              BIELIFY
            </span>
            <span className="text-[12px] text-[#69707b]">
              © {new Date().getFullYear()} Bielify Workshop Systems
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-[13px] text-[#69707b]">
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              {navCopy.features}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              {navCopy.pricing}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              {navCopy.contact}
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[#15803d] hover:underline"
            >
              {navCopy.whatsapp}
            </a>
            <button
              type="button"
              onClick={() => onChangeLang(lang === 'es' ? 'en' : 'es')}
              className="font-semibold text-[#111315] hover:opacity-75 transition-opacity cursor-pointer"
            >
              {lang === 'es' ? 'EN' : 'ES'}
            </button>
          </div>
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

          <div className="relative z-10 w-full max-w-md bg-white rounded-[16px] ring-1 ring-black/[0.08] overflow-hidden shadow-2xl animate-fade-in">
            <div className="px-6 py-4 border-b border-black/[0.07] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-logo text-[18px] tracking-[0.01em] text-[#111315]">
                  BIELIFY
                </span>
                <span className="text-black/20" aria-hidden="true">
                  /
                </span>
                <h2
                  id="bielify-auth-title"
                  className="text-[14px] font-semibold text-[#111315]"
                >
                  {authModal === 'signin' ? navCopy.signIn : navCopy.startFree}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setAuthModal(null)}
                className="p-1.5 rounded-full text-[#69707b] hover:text-[#111315] hover:bg-[#f4f4f5] cursor-pointer"
                aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => handleAuthSubmit(e, false)} className="p-6 space-y-4">
              {/* Mode Switch Tabs */}
              <div className="grid grid-cols-2 p-1 rounded-full bg-[#f4f4f5] ring-1 ring-black/[0.06]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthModal('signin');
                    setAuthError(null);
                  }}
                  className={`py-1.5 rounded-full text-[13px] transition-colors cursor-pointer ${
                    authModal === 'signin'
                      ? 'bg-white text-[#111315] font-semibold shadow-xs'
                      : 'text-[#69707b] hover:text-[#111315] font-medium'
                  }`}
                >
                  {navCopy.signIn}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthModal('signup');
                    setAuthError(null);
                  }}
                  className={`py-1.5 rounded-full text-[13px] transition-colors cursor-pointer ${
                    authModal === 'signup'
                      ? 'bg-white text-[#111315] font-semibold shadow-xs'
                      : 'text-[#69707b] hover:text-[#111315] font-medium'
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

              {authError && (
                <p className="text-[13px] font-medium text-[var(--st-late)]">
                  {authError}
                </p>
              )}

              <div className="pt-2 space-y-2">
                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="w-full py-2.5 px-5 rounded-full bg-[#111315] text-white text-[13.5px] font-semibold hover:bg-[#23262b] transition-colors disabled:opacity-60 cursor-pointer"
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

              <p className="text-[11.5px] text-[var(--faint)] text-center">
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
