import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Check,
  ClipboardCheck,
  CreditCard,
  FileUp,
  Lock,
  Menu,
  Package,
  Wrench,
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
import heroWorkshopImg from '../assets/images/hero_bielify_workshop_1796763525931.jpg';
import {
  BillingCycle,
  Lang,
  PlanId,
  WorkshopAccount,
} from '../types/bielify';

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
  const [heroImgFailed, setHeroImgFailed] = useState(false);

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
          payment: 'Payment Screen',
          signIn: 'Sign In',
          signUp: 'Sign Up',
        }
      : {
          about: 'Nosotros',
          products: 'Productos',
          pricing: 'Precios',
          payment: 'Pantalla de pago',
          signIn: 'Iniciar sesión',
          signUp: 'Crear cuenta',
        };

  const starterPricing = getPlanPrice('starter', billingCycle);
  const proPricing = getPlanPrice('pro', billingCycle);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 h-16 bg-[var(--surface)]/95 backdrop-blur-xs border-b border-[var(--line)]">
        <div className="max-w-[1200px] mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Wordmark */}
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center text-left whitespace-nowrap shrink-0"
          >
            <span className="font-plate text-[22px] font-bold tracking-[0.06em] text-[var(--ink)] leading-none">
              BIELIFY
            </span>
          </button>

          {/* Center: 4 Navigation Links */}
          <nav
            className="hidden md:flex items-center gap-7"
            aria-label={lang === 'en' ? 'Primary navigation' : 'Navegación principal'}
          >
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="text-[14px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0"
            >
              {navCopy.about}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('products')}
              className="text-[14px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0"
            >
              {navCopy.products}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="text-[14px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0"
            >
              {navCopy.pricing}
            </button>
            <button
              type="button"
              onClick={() => onOpenPayment(currentPlan, billingCycle)}
              className="text-[14px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0"
            >
              {navCopy.payment}
            </button>
          </nav>

          {/* Right: Sign In & Sign Up (Explicitly Required) */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openAuth('signin')}
              className="px-3.5 py-2 rounded-lg text-[13px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors whitespace-nowrap shrink-0"
            >
              {navCopy.signIn}
            </button>
            <button
              type="button"
              onClick={() => openAuth('signup')}
              className="px-4 py-2 rounded-lg bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] transition-colors whitespace-nowrap shrink-0"
            >
              {navCopy.signUp}
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="md:hidden p-2 rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
              aria-label={lang === 'en' ? 'Open menu' : 'Abrir menú'}
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="md:hidden bg-[var(--surface)] border-b border-[var(--line)] px-4 py-3 space-y-1">
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="w-full text-left px-3 py-2 rounded-lg text-[14px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
            >
              {navCopy.about}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('products')}
              className="w-full text-left px-3 py-2 rounded-lg text-[14px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
            >
              {navCopy.products}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="w-full text-left px-3 py-2 rounded-lg text-[14px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
            >
              {navCopy.pricing}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                onOpenPayment(currentPlan, billingCycle);
              }}
              className="w-full text-left px-3 py-2 rounded-lg text-[14px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]"
            >
              {navCopy.payment}
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-16 sm:pb-20">
          {/* Top quiet language + active session strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8 sm:mb-10">
            <div className="text-[12px] text-[var(--muted)]">
              {lang === 'en'
                ? 'Workshop & bodyshop operations software · Spain & Europe'
                : 'Software de gestión para talleres de mecánica y chapa · España y Europa'}
            </div>

            <div className="flex items-center gap-4 text-[12px]">
              <button
                type="button"
                onClick={onEnterApp}
                className="text-[var(--ink-secondary)] hover:text-[var(--ink)] font-medium transition-colors whitespace-nowrap"
              >
                {lang === 'en'
                  ? `Active workspace (${getPlanLabel(currentPlan, lang)})`
                  : `Espacio activo (${getPlanLabel(currentPlan, lang)})`}
              </button>
              <span className="text-[var(--line)]" aria-hidden="true">
                /
              </span>
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onChangeLang('es')}
                  className={`font-semibold transition-colors ${
                    lang === 'es'
                      ? 'text-[var(--ink)]'
                      : 'text-[var(--faint)] hover:text-[var(--ink-secondary)]'
                  }`}
                >
                  ES
                </button>
                <span className="text-[var(--line)]" aria-hidden="true">
                  /
                </span>
                <button
                  type="button"
                  onClick={() => onChangeLang('en')}
                  className={`font-semibold transition-colors ${
                    lang === 'en'
                      ? 'text-[var(--ink)]'
                      : 'text-[var(--faint)] hover:text-[var(--ink-secondary)]'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </div>

          {/* Big Typographic Logo Lockup (Text-Based Starting Base) */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 sm:pb-8 border-b border-[var(--line)]">
            <div className="flex items-baseline">
              <div
                className="font-plate font-bold tracking-[0.08em] text-[var(--ink)] leading-[0.88] select-none"
                style={{ fontSize: 'clamp(3.25rem, 8.5vw, 6.25rem)' }}
              >
                BIELIFY
              </div>
            </div>

            <div className="text-[13px] font-medium text-[var(--muted)] sm:text-right max-w-xs">
              {lang === 'en'
                ? 'Inspections · Parts orders · Bodywork sheets · Insurer PDFs · Analytics'
                : 'Inspecciones · Pedidos · Chapa y pintura · Peritaciones PDF · Análisis'}
            </div>
          </div>

          {/* Headline + Action Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pt-8 sm:pt-10 pb-10 sm:pb-12 items-end">
            <div className="lg:col-span-7">
              <h1
                className="font-semibold tracking-[-0.03em] text-[var(--ink)] leading-[1.06] balance"
                style={{ fontSize: 'clamp(2.25rem, 4.4vw, 3.75rem)' }}
              >
                {lang === 'en'
                  ? 'Amplify the part that moves your workshop.'
                  : 'Impulsa el motor que mueve tu taller.'}
              </h1>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <p className="text-[15px] sm:text-[16px] text-[var(--ink-secondary)] leading-relaxed">
                {lang === 'en'
                  ? 'From vehicle intake and insurance appraisal PDFs to supplier quote comparison, bodywork sheets, and margin analytics—everything your workshop counter needs in one calm workspace.'
                  : 'Desde la entrada del vehículo y las peritaciones PDF hasta la comparativa de recambistas, hojas de chapa y control de márgenes. Todo lo que gestionas en el mostrador en un solo espacio.'}
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onEnterApp}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[var(--brand)] text-[var(--on-brand)] text-[14px] font-semibold hover:bg-[var(--brand-hover)] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>
                    {lang === 'en' ? 'Enter workshop' : 'Entrar al taller'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('pricing')}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[14px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>
                    {lang === 'en' ? 'View pricing & plans' : 'Ver precios y planes'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* 16:9 Architectural Workshop Photograph */}
          <figure className="rounded-xl overflow-hidden border border-[var(--line)] bg-[var(--surface-subtle)]">
            {!heroImgFailed ? (
              <img
                src={heroWorkshopImg}
                alt={
                  lang === 'en'
                    ? 'Clean modern European automotive workshop bay with a dark hatchback on a two-post hydraulic lift, matte steel tool cabinets, and warm daylight'
                    : 'Taller automotriz europeo moderno y ordenado con un turismo en un elevador hidráulico, bancos de herramientas y luz natural cálida'
                }
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full aspect-[16/9] object-cover object-center block"
              />
            ) : (
              <div className="w-full aspect-[16/9] bg-[var(--surface-subtle)] flex flex-col items-center justify-center px-6 text-center">
                <span className="font-plate text-[44px] font-bold tracking-[0.08em] text-[var(--ink)]">
                  BIELIFY
                </span>
                <span className="text-[13px] text-[var(--muted)] mt-2">
                  {lang === 'en'
                    ? 'Automotive workshop operations workspace'
                    : 'Gestión operativa de talleres mecánicos y de carrocería'}
                </span>
              </div>
            )}
          </figure>

          {/* Quiet Unboxed Capability Strip */}
          <div className="mt-6 pt-5 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[13px] text-[var(--muted)]">
            <span>
              {lang === 'en'
                ? 'Built for European workshops (EUR · 21% VAT · 24h calendar)'
                : 'Diseñado para talleres europeos (EUR · IVA 21 % · horario 24 h)'}
            </span>
            <span className="font-data tabular text-[var(--ink-secondary)]">
              {lang === 'en'
                ? 'Starter €19/mo · Pro €35/mo'
                : 'Taller Base 19 €/mes · Taller Pro 35 €/mes'}
            </span>
          </div>
        </section>

        {/* PRODUCTS SECTION — Asymmetric Bento Grid */}
        <section
          id="products"
          className="border-t border-[var(--line)] bg-[var(--surface)]/50 py-16 sm:py-20 scroll-mt-16"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
              <div className="lg:col-span-7 space-y-2">
                <div className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--accent)]">
                  {lang === 'en' ? 'Products' : 'Productos'}
                </div>
                <h2 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] text-[var(--ink)] leading-tight balance">
                  {lang === 'en'
                    ? 'Four workshop modules built around the vehicle plate.'
                    : 'Cuatro módulos diseñados alrededor de cada matrícula.'}
                </h2>
              </div>
              <p className="lg:col-span-5 text-[14px] text-[var(--muted)] leading-relaxed">
                {lang === 'en'
                  ? 'Every inspection, supplier quote, bodywork sheet, and expense stays connected to the car so nothing gets lost between the counter and the lift.'
                  : 'Cada inspección, presupuesto de proveedor, hoja de chapa y gasto queda enlazado al coche para que nada se pierda entre la oficina y el elevador.'}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* 01 — Wide Feature Card */}
              <article className="lg:col-span-2 bg-[var(--surface)] border border-[var(--line)] rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-data text-[12px] font-semibold text-[var(--accent)]">
                      01 · {lang === 'en' ? 'Inspections & Insurer PDFs' : 'Inspecciones y Peritaciones PDF'}
                    </span>
                    <span className="text-[12px] text-[var(--muted)]">
                      {lang === 'en' ? 'Core + PDF AI in Pro' : 'Base + PDF IA en Pro'}
                    </span>
                  </div>
                  <h3 className="text-[20px] font-semibold tracking-[-0.015em] text-[var(--ink)]">
                    {lang === 'en'
                      ? 'Stop typing parts by hand from insurance appraisals.'
                      : 'Deja de copiar piezas a mano desde las valoraciones del perito.'}
                  </h3>
                  <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed max-w-2xl">
                    {lang === 'en'
                      ? 'Log vehicle inspections manually or drop an Audatex, GT Motive, or SilverDAT appraisal PDF. Bielify extracts vehicle details, claim number, OEM references, and adjuster guide prices into an editable checklist—then compares real quotes from your suppliers side by side.'
                      : 'Registra inspecciones manualmente o sube el PDF de valoración de Audatex, GT Motive o SilverDAT. Bielify extrae matrícula, siniestro, referencias OEM y precios orientativos del perito en una lista editable para compararlos luego con tus recambistas reales.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-[var(--line-soft)] flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1.5">
                    <ClipboardCheck className="w-4 h-4 text-[var(--accent)]" />
                    {lang === 'en' ? 'Best net supplier auto-highlighted' : 'Mejor oferta neta resaltada'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <FileUp className="w-4 h-4 text-[var(--accent)]" />
                    {lang === 'en' ? 'Appraisal PDF import (Pro)' : 'Importación PDF de perito (Pro)'}
                  </span>
                </div>
              </article>

              {/* 02 — Compact Card */}
              <article className="bg-[var(--surface)] border border-[var(--line)] rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-data text-[12px] font-semibold text-[var(--accent)]">
                      02 · {lang === 'en' ? 'Parts Orders' : 'Pedidos de recambios'}
                    </span>
                    <span className="text-[12px] text-[var(--muted)]">
                      {lang === 'en' ? 'Included in all plans' : 'En todos los planes'}
                    </span>
                  </div>
                  <h3 className="text-[20px] font-semibold tracking-[-0.015em] text-[var(--ink)]">
                    {lang === 'en'
                      ? 'Track every order from call to delivery.'
                      : 'Controla cada pedido desde la llamada hasta la entrega.'}
                  </h3>
                  <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed">
                    {lang === 'en'
                      ? 'Flag late parts automatically, mark deliveries in one click, and browse your complete purchase archive grouped by year and month.'
                      : 'Detecta retrasos automáticamente, marca piezas recibidas en un clic y consulta el archivo histórico agrupado por año y mes.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-[var(--line-soft)] flex items-center gap-2 text-[13px] text-[var(--muted)]">
                  <Package className="w-4 h-4 text-[var(--accent)]" />
                  <span>
                    {lang === 'en'
                      ? 'List price, discount % & 21% VAT'
                      : 'PVP, % descuento e IVA 21 %'}
                  </span>
                </div>
              </article>

              {/* 03 — Compact Card */}
              <article className="bg-[var(--surface)] border border-[var(--line)] rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-data text-[12px] font-semibold text-[var(--accent)]">
                      03 · {lang === 'en' ? 'Bodywork & Calendar' : 'Chapa y Calendario'}
                    </span>
                    <span className="text-[12px] text-[var(--muted)]">
                      {lang === 'en' ? 'Included in all plans' : 'En todos los planes'}
                    </span>
                  </div>
                  <h3 className="text-[20px] font-semibold tracking-[-0.015em] text-[var(--ink)]">
                    {lang === 'en'
                      ? '18-zone car schematic & 24h bay schedule.'
                      : 'Esquema de 18 zonas y agenda diaria 24 h.'}
                  </h3>
                  <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed">
                    {lang === 'en'
                      ? 'Assign panels, paint notes, and technicians on printable bodywork work orders, paired with a European 08:00–20:00 workshop calendar.'
                      : 'Marca aletas, puertas, pintura y operarios en hojas de trabajo imprimibles, junto a un calendario europeo de 08:00 a 20:00.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-[var(--line-soft)] flex items-center gap-2 text-[13px] text-[var(--muted)]">
                  <Wrench className="w-4 h-4 text-[var(--accent)]" />
                  <span>
                    {lang === 'en'
                      ? 'Printable A4 workshop sheets'
                      : 'Hojas imprimibles para el taller'}
                  </span>
                </div>
              </article>

              {/* 04 — Wide Pro Analytics Card */}
              <article className="lg:col-span-2 bg-[var(--surface)] border border-[var(--line)] rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-data text-[12px] font-semibold text-[var(--accent)]">
                      04 · {lang === 'en' ? 'Workshop Analytics' : 'Análisis y Márgenes'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--ink-secondary)]">
                      <Lock className="w-3.5 h-3.5 text-[var(--accent)]" />
                      {lang === 'en' ? 'Taller Pro (€35/mo)' : 'Exclusivo Taller Pro (35 €/mes)'}
                    </span>
                  </div>
                  <h3 className="text-[20px] font-semibold tracking-[-0.015em] text-[var(--ink)]">
                    {lang === 'en'
                      ? 'Know your real spend, supplier discounts, and technician output.'
                      : 'Controla tu gasto real en piezas, descuentos y carga por operario.'}
                  </h3>
                  <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed max-w-2xl">
                    {lang === 'en'
                      ? 'Filter any date range to see total list price vs. net spend, effective discount per supplier, recurring part unit costs, and bodywork sheets completed per worker—with one-click CSV export.'
                      : 'Filtra cualquier rango de fechas para ver el PVP frente al coste neto real, el descuento efectivo por recambista, el coste medio de cada pieza y las hojas cerradas por trabajador, con exportación directa a CSV.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-[var(--line-soft)] flex flex-wrap items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-1.5 text-[13px] text-[var(--muted)]">
                    <BarChart3 className="w-4 h-4 text-[var(--accent)]" />
                    {lang === 'en'
                      ? 'Parts spend · Supplier discounts · Bodywork by technician'
                      : 'Gasto en recambios · Descuentos por proveedor · Chapa por trabajador'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenPayment('pro', billingCycle)}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--accent)] hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>
                      {lang === 'en' ? 'See Pro plan' : 'Ver plan Taller Pro'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* ABOUT US SECTION */}
        <section
          id="about"
          className="border-t border-[var(--line)] py-16 sm:py-20 scroll-mt-16"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
            <div className="lg:col-span-5 space-y-4">
              <div className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--accent)]">
                {lang === 'en' ? 'About Us' : 'Nosotros'}
              </div>
              <h2 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] text-[var(--ink)] leading-tight balance">
                {lang === 'en'
                  ? 'Built from the workshop counter, not from a generic ERP.'
                  : 'Nacido en el mostrador de un taller, no en un ERP genérico.'}
              </h2>
              <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed">
                {lang === 'en'
                  ? 'Bielify started with a real workshop administrator tired of copying insurance appraisals by hand, chasing supplier quotes across paper notes, and losing track of which car waited for which part. Every screen is shaped around speed, clarity, and daily garage reality.'
                  : 'Bielify nació del día a día de un administrador de taller cansado de teclear peritaciones a mano, buscar presupuestos de recambistas entre papeles y perder de vista qué coche esperaba qué pieza. Cada pantalla prioriza velocidad, orden y claridad real.'}
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
              <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4">
                <div className="sm:col-span-4 text-[14px] font-semibold text-[var(--ink)]">
                  {lang === 'en' ? '01 · Speed at the desk' : '01 · Rapidez en oficina'}
                </div>
                <p className="sm:col-span-8 text-[14px] text-[var(--ink-secondary)] leading-relaxed">
                  {lang === 'en'
                    ? 'Search any vehicle by license plate, compare net supplier prices including 21% VAT, and turn an inspection into an order in a single click.'
                    : 'Busca cualquier coche por matrícula, compara precios netos de proveedor con IVA 21 % y convierte una inspección en pedido con un clic.'}
                </p>
              </div>

              <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4">
                <div className="sm:col-span-4 text-[14px] font-semibold text-[var(--ink)]">
                  {lang === 'en' ? '02 · Real supplier margins' : '02 · Precios reales de proveedor'}
                </div>
                <p className="sm:col-span-8 text-[14px] text-[var(--ink-secondary)] leading-relaxed">
                  {lang === 'en'
                    ? 'Insurance adjuster prices stay cleanly separated as reference figures while your actual supplier quotes and discounts drive every order and cost report.'
                    : 'Los importes orientativos del perito se guardan aparte como referencia, mientras tus llamadas reales a recambistas y sus descuentos marcan el coste real.'}
                </p>
              </div>

              <div className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4">
                <div className="sm:col-span-4 text-[14px] font-semibold text-[var(--ink)]">
                  {lang === 'en' ? '03 · Pay only for what you use' : '03 · Crece al ritmo del taller'}
                </div>
                <p className="sm:col-span-8 text-[14px] text-[var(--ink-secondary)] leading-relaxed">
                  {lang === 'en'
                    ? 'Start with core workshop operations at €19/month, and switch to Pro whenever you need margin analytics and automated insurance PDF imports.'
                    : 'Empieza organizando inspecciones, pedidos y chapa desde 19 €/mes, y activa Taller Pro cuando necesites análisis financiero y peritaciones automáticas.'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* PRICING SECTION */}
        <section
          id="pricing"
          className="border-t border-[var(--line)] bg-[var(--surface)]/50 py-16 sm:py-20 scroll-mt-16"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <div className="text-[12px] font-semibold tracking-[0.08em] uppercase text-[var(--accent)]">
                  {lang === 'en' ? 'Pricing' : 'Precios'}
                </div>
                <h2 className="text-[28px] sm:text-[34px] font-semibold tracking-[-0.025em] text-[var(--ink)] leading-tight balance">
                  {lang === 'en'
                    ? 'Simple monthly plans. Switch live anytime.'
                    : 'Planes claros sin permanencia. Cambia en cualquier momento.'}
                </h2>
                <p className="text-[14px] text-[var(--muted)]">
                  {lang === 'en'
                    ? 'Start with Starter for daily workshop control, or choose Pro for full analytics and AI insurance appraisal PDF import.'
                    : 'Empieza con Taller Base para el día a día o elige Taller Pro para acceder a Análisis completo e importación de peritaciones PDF.'}
                </p>
              </div>

              {/* Monthly / Annual Billing Toggle */}
              <div
                className="inline-flex items-center p-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--line)] self-start sm:self-auto shrink-0"
                role="tablist"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={billingCycle === 'monthly'}
                  onClick={() => setBillingCycle('monthly')}
                  className={`px-3.5 py-1.5 rounded-md text-[13px] transition-colors whitespace-nowrap ${
                    billingCycle === 'monthly'
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                  }`}
                >
                  {lang === 'en' ? 'Monthly' : 'Mensual'}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={billingCycle === 'annual'}
                  onClick={() => setBillingCycle('annual')}
                  className={`px-3.5 py-1.5 rounded-md text-[13px] transition-colors whitespace-nowrap ${
                    billingCycle === 'annual'
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                  }`}
                >
                  {lang === 'en'
                    ? `Annual (-${Math.round(ANNUAL_DISCOUNT_RATE * 100)}%)`
                    : `Anual (-${Math.round(ANNUAL_DISCOUNT_RATE * 100)} %)`}
                </button>
              </div>
            </div>

            {/* Two Plan Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {(['starter', 'pro'] as PlanId[]).map((planId) => {
                const plan = PLANS[planId];
                const pricing = planId === 'starter' ? starterPricing : proPricing;
                const isPro = planId === 'pro';
                const isCurrent = currentPlan === planId;

                return (
                  <section
                    key={planId}
                    className={`bg-[var(--surface)] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6 border ${
                      isPro ? 'border-[var(--ink)]' : 'border-[var(--line)]'
                    }`}
                  >
                    <div className="space-y-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="text-[12px] font-semibold text-[var(--accent)]">
                            {isPro
                              ? lang === 'en'
                                ? 'Recommended · Full suite'
                                : 'Recomendado · Suite completa'
                              : lang === 'en'
                              ? 'Essential operations'
                              : 'Operativa esencial'}
                          </div>
                          <h3 className="text-[22px] font-semibold tracking-[-0.02em] text-[var(--ink)] mt-1">
                            {lang === 'en' ? plan.nameEn : plan.nameEs}
                          </h3>
                          <p className="text-[13px] text-[var(--muted)] mt-1">
                            {lang === 'en' ? plan.audienceEn : plan.audienceEs}
                          </p>
                        </div>

                        {isCurrent && (
                          <span className="text-[12px] font-semibold text-[var(--st-ok)] whitespace-nowrap shrink-0">
                            {lang === 'en' ? 'Active plan' : 'Plan activo'}
                          </span>
                        )}
                      </div>

                      <div className="pb-5 border-b border-[var(--line)]">
                        <div className="flex items-baseline gap-2">
                          <span className="font-data text-[36px] font-semibold tracking-[-0.03em] text-[var(--ink)] tabular">
                            {formatEur(pricing.effectiveMonthly)}
                          </span>
                          <span className="text-[13px] text-[var(--muted)]">
                            {lang === 'en' ? '/ month excl. VAT' : '/ mes + IVA'}
                          </span>
                        </div>
                        <div className="text-[12px] text-[var(--muted)] mt-1 font-data tabular">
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
                            className={`flex items-start gap-2.5 text-[13.5px] ${
                              feat.included
                                ? 'text-[var(--ink-secondary)]'
                                : 'text-[var(--faint)]'
                            }`}
                          >
                            {feat.included ? (
                              <Check className="w-4 h-4 text-[var(--st-ok)] shrink-0 mt-0.5" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-[var(--faint)] shrink-0 mt-0.5" />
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
                        className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-[13.5px] font-semibold transition-colors whitespace-nowrap ${
                          isPro
                            ? 'bg-[var(--brand)] text-[var(--on-brand)] hover:bg-[var(--brand-hover)]'
                            : 'border border-[var(--field-border)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-hover)]'
                        }`}
                      >
                        <CreditCard className="w-4 h-4" />
                        <span>
                          {isCurrent
                            ? lang === 'en'
                              ? 'Manage in Payment Screen'
                              : 'Gestionar en Pantalla de pago'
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
                        className="px-4 py-2.5 rounded-lg text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors whitespace-nowrap"
                      >
                        {lang === 'en' ? 'Sign up first' : 'Crear cuenta'}
                      </button>
                    </div>
                  </section>
                );
              })}
            </div>

            {/* Feature Comparison Matrix */}
            <div className="bg-[var(--surface)] border border-[var(--line)] rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[15px] font-semibold text-[var(--ink)]">
                  {lang === 'en'
                    ? 'Plan feature comparison'
                    : 'Comparativa detallada de funciones'}
                </h3>
                <span className="text-[12px] text-[var(--muted)]">
                  {lang === 'en'
                    ? 'Switch plans live in the Payment Screen to test feature access'
                    : 'Cambia de plan en la Pantalla de pago para probar el acceso real'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--line)] bg-[var(--surface-subtle)]/70 text-[12px] text-[var(--muted)]">
                      <th className="py-3 px-5 font-semibold">
                        {lang === 'en' ? 'Capability' : 'Módulo / función'}
                      </th>
                      <th className="py-3 px-5 font-semibold w-44">
                        {lang === 'en' ? 'Starter (€19)' : 'Taller Base (19 €)'}
                      </th>
                      <th className="py-3 px-5 font-semibold w-44 text-[var(--ink)]">
                        {lang === 'en' ? 'Pro (€35)' : 'Taller Pro (35 €)'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line-soft)] text-[13.5px]">
                    {PLAN_COMPARISON_ROWS.map((row) => (
                      <tr key={row.featureEn}>
                        <td className="py-3 px-5 text-[var(--ink)]">
                          {lang === 'en' ? row.featureEn : row.featureEs}
                        </td>
                        <td className="py-3 px-5">
                          <span
                            className={`inline-flex items-center gap-1.5 ${
                              row.starterIncluded
                                ? 'text-[var(--ink-secondary)]'
                                : 'text-[var(--faint)]'
                            }`}
                          >
                            {row.starterIncluded ? (
                              <Check className="w-3.5 h-3.5 text-[var(--st-ok)]" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-[var(--faint)]" />
                            )}
                            <span>{lang === 'en' ? row.starterEn : row.starterEs}</span>
                          </span>
                        </td>
                        <td className="py-3 px-5 font-medium text-[var(--ink)]">
                          <span className="inline-flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-[var(--st-ok)]" />
                            <span>{lang === 'en' ? row.proEn : row.proEs}</span>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* QUIET FOOTER */}
      <footer className="border-t border-[var(--line)] bg-[var(--surface)]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-plate text-[18px] font-bold tracking-[0.06em] text-[var(--ink)]">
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
              className="hover:text-[var(--ink)] transition-colors"
            >
              {navCopy.about}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('products')}
              className="hover:text-[var(--ink)] transition-colors"
            >
              {navCopy.products}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="hover:text-[var(--ink)] transition-colors"
            >
              {navCopy.pricing}
            </button>
            <button
              type="button"
              onClick={() => onOpenPayment(currentPlan, billingCycle)}
              className="hover:text-[var(--ink)] transition-colors"
            >
              {navCopy.payment}
            </button>
            <button
              type="button"
              onClick={() => onChangeLang(lang === 'es' ? 'en' : 'es')}
              className="font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors"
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
            className="fixed inset-0 bg-black/45"
            onClick={() => setAuthModal(null)}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-md bg-[var(--surface)] border border-[var(--line)] rounded-xl overflow-hidden shadow-xl animate-fade-in">
            <div className="px-6 py-4 border-b border-[var(--line)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-plate text-[18px] font-bold tracking-[0.06em] text-[var(--ink)]">
                  BIELIFY
                </span>
                <span className="text-[var(--line)]" aria-hidden="true">
                  /
                </span>
                <h2
                  id="bielify-auth-title"
                  className="text-[14px] font-semibold text-[var(--ink)]"
                >
                  {authModal === 'signin' ? navCopy.signIn : navCopy.signUp}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setAuthModal(null)}
                className="p-1.5 rounded-md text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)]"
                aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => handleAuthSubmit(e, false)} className="p-6 space-y-4">
              {/* Mode Switch Tabs */}
              <div className="grid grid-cols-2 p-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthModal('signin');
                    setAuthError(null);
                  }}
                  className={`py-1.5 rounded-md text-[13px] transition-colors ${
                    authModal === 'signin'
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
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
                  className={`py-1.5 rounded-md text-[13px] transition-colors ${
                    authModal === 'signup'
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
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
                          className={`text-left p-3 rounded-lg border transition-colors ${
                            active
                              ? 'border-[var(--ink)] bg-[var(--surface-subtle)]'
                              : 'border-[var(--line)] hover:border-[var(--field-border)]'
                          }`}
                        >
                          <div className="text-[13px] font-semibold text-[var(--ink)]">
                            {getPlanLabel(pid, lang)}
                          </div>
                          <div className="font-data text-[12px] text-[var(--muted)] tabular mt-0.5">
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
                  className="w-full py-2.5 px-4 rounded-lg bg-[var(--brand)] text-[var(--on-brand)] text-[13.5px] font-semibold hover:bg-[var(--brand-hover)] transition-colors disabled:opacity-60"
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

                {authModal === 'signup' && (
                  <button
                    type="button"
                    disabled={authSubmitting}
                    onClick={(e) => handleAuthSubmit(e, true)}
                    className="w-full py-2 px-4 rounded-lg border border-[var(--field-border)] text-[13px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors disabled:opacity-60"
                  >
                    {lang === 'en'
                      ? 'Continue to Payment Screen'
                      : 'Continuar a la Pantalla de pago'}
                  </button>
                )}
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
