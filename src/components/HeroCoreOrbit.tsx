import React, { useEffect, useRef, useState } from 'react';
import coreBearingImg from '../assets/images/core-bearing.webp';
import { Lang, PlanId } from '../types/bielify';

export interface HeroCoreOrbitProps {
  lang: Lang;
  onChangeLang?: (lang: Lang) => void;
  currentPlan?: PlanId;
  onEnterApp: () => void;
  onScrollToPricing: () => void;
  onScrollToProducts?: () => void;
}

type RoleId =
  | 'insurers'
  | 'suppliers'
  | 'workers'
  | 'managers'
  | 'clients'
  | 'owners';

interface RoleDef {
  id: RoleId;
  num: string;
  labelEs: string;
  labelEn: string;
  whisperEs: string;
  whisperEn: string;
  staggerCls: string;
  tickTiltCls: string;
}

const LEFT_ROLES: RoleDef[] = [
  {
    id: 'insurers',
    num: '01',
    labelEs: 'Aseguradoras',
    labelEn: 'Insurers',
    whisperEs: 'Peritaciones PDF listas en segundos',
    whisperEn: 'Appraisal PDFs parsed in seconds',
    staggerCls: 'translate-x-5',
    tickTiltCls: 'rotate-[38deg]',
  },
  {
    id: 'suppliers',
    num: '02',
    labelEs: 'Proveedores',
    labelEn: 'Suppliers',
    whisperEs: '3 presupuestos comparados al céntimo',
    whisperEn: '3 supplier quotes compared net',
    staggerCls: '-translate-x-2',
    tickTiltCls: 'rotate-0',
  },
  {
    id: 'workers',
    num: '03',
    labelEs: 'Técnicos',
    labelEn: 'Technicians',
    whisperEs: 'Esquema de 18 zonas y hoja A4',
    whisperEn: '18-zone bodywork sheet & A4 PDF',
    staggerCls: 'translate-x-5',
    tickTiltCls: '-rotate-[38deg]',
  },
];

const RIGHT_ROLES: RoleDef[] = [
  {
    id: 'managers',
    num: '04',
    labelEs: 'Encargados',
    labelEn: 'Managers',
    whisperEs: 'Entregas, citas y retrasos al día',
    whisperEn: 'Handovers, bays, and delays live',
    staggerCls: '-translate-x-5',
    tickTiltCls: '-rotate-[38deg]',
  },
  {
    id: 'clients',
    num: '05',
    labelEs: 'Clientes',
    labelEn: 'Clients',
    whisperEs: 'Trazabilidad total por matrícula',
    whisperEn: 'Full traceability by plate',
    staggerCls: 'translate-x-2',
    tickTiltCls: 'rotate-0',
  },
  {
    id: 'owners',
    num: '06',
    labelEs: 'Propietarios',
    labelEn: 'Owners',
    whisperEs: 'Márgenes, descuentos y gasto real',
    whisperEn: 'Real margins, discounts & spend',
    staggerCls: '-translate-x-5',
    tickTiltCls: 'rotate-[38deg]',
  },
];

const ALL_ROLES: RoleDef[] = [...LEFT_ROLES, ...RIGHT_ROLES];

export const HeroCoreOrbit: React.FC<HeroCoreOrbitProps> = ({
  lang,
  onEnterApp,
  onScrollToPricing,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const bearingImgRef = useRef<HTMLImageElement>(null);

  const [activeRole, setActiveRole] = useState<RoleId | null>(null);
  const activeRoleRef = useRef<RoleId | null>(null);
  const prevRoleRef = useRef<RoleId | null>(null);
  const impulseRef = useRef(0);

  useEffect(() => {
    activeRoleRef.current = activeRole;
    if (activeRole && activeRole !== prevRoleRef.current) {
      impulseRef.current += 22;
    }
    prevRoleRef.current = activeRole;
  }, [activeRole]);

  // Smooth continuous bearing rotation + damped role-change impulse
  useEffect(() => {
    const img = bearingImgRef.current;
    const sec = sectionRef.current;
    if (!img || !sec) return;

    const mq =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mq?.matches) return;

    let visible = true;
    let rafId = 0;
    let lastTs = performance.now();
    let angle = 0;

    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            ([entry]) => {
              visible = entry.isIntersecting;
            },
            { threshold: 0.02 }
          )
        : null;
    io?.observe(sec);

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      if (visible) {
        const baseSpeed = activeRoleRef.current ? 5.2 : 3.8;
        let impulseStep = 0;
        if (Math.abs(impulseRef.current) > 0.01) {
          impulseStep = impulseRef.current * Math.min(1, dt * 6.5);
          impulseRef.current -= impulseStep;
        }
        angle = (angle + baseSpeed * dt + impulseStep) % 360;
        img.style.transform = `rotate(${angle.toFixed(3)}deg)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      io?.disconnect();
    };
  }, []);

  const copy =
    lang === 'en'
      ? {
          h1: 'The piece that moves your workshop.',
          subtitle:
            'The operating core connecting every movement in your workshop.',
          ctaPrimary: 'Enter workshop',
          ctaSecondary: 'View pricing',
        }
      : {
          h1: 'La pieza que mueve tu taller.',
          subtitle:
            'El sistema operativo que conecta cada movimiento de tu taller.',
          ctaPrimary: 'Entrar al taller',
          ctaSecondary: 'Ver precios',
        };

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-[var(--bg)] pt-9 pb-12 sm:pt-11 sm:pb-14 lg:pt-10 lg:pb-14"
      aria-labelledby="bielify-hero-heading"
    >
      {/* Subtle daylight radial glow behind the mechanical core */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(560px 420px at 50% 66%, rgba(217, 138, 28, 0.045) 0%, rgba(217, 138, 28, 0.015) 48%, rgba(246, 246, 243, 0) 76%)',
        }}
      />

      {/* UPPER BAND — Swiss Editorial Headline */}
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-20">
        <h1
          id="bielify-hero-heading"
          className="text-[36px] sm:text-[48px] lg:text-[52px] xl:text-[58px] font-semibold tracking-[-0.035em] leading-[1.06] text-[#141512] balance"
        >
          {copy.h1}
        </h1>

        <p className="mt-3.5 text-[16px] sm:text-[17px] text-[var(--muted)] leading-relaxed max-w-[600px] mx-auto">
          {copy.subtitle}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onEnterApp}
            className="h-11 px-6 rounded-full bg-[#141512] text-white text-[14px] font-semibold tracking-[-0.01em] hover:bg-[#282a24] shadow-[0_8px_22px_rgba(20,21,18,0.16)] transition-all cursor-pointer"
          >
            {copy.ctaPrimary}
          </button>
          <button
            type="button"
            onClick={onScrollToPricing}
            className="h-11 px-6 rounded-full bg-[var(--surface)] text-[var(--ink)] text-[14px] font-semibold tracking-[-0.01em] border border-[#d8d7ce] hover:border-[#b5b4a8] hover:bg-[#fcfcfa] shadow-[0_2px_10px_rgba(20,21,18,0.04)] transition-all cursor-pointer"
          >
            {copy.ctaSecondary}
          </button>
        </div>
      </div>

      {/* LOWER BAND — Flagship Rotating Precision Mechanical Core + 6 Swiss Numbered Roles */}
      <div className="max-w-[960px] mx-auto px-4 sm:px-6 lg:px-8 mt-8 sm:mt-10 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-6 lg:gap-0">
          {/* Desktop Left Column: 01, 02, 03 */}
          <div className="hidden lg:flex flex-col justify-between h-[306px] xl:h-[326px] items-end pr-6">
            {LEFT_ROLES.map((role) => {
              const isActive = activeRole === role.id;
              const isDim = activeRole !== null && !isActive;
              return (
                <button
                  key={role.id}
                  type="button"
                  onMouseEnter={() => setActiveRole(role.id)}
                  onMouseLeave={() => setActiveRole((c) => (c === role.id ? null : c))}
                  onFocus={() => setActiveRole(role.id)}
                  onBlur={() => setActiveRole((c) => (c === role.id ? null : c))}
                  onClick={() => setActiveRole((c) => (c === role.id ? null : role.id))}
                  className={`group text-right cursor-pointer focus:outline-none transition-opacity duration-200 ${role.staggerCls} ${
                    isDim ? 'opacity-45' : 'opacity-100'
                  }`}
                >
                  <div className="inline-flex items-center justify-end gap-4">
                    <div>
                      <div className="text-[11px] font-semibold text-[#9c6b2f] tabular leading-none mb-1">
                        {role.num}
                      </div>
                      <div className="text-[15px] xl:text-[16px] font-semibold tracking-[-0.01em] text-[#141512] leading-tight">
                        {lang === 'en' ? role.labelEn : role.labelEs}
                      </div>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`h-[1px] transition-all duration-200 ${role.tickTiltCls} ${
                        isActive ? 'w-8 bg-[#c97e12]' : 'w-6 bg-[#d2d1c8] group-hover:bg-[#9c6b2f]'
                      }`}
                    />
                  </div>
                  <div
                    className={`mt-1 min-h-[16px] text-[11.5px] text-[var(--muted)] pr-10 transition-opacity duration-200 ${
                      isActive ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    {lang === 'en' ? role.whisperEn : role.whisperEs}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Centerpiece: Rotating Precision Mechanical Core with Stationary Cast Shadow */}
          <div className="relative w-[244px] h-[244px] sm:w-[296px] sm:h-[296px] lg:w-[350px] lg:h-[350px] xl:w-[370px] xl:h-[370px] mx-auto select-none">
            {/* Stationary diffuse ground shadow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-3.5 left-1/2 -translate-x-1/2 w-[78%] h-8 rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(20, 21, 18, 0.22) 0%, rgba(20, 21, 18, 0.08) 48%, rgba(20, 21, 18, 0) 76%)',
                filter: 'blur(7px)',
              }}
            />

            {/* Subtle warm-brass highlight aura when a role is active */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-3 rounded-full transition-opacity duration-300 ${
                activeRole ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                background:
                  'radial-gradient(circle at center, rgba(217, 138, 28, 0.14) 0%, rgba(217, 138, 28, 0.04) 55%, rgba(217, 138, 28, 0) 75%)',
              }}
            />

            <img
              ref={bearingImgRef}
              src={coreBearingImg}
              alt={
                lang === 'en'
                  ? 'Bielify precision planetary mechanical core'
                  : 'Núcleo mecánico de precisión Bielify'
              }
              draggable={false}
              className="relative z-10 w-full h-full object-contain will-change-transform drop-shadow-[0_4px_12px_rgba(20,21,18,0.08)]"
            />
          </div>

          {/* Desktop Right Column: 04, 05, 06 */}
          <div className="hidden lg:flex flex-col justify-between h-[306px] xl:h-[326px] items-start pl-6">
            {RIGHT_ROLES.map((role) => {
              const isActive = activeRole === role.id;
              const isDim = activeRole !== null && !isActive;
              return (
                <button
                  key={role.id}
                  type="button"
                  onMouseEnter={() => setActiveRole(role.id)}
                  onMouseLeave={() => setActiveRole((c) => (c === role.id ? null : c))}
                  onFocus={() => setActiveRole(role.id)}
                  onBlur={() => setActiveRole((c) => (c === role.id ? null : c))}
                  onClick={() => setActiveRole((c) => (c === role.id ? null : role.id))}
                  className={`group text-left cursor-pointer focus:outline-none transition-opacity duration-200 ${role.staggerCls} ${
                    isDim ? 'opacity-45' : 'opacity-100'
                  }`}
                >
                  <div className="inline-flex items-center justify-start gap-4">
                    <span
                      aria-hidden="true"
                      className={`h-[1px] transition-all duration-200 ${role.tickTiltCls} ${
                        isActive ? 'w-8 bg-[#c97e12]' : 'w-6 bg-[#d2d1c8] group-hover:bg-[#9c6b2f]'
                      }`}
                    />
                    <div>
                      <div className="text-[11px] font-semibold text-[#9c6b2f] tabular leading-none mb-1">
                        {role.num}
                      </div>
                      <div className="text-[15px] xl:text-[16px] font-semibold tracking-[-0.01em] text-[#141512] leading-tight">
                        {lang === 'en' ? role.labelEn : role.labelEs}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`mt-1 min-h-[16px] text-[11.5px] text-[var(--muted)] pl-10 transition-opacity duration-200 ${
                      isActive ? 'opacity-100' : 'opacity-0'
                    }`}
                  >
                    {lang === 'en' ? role.whisperEn : role.whisperEs}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile & Tablet Fallback: 2-col / 3-col Swiss Numbered Roles */}
        <div className="lg:hidden mt-8 grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-4">
          {ALL_ROLES.map((role) => {
            const isActive = activeRole === role.id;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() =>
                  setActiveRole((curr) => (curr === role.id ? null : role.id))
                }
                className="text-left py-1.5 border-t border-[var(--line)] focus:outline-none"
              >
                <div className="flex items-baseline gap-2">
                  <span className="text-[11px] font-semibold text-[#9c6b2f] tabular">
                    {role.num}
                  </span>
                  <span className="text-[14px] font-semibold text-[#141512]">
                    {lang === 'en' ? role.labelEn : role.labelEs}
                  </span>
                </div>
                <div
                  className={`mt-1 text-[11.5px] leading-snug transition-colors ${
                    isActive ? 'text-[#141512]' : 'text-[var(--muted)]'
                  }`}
                >
                  {lang === 'en' ? role.whisperEn : role.whisperEs}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
