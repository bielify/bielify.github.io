import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CalendarPlus,
  FileText,
  FileUp,
  PackageCheck,
  Printer,
  Scale,
  X,
  Zap,
} from 'lucide-react';
import { useOptionalTipKit } from './TipKitProvider';
import { TipIconName, TipId } from './tips';

function renderTipIcon(name: TipIconName) {
  const cls = 'w-4 h-4 text-[var(--accent)]';
  switch (name) {
    case 'file-text':
      return <FileText className={cls} />;
    case 'zap':
      return <Zap className={cls} />;
    case 'file-up':
      return <FileUp className={cls} />;
    case 'scale':
      return <Scale className={cls} />;
    case 'package-check':
      return <PackageCheck className={cls} />;
    case 'printer':
      return <Printer className={cls} />;
    case 'calendar-plus':
      return <CalendarPlus className={cls} />;
    case 'bar-chart':
      return <BarChart3 className={cls} />;
  }
}

export interface InlineTipViewProps {
  tipId: TipId;
  /** Optional handler wired to the tip's built-in primary action pill. */
  onAction?: () => void;
  className?: string;
}

/**
 * Apple TipKit-style inline tip card.
 *
 * - Embeds directly in document flow so it never covers interactive controls.
 * - Uses smooth CSS grid-row reflow when appearing or dismissing.
 * - Permanently retires once the user performs the target action or closes it.
 */
export const InlineTipView: React.FC<InlineTipViewProps> = ({
  tipId,
  onAction,
  className = '',
}) => {
  const tipkit = useOptionalTipKit();
  const isVisible = tipkit ? tipkit.shouldShowTip(tipId) : false;

  // Keep mounted briefly during collapse animation so layout reflows smoothly;
  // once open settles, allow overflow:visible so rounded card shadows never clip into a rectangle.
  const [rendered, setRendered] = useState(isVisible);
  const [open, setOpen] = useState(isVisible);
  const [settledOpen, setSettledOpen] = useState(isVisible);

  useEffect(() => {
    if (isVisible) {
      setRendered(true);
      tipkit?.markDisplayed(tipId);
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
  }, [isVisible, tipId, tipkit]);

  if (!tipkit || !rendered) return null;

  const tip = tipkit.getTip(tipId);
  const isEn = tipkit.lang === 'en';
  const title = isEn ? tip.titleEn : tip.titleEs;
  const message = isEn ? tip.messageEn : tip.messageEs;
  const actionLabel = onAction
    ? isEn
      ? tip.actionLabelEn
      : tip.actionLabelEs
    : undefined;

  return (
    <div
      className={`no-print tipkit-collapse ${open ? 'tipkit-open' : ''} ${
        settledOpen ? 'tipkit-settled' : ''
      } ${className}`}
      aria-hidden={!open}
    >
      <div className="tipkit-collapse-inner">
        <aside
          role="note"
          aria-label={title}
          className="relative rounded-[16px] bg-[var(--surface)] border border-[var(--line)] shadow-[var(--sombra-tarjeta)] px-4 py-3.5 sm:px-5 sm:py-4"
        >
          <div className="flex items-start gap-3.5">
            {/* Feature icon tile */}
            <div className="w-9 h-9 rounded-[12px] bg-[var(--accent-soft)] flex items-center justify-center shrink-0 mt-0.5">
              {renderTipIcon(tip.icon)}
            </div>

            {/* Content */}
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[14px] font-semibold text-[var(--ink)] leading-snug tracking-[-0.01em]">
                  {title}
                </h3>
                <button
                  type="button"
                  onClick={() => tipkit.invalidateTip(tipId, 'tipClosed')}
                  className="-mr-1 -mt-1 p-1.5 rounded-full text-[var(--faint)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors shrink-0 cursor-pointer"
                  aria-label={isEn ? 'Dismiss tip' : 'Descartar consejo'}
                  title={isEn ? 'Dismiss tip' : 'No volver a mostrar'}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed pr-2">
                {message}
              </p>

              {actionLabel && onAction && (
                <div className="pt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      tipkit.invalidateTip(tipId, 'actionPerformed');
                      onAction();
                    }}
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[var(--accent-soft)] hover:bg-[var(--accent)] text-[var(--accent-ink)] hover:text-white text-[12.5px] font-semibold transition-colors cursor-pointer"
                  >
                    <span>{actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
