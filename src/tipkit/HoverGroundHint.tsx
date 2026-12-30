import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info, Search } from 'lucide-react';
import { useOptionalTipKit } from './TipKitProvider';

interface FloatingPosition {
  top: number;
  left: number;
}

const VIEWPORT_MARGIN = 12;
const POPOVER_GAP = 8;
const DEFAULT_POPOVER_WIDTH = 288;
const DEFAULT_POPOVER_HEIGHT = 88;

function useFloatingPopover(
  open: boolean,
  triggerRef: React.RefObject<HTMLElement | null>,
  popoverRef: React.RefObject<HTMLElement | null>,
  preferredPlacement: 'bottom' | 'top',
  align: 'left' | 'right',
  onClose: () => void,
): FloatingPosition | null {
  const [pos, setPos] = useState<FloatingPosition | null>(null);

  const updatePosition = useCallback(() => {
    const triggerEl = triggerRef.current;
    if (!triggerEl || typeof window === 'undefined') return;

    const triggerRect = triggerEl.getBoundingClientRect();
    const popoverRect = popoverRef.current?.getBoundingClientRect();

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const maxAllowedWidth = Math.max(160, viewportWidth - VIEWPORT_MARGIN * 2);
    const width =
      popoverRect && popoverRect.width > 0
        ? popoverRect.width
        : Math.min(DEFAULT_POPOVER_WIDTH, maxAllowedWidth);
    const height =
      popoverRect && popoverRect.height > 0 ? popoverRect.height : DEFAULT_POPOVER_HEIGHT;

    let left = align === 'right' ? triggerRect.right - width : triggerRect.left;
    const maxLeft = Math.max(VIEWPORT_MARGIN, viewportWidth - width - VIEWPORT_MARGIN);
    left = Math.max(VIEWPORT_MARGIN, Math.min(left, maxLeft));

    const spaceBelow = viewportHeight - triggerRect.bottom - VIEWPORT_MARGIN;
    const spaceAbove = triggerRect.top - VIEWPORT_MARGIN;
    const placeBelow =
      preferredPlacement === 'bottom'
        ? spaceBelow >= height + POPOVER_GAP || spaceBelow >= spaceAbove
        : !(spaceAbove >= height + POPOVER_GAP || spaceAbove >= spaceBelow);

    let top = placeBelow
      ? triggerRect.bottom + POPOVER_GAP
      : triggerRect.top - height - POPOVER_GAP;
    const maxTop = Math.max(VIEWPORT_MARGIN, viewportHeight - height - VIEWPORT_MARGIN);
    top = Math.max(VIEWPORT_MARGIN, Math.min(top, maxTop));

    setPos({ top, left });
  }, [align, popoverRef, preferredPlacement, triggerRef]);

  useLayoutEffect(() => {
    if (!open) {
      setPos(null);
      return;
    }
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;

    const handleScrollOrResize = () => updatePosition();
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose, updatePosition]);

  return pos;
}

export interface ContainerHoverInfoProps {
  /** Short header label shown inside the popover. */
  title?: string;
  /** Grounded plain-language explanation revealed only on hover/focus. */
  text: string;
  align?: 'left' | 'right';
  className?: string;
}

/**
 * Granola-style (#02) hover-to-ground info cue for section containers.
 *
 * - Completely quiet at rest (zero footer bars, zero visual noise).
 * - Gently fades into view when hovering or focusing the parent `.group` container.
 * - Hovering or tapping the pill opens a portal-positioned verification card without clipping.
 */
export const ContainerHoverInfo: React.FC<ContainerHoverInfoProps> = ({
  title,
  text,
  align = 'right',
  className = '',
}) => {
  const tipkit = useOptionalTipKit();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLSpanElement>(null);
  const close = useCallback(() => setOpen(false), []);

  const pos = useFloatingPopover(open, triggerRef, popoverRef, 'bottom', align, close);

  if (tipkit && !tipkit.enabled) return null;

  return (
    <span
      className={`no-print relative inline-flex items-center ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={close}
    >
      <button
        ref={triggerRef}
        type="button"
        data-compact-control=""
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onFocus={() => setOpen(true)}
        onBlur={close}
        aria-label={title ? `${title}: ${text}` : text}
        className={`inline-flex items-center justify-center w-6 h-6 rounded-full border border-transparent text-[var(--faint)] transition-all duration-150 cursor-pointer ${
          open
            ? 'opacity-100 bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/25'
            : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]'
        }`}
      >
        <Info className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <span
            ref={popoverRef}
            role="note"
            style={{
              position: 'fixed',
              zIndex: 60,
              top: pos ? `${pos.top}px` : 0,
              left: pos ? `${pos.left}px` : 0,
              visibility: pos ? 'visible' : 'hidden',
            }}
            className="no-print w-72 max-w-[calc(100vw-24px)] rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-popover)] p-3 text-left pointer-events-none animate-fade-in whitespace-normal"
          >
            {title && (
              <span className="block text-[12px] font-semibold text-[var(--ink)] mb-0.5">
                {title}
              </span>
            )}
            <span className="block text-[12px] text-[var(--ink-secondary)] leading-relaxed font-normal">
              {text}
            </span>
          </span>,
          document.body,
        )}
    </span>
  );
};

export interface SourceProofHintProps {
  /** Inline visible trigger text (e.g., "Perito: 510,00 € base"). */
  children: React.ReactNode;
  /** Origin header shown inside the proof popover (e.g., "Audatex · Sin. MM-2026-44108"). */
  sourceTitle: string;
  /** Exact extracted detail or calculation note. */
  proofText: string;
  /** Optional secondary line (e.g., file name or adjuster name). */
  meta?: string;
}

/**
 * Granola-style (#02) inline source-verification hint.
 *
 * Keeps tables serene like paper; hovering or tapping reveals the exact
 * provenance (PDF appraisal line, adjuster reference, or formula) in a portal
 * popover so overflow-x-auto containers never clip it.
 */
export const SourceProofHint: React.FC<SourceProofHintProps> = ({
  children,
  sourceTitle,
  proofText,
  meta,
}) => {
  const tipkit = useOptionalTipKit();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLSpanElement>(null);
  const close = useCallback(() => setOpen(false), []);

  const pos = useFloatingPopover(open, triggerRef, popoverRef, 'top', 'left', close);

  if (tipkit && !tipkit.enabled) {
    return <span>{children}</span>;
  }

  return (
    <span
      className="relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={close}
    >
      <button
        ref={triggerRef}
        type="button"
        data-compact-control=""
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onFocus={() => setOpen(true)}
        onBlur={close}
        className="inline-flex items-center gap-1 border-b border-dotted border-[var(--faint)] hover:border-[var(--accent)] hover:text-[var(--accent-ink)] transition-colors cursor-pointer text-left"
      >
        <span>{children}</span>
        <Search className="w-2.5 h-2.5 opacity-60 shrink-0" aria-hidden="true" />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <span
            ref={popoverRef}
            role="note"
            style={{
              position: 'fixed',
              zIndex: 60,
              top: pos ? `${pos.top}px` : 0,
              left: pos ? `${pos.left}px` : 0,
              visibility: pos ? 'visible' : 'hidden',
            }}
            className="no-print w-72 max-w-[calc(100vw-24px)] rounded-[var(--radius-panel)] bg-[var(--surface)] border border-[var(--line)] shadow-[var(--shadow-popover)] p-3 text-left pointer-events-none animate-fade-in whitespace-normal"
          >
            <span className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--accent-ink)] mb-1">
              <Search className="w-3 h-3 shrink-0 text-[var(--accent)]" aria-hidden="true" />
              <span className="truncate">{sourceTitle}</span>
            </span>
            <span className="block text-[12px] text-[var(--ink)] leading-snug font-normal">
              {proofText}
            </span>
            {meta && (
              <span className="block text-[12px] text-[var(--muted)] mt-1 leading-snug font-normal">
                {meta}
              </span>
            )}
          </span>,
          document.body,
        )}
    </span>
  );
};
