import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Lock,
  Menu,
  X,
} from 'lucide-react';
import {
  ANNUAL_DISCOUNT_RATE,
  getPlanLabel,
  getPlanPrice,
  PLAN_COMPARISON_ROWS,
  PLANS,
} from '../data/plans';
import { formatEur } from '../data/seedData';
import { LandingHero } from './LandingHero';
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

  const navCopy =
    lang === 'en'
      ? {
          about: 'About Us',
          products: 'Products',
          pricing: 'Pricing',
          payment: 'Subscribe',
          signIn: 'Sign In',
          signUp: 'Sign Up',
        }
      : {
          about: 'Nosotros',
          products: 'Productos',
          pricing: 'Precios',
          payment: 'Contratar',
          signIn: 'Iniciar sesión',
          signUp: 'Crear cuenta',
        };

  const starterPricing = getPlanPrice('starter', billingCycle);
  const proPricing = getPlanPrice('pro', billingCycle);

  return (
    <div className="min-h-screen bg-white text-[#111315] flex flex-col">
      {/* Floating Frosted Navigation Bar */}
      <header className="sticky top-3 z-40 px-3 sm:px-5">
        <div className="max-w-[1200px] mx-auto h-14 px-4 sm:px-5 rounded-full bg-[#f4f4f5]/85 backdrop-blur-md ring-1 ring-black/[0.07] shadow-[0_2px_14px_rgba(17,19,21,0.04)] flex items-center justify-between gap-4">
          {/* Left: Wordmark */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center text-left whitespace-nowrap shrink-0 cursor-pointer pl-1"
          >
            <span className="font-heading text-[20px] font-bold tracking-[0.04em] text-[#111315] leading-none">
              BIELIFY
            </span>
          </button>

          {/* Center: 4 Navigation Links */}
          <nav
            className="hidden md:flex items-center gap-1"
            aria-label={lang === 'en' ? 'Primary navigation' : 'Navegación principal'}
          >
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="px-3.5 py-1.5 rounded-full text-[13.5px] font-medium text-[#525866] hover:text-[#111315] hover:bg-black/[0.04] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {navCopy.about}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('products')}
              className="px-3.5 py-1.5 rounded-full text-[13.5px] font-medium text-[#525866] hover:text-[#111315] hover:bg-black/[0.04] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {navCopy.products}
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
              onClick={() => onOpenPayment(currentPlan, billingCycle)}
              className="px-3.5 py-1.5 rounded-full text-[13.5px] font-medium text-[#525866] hover:text-[#111315] hover:bg-black/[0.04] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {navCopy.payment}
            </button>
          </nav>

          {/* Right: Language switch + Sign In & Sign Up */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="hidden sm:inline-flex items-center gap-0.5 mr-1 p-0.5 rounded-full bg-white/80 ring-1 ring-black/[0.06] text-[11.5px] font-medium text-[#69707b]"
              role="group"
              aria-label={lang === 'en' ? 'Language' : 'Idioma'}
            >
              <button
                type="button"
                onClick={() => onChangeLang('es')}
                className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                  lang === 'es'
                    ? 'font-semibold text-[#111315] bg-[#f4f4f5]'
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
                    ? 'font-semibold text-[#111315] bg-[#f4f4f5]'
                    : 'text-[#69707b] hover:text-[#111315]'
                }`}
              >
                EN
              </button>
            </div>
            <button
              type="button"
              onClick={() => openAuth('signin')}
              className="px-4 py-2 rounded-full text-[13px] font-semibold text-[#111315] hover:bg-black/[0.05] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {navCopy.signIn}
            </button>
            <button
              type="button"
              onClick={() => openAuth('signup')}
              className="px-4.5 py-2 rounded-full bg-[#111315] text-white text-[13px] font-semibold hover:bg-[#23262b] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_1px_2px_rgba(17,19,21,0.18)]"
            >
              {navCopy.signUp}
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

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="md:hidden max-w-[1200px] mx-auto mt-2 rounded-3xl bg-white/95 backdrop-blur-md ring-1 ring-black/[0.08] shadow-lg px-3 py-3 space-y-1">
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="w-full text-left px-3.5 py-2 rounded-full text-[14px] font-medium text-[#374151] hover:bg-[#f4f4f5]"
            >
              {navCopy.about}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('products')}
              className="w-full text-left px-3.5 py-2 rounded-full text-[14px] font-medium text-[#374151] hover:bg-[#f4f4f5]"
            >
              {navCopy.products}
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
              onClick={() => {
                setMobileNavOpen(false);
                onOpenPayment(currentPlan, billingCycle);
              }}
              className="w-full text-left px-3.5 py-2 rounded-full text-[14px] font-medium text-[#374151] hover:bg-[#f4f4f5]"
            >
              {navCopy.payment}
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
        {/* HERO SECTION */}
        <LandingHero
          lang={lang}
          onEnterApp={onEnterApp}
          onOpenSignUp={() => openAuth('signup')}
          onScrollToProducts={() => scrollToSection('products')}
        />

        {/* PRODUCTS SECTION — 3-Step Animated Switcher & 6-Card Animated Bento Grid */}
        <WorkflowShowcase
          lang={lang}
          onOpenProPlan={() => onOpenPayment('pro', billingCycle)}
        />

        {/* ABOUT US SECTION */}
        <section
          id="about"
          className="border-t border-black/[0.06] bg-white py-20 sm:py-28 scroll-mt-20"
        >
          <RevealBlock className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-4">
              <span className="inline-flex items-center h-6 px-3 rounded-full bg-[#f4f4f5] ring-1 ring-black/[0.07] text-[11px] font-semibold tracking-[0.06em] uppercase text-[#525866]">
                {lang === 'en' ? 'About Us' : 'Nosotros'}
              </span>
              <h2 className="text-[30px] sm:text-[38px] font-semibold tracking-[-0.03em] text-[#111315] leading-[1.1] balance">
                {lang === 'en'
                  ? 'Built from the workshop counter, not from a generic ERP.'
                  : 'Nacido en el mostrador de un taller, no en un ERP genérico.'}
              </h2>
              <p className="text-[15px] text-[#525866] leading-relaxed">
                {lang === 'en'
                  ? 'Bielify runs right beside your existing billing software. It replaces paper notes, scattered WhatsApps, and manual Audatex re-typing with one clear shop-floor control layer.'
                  : 'Bielify trabaja al lado de tu programa de facturación actual. Sustituye notas en papel, WhatsApps sueltos y peritaciones tecleadas a mano por una sola capa visual de control en nave.'}
              </p>
            </div>

            <div className="lg:col-span-7 space-y-3">
              {[
                {
                  num: '01',
                  title: lang === 'en' ? 'Speed at the desk' : 'Rapidez en oficina',
                  body:
                    lang === 'en'
                      ? 'Search any vehicle by license plate, track bay and key tag in one glance, and convert an inspection into a supplier order in a single click.'
                      : 'Busca cualquier coche por matrícula, localiza nave y llavero en un segundo y convierte una inspección en pedido con un clic.',
                },
                {
                  num: '02',
                  title: lang === 'en' ? 'Real supplier margins' : 'Precios reales de recambista',
                  body:
                    lang === 'en'
                      ? 'Insurance adjuster prices stay separated as reference while your real supplier quotes, discounts, and 21% VAT totals drive every order.'
                      : 'Los importes orientativos del perito se guardan aparte como referencia, mientras tus presupuestos reales de recambistas y sus descuentos marcan el coste.',
                },
                {
                  num: '03',
                  title: lang === 'en' ? 'Keeps your ERP intact' : 'Compatible con tu ERP',
                  body:
                    lang === 'en'
                      ? 'Keep GestFuturo, Excel, or your accountant for VeriFactu invoicing. Export clean billing packs per vehicle whenever a repair is ready to close.'
                      : 'Mantén GestFuturo, Excel o tu gestoría para facturar. Exporta el resumen limpio de piezas y horas por coche cuando toque cerrar la orden.',
                },
              ].map((item) => (
                <div
                  key={item.num}
                  className="rounded-3xl bg-[#f4f4f5]/75 ring-1 ring-black/[0.06] p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-5 items-start"
                >
                  <div className="sm:col-span-5 flex items-center gap-2.5">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-xl bg-white ring-1 ring-black/[0.08] font-data text-[11px] font-semibold text-[#111315] tabular shrink-0">
                      {item.num}
                    </span>
                    <span className="text-[15px] font-semibold text-[#111315] tracking-[-0.015em]">
                      {item.title}
                    </span>
                  </div>
                  <p className="sm:col-span-7 text-[14px] text-[#525866] leading-relaxed">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </RevealBlock>
        </section>

        {/* PRICING SECTION */}
        <section
          id="pricing"
          className="border-t border-black/[0.06] bg-white py-20 sm:py-28 scroll-mt-20"
        >
          <RevealBlock className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="space-y-3 max-w-xl">
                <span className="inline-flex items-center h-6 px-3 rounded-full bg-[#f4f4f5] ring-1 ring-black/[0.07] text-[11px] font-semibold tracking-[0.06em] uppercase text-[#525866]">
                  {lang === 'en' ? 'Pricing' : 'Precios'}
                </span>
                <h2 className="text-[30px] sm:text-[38px] font-semibold tracking-[-0.03em] text-[#111315] leading-[1.1] balance">
                  {lang === 'en'
                    ? 'Simple monthly plans. Switch live anytime.'
                    : 'Planes claros sin permanencia. Cambia cuando quieras.'}
                </h2>
                <p className="text-[15px] text-[#525866]">
                  {lang === 'en'
                    ? 'Start with Starter for daily shop-floor control, or choose Pro for full margin analytics and AI appraisal PDF import.'
                    : 'Empieza con Taller Base para el control diario de nave o elige Taller Pro para Análisis completo e importación de peritaciones PDF.'}
                </p>
              </div>

              {/* Monthly / Annual Billing Toggle */}
              <div
                className="inline-flex items-center p-1 rounded-full bg-[#f4f4f5] ring-1 ring-black/[0.07] self-start sm:self-auto shrink-0"
                role="tablist"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={billingCycle === 'monthly'}
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-4 py-1.5 rounded-full text-[13px] transition-all whitespace-nowrap cursor-pointer ${
                    billingCycle === 'monthly'
                      ? 'bg-white text-[#111315] font-semibold shadow-xs ring-1 ring-black/[0.06]'
                      : 'text-[#69707b] hover:text-[#111315] font-medium'
                  }`}
                >
                  {lang === 'en' ? 'Monthly' : 'Mensual'}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={billingCycle === 'annual'}
                  onClick={() => setBillingCycle('annual')}
                  className={`px-4 py-1.5 rounded-full text-[13px] transition-all whitespace-nowrap cursor-pointer ${
                    billingCycle === 'annual'
                      ? 'bg-white text-[#111315] font-semibold shadow-xs ring-1 ring-black/[0.06]'
                      : 'text-[#69707b] hover:text-[#111315] font-medium'
                  }`}
                >
                  {lang === 'en'
                    ? `Annual (-${Math.round(ANNUAL_DISCOUNT_RATE * 100)}%)`
                    : `Anual (-${Math.round(ANNUAL_DISCOUNT_RATE * 100)} %)`}
                </button>
              </div>
            </div>

            {/* Two Rounded-3xl Plan Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {(['starter', 'pro'] as PlanId[]).map((planId) => {
                const plan = PLANS[planId];
                const pricing = planId === 'starter' ? starterPricing : proPricing;
                const isPro = planId === 'pro';
                const isCurrent = currentPlan === planId;

                return (
                  <section
                    key={planId}
                    className={`rounded-3xl p-7 sm:p-8 flex flex-col justify-between gap-6 transition-all duration-200 ${
                      isPro
                        ? 'bg-white ring-1 ring-[#111315]/20 shadow-[0_20px_50px_-24px_rgba(17,19,21,0.18)]'
                        : 'bg-[#f4f4f5]/60 ring-1 ring-black/[0.08]'
                    }`}
                  >
                    <div className="space-y-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <span
                            className={`inline-flex items-center h-6 px-3 rounded-full text-[10.5px] font-semibold tracking-[0.06em] uppercase ${
                              isPro
                                ? 'bg-[#111315] text-white'
                                : 'bg-white ring-1 ring-black/[0.08] text-[#525866]'
                            }`}
                          >
                            {isPro
                              ? lang === 'en'
                                ? 'Recommended · Full suite'
                                : 'Recomendado · Suite completa'
                              : lang === 'en'
                              ? 'Essential operations'
                              : 'Operativa esencial'}
                          </span>
                          <h3 className="text-[24px] font-semibold tracking-[-0.025em] text-[#111315] mt-3">
                            {lang === 'en' ? plan.nameEn : plan.nameEs}
                          </h3>
                          <p className="text-[14px] text-[#525866] mt-1">
                            {lang === 'en' ? plan.audienceEn : plan.audienceEs}
                          </p>
                        </div>

                        {isCurrent && (
                          <span className="inline-flex h-6 px-2.5 items-center rounded-full bg-[#e8f5ee] text-[#15803d] text-[11px] font-semibold whitespace-nowrap shrink-0">
                            {lang === 'en' ? 'Active plan' : 'Plan activo'}
                          </span>
                        )}
                      </div>

                      <div className="pb-5 border-b border-black/[0.08]">
                        <div className="flex items-baseline gap-2">
                          <span className="font-data text-[40px] font-semibold tracking-[-0.03em] text-[#111315] tabular leading-none">
                            {formatEur(pricing.effectiveMonthly)}
                          </span>
                          <span className="text-[13px] text-[#69707b]">
                            {lang === 'en' ? '/ month excl. VAT' : '/ mes + IVA'}
                          </span>
                        </div>
                        <div className="text-[12px] text-[#69707b] mt-2 font-data tabular">
                          {billingCycle === 'annual'
                            ? lang === 'en'
                              ? `Billed annually (${formatEur(pricing.subtotal)}/yr · save ${formatEur(pricing.annualSavings)})`
                              : `Facturación anual (${formatEur(pricing.subtotal)}/año · ahorras ${formatEur(pricing.annualSavings)})`
                            : lang === 'en'
                            ? `Total with 21% VAT: ${formatEur(pricing.total)}/mo`
                            : `Total con IVA 21 %: ${formatEur(pricing.total)}/mes`}
                        </div>
                      </div>

                      <ul className="space-y-2.5">
                        {plan.features.map((feat) => (
                          <li
                            key={feat.labelEn}
                            className={`flex items-start gap-2.5 text-[14px] ${
                              feat.included ? 'text-[#374151]' : 'text-[#9ca3af]'
                            }`}
                          >
                            {feat.included ? (
                              <Check className="w-4 h-4 text-[#15803d] shrink-0 mt-0.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-[#9ca3af] shrink-0 mt-0.5" />
                            )}
                            <span>{lang === 'en' ? feat.labelEn : feat.labelEs}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenPayment(planId, billingCycle)}
                        className={`flex-1 inline-flex items-center justify-center px-6 h-11 rounded-full text-[13.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          isPro
                            ? 'bg-[#111315] text-white hover:bg-[#23262b] shadow-[0_1px_2px_rgba(17,19,21,0.18)]'
                            : 'bg-white ring-1 ring-black/[0.12] text-[#111315] hover:bg-[#f9fafb]'
                        }`}
                      >
                        <span>
                          {isCurrent
                            ? lang === 'en'
                              ? 'See plan'
                              : 'Ver plan'
                            : isPro
                            ? lang === 'en'
                              ? 'Choose Pro'
                              : 'Elegir Taller Pro'
                            : lang === 'en'
                            ? 'Choose Starter'
                            : 'Elegir Taller Base'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openAuth('signup', planId)}
                        className="px-5 h-11 rounded-full text-[13px] font-medium text-[#525866] hover:text-[#111315] hover:bg-black/[0.04] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {lang === 'en' ? 'Sign up first' : 'Crear cuenta'}
                      </button>
                    </div>
                  </section>
                );
              })}
            </div>

            {/* Feature Comparison Matrix */}
            <div className="rounded-3xl bg-white ring-1 ring-black/[0.08] overflow-hidden">
              <div className="px-6 py-4 border-b border-black/[0.07] bg-[#f4f4f5]/60 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[15px] font-semibold text-[#111315]">
                  {lang === 'en'
                    ? 'Plan feature comparison'
                    : 'Comparativa detallada de funciones'}
                </h3>
                <span className="text-[12px] text-[#69707b]">
                  {lang === 'en'
                    ? 'Online subscription coming soon'
                    : 'Contratación online muy pronto'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-black/[0.07] bg-white text-[12px] text-[#69707b]">
                      <th className="py-3.5 px-6 font-semibold">
                        {lang === 'en' ? 'Capability' : 'Módulo / función'}
                      </th>
                      <th className="py-3.5 px-6 font-semibold w-44">
                        {lang === 'en' ? 'Starter (€19)' : 'Taller Base (19 €)'}
                      </th>
                      <th className="py-3.5 px-6 font-semibold w-44 text-[#111315]">
                        {lang === 'en' ? 'Pro (€35)' : 'Taller Pro (35 €)'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-black/[0.06] text-[13.5px]">
                    {PLAN_COMPARISON_ROWS.map((row) => (
                      <tr key={row.featureEn} className="hover:bg-[#f9fafb] transition-colors">
                        <td className="py-3.5 px-6 text-[#111315]">
                          {lang === 'en' ? row.featureEn : row.featureEs}
                        </td>
                        <td className="py-3.5 px-6">
                          <span
                            className={`inline-flex items-center gap-1.5 ${
                              row.starterIncluded ? 'text-[#374151]' : 'text-[#9ca3af]'
                            }`}
                          >
                            {row.starterIncluded ? (
                              <Check className="w-3.5 h-3.5 text-[#15803d]" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-[#9ca3af]" />
                            )}
                            <span>{lang === 'en' ? row.starterEn : row.starterEs}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-6 font-medium text-[#111315]">
                          <span className="inline-flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[#15803d]" />
                            <span>{lang === 'en' ? row.proEn : row.proEs}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </RevealBlock>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-black/[0.07] bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-heading text-[18px] font-bold tracking-[0.04em] text-[#111315]">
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
              {navCopy.about}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('products')}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              {navCopy.products}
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
              onClick={() => onOpenPayment(currentPlan, billingCycle)}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              {navCopy.payment}
            </button>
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

          <div className="relative z-10 w-full max-w-md bg-white rounded-3xl ring-1 ring-black/[0.08] overflow-hidden shadow-2xl animate-fade-in">
            <div className="px-6 py-4 border-b border-black/[0.07] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-heading text-[18px] font-bold tracking-[0.04em] text-[#111315]">
                  BIELIFY
                </span>
                <span className="text-black/20" aria-hidden="true">
                  /
                </span>
                <h2
                  id="bielify-auth-title"
                  className="text-[14px] font-semibold text-[#111315]"
                >
                  {authModal === 'signin' ? navCopy.signIn : navCopy.signUp}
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
                  {navCopy.signUp}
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
                <div className="space-y-1.5">
                  <div className="text-[12px] font-medium text-[var(--ink-secondary)]">
                    {lang === 'en' ? 'Starting plan' : 'Plan inicial'}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['starter', 'pro'] as PlanId[]).map((pid) => {
                      const active = authPlan === pid;
                      return (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => setAuthPlan(pid)}
                          className={`text-left p-3 rounded-2xl border transition-colors cursor-pointer ${
                            active
                              ? 'border-[#111315] bg-[#f4f4f5]'
                              : 'border-black/[0.08] hover:border-black/20'
                          }`}
                        >
                          <div className="text-[13px] font-semibold text-[#111315]">
                            {getPlanLabel(pid, lang)}
                          </div>
                          <div className="font-data text-[12px] text-[#69707b] tabular mt-0.5">
                            {formatEur(PLANS[pid].monthlyEur)}
                            {lang === 'en' ? '/mo' : '/mes'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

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
                    ? `Create account (${getPlanLabel(authPlan, lang)})`
                    : `Crear cuenta (${getPlanLabel(authPlan, lang)})`}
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
