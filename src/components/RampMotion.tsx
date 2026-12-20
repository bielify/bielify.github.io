import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

export type PastelTone = 'stone' | 'sage' | 'sky' | 'sand' | 'lilac';

const PASTEL_BG: Record<PastelTone, string> = {
  stone: 'bg-[var(--pastel-stone)]',
  sage: 'bg-[var(--pastel-sage)]',
  sky: 'bg-[var(--pastel-sky)]',
  sand: 'bg-[var(--pastel-sand)]',
  lilac: 'bg-[var(--pastel-lilac)]',
};

/** Respects prefers-reduced-motion safely */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);
  return reduced;
}

/**
 * Scroll-linked reveal + smooth GPU parallax offset for Ramp-style data containers.
 * - Enters smoothly once visible (translateY + subtle scale + opacity).
 * - Continuously tracks normalized viewport position (-1..1) via rAF so inner
 *   floating white UI frames glide naturally as you scroll between containers.
 */
export function useContainerScrollMotion(delayMs = 0) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const [visible, setVisible] = useState(false);
  const [parallaxY, setParallaxY] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced) {
      setVisible(true);
      setParallaxY(0);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );
    observer.observe(el);

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      // Only compute when near the viewport
      if (rect.bottom < -120 || rect.top > vh + 120) return;
      // Center of element relative to viewport center: -1 (above) to +1 (below)
      const centerRatio = (rect.top + rect.height * 0.5 - vh * 0.5) / (vh * 0.65);
      const clamped = Math.max(-1, Math.min(1, centerRatio));
      setParallaxY(Math.round(clamped * 14 * 10) / 10);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [reduced]);

  const outerStyle: React.CSSProperties = reduced
    ? {}
    : {
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0, 0, 0) scale(1)' : 'translate3d(0, 26px, 0) scale(0.985)',
        transition: `opacity 680ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms, transform 760ms cubic-bezier(0.22, 1, 0.36, 1) ${delayMs}ms`,
        willChange: 'transform, opacity',
      };

  const innerParallaxStyle: React.CSSProperties = reduced
    ? {}
    : {
        transform: `translate3d(0, ${parallaxY}px, 0)`,
        transition: 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
        willChange: 'transform',
      };

  return { ref, visible, outerStyle, innerParallaxStyle };
}

/** Ramp-inspired subtle dotted orbital arc SVG backdrop */
export const RampOrbitalBackdrop: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 420 260"
    fill="none"
    className={`pointer-events-none select-none absolute inset-0 w-full h-full opacity-75 ${className}`}
    preserveAspectRatio="xMidYMin slice"
  >
    <circle
      cx="290"
      cy="210"
      r="165"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeDasharray="1.5 7"
      strokeLinecap="round"
    />
    <circle
      cx="290"
      cy="210"
      r="128"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeDasharray="1.5 7"
      strokeLinecap="round"
    />
    <circle
      cx="290"
      cy="210"
      r="92"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeDasharray="1.5 7"
      strokeLinecap="round"
    />
  </svg>
);

/** Ramp-style 2x2 animated dot micro-loader (resolves smoothly into live values) */
export const RampDotLoader: React.FC<{ active?: boolean; className?: string }> = ({
  active = true,
  className = '',
}) => (
  <span
    aria-hidden="true"
    className={`inline-grid grid-cols-2 gap-[2px] w-2.5 h-2.5 shrink-0 ${
      active ? 'ramp-dot-spin' : ''
    } ${className}`}
  >
    <span className="w-[3.5px] h-[3.5px] rounded-full bg-current" />
    <span className="w-[3.5px] h-[3.5px] rounded-full bg-current" />
    <span className="w-[3.5px] h-[3.5px] rounded-full bg-current" />
    <span className="w-[3.5px] h-[3.5px] rounded-full bg-current" />
  </span>
);

/**
 * Ramp-style Editorial Pastel Showcase Container:
 * - Pastel surface tint (`stone` | `sage` | `sky` | `sand` | `lilac`) + subtle dot grid
 * - Two-tone editorial heading (crisp primary phrase + muted stone secondary phrase)
 * - Floating white 32x32 square top-right `↗` action button
 * - Scroll-linked parallax inner floating UI window bleeding softly toward the bottom edge
 */
export interface RampShowcaseCardProps {
  tone: PastelTone;
  titlePrimary: string;
  titleMuted: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  delayMs?: number;
  className?: string;
  stageClassName?: string;
  showOrbital?: boolean;
  children: React.ReactNode;
}

export const RampShowcaseCard: React.FC<RampShowcaseCardProps> = ({
  tone,
  titlePrimary,
  titleMuted,
  description,
  actionLabel,
  onAction,
  delayMs = 0,
  className = '',
  stageClassName = '',
  showOrbital = true,
  children,
}) => {
  const { ref, outerStyle, innerParallaxStyle } = useContainerScrollMotion(delayMs);

  return (
    <div ref={ref} style={outerStyle} className={`h-full ${className}`}>
      <article
        className={`ramp-card group h-full flex flex-col justify-between ${PASTEL_BG[tone]}`}
      >
        {/* Subtle dot-matrix & optional orbital arc texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 ramp-dot-grid opacity-55 [mask-image:linear-gradient(to_bottom,#000_0%,rgba(0,0,0,0.4)_58%,transparent_100%)]"
        />
        {showOrbital && (
          <RampOrbitalBackdrop className="text-[var(--ink)] opacity-[0.14]" />
        )}

        {/* Top Editorial Header + Floating White Square ↗ Button */}
        <div className="relative z-10 px-6 sm:px-7 pt-6 sm:pt-7 pb-4 flex items-start justify-between gap-4">
          <div className="max-w-[440px] space-y-1.5">
            <h3 className="font-heading text-[21px] sm:text-[23px] font-semibold tracking-[-0.02em] leading-[1.22]">
              <span className="text-[var(--ink)]">{titlePrimary}</span>{' '}
              <span className="text-[var(--muted)] font-medium">{titleMuted}</span>
            </h3>
            {description && (
              <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed">
                {description}
              </p>
            )}
          </div>

          {onAction && (
            <button
              type="button"
              onClick={onAction}
              aria-label={actionLabel || titlePrimary}
              title={actionLabel || titlePrimary}
              className="w-8 h-8 rounded-[8px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_1px_3px_rgba(21,24,36,0.06)] grid place-items-center text-[var(--ink)] shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 cursor-pointer"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scroll-Linked Parallax Stage */}
        <div
          className={`relative z-10 px-5 sm:px-7 pt-2 pb-0 flex-1 flex items-end overflow-hidden ${stageClassName}`}
        >
          <div style={innerParallaxStyle} className="w-full">
            {children}
          </div>
        </div>
      </article>
    </div>
  );
};
