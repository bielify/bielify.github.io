import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ClipboardCheck,
  FileUp,
  Package,
  TrendingUp,
  User,
  Wrench,
} from 'lucide-react';
import { getPlanLabel } from '../data/plans';
import { Lang, PlanId } from '../types/bielify';
import { Matricula } from './Matricula';

export interface HeroCoreOrbitProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  currentPlan: PlanId;
  onEnterApp: () => void;
  onScrollToPricing: () => void;
  onScrollToProducts: () => void;
}

type RoleId = 'insurers' | 'managers' | 'clients' | 'suppliers' | 'owners' | 'workers';

interface StakeholderDef {
  id: RoleId;
  angleDeg: number;
  tilt: number;
  surfaceCls: string;
  badgeCls: string;
  Icon: React.FC<{ className?: string }>;
  roleEs: string;
  roleEn: string;
  whisperEs: string;
  whisperEn: string;
  renderBody: (lang: Lang) => React.ReactNode;
}

const STAKEHOLDERS: StakeholderDef[] = [
  {
    id: 'insurers',
    angleDeg: -150,
    tilt: -5,
    surfaceCls: 'bg-[var(--surface)]',
    badgeCls: 'bg-[var(--st-ok-bg)] text-[var(--st-ok)]',
    Icon: FileUp,
    roleEs: 'Aseguradoras',
    roleEn: 'Insurers',
    whisperEs: 'Aseguradoras · Importa peritaciones PDF en segundos sin teclear referencias.',
    whisperEn: 'Insurers · Import appraisal PDFs in seconds without retyping references.',
    renderBody: (lang) => (
      <>
        <div className="text-[13px] font-semibold text-[var(--ink)] leading-snug">
          Audatex · GT Motive
        </div>
        <div className="text-[11px] text-[var(--muted)] leading-snug">
          {lang === 'en' ? 'Appraisal PDF · 14 parts' : 'Peritación PDF · 14 piezas'}
        </div>
      </>
    ),
  },
  {
    id: 'managers',
    angleDeg: -90,
    tilt: 0,
    surfaceCls: 'bg-[var(--surface)]',
    badgeCls: 'bg-[var(--st-act-bg)] text-[var(--st-act)]',
    Icon: ClipboardCheck,
    roleEs: 'Encargados',
    roleEn: 'Managers',
    whisperEs: 'Encargados · Cada entrada, cita y alerta de retraso en un solo vistazo.',
    whisperEn: 'Managers · Every intake, appointment, and delay alert at a glance.',
    renderBody: (lang) => (
      <>
        <div className="text-[13px] font-semibold text-[var(--ink)] leading-snug tabular">
          {lang === 'en' ? '6 cars · 24h schedule' : '6 coches · Agenda 24 h'}
        </div>
        <div className="text-[11px] text-[var(--muted)] leading-snug">
          {lang === 'en' ? "Today's bay control" : 'Control de entregas hoy'}
        </div>
      </>
    ),
  },
  {
    id: 'clients',
    angleDeg: -30,
    tilt: 4.5,
    surfaceCls: 'bg-[var(--surface)]',
    badgeCls: 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)]',
    Icon: User,
    roleEs: 'Clientes',
    roleEn: 'Clients',
    whisperEs: 'Clientes · Trazabilidad completa por matrícula desde recepción hasta entrega.',
    whisperEn: 'Clients · Full plate-to-plate traceability from intake to handover.',
    renderBody: (lang) => (
      <>
        <div className="pt-0.5">
          <Matricula valor="4821 MKL" tamano="sm" />
        </div>
        <div className="text-[11px] text-[var(--muted)] leading-snug mt-0.5">
          {lang === 'en' ? 'Seat León FR · Handover 17:30' : 'Seat León FR · Entrega 17:30'}
        </div>
      </>
    ),
  },
  {
    id: 'suppliers',
    angleDeg: 30,
    tilt: -4,
    surfaceCls: 'bg-[#fdf9f2]',
    badgeCls: 'bg-[var(--accent-soft)] text-[var(--accent-ink)]',
    Icon: Package,
    roleEs: 'Proveedores',
    roleEn: 'Suppliers',
    whisperEs: 'Proveedores · Compara 3 presupuestos netos y pide el mejor en un clic.',
    whisperEn: 'Suppliers · Compare 3 net supplier quotes and order the best in one click.',
    renderBody: (lang) => (
      <>
        <div className="text-[13px] font-semibold text-[var(--ink)] leading-snug tabular">
          {lang === 'en' ? '3 quotes · -18%' : '3 tarifas · -18 %'}
        </div>
        <div className="text-[11px] text-[var(--muted)] leading-snug">
          {lang === 'en' ? 'Recambios Levante · In transit' : 'Recambios Levante · En camino'}
        </div>
      </>
    ),
  },
  {
    id: 'owners',
    angleDeg: 90,
    tilt: 0,
    surfaceCls: 'bg-[var(--surface)]',
    badgeCls: 'bg-[var(--st-ok-bg)] text-[var(--st-ok)]',
    Icon: TrendingUp,
    roleEs: 'Propietarios',
    roleEn: 'Owners',
    whisperEs: 'Propietarios · Márgenes reales, gasto por pieza y ahorro en descuentos.',
    whisperEn: 'Owners · Real margins, unit part spend, and verified supplier savings.',
    renderBody: (lang) => (
      <>
        <div className="text-[13px] font-semibold text-[var(--ink)] leading-snug tabular">
          <span className="text-[var(--st-ok)]">+763,28 €</span>{' '}
          <span>{lang === 'en' ? 'saved' : 'ahorro'}</span>
        </div>
        <div className="text-[11px] text-[var(--muted)] leading-snug tabular">
          {lang === 'en' ? '20.0% effective discount' : '20,0 % descuento efectivo'}
        </div>
      </>
    ),
  },
  {
    id: 'workers',
    angleDeg: 150,
    tilt: 5,
    surfaceCls: 'bg-[var(--surface)]',
    badgeCls: 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)]',
    Icon: Wrench,
    roleEs: 'Técnicos',
    roleEn: 'Workers',
    whisperEs: 'Técnicos · Esquema visual de 18 zonas y hojas A4 listas para cabina.',
    whisperEn: 'Workers · 18-zone visual car schematic and printable A4 bay sheets.',
    renderBody: (lang) => (
      <>
        <div className="text-[13px] font-semibold text-[var(--ink)] leading-snug tabular">
          {lang === 'en' ? 'Bodywork · 18 zones' : 'Chapa · 18 zonas'}
        </div>
        <div className="text-[11px] text-[var(--muted)] leading-snug">
          {lang === 'en' ? 'A4 Sheet · Miguel Ángel' : 'Hoja A4 · Miguel Ángel'}
        </div>
      </>
    ),
  },
];

interface AmbientDef {
  angleDeg: number;
  tilt: number;
  render: (lang: Lang) => React.ReactNode;
}

const AMBIENT_FRAGMENTS: AmbientDef[] = [
  {
    angleDeg: -170,
    tilt: -7,
    render: () => (
      <div className="flex flex-col gap-1">
        <Matricula valor="6612 HVB" tamano="sm" />
        <span className="text-[10px] text-[var(--muted)]">Cupra Formentor</span>
      </div>
    ),
  },
  {
    angleDeg: -115,
    tilt: 4,
    render: (lang) => (
      <div>
        <div className="text-[12px] font-semibold text-[var(--ink)] tabular">
          {lang === 'en' ? '21% VAT' : 'IVA 21 %'}
        </div>
        <div className="text-[10px] text-[var(--muted)]">
          {lang === 'en' ? 'Net + VAT' : 'Base + Total'}
        </div>
      </div>
    ),
  },
  {
    angleDeg: -55,
    tilt: -5,
    render: (lang) => (
      <div>
        <div className="text-[12px] font-semibold text-[var(--ink)] tabular">09:30</div>
        <div className="text-[10px] text-[var(--muted)]">
          {lang === 'en' ? 'Delivery today' : 'Entrega hoy'}
        </div>
      </div>
    ),
  },
  {
    angleDeg: 10,
    tilt: 6,
    render: (lang) => (
      <div>
        <div className="text-[12px] font-semibold text-[var(--ink)] tabular">357,00 €</div>
        <div className="text-[10px] text-[var(--st-ok)] font-medium tabular">
          {lang === 'en' ? 'Net -15%' : 'Neto -15 %'}
        </div>
      </div>
    ),
  },
  {
    angleDeg: 65,
    tilt: -6,
    render: (lang) => (
      <div>
        <div className="text-[12px] font-semibold text-[var(--ink)]">
          {lang === 'en' ? 'A4 Sheet' : 'Hoja A4'}
        </div>
        <div className="text-[10px] text-[var(--muted)]">
          {lang === 'en' ? 'Workshop PDF' : 'PDF Taller'}
        </div>
      </div>
    ),
  },
  {
    angleDeg: 125,
    tilt: 5,
    render: (lang) => (
      <div>
        <div className="text-[12px] font-semibold text-[var(--ink)]">Cloud Sync</div>
        <div className="text-[10px] text-[var(--muted)]">
          {lang === 'en' ? 'Real time' : 'En vivo'}
        </div>
      </div>
    ),
  },
];

function superPoint(angle: number, rx: number, ry: number, p = 0.74) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return {
    x: rx * Math.sign(c) * Math.pow(Math.abs(c), p),
    y: ry * Math.sign(s) * Math.pow(Math.abs(s), p),
  };
}

export const HeroCoreOrbit: React.FC<HeroCoreOrbitProps> = ({
  lang,
  onChangeLang,
  currentPlan,
  onEnterApp,
  onScrollToPricing,
  onScrollToProducts,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const primaryRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const ambientRefs = useRef<(HTMLDivElement | null)[]>([]);
  const tetherRefs = useRef<(SVGPathElement | null)[]>([]);
  const dotRefs = useRef<(SVGCircleElement | null)[]>([]);

  const [dims, setDims] = useState({ w: 1280, h: 720 });
  const dimsRef = useRef({ w: 1280, h: 720 });

  const [activeRole, setActiveRole] = useState<RoleId | null>(null);
  const activeRoleRef = useRef<RoleId | null>(null);
  activeRoleRef.current = activeRole;

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const next = {
        w: Math.max(320, Math.round(rect.width)),
        h: Math.max(520, Math.round(rect.height)),
      };
      dimsRef.current = next;
      setDims((prev) => (prev.w === next.w && prev.h === next.h ? prev : next));
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl) return;

    const DEG = Math.PI / 180;
    const primarySpeed = (2 * Math.PI) / 78; // rad/s
    const ambientSpeed = -(2 * Math.PI) / 104; // rad/s

    let thetaPrimary = 0;
    let thetaAmbient = 0;
    let speedFactor = 1;
    let lastTs: number | null = null;
    let rafId: number | null = null;
    let isVisible = true;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const paint = () => {
      const { w, h } = dimsRef.current;
      const cx = w / 2;
      const cy = h / 2;
      const rx = Math.max(350, Math.min(w * 0.405, 515));
      const ry = Math.max(290, Math.min(h * 0.415, 314));
      const rx2 = Math.max(390, Math.min(w * 0.465, 615));
      const ry2 = Math.max(305, Math.min(h * 0.445, 336));

      STAKEHOLDERS.forEach((role, i) => {
        const angle = role.angleDeg * DEG + thetaPrimary;
        const { x, y } = superPoint(angle, rx, ry, 0.74);

        const cardEl = primaryRefs.current[i];
        if (cardEl) {
          cardEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(
            1
          )}px, 0) rotate(${role.tilt}deg)`;
        }

        const len = Math.hypot(x, y) || 1;
        const bend = 22;
        const qpx = cx + x * 0.5 - (y / len) * bend;
        const qpy = cy + y * 0.5 + (x / len) * bend;
        const ex = cx + x;
        const ey = cy + y;

        const pathEl = tetherRefs.current[i];
        if (pathEl) {
          pathEl.setAttribute(
            'd',
            `M ${cx.toFixed(1)} ${cy.toFixed(1)} Q ${qpx.toFixed(1)} ${qpy.toFixed(
              1
            )} ${ex.toFixed(1)} ${ey.toFixed(1)}`
          );
        }

        // Evaluate the quadratic Bézier point right where the tether meets the card edge
        const dotEl = dotRefs.current[i];
        if (dotEl) {
          let tEdge = 0.76;
          for (let k = 19; k >= 8; k--) {
            const t = k / 20;
            const mt = 1 - t;
            const bx = mt * mt * cx + 2 * mt * t * qpx + t * t * ex;
            const by = mt * mt * cy + 2 * mt * t * qpy + t * t * ey;
            if (Math.abs(bx - ex) >= 94 || Math.abs(by - ey) >= 44) {
              tEdge = t;
              break;
            }
          }
          const mt = 1 - tEdge;
          const dx = mt * mt * cx + 2 * mt * tEdge * qpx + tEdge * tEdge * ex;
          const dy = mt * mt * cy + 2 * mt * tEdge * qpy + tEdge * tEdge * ey;
          dotEl.setAttribute('cx', dx.toFixed(1));
          dotEl.setAttribute('cy', dy.toFixed(1));
        }
      });

      AMBIENT_FRAGMENTS.forEach((frag, i) => {
        const angle = frag.angleDeg * DEG + thetaAmbient;
        const { x, y } = superPoint(angle, rx2, ry2, 0.78);
        const fragEl = ambientRefs.current[i];
        if (fragEl) {
          fragEl.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(
            1
          )}px, 0) rotate(${frag.tilt}deg)`;
          const opacity = 0.08 + 0.56 * Math.pow(Math.abs(Math.cos(angle)), 1.6);
          fragEl.style.opacity = opacity.toFixed(3);
        }
      });
    };

    paint();

    if (reducedMotion) {
      return;
    }

    const tick = (ts: number) => {
      if (!isVisible) {
        rafId = null;
        return;
      }
      if (lastTs !== null) {
        const dt = Math.min(0.05, (ts - lastTs) / 1000);
        const target = activeRoleRef.current !== null ? 0.06 : 1;
        speedFactor += (target - speedFactor) * Math.min(1, dt * 6);
        thetaPrimary = (thetaPrimary + primarySpeed * speedFactor * dt) % (2 * Math.PI);
        thetaAmbient = (thetaAmbient + ambientSpeed * speedFactor * dt) % (2 * Math.PI);
        paint();
      }
      lastTs = ts;
      rafId = requestAnimationFrame(tick);
    };

    const start = () => {
      if (rafId === null && isVisible) {
        lastTs = null;
        rafId = requestAnimationFrame(tick);
      }
    };

    const roSync =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => paint()) : null;
    roSync?.observe(stageEl);

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          const vis = entries.some((e) => e.isIntersecting);
          isVisible = vis;
          if (vis) {
            start();
          } else if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
        },
        { threshold: 0.05 }
      );
      io.observe(stageEl);
    }

    start();

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      io?.disconnect();
      roSync?.disconnect();
    };
  }, []);

  const activeDef = STAKEHOLDERS.find((r) => r.id === activeRole) || null;
  const cx = dims.w / 2;
  const cy = dims.h / 2;
  const rxRing = Math.max(350, Math.min(dims.w * 0.405, 515));
  const ryRing = Math.max(290, Math.min(dims.h * 0.415, 314));

  return (
    <section className="relative w-full overflow-hidden bg-[var(--bg)] border-b border-[var(--line)]">
      {/* Warm Daylight Gravitational Core Atmosphere */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 62% at 50% 48%, rgba(255,255,255,0.96) 0%, rgba(253,245,231,0.58) 32%, rgba(246,246,243,0.2) 64%, rgba(246,246,243,0) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Quiet Top Strip */}
      <div className="relative z-20 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-1 flex flex-wrap items-center justify-between gap-3">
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

      {/* Gravitational Orbital Stage */}
      <div
        ref={stageRef}
        className="relative w-full max-w-[1380px] mx-auto px-4 sm:px-6 min-h-[480px] lg:min-h-[760px] flex items-center justify-center"
      >
        {/* Organic Gravitational Field SVG (Desktop lg+) */}
        <svg
          className="hidden lg:block pointer-events-none absolute inset-0 w-full h-full z-0"
          viewBox={`0 0 ${dims.w} ${dims.h}`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="bielifyFieldWarm" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(217,138,28,0.22)" />
              <stop offset="50%" stopColor="rgba(20,21,18,0.06)" />
              <stop offset="100%" stopColor="rgba(217,138,28,0.16)" />
            </linearGradient>
            <linearGradient id="bielifyFieldNeutral" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(20,21,18,0.09)" />
              <stop offset="50%" stopColor="rgba(20,21,18,0.02)" />
              <stop offset="100%" stopColor="rgba(20,21,18,0.08)" />
            </linearGradient>
          </defs>

          {/* Soft Core Aura */}
          <circle cx={cx} cy={cy} r={120} fill="rgba(217,138,28,0.06)" />

          {/* Tilted Elliptical Gravitational Field Paths (not a rigid circle) */}
          <ellipse
            cx={cx}
            cy={cy}
            rx={rxRing * 1.02}
            ry={ryRing * 0.96}
            transform={`rotate(-5 ${cx} ${cy})`}
            fill="none"
            stroke="url(#bielifyFieldWarm)"
            strokeWidth={1}
          />
          <ellipse
            cx={cx}
            cy={cy}
            rx={rxRing * 0.94}
            ry={ryRing * 1.04}
            transform={`rotate(6 ${cx} ${cy})`}
            fill="none"
            stroke="url(#bielifyFieldNeutral)"
            strokeWidth={1}
          />
          <ellipse
            cx={cx}
            cy={cy}
            rx={rxRing * 0.72}
            ry={ryRing * 0.74}
            fill="none"
            stroke="rgba(20,21,18,0.05)"
            strokeWidth={1}
            strokeDasharray="2 8"
          />

          {/* 6 Curved Gravitational Filaments connecting Core -> Stakeholders */}
          {STAKEHOLDERS.map((role, i) => {
            const isAct = activeRole === role.id;
            return (
              <g key={role.id}>
                <path
                  ref={(el) => {
                    tetherRefs.current[i] = el;
                  }}
                  fill="none"
                  stroke={isAct ? 'var(--accent)' : 'rgba(20, 21, 18, 0.08)'}
                  strokeWidth={isAct ? 1.75 : 1}
                  strokeDasharray={isAct ? undefined : '3 6'}
                />
                <circle
                  ref={(el) => {
                    dotRefs.current[i] = el;
                  }}
                  r={isAct ? 3.5 : 0}
                  fill="var(--accent)"
                  opacity={isAct ? 1 : 0}
                />
              </g>
            );
          })}
        </svg>

        {/* Ambient Depth Halo Fragments (6 counter-revolving atmospheric cards on desktop) */}
        <div
          className="hidden lg:block pointer-events-none select-none z-0"
          aria-hidden="true"
        >
          {AMBIENT_FRAGMENTS.map((frag, i) => (
            <div
              key={i}
              ref={(el) => {
                ambientRefs.current[i] = el;
              }}
              className="absolute left-1/2 top-1/2 -ml-[59px] -mt-[26px] w-[118px] rounded-xl border border-[var(--line)]/75 bg-[var(--surface)]/80 px-3 py-2 shadow-[0_4px_14px_rgba(20,21,18,0.04)] will-change-transform"
            >
              {frag.render(lang)}
            </div>
          ))}
        </div>

        {/* 6 Primary Interactive Stakeholder Cards Revolving Around Core */}
        <div className="hidden lg:block">
          {STAKEHOLDERS.map((role, i) => {
            const Icon = role.Icon;
            const isAct = activeRole === role.id;
            return (
              <button
                key={role.id}
                ref={(el) => {
                  primaryRefs.current[i] = el;
                }}
                type="button"
                onMouseEnter={() => setActiveRole(role.id)}
                onMouseLeave={() => setActiveRole((cur) => (cur === role.id ? null : cur))}
                onFocus={() => setActiveRole(role.id)}
                onBlur={() => setActiveRole((cur) => (cur === role.id ? null : cur))}
                onClick={onScrollToProducts}
                className={`absolute left-1/2 top-1/2 -ml-[90px] -mt-[42px] w-[180px] rounded-2xl border p-3.5 text-left transition-[border-color,box-shadow] duration-200 will-change-transform ${
                  role.surfaceCls
                } ${
                  isAct
                    ? 'z-30 border-[var(--accent)] shadow-[0_14px_34px_rgba(217,138,28,0.14)]'
                    : 'z-10 border-[var(--line)] shadow-[0_10px_28px_rgba(20,21,18,0.07)]'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className={`w-6 h-6 rounded-lg grid place-items-center shrink-0 ${role.badgeCls}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] truncate">
                    {lang === 'en' ? role.roleEn : role.roleEs}
                  </span>
                </div>
                {role.renderBody(lang)}
              </button>
            );
          })}
        </div>

        {/* Centered Focal Core Stack */}
        <div className="relative z-20 max-w-[580px] mx-auto text-center py-10 lg:py-0 px-2">
          {/* Gravitational Core Emblem */}
          <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[var(--surface)] border border-[var(--line)] shadow-[0_8px_24px_rgba(20,21,18,0.08)] grid place-items-center">
            <svg viewBox="0 0 40 40" className="w-9 h-9" aria-hidden="true">
              <ellipse
                cx="20"
                cy="20"
                rx="15"
                ry="8.5"
                transform="rotate(-24 20 20)"
                fill="none"
                stroke="#d98a1c"
                strokeWidth="1.4"
                strokeOpacity="0.65"
              />
              <circle cx="8.2" cy="25.2" r="2.1" fill="#d98a1c" />
              <circle cx="31.8" cy="14.8" r="1.8" fill="#141512" fillOpacity="0.45" />
              <circle cx="20" cy="20" r="7" fill="#141512" />
              <circle cx="20" cy="20" r="2.8" fill="#d98a1c" />
            </svg>
          </div>

          <h1
            className="font-semibold tracking-[-0.032em] text-[var(--ink)] leading-[1.03] balance"
            style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.65rem)' }}
          >
            {lang === 'en' ? (
              <>
                The core that moves{' '}
                <br />
                your whole <span className="text-[var(--accent)]">workshop</span>.
              </>
            ) : (
              <>
                El núcleo que mueve{' '}
                <br />
                todo tu <span className="text-[var(--accent)]">taller</span>.
              </>
            )}
          </h1>

          <p className="mt-4 text-[15px] sm:text-[16px] text-[var(--ink-secondary)] leading-relaxed max-w-[460px] mx-auto">
            {lang === 'en'
              ? 'Insurers, clients, suppliers, technicians, managers, and owners — connected around one core that controls every move.'
              : 'Aseguradoras, clientes, proveedores, técnicos, encargados y dueños — conectados en un solo eje que controla cada movimiento.'}
          </p>

          {/* Fixed-height Role Whisper */}
          <div className="mt-3 min-h-[20px] text-[13px] transition-colors">
            {activeDef ? (
              <span className="text-[var(--accent-ink)] font-medium">
                {lang === 'en' ? activeDef.whisperEn : activeDef.whisperEs}
              </span>
            ) : (
              <span className="text-[var(--muted)]">
                {lang === 'en'
                  ? '6 connected roles · One real-time core'
                  : '6 actores conectados · Un solo núcleo en tiempo real'}
              </span>
            )}
          </div>

          {/* Centered Pill CTAs */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onEnterApp}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[14px] font-semibold shadow-[0_10px_28px_rgba(20,21,18,0.16)] transition-all whitespace-nowrap shrink-0"
            >
              <span>{lang === 'en' ? 'Enter workshop' : 'Entrar al taller'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onScrollToPricing}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[var(--ink)] text-[14px] font-semibold shadow-[0_2px_10px_rgba(20,21,18,0.05)] transition-all whitespace-nowrap shrink-0"
            >
              <span>{lang === 'en' ? 'View pricing & plans' : 'Ver precios y planes'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Stakeholder Grid (< lg) */}
      <div className="lg:hidden relative z-20 max-w-[680px] mx-auto px-4 pb-10 grid grid-cols-2 sm:grid-cols-3 gap-3">
        {STAKEHOLDERS.map((role) => {
          const Icon = role.Icon;
          return (
            <button
              key={role.id}
              type="button"
              onClick={onScrollToProducts}
              className={`rounded-2xl border border-[var(--line)] ${role.surfaceCls} p-3.5 text-left shadow-[0_6px_18px_rgba(20,21,18,0.05)] hover:border-[var(--accent)] transition-colors flex flex-col justify-between gap-1`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={`w-6 h-6 rounded-lg grid place-items-center shrink-0 ${role.badgeCls}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--muted)] truncate">
                  {lang === 'en' ? role.roleEn : role.roleEs}
                </span>
              </div>
              {role.renderBody(lang)}
            </button>
          );
        })}
      </div>

      {/* Bottom Quiet Standards Bar */}
      <div className="relative z-20 border-t border-[var(--line)]/80 bg-[var(--surface)]/75 backdrop-blur-xs">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-[12px] text-[var(--muted)]">
          <span>
            {lang === 'en'
              ? 'Built for European workshops · Audatex · GT Motive · SilverDAT · 21% VAT'
              : 'Diseñado para talleres europeos · Audatex · GT Motive · SilverDAT · IVA 21 %'}
          </span>
          <span className="font-data tabular text-[var(--ink-secondary)] font-medium">
            {lang === 'en'
              ? 'Starter €19/mo · Pro €35/mo'
              : 'Taller Base 19 €/mes · Taller Pro 35 €/mes'}
          </span>
        </div>
      </div>
    </section>
  );
};
