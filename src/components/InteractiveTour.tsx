import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  ClipboardCheck,
  Package,
  Plus,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { Lang, NavSection } from '../types/bielify';

export interface InteractiveTourProps {
  open: boolean;
  lang: Lang;
  onClose: () => void;
  onNavigate?: (section: NavSection) => void;
  onNewInspection?: () => void;
  onLoadExampleCar?: () => void;
}

interface TourStep {
  id: string;
  targetSelector: string;
  section?: NavSection;
  badgeEs: string;
  badgeEn: string;
  titleEs: string;
  titleEn: string;
  bodyEs: string;
  bodyEn: string;
  tipEs: string;
  tipEn: string;
  icon: 'today' | 'insp' | 'orders' | 'body' | 'start';
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'today',
    targetSelector: '[data-tour="nav-inicio"]',
    section: 'inicio',
    badgeEs: 'Paso 1 de 5 · Pantalla principal',
    badgeEn: 'Step 1 of 5 · Main screen',
    titleEs: '«Inicio» es tu punto de control cada mañana',
    titleEn: '"Home" is your morning control board',
    bodyEs:
      'En lugar de buscar coche por coche, aquí aparece solo lo que requiere acción hoy: piezas sin precio, pedidos con retraso y entregas previstas.',
    bodyEn:
      'Instead of digging through lists, this board surfaces only what needs action today: unquoted parts, overdue orders, and upcoming deliveries.',
    tipEs: 'Cuando el taller está vacío, verás una guía rápida de 3 pasos para empezar.',
    tipEn: 'When your shop is empty, you’ll see a simple 3-step checklist to get started.',
    icon: 'today',
  },
  {
    id: 'inspecciones',
    targetSelector: '[data-tour="nav-inspecciones"]',
    section: 'inspecciones',
    badgeEs: 'Paso 2 de 5 · Entrada del coche',
    badgeEn: 'Step 2 of 5 · Vehicle intake',
    titleEs: 'Inspecciones: anota piezas y compara precios',
    titleEn: 'Inspections: log parts & compare supplier quotes',
    bodyEs:
      'Cada vez que entra un coche, abre su inspección aquí (a mano o subiendo el PDF de Audatex / GT Motive). Compara precios de recambistas con IVA y pasa el ganador a Pedidos en 1 clic.',
    bodyEn:
      'Whenever a car arrives, open its inspection here (manually or via Audatex / GT Motive PDF). Compare supplier prices with VAT and order the best one in 1 click.',
    tipEs: 'Las tarifas del perito se guardan aparte para no mezclarlas con tus precios reales.',
    tipEn: 'Insurance adjuster figures stay separated from your actual supplier quotes.',
    icon: 'insp',
  },
  {
    id: 'pedidos',
    targetSelector: '[data-tour="nav-pedidos"]',
    section: 'pedidos',
    badgeEs: 'Paso 3 de 5 · Compras',
    badgeEn: 'Step 3 of 5 · Purchasing',
    titleEs: 'Pedidos: controla qué falta por llegar',
    titleEn: 'Parts Orders: track what is in transit',
    bodyEs:
      'Todas las piezas ya pedidas se agrupan por matrícula. Si un recambio tarda más de 5 días, Bielify lo marca en rojo y te prepara el WhatsApp para reclamar al proveedor.',
    bodyEn:
      'All ordered parts stay grouped by license plate. If a part takes over 5 days, Bielify flags it and drafts a 1-click WhatsApp follow-up to the supplier.',
    tipEs: 'Cuando llega el paquete, márcalo como recibido en un toque.',
    tipEn: 'When the box arrives at the shop, mark it received in a single tap.',
    icon: 'orders',
  },
  {
    id: 'trabajos',
    targetSelector: '[data-tour="nav-trabajos"]',
    section: 'trabajos',
    badgeEs: 'Paso 4 de 5 · Nave y cabina',
    badgeEn: 'Step 4 of 5 · Shop floor',
    titleEs: 'Área de trabajo: hojas A4 de chapa y pintura',
    titleEn: 'Work area: printable A4 bodywork sheets',
    bodyEs:
      'Toca las zonas en el dibujo del coche (reparar, sustituir, pintar, pulir o difuminar 0,5 pieza), asigna técnicos por rol e imprime una hoja A4 limpia para cabina.',
    bodyEn:
      'Tap panels on the 18-zone car diagram (repair, replace, paint, polish, or 0.5 blend), assign technicians by role, and print a single-page A4 bay sheet.',
    tipEs: 'También puedes exportar el resumen del coche en CSV para tu programa de facturación.',
    tipEn: 'You can also export a clean CSV billing summary per car for your invoicing ERP.',
    icon: 'body',
  },
  {
    id: 'start',
    targetSelector: '[data-tour="cta-new-inspection"]',
    section: 'inicio',
    badgeEs: 'Paso 5 de 5 · ¡Listo para empezar!',
    badgeEn: 'Step 5 of 5 · Ready to start!',
    titleEs: 'Empieza con un coche real o prueba con 1 ejemplo',
    titleEn: 'Start with a real car or test with 1 example',
    bodyEs:
      'Tu taller empieza limpio, sin coches inventados. Pulsa «Nueva inspección» para meter tu primer vehículo, o carga 1 único coche de ejemplo si solo quieres curiosear.',
    bodyEn:
      'Your workspace starts completely clean with no fake cars. Click "New inspection" to add your first vehicle, or load 1 single example car to explore right away.',
    tipEs: 'Puedes volver a abrir esta guía en cualquier momento pulsando «Guía» arriba.',
    tipEn: 'You can reopen this guide anytime by clicking "Guide" in the top bar.',
    icon: 'start',
  },
];

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const InteractiveTour: React.FC<InteractiveTourProps> = ({
  open,
  lang,
  onClose,
  onNavigate,
  onNewInspection,
  onLoadExampleCar,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<TargetRect | null>(null);
  const [cardHeight, setCardHeight] = useState<number>(340);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const onNavigateRef = useRef(onNavigate);
  onNavigateRef.current = onNavigate;

  const step = TOUR_STEPS[stepIdx];

  const measure = useCallback(() => {
    if (!open || typeof document === 'undefined') return;
    const el = document.querySelector(step.targetSelector) as HTMLElement | null;
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) {
      setRect(null);
      return;
    }
    setRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    });
  }, [open, step.targetSelector]);

  useEffect(() => {
    if (!open) {
      setStepIdx(0);
      setRect(null);
    }
  }, [open]);

  // Navigate to the step's target section before measuring the spotlight target
  useEffect(() => {
    if (!open) return;
    if (step.section) {
      onNavigateRef.current?.(step.section);
    }
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        measure();
      });
    });
    const timer = window.setTimeout(measure, 120);
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(timer);
    };
  }, [open, stepIdx, step.section, measure]);

  useLayoutEffect(() => {
    if (!open || !cardRef.current) return;
    const h = cardRef.current.getBoundingClientRect().height;
    if (h > 0) setCardHeight(h);
  }, [open, stepIdx, lang, rect]);

  useEffect(() => {
    if (!open) return;
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && stepIdx < TOUR_STEPS.length - 1) {
        setStepIdx((i) => i + 1);
      }
      if (e.key === 'ArrowLeft' && stepIdx > 0) {
        setStepIdx((i) => i - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, measure, onClose, stepIdx]);

  if (!open) return null;

  const isLast = stepIdx === TOUR_STEPS.length - 1;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

  // Compute popover position near spotlight, clamped dynamically to viewport bounds
  const margin = 16;
  const cardWidth = Math.min(390, vw - margin * 2);
  const clampedCardHeight = Math.min(cardHeight, vh - margin * 2);
  const maxTop = Math.max(margin, vh - clampedCardHeight - margin);
  let cardStyle: React.CSSProperties;

  if (rect && vw >= 768) {
    const isSidebarTarget = rect.left < 280;
    if (isSidebarTarget) {
      const left = Math.max(margin, Math.min(rect.left + rect.width + 20, vw - cardWidth - margin));
      const top = Math.max(margin, Math.min(rect.top - 12, maxTop));
      cardStyle = { position: 'fixed', top, left, width: cardWidth };
    } else {
      const left = Math.max(margin, Math.min(rect.left + rect.width - cardWidth, vw - cardWidth - margin));
      const belowTop = rect.top + rect.height + 16;
      const fitsBelow = belowTop + clampedCardHeight <= vh - margin;
      const aboveTop = rect.top - clampedCardHeight - 16;
      const top = fitsBelow
        ? belowTop
        : aboveTop >= margin
        ? aboveTop
        : Math.max(margin, Math.min(belowTop, maxTop));
      cardStyle = { position: 'fixed', top, left, width: cardWidth };
    }
  } else {
    cardStyle = {
      position: 'fixed',
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      width: cardWidth,
    };
  }

  const renderIcon = () => {
    const cls = 'w-4 h-4 text-[var(--ink)]';
    if (step.icon === 'today') return <Calendar className={cls} />;
    if (step.icon === 'insp') return <ClipboardCheck className={cls} />;
    if (step.icon === 'orders') return <Package className={cls} />;
    if (step.icon === 'body') return <Wrench className={cls} />;
    return <Sparkles className={cls} />;
  };

  return (
    <div
      className="fixed inset-0 z-50 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bielify-tour-title"
    >
      {/* Backdrop: either spotlight cutout around target or soft dim overlay */}
      {rect && vw >= 768 ? (
        <>
          <div
            className="fixed inset-0"
            onClick={onClose}
            aria-hidden="true"
          />
          <div
            aria-hidden="true"
            className="fixed pointer-events-none transition-all duration-300 ease-out rounded-full ring-2 ring-[var(--brand)] ring-offset-2 ring-offset-[var(--surface)]"
            style={{
              top: rect.top - 4,
              left: rect.left - 4,
              width: rect.width + 8,
              height: rect.height + 8,
              boxShadow: '0 0 0 9999px rgba(17, 19, 21, 0.44)',
            }}
          />
        </>
      ) : (
        <div
          className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Floating Coachmark Card */}
      <div
        ref={cardRef}
        style={cardStyle}
        className="z-10 rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-popover)] max-h-[calc(100vh-32px)] overflow-y-auto p-6 space-y-4 animate-fade-in"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--ink-secondary)]">
            <span className="text-[var(--ink)]">{renderIcon()}</span>
            <span>{lang === 'en' ? step.badgeEn : step.badgeEs}</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            aria-label={lang === 'en' ? 'Close guide' : 'Cerrar guía'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <h3
            id="bielify-tour-title"
            className="text-[17px] font-semibold tracking-[-0.015em] text-[var(--ink)] leading-snug"
          >
            {lang === 'en' ? step.titleEn : step.titleEs}
          </h3>
          <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed">
            {lang === 'en' ? step.bodyEn : step.bodyEs}
          </p>
          <p className="text-[13px] text-[var(--muted)] bg-[var(--surface-subtle)] rounded-[var(--radius-control)] px-3.5 py-2.5 leading-snug">
            {lang === 'en' ? step.tipEn : step.tipEs}
          </p>
        </div>

        {/* Last step quick-start actions */}
        {isLast && (onNewInspection || onLoadExampleCar) && (
          <div className="flex flex-wrap gap-2 pt-1">
            {onNewInspection && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNewInspection();
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full btn-brand text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>{lang === 'en' ? 'Add first car' : 'Añadir primer coche'}</span>
              </button>
            )}
            {onLoadExampleCar && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLoadExampleCar();
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-full bg-[var(--surface)] border border-[var(--field-border)] text-[var(--ink)] text-[13px] font-medium hover:bg-[var(--surface-hover)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>{lang === 'en' ? 'Load 1 example' : 'Cargar 1 ejemplo'}</span>
              </button>
            )}
          </div>
        )}

        {/* Footer navigation */}
        <div className="pt-2 border-t border-[var(--line-soft)] flex items-center justify-between gap-2">
          {/* Progress dots */}
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {TOUR_STEPS.map((s, i) => (
              <span
                key={s.id}
                className={`h-1.5 rounded-full transition-all ${
                  i === stepIdx ? 'w-5 bg-[var(--brand)]' : 'w-1.5 bg-[var(--line)]'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {stepIdx > 0 ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i - 1)}
                className="inline-flex items-center gap-1 h-9 px-3.5 rounded-full text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Back' : 'Atrás'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center h-9 px-3.5 rounded-full text-[13px] font-medium text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                {lang === 'en' ? 'Skip' : 'Saltar'}
              </button>
            )}

            {!isLast ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i + 1)}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full btn-brand text-[13px] font-semibold  transition-colors cursor-pointer"
              >
                <span>{lang === 'en' ? 'Next' : 'Siguiente'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center h-9 px-4 rounded-full bg-[var(--surface-subtle)] text-[var(--ink)] text-[13px] font-semibold hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
              >
                {lang === 'en' ? 'Done' : 'Entendido'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
