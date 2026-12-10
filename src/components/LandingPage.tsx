import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Car,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  CreditCard,
  FileUp,
  Lock,
  Menu,
  Package,
  ShieldCheck,
  ShoppingCart,
  Tag,
  Wrench,
  X,
} from 'lucide-react';
import { Matricula } from './Matricula';
import {
  ANNUAL_DISCOUNT_RATE,
  getPlanLabel,
  getPlanPrice,
  PLAN_COMPARISON_ROWS,
  PLANS,
} from '../data/plans';
import { formatEur } from '../data/seedData';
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
            <span className="font-plate text-[24px] font-bold tracking-[0.06em] text-[var(--ink)] leading-none">
              BIELIFY
            </span>
          </button>

          {/* Center: 4 Navigation Links */}
          <nav
            className="hidden md:flex items-center gap-8"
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
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openAuth('signin')}
              className="px-4 py-2 rounded-lg text-[13px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors whitespace-nowrap shrink-0"
            >
              {navCopy.signIn}
            </button>
            <button
              type="button"
              onClick={() => openAuth('signup')}
              className="px-4 py-2 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] transition-colors whitespace-nowrap shrink-0"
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
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-16 pb-16 sm:pb-20">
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

          {/* HERO — Dark Orbital Workshop Stage ("Everything moves around Bielify") */}
          <div className="relative rounded-2xl overflow-hidden border border-[#22262e] bg-[#0c0e11] text-white min-h-[560px] sm:min-h-[640px] flex flex-col justify-between">
            {/* Subtle concentric orbital ring guides */}
            <div
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[540px] h-[540px] sm:w-[680px] sm:h-[680px] rounded-full border border-white/[0.04]"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[820px] h-[820px] sm:w-[980px] sm:h-[980px] rounded-full border border-white/[0.04]"
              aria-hidden="true"
            />

            {/* INNER DEPTH RING — Subtle ambient workshop tiles revolving counter-clockwise */}
            <div
              className="pointer-events-none select-none absolute left-1/2 top-1/2 w-[620px] h-[620px] sm:w-[700px] sm:h-[700px] animate-orbit-reverse opacity-40"
              aria-hidden="true"
            >
              {[
                { angle: 18, label: 'IVA 21 %', sub: 'Base + Total', bg: 'bg-[#171b22] border-[#29303c]' },
                { angle: 78, label: '3 tarifas', sub: 'Comparador', bg: 'bg-[#1b221e] border-[#2a3b31]' },
                { angle: 138, label: 'GT Motive', sub: 'PDF Import', bg: 'bg-[#171b26] border-[#283148]' },
                { angle: 198, label: 'Supabase', sub: 'Cloud Sync', bg: 'bg-[#1b1a16] border-[#383226]' },
                { angle: 258, label: 'A4 Taller', sub: 'Imprimible', bg: 'bg-[#181b20] border-[#2b303a]' },
                { angle: 318, label: 'CSV', sub: 'Exportación', bg: 'bg-[#1d191c] border-[#362c34]' },
              ].map((tile, i) => (
                <div
                  key={i}
                  className="absolute left-1/2 top-1/2"
                  style={{
                    transform: `translate(-50%, -50%) rotate(${tile.angle}deg) translateY(-285px)`,
                  }}
                >
                  <div
                    className={`w-[104px] h-[72px] rounded-xl border ${tile.bg} px-3 py-2.5 flex flex-col justify-between shadow-lg`}
                  >
                    <span className="font-plate text-[13px] font-bold tracking-[0.04em] text-white/90 leading-none">
                      {tile.label}
                    </span>
                    <span className="text-[11px] text-white/50 leading-none">{tile.sub}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* OUTER ORBITAL RING — 8 tactile workshop pieces revolving smoothly around Bielify */}
            <div
              className="pointer-events-none select-none absolute left-1/2 top-1/2 w-[900px] h-[900px] sm:w-[1040px] sm:h-[1040px] animate-orbit-slow"
              aria-hidden="true"
            >
              {[
                {
                  angle: 0,
                  cls: 'bg-white text-[#141512] border-white/80',
                  content: (
                    <>
                      <Matricula valor="4821 MKL" tamano="sm" />
                      <div className="text-[11px] font-semibold text-[#4a4c45] truncate">Seat León FR</div>
                    </>
                  ),
                },
                {
                  angle: 45,
                  cls: 'bg-gradient-to-br from-[#193529] to-[#0f221b] text-white border-[#2e5d49]/60',
                  content: (
                    <>
                      <div className="font-plate text-[14px] font-bold tracking-[0.04em] text-[#6ee7b7]">AUDATEX PDF</div>
                      <div className="text-[11px] text-white/70">14 {lang === 'en' ? 'parts · AI' : 'piezas · IA'}</div>
                    </>
                  ),
                },
                {
                  angle: 90,
                  cls: 'bg-gradient-to-br from-[#f6e8d2] to-[#e9d2b0] text-[#141512] border-[#f6e8d2]',
                  content: (
                    <>
                      <div className="font-plate text-[18px] font-bold leading-none">-15 %</div>
                      <div className="text-[11px] font-semibold text-[#5b472a]">357,00 € {lang === 'en' ? 'net' : 'base'}</div>
                    </>
                  ),
                },
                {
                  angle: 135,
                  cls: 'bg-[#171b22] text-white border-[#2e3542]',
                  content: (
                    <>
                      <div className="inline-flex items-center gap-1.5 text-[11px] text-[#f0a840] font-semibold">
                        <Package className="w-3.5 h-3.5" />
                        <span>{lang === 'en' ? 'In transit' : 'En camino'}</span>
                      </div>
                      <div className="text-[12px] font-semibold text-white/95 truncate">Faro Full LED</div>
                    </>
                  ),
                },
                {
                  angle: 180,
                  cls: 'bg-white text-[#141512] border-white/80',
                  content: (
                    <>
                      <Matricula valor="6612 HVB" tamano="sm" />
                      <div className="text-[11px] font-semibold text-[#4a4c45] truncate">Cupra Formentor</div>
                    </>
                  ),
                },
                {
                  angle: 225,
                  cls: 'bg-gradient-to-br from-[#1a253b] to-[#111827] text-white border-[#324770]/60',
                  content: (
                    <>
                      <div className="font-plate text-[16px] font-bold tracking-[0.04em] text-[#93c5fd]">09:30</div>
                      <div className="text-[11px] text-white/70">{lang === 'en' ? 'Bay delivery' : 'Entrega hoy'}</div>
                    </>
                  ),
                },
                {
                  angle: 270,
                  cls: 'bg-gradient-to-br from-[#23262d] to-[#15181e] text-white border-[#3a404d]',
                  content: (
                    <>
                      <div className="font-plate text-[16px] font-bold text-[#4ade80]">+763,28 €</div>
                      <div className="text-[11px] text-white/65">{lang === 'en' ? '20% savings' : '20 % ahorro'}</div>
                    </>
                  ),
                },
                {
                  angle: 315,
                  cls: 'bg-gradient-to-br from-[#e7e8ec] to-[#cfd3dc] text-[#141512] border-white/60',
                  content: (
                    <>
                      <div className="inline-flex items-center gap-1 font-plate text-[14px] font-bold">
                        <Wrench className="w-3.5 h-3.5" />
                        <span>18 {lang === 'en' ? 'ZONES' : 'ZONAS'}</span>
                      </div>
                      <div className="text-[11px] font-medium text-[#4b505c]">{lang === 'en' ? 'Bodywork' : 'Chapa y pintura'}</div>
                    </>
                  ),
                },
              ].map((card, i) => (
                <div
                  key={i}
                  className="absolute left-1/2 top-1/2"
                  style={{
                    transform: `translate(-50%, -50%) rotate(${card.angle}deg) translateY(-410px)`,
                  }}
                >
                  <div
                    className={`w-[132px] h-[88px] rounded-2xl border p-3.5 flex flex-col justify-between shadow-2xl ${card.cls}`}
                  >
                    {card.content}
                  </div>
                </div>
              ))}
            </div>

            {/* Center radial vignette so centered copy always pops with 100% contrast */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 48%, rgba(12,14,17,0.96) 0%, rgba(12,14,17,0.88) 32%, rgba(12,14,17,0.35) 60%, rgba(12,14,17,0.12) 100%)',
              }}
              aria-hidden="true"
            />

            {/* CENTER FOCAL STACK */}
            <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 py-16 sm:py-20">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/[0.12] mb-6">
                <span className="w-2 h-2 rounded-full bg-[#f0a840]" aria-hidden="true" />
                <span className="font-plate text-[13px] font-bold tracking-[0.1em] text-white/90">
                  BIELIFY
                </span>
              </div>

              <h1
                className="font-display font-bold tracking-[-0.015em] leading-[0.98] text-white max-w-3xl balance"
                style={{ fontSize: 'clamp(2.75rem, 6.2vw, 4.75rem)' }}
              >
                {lang === 'en' ? (
                  <>
                    The part that moves{' '}
                    <br />
                    your <span className="text-[#f2d5b0]">workshop</span>.
                  </>
                ) : (
                  <>
                    La pieza que mueve{' '}
                    <br />
                    todo tu <span className="text-[#f2d5b0]">taller</span>.
                  </>
                )}
              </h1>

              <p className="mt-5 text-[15px] sm:text-[17px] text-[#9ca3af] max-w-xl leading-relaxed">
                {lang === 'en'
                  ? 'Inspections, supplier quotes, parts orders, bodywork, and margins—all connected and revolving around every vehicle plate.'
                  : 'Inspecciones, tarifas de recambistas, pedidos, chapa y márgenes — todo tu taller conectado y girando alrededor de cada matrícula.'}
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onEnterApp}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#f2d5b0] text-[#111316] text-[14px] font-semibold hover:bg-[#f8e4c8] transition-colors whitespace-nowrap shrink-0 shadow-lg"
                >
                  <span>
                    {lang === 'en' ? 'Enter workshop' : 'Entrar al taller'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('pricing')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/15 bg-white/[0.07] text-white text-[14px] font-semibold hover:bg-white/[0.12] transition-colors whitespace-nowrap shrink-0 backdrop-blur-xs"
                >
                  <span>
                    {lang === 'en' ? 'View pricing & plans' : 'Ver precios y planes'}
                  </span>
                </button>
              </div>
            </div>

            {/* Bottom Standards Bar inside Orbital Hero */}
            <div className="relative z-10 border-t border-white/10 bg-[#0c0e11]/85 backdrop-blur-xs px-6 sm:px-10 py-4 flex flex-wrap items-center justify-between gap-4 text-[12px] font-medium text-[#9ca3af]">
              <span className="uppercase tracking-[0.08em] text-[#7c8492]">
                {lang === 'en' ? 'Built for European workshops' : 'Compatible con el taller europeo'}
              </span>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-plate text-[14px] font-bold tracking-[0.06em] text-white/85">
                <span>AUDATEX</span>
                <span>GT MOTIVE</span>
                <span>SILVERDAT</span>
                <span>IVA 21 %</span>
                <span>SUPABASE CLOUD</span>
              </div>
            </div>
          </div>
        </section>

        {/* 3 KEY METRICS STRIP */}
        <section className="border-y border-[var(--line)] bg-[var(--surface)]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
            <div>
              <div
                className="font-data font-semibold tracking-[-0.03em] text-[var(--ink)] tabular"
                style={{ fontSize: 'clamp(2rem, 3.4vw, 2.75rem)' }}
              >
                3 {lang === 'en' ? 'quotes' : 'tarifas'}
              </div>
              <p className="mt-2 text-[13px] text-[var(--muted)]">
                {lang === 'en'
                  ? 'suppliers compared side by side per part'
                  : 'recambistas comparados en paralelo por pieza'}
              </p>
            </div>
            <div>
              <div
                className="font-data font-semibold tracking-[-0.03em] text-[var(--ink)] tabular"
                style={{ fontSize: 'clamp(2rem, 3.4vw, 2.75rem)' }}
              >
                18 {lang === 'en' ? 'zones' : 'zonas'}
              </div>
              <p className="mt-2 text-[13px] text-[var(--muted)]">
                {lang === 'en'
                  ? 'interactive bodywork schematic in Work Area'
                  : 'esquema interactivo de chapa en el Área de trabajo'}
              </p>
            </div>
            <div>
              <div
                className="font-data font-semibold tracking-[-0.03em] text-[var(--ink)] tabular"
                style={{ fontSize: 'clamp(2rem, 3.4vw, 2.75rem)' }}
              >
                &lt; 45 s
              </div>
              <p className="mt-2 text-[13px] text-[var(--muted)]">
                {lang === 'en'
                  ? 'to import an insurer appraisal PDF into parts'
                  : 'para convertir una peritación PDF en lista de piezas'}
              </p>
            </div>
          </div>
        </section>

        {/* PRODUCTS SECTION — Data-Rich Information Containers */}
        <section
          id="products"
          className="py-16 sm:py-20 scroll-mt-16"
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            {/* Two-Tone Editorial Lead-In */}
            <div className="max-w-3xl">
              <h2
                className="font-semibold tracking-[-0.025em] leading-[1.16] text-[var(--ink)] balance"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.5rem)' }}
              >
                <span>
                  {lang === 'en'
                    ? 'Complete workshop infrastructure around every plate. '
                    : 'Infraestructura completa alrededor de cada matrícula. '}
                </span>
                <span className="font-normal text-[var(--muted)]">
                  {lang === 'en'
                    ? 'Connect intake, supplier quotes, orders, bodywork, and real margins without retyping data.'
                    : 'Conecta recepción, recambistas, pedidos, chapa y márgenes reales sin volver a copiar un solo dato.'}
                </span>
              </h2>
            </div>

            {/* CONTAINER 1 — Full-Width Featured Container (Capabilities + Layered Live Card) */}
            <article className="bg-[var(--surface-subtle)] border border-[var(--line)] rounded-2xl p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center overflow-hidden">
              <div className="lg:col-span-5 space-y-6">
                <div className="space-y-2">
                  <h3 className="text-[20px] font-semibold text-[var(--ink)] tracking-[-0.015em]">
                    {lang === 'en'
                      ? 'Inspections & 3-supplier quote comparison'
                      : 'Inspecciones y comparativa de recambistas'}
                  </h3>
                  <p className="text-[14px] text-[var(--muted)] leading-relaxed">
                    {lang === 'en'
                      ? 'Log vehicle intake manually or drop an insurance appraisal PDF. Bielify highlights the lowest net supplier price and turns it into an order in one click.'
                      : 'Registra la entrada del coche o sube el PDF del perito. Bielify resalta automáticamente el mejor neto y convierte la pieza en pedido en un clic.'}
                  </p>
                </div>

                {/* 2-Column Capability Grid (Increase-style icon pills) */}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    {
                      icon: ClipboardCheck,
                      label: lang === 'en' ? 'Plate intake' : 'Entrada por matrícula',
                      accent: false,
                    },
                    {
                      icon: FileUp,
                      label: lang === 'en' ? 'Insurer PDF (AI)' : 'Peritación PDF (IA)',
                      accent: true,
                    },
                    {
                      icon: Tag,
                      label: lang === 'en' ? '3 net quotes' : '3 tarifas en paralelo',
                      accent: false,
                    },
                    {
                      icon: ShoppingCart,
                      label: lang === 'en' ? '1-click order' : 'Pedido en 1 clic',
                      accent: false,
                    },
                    {
                      icon: CalendarDays,
                      label: lang === 'en' ? '24h bay schedule' : 'Agenda diaria 24 h',
                      accent: false,
                    },
                    {
                      icon: BarChart3,
                      label: lang === 'en' ? '21% VAT & base' : 'Base e IVA 21 %',
                      accent: false,
                    },
                  ].map((item, i) => {
                    const Icon = item.icon;
                    return (
                      <div key={i} className="flex items-center gap-3 py-1">
                        <span
                          className={`w-8 h-8 rounded-lg grid place-items-center shrink-0 border ${
                            item.accent
                              ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                              : 'bg-[var(--surface)] text-[var(--ink-secondary)] border-[var(--line)]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="text-[13px] font-medium text-[var(--ink)]">
                          {item.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right: Layered Dark Telemetry + Overlapping Crisp White Order Preview */}
              <div className="lg:col-span-7 relative pt-4 lg:pt-0">
                <div className="rounded-xl bg-[#14171c] text-[#d6dae0] p-6 pb-12 font-data text-[12px] leading-relaxed shadow-sm border border-[#252a33]">
                  <div className="flex items-center justify-between text-[#8b93a0] pb-3 mb-3 border-b border-[#252a33]">
                    <span>peritacion_import.parse</span>
                    <span className="text-[#4ade80]">● live</span>
                  </div>
                  <div className="space-y-1 text-[12px]">
                    <div>
                      <span className="text-[#93c5fd]">matricula:</span>{' '}
                      <span className="text-[#fde68a]">&quot;4821 MKL&quot;</span>
                    </div>
                    <div>
                      <span className="text-[#93c5fd]">pieza:</span>{' '}
                      <span className="text-white">&quot;Faro delantero derecho Full LED&quot;</span>
                    </div>
                    <div>
                      <span className="text-[#93c5fd]">mejor_proveedor:</span>{' '}
                      <span className="text-[#4ade80]">&quot;Recambios Levante (-15%)&quot;</span>
                    </div>
                  </div>
                </div>

                {/* Overlapping White Data Card */}
                <div className="mt-4 sm:-mt-8 sm:ml-8 relative z-10 bg-[var(--surface)] border border-[var(--line)] rounded-xl p-6 shadow-md space-y-4">
                  <div className="flex items-start justify-between gap-4 flex-wrap">
                    <div>
                      <div className="font-data text-[26px] font-semibold text-[var(--ink)] tabular">
                        431,97 €
                      </div>
                      <div className="text-[12px] text-[var(--muted)] mt-1">
                        {lang === 'en'
                          ? '357,00 € net · 21% VAT included'
                          : '357,00 € base · IVA 21 % incluido'}
                      </div>
                    </div>
                    <Matricula valor="4821 MKL" tamano="md" />
                  </div>

                  <div className="pt-3 border-t border-[var(--line-soft)] space-y-2 text-[12px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-[var(--ink)] font-medium">
                        <CheckCircle2 className="w-4 h-4 text-[var(--st-ok)]" />
                        {lang === 'en' ? 'Best net quote selected' : 'Mejor tarifa aplicada (-15 %)'}
                      </span>
                      <span className="font-data text-[var(--muted)]">Recambios Levante</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-2 text-[var(--ink-secondary)]">
                        <Package className="w-4 h-4 text-[var(--accent)]" />
                        {lang === 'en' ? 'Order in transit · 2 days' : 'Pedido en camino · 2 días'}
                      </span>
                      <span className="font-data text-[var(--muted)]">5FA941008B</span>
                    </div>
                  </div>
                </div>
              </div>
            </article>

            {/* ROW 2 — 7/5 Asymmetric Information Containers */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* CONTAINER 2 — Grouped Orders by Plate (7 cols) */}
              <article className="lg:col-span-7 bg-[var(--surface-subtle)] border border-[var(--line)] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-2">
                  <h3 className="text-[20px] font-semibold text-[var(--ink)] tracking-[-0.015em]">
                    {lang === 'en'
                      ? 'Orders grouped by license plate'
                      : 'Pedidos agrupados por matrícula'}
                  </h3>
                  <p className="text-[14px] text-[var(--muted)] leading-relaxed">
                    {lang === 'en'
                      ? 'Every part ordered for the same vehicle stays inside one clean white card—with automatic delay alerts and 1-click supplier follow-ups.'
                      : 'Todas las piezas de un mismo coche se agrupan en una sola tarjeta blanca, con alertas automáticas de retraso (+5 días) y reclamación en 1 clic.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* White Vehicle Card Preview */}
                  <div className="bg-[var(--surface)] border border-[var(--line)] rounded-xl p-4 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <Matricula valor="6612 HVB" tamano="md" />
                      <div className="text-[14px] font-semibold text-[var(--ink)]">
                        Cupra Formentor VZ
                      </div>
                      <div className="text-[12px] text-[var(--st-late)] font-medium">
                        {lang === 'en' ? '1 part · 1 overdue (+5d)' : '1 pieza · 1 con retraso (+5 d)'}
                      </div>
                    </div>
                    <div className="pt-3 border-t border-[var(--line-soft)] flex items-baseline justify-between">
                      <span className="text-[12px] text-[var(--muted)]">
                        {lang === 'en' ? 'Total w/ VAT' : 'Total con IVA'}
                      </span>
                      <span className="font-data text-[14px] font-semibold text-[var(--ink)] tabular">
                        275,64 €
                      </span>
                    </div>
                  </div>

                  {/* Dark Live Event Card */}
                  <div className="bg-[#14171c] text-[#d6dae0] border border-[#252a33] rounded-xl p-4 font-data text-[12px] space-y-2">
                    <div className="flex items-center justify-between text-[#8b93a0]">
                      <span>order_tracking</span>
                      <span className="text-[#4ade80]">● sync</span>
                    </div>
                    <div className="text-[#fde68a]">6612 HVB · Oficial VAG</div>
                    <div className="space-y-1 text-[11px] text-[#9ca3af]">
                      <div>→ {lang === 'en' ? 'Quote verified' : 'Tarifa confirmada'} · ok</div>
                      <div>→ {lang === 'en' ? 'Net base' : 'Base neta'} · 227,80 €</div>
                      <div>→ {lang === 'en' ? 'Follow-up ready' : 'Reclamación lista'} · WhatsApp</div>
                    </div>
                    <div className="pt-1 text-[#4ade80]">✓ estado: en_camino</div>
                  </div>
                </div>
              </article>

              {/* CONTAINER 3 — Real Savings & Margin Curve (5 cols) */}
              <article className="lg:col-span-5 bg-[var(--surface-subtle)] border border-[var(--line)] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[20px] font-semibold text-[var(--ink)] tracking-[-0.015em]">
                      {lang === 'en' ? 'Real savings & margins' : 'Ahorro y márgenes reales'}
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--accent-ink)]">
                      <Lock className="w-3.5 h-3.5" /> Pro
                    </span>
                  </div>
                  <p className="text-[14px] text-[var(--muted)] leading-relaxed">
                    {lang === 'en'
                      ? 'Track list price vs. net cost and effective discount % across every supplier.'
                      : 'Compara PVP bruto frente a coste neto y mide tu descuento efectivo mes a mes.'}
                  </p>
                </div>

                <div className="bg-[var(--surface)] border border-[var(--line)] rounded-xl p-6 space-y-4 overflow-hidden">
                  <div>
                    <div className="font-data text-[26px] font-semibold text-[var(--st-ok)] tabular">
                      763,28 €
                    </div>
                    <div className="text-[12px] text-[var(--muted)] mt-1">
                      {lang === 'en'
                        ? '20.0% effective discount · 14 orders'
                        : '20,0 % descuento efectivo · 14 pedidos'}
                    </div>
                  </div>

                  {/* Clean Smooth Trend Curve */}
                  <svg viewBox="0 0 280 72" className="w-full h-16 overflow-visible" aria-hidden="true">
                    <defs>
                      <linearGradient id="bielifyCurveFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.24" />
                        <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0 60 C 40 56, 65 44, 105 46 C 145 48, 175 28, 215 24 C 245 21, 262 12, 280 8 L 280 72 L 0 72 Z"
                      fill="url(#bielifyCurveFill)"
                    />
                    <path
                      d="M0 60 C 40 56, 65 44, 105 46 C 145 48, 175 28, 215 24 C 245 21, 262 12, 280 8"
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </article>
            </div>

            {/* ROW 3 — 5/7 Asymmetric Information Containers */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* CONTAINER 4 — Work Area / Bodywork Sheet (5 cols) */}
              <article className="lg:col-span-5 bg-[var(--surface-subtle)] border border-[var(--line)] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-2">
                  <h3 className="text-[20px] font-semibold text-[var(--ink)] tracking-[-0.015em]">
                    {lang === 'en'
                      ? 'Work Area · Bodywork & Paint'
                      : 'Área de trabajo · Chapa y pintura'}
                  </h3>
                  <p className="text-[14px] text-[var(--muted)] leading-relaxed">
                    {lang === 'en'
                      ? 'Mark panels on the 18-zone schematic, assign technicians, and print clean A4 shop sheets.'
                      : 'Marca paneles en el esquema de 18 zonas, asigna técnico e imprime hojas claras para cabina.'}
                  </p>
                </div>

                <div className="bg-[var(--surface)] border border-[var(--line)] rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--line-soft)]">
                    <div className="flex items-center gap-2">
                      <Matricula valor="9043 LMN" tamano="md" />
                      <span className="text-[13px] font-semibold text-[var(--ink)]">BMW 320d</span>
                    </div>
                    <span className="text-[12px] font-medium text-[var(--accent-ink)] bg-[var(--accent-soft)] px-2 py-1 rounded-full">
                      {lang === 'en' ? 'In bay' : 'En cabina'}
                    </span>
                  </div>

                  <div className="divide-y divide-[var(--line-soft)] text-[12px]">
                    {[
                      [lang === 'en' ? 'Technician' : 'Técnico', 'Miguel Ángel'],
                      [lang === 'en' ? 'Assigned zones' : 'Zonas', 'Aleta · Puerta · Paragolpes'],
                      [lang === 'en' ? 'Delivery' : 'Entrega', lang === 'en' ? 'Today 16:30' : 'Hoy · 16:30'],
                    ].map(([k, v], idx) => (
                      <div key={idx} className="py-2 flex items-center justify-between gap-3">
                        <span className="text-[var(--muted)]">{k}</span>
                        <span className="inline-flex items-center gap-2 font-medium text-[var(--ink)]">
                          <span>{v}</span>
                          <Check className="w-3.5 h-3.5 text-[var(--st-ok)]" />
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </article>

              {/* CONTAINER 5 — Supplier Performance Table (7 cols) */}
              <article className="lg:col-span-7 bg-[var(--surface-subtle)] border border-[var(--line)] rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div className="space-y-2">
                  <h3 className="text-[20px] font-semibold text-[var(--ink)] tracking-[-0.015em]">
                    {lang === 'en'
                      ? 'Supplier & spend breakdown'
                      : 'Control de proveedores y entregas'}
                  </h3>
                  <p className="text-[14px] text-[var(--muted)] leading-relaxed">
                    {lang === 'en'
                      ? 'See every supplier’s order volume, total savings, and average discount at a glance—exportable to CSV.'
                      : 'Consulta volumen de compra, ahorro acumulado y descuento medio por recambista en un vistazo, listo para exportar a CSV.'}
                  </p>
                </div>

                <div className="bg-[var(--surface)] border border-[var(--line)] rounded-xl overflow-hidden">
                  <div className="px-6 py-3 border-b border-[var(--line-soft)] flex items-center justify-between text-[12px] font-semibold text-[var(--ink)]">
                    <span>{lang === 'en' ? 'Supplier summary' : 'Resumen por proveedor'}</span>
                    <span className="font-data text-[var(--muted)] font-normal">EUR · IVA 21 %</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[12px]">
                      <thead>
                        <tr className="border-b border-[var(--line-soft)] text-[var(--muted)]">
                          <th className="py-2 px-6 font-medium">
                            {lang === 'en' ? 'Supplier' : 'Proveedor'}
                          </th>
                          <th className="py-2 px-3 font-medium text-right">
                            {lang === 'en' ? 'Orders' : 'Pedidos'}
                          </th>
                          <th className="py-2 px-3 font-medium text-right">
                            {lang === 'en' ? 'Avg. disc.' : 'Dto. med.'}
                          </th>
                          <th className="py-2 px-6 font-medium text-right">
                            {lang === 'en' ? 'Total' : 'Total'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--line-soft)]">
                        {[
                          ['Recambios Levante', '5', '22,4 %', '1.420,50 €'],
                          ['AutoParts Iberia', '4', '18,0 %', '984,20 €'],
                          ['Recambios Oficial VAG', '3', '14,5 %', '798,40 €'],
                          ['EuroRecambios Express', '2', '24,0 %', '481,01 €'],
                        ].map(([name, cnt, disc, tot], idx) => (
                          <tr key={idx}>
                            <td className="py-3 px-6 font-medium text-[var(--ink)]">{name}</td>
                            <td className="py-3 px-3 text-right font-data text-[var(--muted)] tabular">
                              {cnt}
                            </td>
                            <td className="py-3 px-3 text-right font-data text-[var(--st-ok)] font-medium tabular">
                              {disc}
                            </td>
                            <td className="py-3 px-6 text-right font-data font-semibold text-[var(--ink)] tabular">
                              {tot}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* ABOUT / DARK TECHNICAL INFRASTRUCTURE BAND (Increase-style dark contrast section) */}
        <section
          id="about"
          className="bg-[#111418] text-[#f3f4f6] py-16 sm:py-20 scroll-mt-16"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-6">
              <h2
                className="font-semibold tracking-[-0.025em] leading-[1.16] balance"
                style={{ fontSize: 'clamp(1.75rem, 3vw, 2.35rem)' }}
              >
                <span className="text-white">
                  {lang === 'en'
                    ? 'Built from the workshop counter '
                    : 'Nacido en el mostrador del taller '}
                </span>
                <span className="font-normal text-[#939aa6]">
                  {lang === 'en'
                    ? 'so reception, parts, and bodywork always share the same live state.'
                    : 'para que recepción, recambios y cabina trabajen siempre con el mismo estado.'}
                </span>
              </h2>

              <button
                type="button"
                onClick={onEnterApp}
                className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#f0a840] hover:underline"
              >
                <span>
                  {lang === 'en' ? 'Open live workspace' : 'Abrir el espacio de trabajo'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <blockquote className="pt-6 border-t border-[#262b33] space-y-3">
                <p className="text-[14px] text-[#c5cad2] leading-relaxed">
                  {lang === 'en'
                    ? '“Every screen is shaped around speed at the desk: find any car by plate, compare net supplier quotes with 21% VAT, and print a bodywork sheet without touching a spreadsheet.”'
                    : '“Cada pantalla prioriza la velocidad real en oficina: busca cualquier coche por matrícula, compara precios netos con IVA 21 % e imprime una hoja de chapa sin tocar una hoja de cálculo.”'}
                </p>
                <div className="flex items-center gap-3 text-[12px] text-[#939aa6]">
                  <span className="w-8 h-8 rounded-lg bg-[#f0a840]/15 text-[#f0a840] grid place-items-center shrink-0">
                    <Wrench className="w-4 h-4" />
                  </span>
                  <div>
                    <div className="font-semibold text-white">Bielify Workshop Systems</div>
                    <div>{lang === 'en' ? 'Designed for European garages' : 'Diseñado para talleres europeos'}</div>
                  </div>
                </div>
              </blockquote>
            </div>

            {/* Right: Clean Technical Sync Diagram */}
            <div className="lg:col-span-7 space-y-4">
              {[
                {
                  leftTitle: lang === 'en' ? 'RECEPTION' : 'RECEPCIÓN',
                  leftSub: lang === 'en' ? 'Inspections & PDF' : 'Inspecciones y PDF',
                  mid1: lang === 'en' ? 'live sync' : 'tiempo real',
                  mid2: lang === 'en' ? '3 quotes' : '3 tarifas',
                  rightTitle: 'BIELIFY CLOUD',
                  rightSub: 'Supabase · RLS',
                  iconLeft: Car,
                  iconRight: Cloud,
                },
                {
                  leftTitle: lang === 'en' ? 'PARTS DESK' : 'RECAMBIOS',
                  leftSub: lang === 'en' ? 'Grouped orders' : 'Pedidos por matrícula',
                  mid1: lang === 'en' ? 'auto backup' : 'copia automática',
                  mid2: lang === 'en' ? '21% VAT' : 'IVA 21 %',
                  rightTitle: lang === 'en' ? 'WORK AREA' : 'ÁREA DE TRABAJO',
                  rightSub: lang === 'en' ? '18-zone A4 sheet' : 'Esquema 18 zonas',
                  iconLeft: Package,
                  iconRight: ShieldCheck,
                },
              ].map((row, idx) => {
                const IconL = row.iconLeft;
                const IconR = row.iconRight;
                return (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 items-center gap-3"
                  >
                    <div className="sm:col-span-4 rounded-xl bg-[#191d24] border border-[#2a303a] p-4 flex items-center gap-3">
                      <span className="w-9 h-9 rounded-lg bg-[#232933] text-[#f0a840] grid place-items-center shrink-0">
                        <IconL className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="font-plate text-[14px] font-bold tracking-[0.06em] text-white">
                          {row.leftTitle}
                        </div>
                        <div className="text-[12px] text-[#939aa6] truncate">{row.leftSub}</div>
                      </div>
                    </div>

                    <div className="sm:col-span-4 flex flex-col items-center gap-2 py-1">
                      <div className="w-full flex items-center gap-2">
                        <span className="h-px flex-1 bg-[#343b46]" />
                        <span className="px-3 py-1 rounded-full border border-[#343b46] bg-[#161a20] font-data text-[11px] text-[#c5cad2] whitespace-nowrap">
                          {row.mid1}
                        </span>
                        <span className="h-px flex-1 bg-[#343b46]" />
                      </div>
                      <div className="w-full flex items-center gap-2">
                        <span className="h-px flex-1 bg-[#343b46]" />
                        <span className="px-3 py-1 rounded-full border border-[#343b46] bg-[#161a20] font-data text-[11px] text-[#c5cad2] whitespace-nowrap">
                          {row.mid2}
                        </span>
                        <span className="h-px flex-1 bg-[#343b46]" />
                      </div>
                    </div>

                    <div className="sm:col-span-4 rounded-xl bg-[#191d24] border border-[#2a303a] p-4 flex items-center gap-3">
                      <span className="w-9 h-9 rounded-lg bg-[#232933] text-[#60a5fa] grid place-items-center shrink-0">
                        <IconR className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="font-plate text-[14px] font-bold tracking-[0.06em] text-white">
                          {row.rightTitle}
                        </div>
                        <div className="text-[12px] text-[#939aa6] truncate">{row.rightSub}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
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
                <h2 className="text-[26px] sm:text-[34px] font-semibold tracking-[-0.025em] text-[var(--ink)] leading-tight balance">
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
                  className={`px-4 py-1.5 rounded-md text-[13px] transition-colors whitespace-nowrap ${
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
                  className={`px-4 py-1.5 rounded-md text-[13px] transition-colors whitespace-nowrap ${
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
                    <div className="space-y-6">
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
                          <h3 className="text-[24px] font-semibold tracking-[-0.02em] text-[var(--ink)] mt-1">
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

                      <div className="pb-6 border-b border-[var(--line)]">
                        <div className="flex items-baseline gap-2">
                          <span className="font-data text-[34px]-lg font-semibold tracking-[-0.03em] text-[var(--ink)] tabular">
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

                      <ul className="space-y-2">
                        {plan.features.map((feat) => (
                          <li
                            key={feat.labelEn}
                            className={`flex items-start gap-2 text-[14px] ${
                              feat.included
                                ? 'text-[var(--ink-secondary)]'
                                : 'text-[var(--faint)]'
                            }`}
                          >
                            {feat.included ? (
                              <Check className="w-4 h-4 text-[var(--st-ok)] shrink-0 mt-1" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-[var(--faint)] shrink-0 mt-1" />
                            )}
                            <span>{lang === 'en' ? feat.labelEn : feat.labelEs}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenPayment(planId, billingCycle)}
                        className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-[14px] font-semibold transition-colors whitespace-nowrap ${
                          isPro
                            ? 'bg-[var(--brand)] text-[var(--on-brand)] hover:bg-[var(--brand-hover)]'
                            : 'border border-[var(--field-border)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--surface-hover)]'
                        }`}
                      >
                        <CreditCard className="w-4 h-4" />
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
              <div className="px-6 py-4 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[16px] font-semibold text-[var(--ink)]">
                  {lang === 'en'
                    ? 'Plan feature comparison'
                    : 'Comparativa detallada de funciones'}
                </h3>
                <span className="text-[12px] text-[var(--muted)]">
                  {lang === 'en'
                    ? 'Online subscription coming soon'
                    : 'Contratación online muy pronto'}
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--line)] bg-[var(--surface-subtle)]/70 text-[12px] text-[var(--muted)]">
                      <th className="py-3 px-6 font-semibold">
                        {lang === 'en' ? 'Capability' : 'Módulo / función'}
                      </th>
                      <th className="py-3 px-6 font-semibold w-44">
                        {lang === 'en' ? 'Starter (€19)' : 'Taller Base (19 €)'}
                      </th>
                      <th className="py-3 px-6 font-semibold w-44 text-[var(--ink)]">
                        {lang === 'en' ? 'Pro (€35)' : 'Taller Pro (35 €)'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line-soft)] text-[14px]">
                    {PLAN_COMPARISON_ROWS.map((row) => (
                      <tr key={row.featureEn}>
                        <td className="py-3 px-6 text-[var(--ink)]">
                          {lang === 'en' ? row.featureEn : row.featureEs}
                        </td>
                        <td className="py-3 px-6">
                          <span
                            className={`inline-flex items-center gap-2 ${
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
                        <td className="py-3 px-6 font-medium text-[var(--ink)]">
                          <span className="inline-flex items-center gap-2">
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

      {/* DARK MULTI-COLUMN FOOTER */}
      <footer className="bg-[#111418] text-[#939aa6] border-t border-[#20242b]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
          <div className="font-plate text-[18px] font-bold tracking-[0.08em] text-white">
            BIELIFY
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 text-[13px]">
            <div className="space-y-3">
              <div className="font-semibold text-white">
                {lang === 'en' ? 'Modules' : 'Módulos'}
              </div>
              <ul className="space-y-2">
                <li>
                  <button type="button" onClick={() => scrollToSection('products')} className="hover:text-white transition-colors">
                    {lang === 'en' ? 'Inspections' : 'Inspecciones'}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection('products')} className="hover:text-white transition-colors">
                    {lang === 'en' ? 'Parts orders' : 'Pedidos de recambios'}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection('products')} className="hover:text-white transition-colors">
                    {lang === 'en' ? 'Work Area' : 'Área de trabajo'}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection('products')} className="hover:text-white transition-colors">
                    {lang === 'en' ? 'Analytics & Margins' : 'Análisis y Márgenes'}
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-semibold text-white">
                {lang === 'en' ? 'Plans' : 'Planes'}
              </div>
              <ul className="space-y-2">
                <li>
                  <button type="button" onClick={() => scrollToSection('pricing')} className="hover:text-white transition-colors">
                    Taller Base · 19 €/mes
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection('pricing')} className="hover:text-white transition-colors">
                    Taller Pro · 35 €/mes
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onOpenPayment(currentPlan, billingCycle)} className="hover:text-white transition-colors">
                    {navCopy.payment}
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-semibold text-white">
                {lang === 'en' ? 'Workspace' : 'Acceso'}
              </div>
              <ul className="space-y-2">
                <li>
                  <button type="button" onClick={onEnterApp} className="hover:text-white transition-colors">
                    {lang === 'en' ? 'Enter workshop' : 'Entrar al taller'}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => openAuth('signin')} className="hover:text-white transition-colors">
                    {navCopy.signIn}
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => openAuth('signup')} className="hover:text-white transition-colors">
                    {navCopy.signUp}
                  </button>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <div className="font-semibold text-white">
                {lang === 'en' ? 'Company' : 'Empresa'}
              </div>
              <ul className="space-y-2">
                <li>
                  <button type="button" onClick={() => scrollToSection('about')} className="hover:text-white transition-colors">
                    {navCopy.about}
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onChangeLang(lang === 'es' ? 'en' : 'es')}
                    className="hover:text-white transition-colors"
                  >
                    {lang === 'es' ? 'English (EN)' : 'Español (ES)'}
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-[#20242b] text-[12px] text-[#6c7380] flex flex-wrap items-center justify-between gap-4">
            <span>© {new Date().getFullYear()} Bielify Workshop Systems · EUR · IVA 21 %</span>
            <span>
              {lang === 'en'
                ? 'Built for European mechanical and bodywork garages.'
                : 'Diseñado para talleres mecánicos y de carrocería en Europa.'}
            </span>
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
                className="p-2 rounded-md text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)]"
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                <div className="space-y-2">
                  <div className="text-[12px] font-medium text-[var(--ink-secondary)]">
                    {lang === 'en' ? 'Starting plan' : 'Plan inicial'}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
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
                          <div className="font-data text-[12px] text-[var(--muted)] tabular mt-1">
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
                  className="w-full py-2.5 px-4 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[14px] font-semibold hover:bg-[var(--brand-hover)] transition-colors disabled:opacity-60"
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
