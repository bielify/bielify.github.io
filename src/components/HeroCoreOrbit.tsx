import React, { useEffect, useMemo, useRef, useState } from 'react';
import coreBearingImg from '../assets/images/core-bearing.webp';
import automotiveSatinImg from '../assets/images/automotive-satin-detail.webp';
import { Lang, PlanId } from '../types/bielify';
import { DIB, ZONAS_DIBUJO } from './dibujoCoche';
import { Matricula } from './Matricula';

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
}

const LEFT_ROLES: RoleDef[] = [
  {
    id: 'insurers',
    num: '01',
    labelEs: 'Aseguradoras',
    labelEn: 'Insurers',
    whisperEs: 'Peritaciones PDF listas en segundos',
    whisperEn: 'Appraisal PDFs parsed in seconds',
    staggerCls: 'translate-x-3',
  },
  {
    id: 'suppliers',
    num: '02',
    labelEs: 'Proveedores',
    labelEn: 'Suppliers',
    whisperEs: '3 presupuestos comparados al céntimo',
    whisperEn: '3 supplier quotes compared net',
    staggerCls: '-translate-x-2',
  },
  {
    id: 'workers',
    num: '03',
    labelEs: 'Técnicos',
    labelEn: 'Technicians',
    whisperEs: 'Esquema de 18 zonas y hoja A4',
    whisperEn: '18-zone bodywork sheet & A4 PDF',
    staggerCls: 'translate-x-3',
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
    staggerCls: '-translate-x-3',
  },
  {
    id: 'clients',
    num: '05',
    labelEs: 'Clientes',
    labelEn: 'Clients',
    whisperEs: 'Trazabilidad total por matrícula',
    whisperEn: 'Full traceability by plate',
    staggerCls: 'translate-x-2',
  },
  {
    id: 'owners',
    num: '06',
    labelEs: 'Propietarios',
    labelEn: 'Owners',
    whisperEs: 'Márgenes, descuentos y gasto real',
    whisperEn: 'Real margins, discounts & spend',
    staggerCls: '-translate-x-3',
  },
];

const ALL_ROLES: RoleDef[] = [...LEFT_ROLES, ...RIGHT_ROLES];

const ACCENT_PANELS = new Set(['puerta-del-der', 'aleta-del-der']);

function inTopViewBox(pts: { x: number; y: number }[]): boolean {
  return (
    pts.length > 1 &&
    pts.every((p) => p.x >= 195 && p.x <= 810 && p.y >= 220 && p.y <= 480)
  );
}

function toSvgPath(pts: { x: number; y: number }[], closed: boolean): string {
  return (
    'M' +
    pts.map((p) => `${Math.round(p.x * 10) / 10} ${Math.round(p.y * 10) / 10}`).join('L') +
    (closed ? 'Z' : '')
  );
}

const CarbonWireframeCar: React.FC<{ highlighted: boolean }> = ({ highlighted }) => {
  const { panels, glassLines } = useMemo(() => {
    const outPanels: { key: string; d: string; accent: boolean }[] = [];
    for (const id of ZONAS_DIBUJO) {
      const z = DIB.zonas[id];
      const accent = ACCENT_PANELS.has(id);
      z.formas.forEach((f, idx) => {
        if (inTopViewBox(f)) {
          outPanels.push({ key: `${id}-${idx}`, d: toSvgPath(f, true), accent });
        }
      });
    }
    const outGlass: { key: string; d: string }[] = [];
    DIB.deco.forEach((d, idx) => {
      if ('pts' in d && inTopViewBox(d.pts)) {
        outGlass.push({ key: `g-${idx}`, d: toSvgPath(d.pts, d.cerrado) });
      }
    });
    return { panels: outPanels, glassLines: outGlass };
  }, []);

  return (
    <svg
      viewBox="194 218 616 264"
      className="w-full h-auto block"
      aria-hidden="true"
    >
      {panels.map((p) => (
        <path
          key={p.key}
          d={p.d}
          fill={
            p.accent
              ? highlighted
                ? 'rgba(226, 160, 63, 0.36)'
                : 'rgba(217, 138, 28, 0.24)'
              : 'rgba(255, 255, 255, 0.02)'
          }
          stroke={p.accent ? '#e2a03f' : 'rgba(255, 255, 255, 0.56)'}
          strokeWidth={p.accent ? '1.35' : '0.95'}
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {glassLines.map((g) => (
        <path
          key={g.key}
          d={g.d}
          fill="rgba(255, 255, 255, 0.05)"
          stroke="rgba(255, 255, 255, 0.32)"
          strokeWidth="0.85"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
};

export const HeroCoreOrbit: React.FC<HeroCoreOrbitProps> = ({
  lang,
  onEnterApp,
  onScrollToPricing,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const bearingImgRef = useRef<HTMLImageElement>(null);
  const leftFlankRef = useRef<HTMLDivElement>(null);
  const rightFlankRef = useRef<HTMLDivElement>(null);

  const [activeRole, setActiveRole] = useState<RoleId | null>(null);
  const activeRoleRef = useRef<RoleId | null>(null);
  const prevRoleRef = useRef<RoleId | null>(null);
  const impulseRef = useRef(0);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    activeRoleRef.current = activeRole;
    if (activeRole && activeRole !== prevRoleRef.current) {
      impulseRef.current += 22;
    }
    prevRoleRef.current = activeRole;
  }, [activeRole]);

  // Smooth continuous bearing rotation + damped role-change impulse + subtle flank parallax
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
        // Gentle steady turn (3.8 deg/s) plus damped impulse on role switch
        const baseSpeed = activeRoleRef.current ? 5.2 : 3.8;
        let impulseStep = 0;
        if (Math.abs(impulseRef.current) > 0.01) {
          impulseStep = impulseRef.current * Math.min(1, dt * 6.5);
          impulseRef.current -= impulseStep;
        }
        angle = (angle + baseSpeed * dt + impulseStep) % 360;
        img.style.transform = `rotate(${angle.toFixed(3)}deg)`;

        // Damped subtle parallax (±5px) on flank layers
        const lx = pointerCurrRef.current.x;
        const ly = pointerCurrRef.current.y;
        const tx = pointerTargetRef.current.x;
        const ty = pointerTargetRef.current.y;
        pointerCurrRef.current.x = lx + (tx - lx) * Math.min(1, dt * 6);
        pointerCurrRef.current.y = ly + (ty - ly) * Math.min(1, dt * 6);

        if (leftFlankRef.current) {
          leftFlankRef.current.style.transform = `translate3d(${(
            pointerCurrRef.current.x * -5
          ).toFixed(2)}px, ${(pointerCurrRef.current.y * -4).toFixed(2)}px, 0)`;
        }
        if (rightFlankRef.current) {
          rightFlankRef.current.style.transform = `translate3d(${(
            pointerCurrRef.current.x * 5
          ).toFixed(2)}px, ${(pointerCurrRef.current.y * 4).toFixed(2)}px, 0)`;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      io?.disconnect();
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || !sectionRef.current) return;
    const r = sectionRef.current.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
    const ny = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    pointerTargetRef.current = {
      x: Math.max(-1, Math.min(1, nx)),
      y: Math.max(-1, Math.min(1, ny)),
    };
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current = { x: 0, y: 0 };
  };

  const copy =
    lang === 'en'
      ? {
          h1: 'The piece that moves your workshop.',
          subtitle:
            'The operating core connecting insurers, parts, technicians, and clients in one rhythm.',
          ctaPrimary: 'Enter workshop',
          ctaSecondary: 'View pricing',
          workOrderTag: 'WORK ORDER',
          handoverTag: 'HANDOVER',
          appraisalTag: 'APPRAISAL · 14',
          savingsLabel: 'Parts savings',
        }
      : {
          h1: 'La pieza que mueve tu taller.',
          subtitle:
            'El eje que conecta aseguradoras, recambios, técnicos y clientes en un solo ritmo.',
          ctaPrimary: 'Entrar al taller',
          ctaSecondary: 'Ver precios',
          workOrderTag: 'ORDEN DE TRABAJO',
          handoverTag: 'ENTREGA',
          appraisalTag: 'PERITACIÓN · 14',
          savingsLabel: 'Ahorro recambios',
        };

  const artifactRing = (match: boolean) =>
    match
      ? 'ring-2 ring-[#d98a1c]/65 -translate-y-1 transition-all duration-300'
      : 'transition-all duration-300 hover:-translate-y-0.5';

  return (
    <section
      ref={sectionRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative overflow-hidden bg-[var(--bg)] pt-9 pb-12 sm:pt-11 sm:pb-14 lg:pt-10 lg:pb-14"
      aria-labelledby="bielify-hero-heading"
    >
      {/* Subtle daylight radial glow behind the mechanical core */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(520px 380px at 50% 68%, rgba(217, 138, 28, 0.045) 0%, rgba(217, 138, 28, 0.015) 48%, rgba(246, 246, 243, 0) 76%)',
        }}
      />

      {/* UPPER BAND — Swiss Editorial Headline + Option 1 Tactile Flank Artifacts */}
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 relative">
        {/* Centered Editorial Stack */}
        <div className="max-w-[540px] xl:max-w-[600px] mx-auto text-center relative z-20 pt-1">
          <h1
            id="bielify-hero-heading"
            className="text-[38px] sm:text-[50px] lg:text-[56px] font-semibold tracking-[-0.035em] leading-[1.04] text-[#141512] balance"
          >
            {copy.h1}
          </h1>

          <p className="mt-4 text-[16px] sm:text-[17px] text-[var(--muted)] leading-relaxed max-w-[510px] mx-auto">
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

        {/* LEFT TACTILE FLANK (Desktop lg+) */}
        <div
          ref={leftFlankRef}
          className="hidden lg:block pointer-events-none absolute inset-y-0 left-0 w-[300px] xl:w-[340px] z-10 will-change-transform"
        >
          <div className="relative w-full h-full lg:scale-[0.82] xl:scale-100 origin-top-left">
            {/* 1. Physical Embossed EU Spanish License Plate -> Clients (05) */}
            <button
              type="button"
              onMouseEnter={() => setActiveRole('clients')}
              onMouseLeave={() => setActiveRole((c) => (c === 'clients' ? null : c))}
              onFocus={() => setActiveRole('clients')}
              onBlur={() => setActiveRole((c) => (c === 'clients' ? null : c))}
              aria-label={lang === 'en' ? 'Client license plate 4821 MKL' : 'Matrícula de cliente 4821 MKL'}
              className={`pointer-events-auto absolute top-2 left-2 xl:left-6 -rotate-[7deg] rounded-[6px] shadow-[0_12px_28px_rgba(20,21,18,0.14)] cursor-pointer text-left ${artifactRing(
                activeRole === 'clients'
              )}`}
            >
              <Matricula valor="4821 MKL" tamano="lg" />
            </button>

            {/* 2. Thermal Paper Work-Order Slip #0412 -> Managers (04) */}
            <button
              type="button"
              onMouseEnter={() => setActiveRole('managers')}
              onMouseLeave={() => setActiveRole((c) => (c === 'managers' ? null : c))}
              onFocus={() => setActiveRole('managers')}
              onBlur={() => setActiveRole((c) => (c === 'managers' ? null : c))}
              aria-label={lang === 'en' ? 'Work order slip 0412' : 'Orden de trabajo 0412'}
              className={`pointer-events-auto absolute top-[68px] left-[52px] xl:left-[86px] w-[138px] rotate-[5deg] rounded-xl bg-[#fbfaf4] border border-[#e7e4d9] px-3.5 py-3 shadow-[0_14px_30px_rgba(20,21,18,0.09)] cursor-pointer text-left z-10 ${artifactRing(
                activeRole === 'managers'
              )}`}
            >
              <div className="text-[8.5px] font-semibold tracking-[0.14em] uppercase text-[#7a786f]">
                {copy.workOrderTag}
              </div>
              <div className="mt-0.5 text-[17px] font-bold tracking-[-0.02em] text-[#141512] tabular leading-none">
                #0412
              </div>
              <div className="my-2 border-t border-dashed border-[#dcd8cb]" />
              <div className="flex items-center justify-between text-[10px] text-[#6d6b63]">
                <span>{lang === 'en' ? 'Paint · Bay 2' : 'Pintura · Cab. 2'}</span>
                <span className="font-semibold text-[#141512] tabular">1.240 €</span>
              </div>
            </button>

            {/* 3. Matte Carbon Bodywork Wireframe Card -> Technicians (03) */}
            <button
              type="button"
              onMouseEnter={() => setActiveRole('workers')}
              onMouseLeave={() => setActiveRole((c) => (c === 'workers' ? null : c))}
              onFocus={() => setActiveRole('workers')}
              onBlur={() => setActiveRole((c) => (c === 'workers' ? null : c))}
              aria-label={lang === 'en' ? 'Bodywork 18-zone sheet' : 'Hoja de carrocería 18 zonas'}
              className={`pointer-events-auto absolute top-[198px] xl:top-[208px] left-0 xl:left-4 w-[172px] h-[106px] -rotate-[5deg] rounded-2xl bg-[#181917] border border-white/10 px-3 pt-2.5 pb-2 shadow-[0_18px_36px_rgba(20,21,18,0.18)] flex flex-col justify-between cursor-pointer text-left ${artifactRing(
                activeRole === 'workers'
              )}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[8.5px] font-semibold tracking-[0.14em] uppercase text-white/55">
                  {lang === 'en' ? 'BODYWORK · 18Z' : 'CHAPA · 18 ZONAS'}
                </span>
                <span className="text-[9px] font-medium text-[#e2a03f] tabular">A4</span>
              </div>
              <div className="px-1 pb-0.5">
                <CarbonWireframeCar highlighted={activeRole === 'workers'} />
              </div>
            </button>
          </div>
        </div>

        {/* RIGHT TACTILE FLANK (Desktop lg+) */}
        <div
          ref={rightFlankRef}
          className="hidden lg:block pointer-events-none absolute inset-y-0 right-0 w-[300px] xl:w-[340px] z-10 will-change-transform"
        >
          <div className="relative w-full h-full lg:scale-[0.82] xl:scale-100 origin-top-right">
            {/* 4. Brushed Aluminum Time-Slot Plaque 09:30 -> Managers (04) */}
            <button
              type="button"
              onMouseEnter={() => setActiveRole('managers')}
              onMouseLeave={() => setActiveRole((c) => (c === 'managers' ? null : c))}
              onFocus={() => setActiveRole('managers')}
              onBlur={() => setActiveRole((c) => (c === 'managers' ? null : c))}
              aria-label={lang === 'en' ? '09:30 handover slot' : 'Cita entrega 09:30'}
              className={`pointer-events-auto absolute top-0 right-[104px] xl:right-[154px] w-[132px] h-[78px] -rotate-[7deg] rounded-xl border border-black/10 px-3.5 py-2.5 shadow-[0_12px_26px_rgba(20,21,18,0.1)] flex flex-col justify-between cursor-pointer text-left ${artifactRing(
                activeRole === 'managers'
              )}`}
              style={{
                background:
                  'linear-gradient(135deg, #f0f0ec 0%, #d3d5cf 48%, #e6e7e2 100%)',
              }}
            >
              <span className="text-[8.5px] font-semibold tracking-[0.14em] uppercase text-[#4d4f49]">
                {copy.handoverTag}
              </span>
              <span className="text-[24px] font-semibold tracking-[-0.03em] text-[#141512] tabular leading-none">
                09:30
              </span>
            </button>

            {/* 5. Deep Forest Matte Insurer Card AUDATEX -> Insurers (01) */}
            <button
              type="button"
              onMouseEnter={() => setActiveRole('insurers')}
              onMouseLeave={() => setActiveRole((c) => (c === 'insurers' ? null : c))}
              onFocus={() => setActiveRole('insurers')}
              onBlur={() => setActiveRole((c) => (c === 'insurers' ? null : c))}
              aria-label={lang === 'en' ? 'Audatex insurance appraisal card' : 'Tarjeta peritación Audatex'}
              className={`pointer-events-auto absolute top-[62px] right-1 xl:right-6 w-[164px] h-[98px] rotate-[6deg] rounded-2xl bg-[#1f372c] border border-white/10 px-4 py-3.5 shadow-[0_18px_36px_rgba(20,21,18,0.18)] flex flex-col justify-between cursor-pointer text-left z-10 ${artifactRing(
                activeRole === 'insurers'
              )}`}
            >
              <span className="text-[8.5px] font-semibold tracking-[0.14em] uppercase text-[#a9c4b6]">
                {copy.appraisalTag}
              </span>
              <span className="text-[18px] font-medium tracking-[0.2em] text-[#f5f7f5] leading-none">
                AUDATEX
              </span>
            </button>

            {/* 6. Warm Parchment Savings Tile -18% -> Suppliers (02) */}
            <button
              type="button"
              onMouseEnter={() => setActiveRole('suppliers')}
              onMouseLeave={() => setActiveRole((c) => (c === 'suppliers' ? null : c))}
              onFocus={() => setActiveRole('suppliers')}
              onBlur={() => setActiveRole((c) => (c === 'suppliers' ? null : c))}
              aria-label={lang === 'en' ? '18% supplier discount savings' : '18% ahorro en recambios'}
              className={`pointer-events-auto absolute top-[196px] xl:top-[206px] right-[38px] xl:right-[74px] w-[140px] rotate-[4deg] rounded-2xl bg-[#f6efe0] border border-[#e6dcc6] px-4 py-3 shadow-[0_14px_28px_rgba(20,21,18,0.08)] cursor-pointer text-left ${artifactRing(
                activeRole === 'suppliers'
              )}`}
            >
              <div className="text-[24px] font-semibold tracking-[-0.03em] text-[#141512] tabular leading-none">
                -18%
              </div>
              <div className="mt-1.5 text-[10.5px] font-medium text-[#6f6653] leading-tight">
                {copy.savingsLabel}
              </div>
            </button>

            {/* 7. Satin Automotive Finish Macro Tile (xl+) -> Owners (06) */}
            <button
              type="button"
              onMouseEnter={() => setActiveRole('owners')}
              onMouseLeave={() => setActiveRole((c) => (c === 'owners' ? null : c))}
              onFocus={() => setActiveRole('owners')}
              onBlur={() => setActiveRole((c) => (c === 'owners' ? null : c))}
              aria-label={lang === 'en' ? 'Workshop finish quality' : 'Acabado de carrocería'}
              className={`pointer-events-auto hidden xl:block absolute top-[278px] right-2 w-[118px] h-[88px] -rotate-[5deg] rounded-2xl overflow-hidden shadow-[0_16px_30px_rgba(20,21,18,0.16)] ring-1 ring-black/10 cursor-pointer ${artifactRing(
                activeRole === 'owners'
              )}`}
            >
              <img
                src={automotiveSatinImg}
                alt=""
                draggable={false}
                className="w-full h-full object-cover"
              />
            </button>
          </div>
        </div>
      </div>

      {/* LOWER BAND — Precision Machined Planetary Core + 6 Swiss Numbered Roles */}
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 mt-9 lg:mt-10 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-6 lg:gap-0">
          {/* Desktop Left Column: 01, 02, 03 */}
          <div className="hidden lg:flex flex-col justify-between h-[268px] items-end pr-5">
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
                  <div className="inline-flex items-center justify-end gap-3">
                    <div>
                      <div className="text-[11px] font-semibold text-[#9c6b2f] tabular leading-none mb-1">
                        {role.num}
                      </div>
                      <div className="text-[15px] font-semibold tracking-[-0.01em] text-[#141512] leading-tight">
                        {lang === 'en' ? role.labelEn : role.labelEs}
                      </div>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`h-[1px] transition-all duration-200 ${
                        isActive ? 'w-8 bg-[#c97e12]' : 'w-6 bg-[#d2d1c8] group-hover:bg-[#9c6b2f]'
                      }`}
                    />
                  </div>
                  <div
                    className={`mt-1 min-h-[16px] text-[11.5px] text-[var(--muted)] pr-9 transition-opacity duration-200 ${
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
          <div className="relative w-[230px] h-[230px] sm:w-[272px] sm:h-[272px] lg:w-[310px] lg:h-[310px] xl:w-[324px] xl:h-[324px] mx-auto select-none">
            {/* Stationary diffuse ground shadow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-3 left-1/2 -translate-x-1/2 w-[78%] h-7 rounded-full"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(20, 21, 18, 0.22) 0%, rgba(20, 21, 18, 0.08) 48%, rgba(20, 21, 18, 0) 76%)',
                filter: 'blur(6px)',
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
          <div className="hidden lg:flex flex-col justify-between h-[268px] items-start pl-5">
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
                  <div className="inline-flex items-center justify-start gap-3">
                    <span
                      aria-hidden="true"
                      className={`h-[1px] transition-all duration-200 ${
                        isActive ? 'w-8 bg-[#c97e12]' : 'w-6 bg-[#d2d1c8] group-hover:bg-[#9c6b2f]'
                      }`}
                    />
                    <div>
                      <div className="text-[11px] font-semibold text-[#9c6b2f] tabular leading-none mb-1">
                        {role.num}
                      </div>
                      <div className="text-[15px] font-semibold tracking-[-0.01em] text-[#141512] leading-tight">
                        {lang === 'en' ? role.labelEn : role.labelEs}
                      </div>
                    </div>
                  </div>
                  <div
                    className={`mt-1 min-h-[16px] text-[11.5px] text-[var(--muted)] pl-9 transition-opacity duration-200 ${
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

        {/* Mobile & Tablet Fallback: 2-col / 3-col Swiss Numbered Roles + Tactile Accent Pair */}
        <div className="lg:hidden mt-7 space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-5 gap-y-4">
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

          <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
            <div className="-rotate-[3deg] shadow-[0_8px_18px_rgba(20,21,18,0.12)] rounded-[5px]">
              <Matricula valor="4821 MKL" tamano="md" />
            </div>
            <div className="w-[146px] rotate-[3deg] rounded-xl bg-[#181917] px-2.5 py-2 shadow-[0_10px_22px_rgba(20,21,18,0.16)]">
              <CarbonWireframeCar highlighted={activeRole === 'workers'} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
