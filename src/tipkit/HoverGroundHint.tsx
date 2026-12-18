import React, { useState } from 'react';
import { Info, Search } from 'lucide-react';
import { useOptionalTipKit } from './TipKitProvider';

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
 * - Hovering or tapping the pill opens a floating verification card without layout shift.
 */
export const ContainerHoverInfo: React.FC<ContainerHoverInfoProps> = ({
  title,
  text,
  align = 'right',
  className = '',
}) => {
  const tipkit = useOptionalTipKit();
  const [open, setOpen] = useState(false);

  if (tipkit && !tipkit.enabled) return null;

  const alignCls = align === 'left' ? 'left-0' : 'right-0';

  return (
    <span
      className={`no-print relative inline-flex items-center ${className}`}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-label={title ? `${title}: ${text}` : text}
        className={`inline-flex items-center justify-center w-6 h-6 rounded-full border border-transparent text-[var(--faint)] transition-all duration-150 cursor-pointer ${
          open
            ? 'opacity-100 bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/25'
            : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 hover:bg-[var(--accent-soft)] hover:text-[var(--accent)]'
        }`}
      >
        <Info className="w-3.5 h-3.5" />
      </button>

      {open && (
        <span
          role="note"
          className={`absolute z-40 top-full mt-2 ${alignCls} w-72 max-w-[82vw] rounded-[12px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_12px_32px_rgba(13,15,18,0.14)] p-3 text-left pointer-events-none animate-fade-in whitespace-normal`}
        >
          {title && (
            <span className="block text-[12px] font-semibold text-[var(--ink)] mb-0.5">
              {title}
            </span>
          )}
          <span className="block text-[12px] text-[var(--ink-secondary)] leading-relaxed font-normal">
            {text}
          </span>
        </span>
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
 * provenance (PDF appraisal line, adjuster reference, or formula) with zero clutter.
 */
export const SourceProofHint: React.FC<SourceProofHintProps> = ({
  children,
  sourceTitle,
  proofText,
  meta,
}) => {
  const tipkit = useOptionalTipKit();
  const [open, setOpen] = useState(false);

  if (tipkit && !tipkit.enabled) {
    return <span>{children}</span>;
  }

  return (
    <span
      className="group/proof relative inline-flex items-center"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="inline-flex items-center gap-1 border-b border-dotted border-[var(--faint)] hover:border-[var(--accent)] hover:text-[var(--accent-ink)] transition-colors cursor-pointer text-left"
      >
        <span>{children}</span>
        <Search className="w-2.5 h-2.5 opacity-60 shrink-0" aria-hidden="true" />
      </button>

      <span
        role="note"
        aria-hidden={!open}
        className={`no-print absolute z-40 bottom-full mb-2 left-0 w-72 max-w-[82vw] rounded-[12px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_12px_32px_rgba(13,15,18,0.16)] p-3 text-left pointer-events-none whitespace-normal transition-all duration-150 ${
          open
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-1 group-hover/proof:opacity-100 group-hover/proof:translate-y-0'
        }`}
      >
        <span className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--accent-ink)] mb-1">
          <Search className="w-3 h-3 shrink-0 text-[var(--accent)]" />
          <span className="truncate">{sourceTitle}</span>
        </span>
        <span className="block text-[12px] text-[var(--ink)] leading-snug font-normal">
          {proofText}
        </span>
        {meta && (
          <span className="block text-[11.5px] text-[var(--muted)] mt-1 leading-snug font-normal">
            {meta}
          </span>
        )}
      </span>
    </span>
  );
};
