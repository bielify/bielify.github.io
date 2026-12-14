import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Menu,
  X,
} from 'lucide-react';
import {
  getPlanPrice,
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
            <span className="font-heading text-[21px] font-bold tracking-[0.02em] text-[#111315] leading-none">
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
              className="hidden sm:inline-flex items-center gap-0.5 mr-1 p-0.5 rounded-full bg-[#f4f4f5] ring-1 ring-black/[0.06] text-[11.5px] font-medium text-[#69707b]"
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
            <button
              type="button"
              onClick={() => openAuth('signin')}
              className="hidden sm:inline-flex px-4 py-2 rounded-full text-[13px] font-semibold text-[#111315] hover:bg-black/[0.05] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {navCopy.signIn}
            </button>
            <button
              type="button"
              onClick={() => openAuth('signup')}
              className="px-3.5 sm:px-4.5 py-2 rounded-full bg-[#111315] text-white text-[13px] font-semibold hover:bg-[#23262b] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_1px_2px_rgba(17,19,21,0.18)]"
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

        {/* Mobile Nav Drawer (flush edge-to-edge) */}
        {mobileNavOpen && (
          <div className="md:hidden bg-white border-t border-black/[0.06] px-4 py-3 space-y-1">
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

        {/* ABOUT US SECTION — Real Reception-Desk Story */}
        <section
          id="about"
          className="border-t border-black/[0.06] bg-white py-20 sm:py-28 scroll-mt-20"
        >
          <RevealBlock className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <div className="lg:col-span-5 space-y-4">
              <span className="inline-flex items-center h-6 px-3 rounded-full bg-[#eff4ff] text-[11px] font-semibold tracking-[0.06em] uppercase text-[#1e40af]">
                {lang === 'en' ? 'Why Bielify exists' : 'Por qué nació Bielify'}
              </span>
              <h2 className="text-[30px] sm:text-[38px] font-semibold tracking-[-0.03em] text-[#111315] leading-[1.1] balance">
                {lang === 'en'
                  ? 'Born after the hardest week on paper at a real workshop desk.'
                  : 'Nacido tras una semana imposible apuntando coches a papel en recepción.'}
              </h2>
              <p className="text-[15px] text-[#525866] leading-relaxed">
                {lang === 'en'
                  ? 'When you manage 10–15 active cars with 3 to 20 parts each on paper, every phone call turns into 10 minutes of stress searching through folders. Bielify was built to turn that chaos into one calm screen.'
                  : 'Cuando llevas 10–15 coches activos con de 3 a 20 piezas cada uno en folios, cada llamada se convierte en 10 minutos de estrés buscando papeles. Bielify nació para convertir ese caos en una sola pantalla clara.'}
              </p>
            </div>

            <div className="lg:col-span-7 space-y-3">
              {[
                {
                  num: '01',
                  title:
                    lang === 'en'
                      ? 'From 15 min on paper to under 1 min'
                      : 'De 15 min en papel a menos de 1 min',
                  body:
                    lang === 'en'
                      ? 'Log a vehicle, client, and all its parts in seconds — grouped cleanly by license plate so nothing gets buried on a loose sheet.'
                      : 'Anota coche, cliente y todas sus piezas en segundos — agrupado por matrícula para que no se pierda nada en folios sueltos.',
                },
                {
                  num: '02',
                  title:
                    lang === 'en'
                      ? 'Answer any call in 5 seconds'
                      : 'Responde cualquier llamada en 5 segundos',
                  body:
                    lang === 'en'
                      ? 'No more searching 10 minutes to check if a headlight was ordered or what it costs. Type the plate or part and see price, supplier, and ETA live.'
                      : 'Sin buscar 10 minutos para saber si un faro está pedido o cuánto cuesta. Escribe la matrícula o pieza y ves precio, recambista y estado al instante.',
                },
                {
                  num: '03',
                  title:
                    lang === 'en'
                      ? '30–40 calm minutes back every day'
                      : '30–40 minutos de calma cada día',
                  body:
                    lang === 'en'
                      ? 'Instead of spending half an hour chasing paper notes and delays, you see every car in front of you and actually have time to enjoy your coffee.'
                      : 'En lugar de perder media hora persiguiendo notas y retrasos, tienes todo delante en pantalla y tiempo real para tomarte el café tranquilo.',
                },
              ].map((item) => (
                <div
                  key={item.num}
                  className="rounded-[16px] bg-[#f4f4f5]/75 ring-1 ring-black/[0.06] p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-5 items-start"
                >
                  <div className="sm:col-span-5 flex items-center gap-2.5">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-[8px] bg-white ring-1 ring-black/[0.08] font-data text-[11px] font-semibold text-[#111315] tabular shrink-0">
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

        {/* PRICING SECTION — Single Flat €20/month All-Inclusive Plan */}
        <section
          id="pricing"
          className="border-t border-black/[0.06] bg-white py-20 sm:py-28 scroll-mt-20"
        >
          <RevealBlock className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="space-y-3 max-w-2xl">
              <span className="inline-flex items-center h-6 px-3 rounded-full bg-[#f4f4f5] ring-1 ring-black/[0.07] text-[11px] font-semibold tracking-[0.06em] uppercase text-[#525866]">
                {lang === 'en' ? 'Pricing' : 'Precio único'}
              </span>
              <h2 className="text-[30px] sm:text-[40px] font-bold tracking-[-0.03em] text-[#111315] leading-[1.08] balance">
                {lang === 'en'
                  ? 'Try the demo free. One flat price when you are ready.'
                  : 'Prueba la demo gratis. Una sola tarifa cuando decidas usarlo.'}
              </h2>
              <p className="text-[15.5px] text-[#525866] leading-relaxed">
                {lang === 'en'
                  ? 'No hidden tiers, no locked features, no per-seat fees. Every workshop tool is included in one monthly plan.'
                  : 'Sin niveles escondidos, sin funciones bloqueadas ni costes por usuario. Todo Bielify incluido en una sola suscripción mensual.'}
              </p>
            </div>

            {/* Single Heroic Rounded-3xl Plan Card */}
            {(() => {
              const plan = PLANS.pro;
              const pricing = getPlanPrice('pro', 'monthly');
              return (
                <section className="rounded-[16px] bg-white ring-1 ring-black/[0.09] shadow-[0_20px_50px_-24px_rgba(17,19,21,0.14)] p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                  {/* Left: Price + CTAs */}
                  <div className="lg:col-span-5 space-y-6">
                    <div>
                      <span className="inline-flex items-center h-6 px-3 rounded-full bg-[#111315] text-white text-[10.5px] font-semibold tracking-[0.06em] uppercase">
                        {lang === 'en' ? 'All features included' : 'Todo incluido · Sin límites'}
                      </span>
                      <h3 className="text-[26px] font-bold tracking-[-0.025em] text-[#111315] mt-3">
                        {lang === 'en' ? plan.nameEn : plan.nameEs}
                      </h3>
                      <p className="text-[14px] text-[#525866] mt-1.5 leading-relaxed">
                        {lang === 'en' ? plan.audienceEn : plan.audienceEs}
                      </p>
                    </div>

                    <div className="pb-6 border-b border-black/[0.08]">
                      <div className="flex items-baseline gap-2">
                        <span className="font-data text-[48px] font-bold tracking-[-0.035em] text-[#111315] tabular leading-none">
                          {formatEur(pricing.effectiveMonthly)}
                        </span>
                        <span className="text-[14px] text-[#69707b]">
                          {lang === 'en' ? '/ month excl. VAT' : '/ mes + IVA'}
                        </span>
                      </div>
                      <div className="text-[12.5px] text-[#69707b] mt-2 font-data tabular">
                        {lang === 'en'
                          ? `Total with 21% VAT: ${formatEur(pricing.total)}/mo · Cancel anytime`
                          : `Total con IVA 21 %: ${formatEur(pricing.total)}/mes · Sin permanencia`}
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5">
                      <button
                        type="button"
                        onClick={onEnterApp}
                        className="w-full inline-flex items-center justify-center px-6 h-12 rounded-full bg-[#111315] text-white text-[14px] font-semibold hover:bg-[#23262b] shadow-[0_1px_2px_rgba(17,19,21,0.18)] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {lang === 'en' ? 'Try free interactive demo' : 'Probar demo gratis'}
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenPayment('pro', 'monthly')}
                        className="w-full inline-flex items-center justify-center px-6 h-12 rounded-full bg-white ring-1 ring-black/[0.12] text-[#111315] text-[14px] font-semibold hover:bg-[#f9fafb] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {lang === 'en'
                          ? `Subscribe · ${formatEur(pricing.effectiveMonthly)}/mo`
                          : `Suscribirse · ${formatEur(pricing.effectiveMonthly)}/mes`}
                      </button>
                    </div>
                  </div>

                  {/* Right: Clean All-Inclusive Checklist Well */}
                  <div className="lg:col-span-7 rounded-[8px] bg-[#f4f4f5]/80 ring-1 ring-black/[0.05] p-6 sm:p-7 space-y-4">
                    <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#525866]">
                      {lang === 'en'
                        ? 'Everything included from day one'
                        : 'Todo lo que incluye desde el primer día'}
                    </div>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
                </section>
              );
            })()}
          </RevealBlock>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-black/[0.07] bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-heading text-[18px] font-bold tracking-[0.02em] text-[#111315]">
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

          <div className="relative z-10 w-full max-w-md bg-white rounded-[16px] ring-1 ring-black/[0.08] overflow-hidden shadow-2xl animate-fade-in">
            <div className="px-6 py-4 border-b border-black/[0.07] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-heading text-[18px] font-bold tracking-[0.02em] text-[#111315]">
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
