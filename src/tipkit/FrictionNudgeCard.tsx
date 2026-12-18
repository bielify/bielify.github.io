import React, { useEffect, useState } from 'react';
import { AlertCircle, Clock } from 'lucide-react';
import { useOptionalTipKit } from './TipKitProvider';
import { Matricula } from '../components/Matricula';

export interface FrictionNudgeCardProps {
  /** Unique snooze key (e.g. "late-order:<id>" or "missing-quote:<inspId>"). */
  nudgeKey: string;
  /** License plate for immediate shop-floor recognition. */
  plate: string;
  /** Short status badge in muted red (e.g. "6 días en camino" or "2 sin precio"). */
  badge: string;
  /** Plain-language explanation of the single high-importance blocker. */
  message: React.ReactNode;
  /** Primary resolution button label. */
  primaryLabel: string;
  onPrimary: () => void;
  /** Optional secondary snooze button label (defaults to 48h snooze). */
  snoozeLabel?: string;
  snoozeHours?: number;
  className?: string;
}

/**
 * Lovable-style (#07) friction-triggered binary action nudge.
 *
 * Guardrails against overuse:
 * - Only render when a genuine high-importance blocker exists (overdue part > 5 days,
 *   or active vehicle missing supplier quotes).
 * - Never render more than ONE FrictionNudgeCard per view.
 * - Snoozing hides the red border for 48 hours so urgency never turns into visual noise.
 */
export const FrictionNudgeCard: React.FC<FrictionNudgeCardProps> = ({
  nudgeKey,
  plate,
  badge,
  message,
  primaryLabel,
  onPrimary,
  snoozeLabel,
  snoozeHours = 48,
  className = '',
}) => {
  const tipkit = useOptionalTipKit();
  const isSnoozed = tipkit ? tipkit.isNudgeSnoozed(nudgeKey) : false;
  const enabled = tipkit ? tipkit.alertsEnabled : true;
  const isVisible = enabled && !isSnoozed;

  const [rendered, setRendered] = useState(isVisible);
  const [open, setOpen] = useState(isVisible);
  const [settledOpen, setSettledOpen] = useState(isVisible);

  useEffect(() => {
    if (isVisible) {
      setRendered(true);
      const raf = window.requestAnimationFrame(() => setOpen(true));
      const settleTimer = window.setTimeout(() => setSettledOpen(true), 250);
      return () => {
        window.cancelAnimationFrame(raf);
        window.clearTimeout(settleTimer);
      };
    }
    setSettledOpen(false);
    setOpen(false);
    const timer = window.setTimeout(() => setRendered(false), 240);
    return () => window.clearTimeout(timer);
  }, [isVisible]);

  if (!rendered) return null;

  const isEn = tipkit?.lang === 'en';
  const defaultSnooze = isEn ? 'Snooze 48h' : 'Posponer 48 h';

  return (
    <div
      className={`no-print tipkit-collapse ${open ? 'tipkit-open' : ''} ${
        settledOpen ? 'tipkit-settled' : ''
      } ${className}`}
      aria-hidden={!open}
    >
      <div className="tipkit-collapse-inner">
        <aside
          role="alert"
          className="rounded-[16px] bg-[var(--surface)] border-[1.5px] border-[var(--st-late)]/65 shadow-[var(--sombra-tarjeta)] px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
        >
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-8 h-8 rounded-[10px] bg-[var(--st-late-bg)] text-[var(--st-late)] flex items-center justify-center shrink-0 mt-0.5">
              <AlertCircle className="w-4 h-4" />
            </span>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Matricula valor={plate} tamano="sm" />
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--st-late-bg)] text-[var(--st-late)] text-[11.5px] font-semibold">
                  <Clock className="w-3 h-3" />
                  <span>{badge}</span>
                </span>
              </div>
              <p className="text-[13px] text-[var(--ink-secondary)] leading-snug">
                {message}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 pl-11 sm:pl-0">
            <button
              type="button"
              onClick={onPrimary}
              className="h-9 px-4 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[12.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              {primaryLabel}
            </button>
            <button
              type="button"
              onClick={() => tipkit?.snoozeNudge(nudgeKey, snoozeHours)}
              className="h-9 px-3.5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer"
            >
              {snoozeLabel ?? defaultSnooze}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
