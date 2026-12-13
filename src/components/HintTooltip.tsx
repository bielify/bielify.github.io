import React, { createContext, useContext, useState } from 'react';
import { HelpCircle, Info } from 'lucide-react';

const HintsContext = createContext<boolean>(true);

export const HintsProvider: React.FC<{
  showHints: boolean;
  children: React.ReactNode;
}> = ({ showHints, children }) => (
  <HintsContext.Provider value={showHints}>{children}</HintsContext.Provider>
);

export const useShowHints = () => useContext(HintsContext);

/**
 * Subtle hover-revealed hint pill for card/section headers.
 * Add Tailwind `group` to the parent container so hovering anywhere over the
 * container gently reveals this plain-language explanation without layout shift.
 */
export const ContainerHoverHint: React.FC<{
  text: string;
  className?: string;
}> = ({ text, className = '' }) => {
  const showHints = useShowHints();
  if (!showHints) return null;

  return (
    <div
      className={`pointer-events-none flex items-center gap-1.5 text-[12px] text-[var(--accent-ink)] bg-[var(--accent-soft)] px-2.5 py-1 rounded-full opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-200 min-w-0 max-w-full ${className}`}
      role="note"
    >
      <Info className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />
      <span className="truncate">{text}</span>
    </div>
  );
};

/**
 * Overlap-free, in-flow footer hint strip placed at the bottom of major
 * containers (Inspections, Orders, Work area, Calendar, Analytics, Home).
 * Quiet at rest so cards stay calm; gently illuminates in accent tint when
 * hovering the container — zero overlay on adjacent text, tabs, or dropdowns.
 */
export const CardHoverTip: React.FC<{
  text: string;
  className?: string;
}> = ({ text, className = '' }) => {
  const showHints = useShowHints();
  if (!showHints) return null;

  return (
    <div
      role="note"
      className={`px-5 py-2.5 border-t border-[var(--line-soft)] bg-[var(--surface-subtle)]/40 group-hover:bg-[var(--accent-soft)]/70 flex items-start gap-2 text-[12px] leading-snug text-[var(--faint)] group-hover:text-[var(--accent-ink)] transition-colors duration-200 ${className}`}
    >
      <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--faint)] group-hover:text-[var(--accent)] transition-colors duration-200" />
      <span>{text}</span>
    </div>
  );
};

/**
 * Compact interactive `?` icon that displays a dark floating tooltip on hover or click.
 */
export const HintIcon: React.FC<{
  text: string;
  align?: 'left' | 'right' | 'center';
  className?: string;
}> = ({ text, align = 'left', className = '' }) => {
  const [open, setOpen] = useState(false);

  const alignCls =
    align === 'right'
      ? 'right-0'
      : align === 'center'
      ? 'left-1/2 -translate-x-1/2'
      : 'left-0';

  return (
    <span
      className={`relative inline-flex items-center ${className}`}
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
        aria-label={text}
        className="p-0.5 rounded-full text-[var(--faint)] hover:text-[var(--accent)] focus-visible:text-[var(--accent)] transition-colors cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      {open && (
        <span
          role="tooltip"
          className={`absolute z-40 bottom-full mb-2 ${alignCls} w-64 max-w-[75vw] rounded-[8px] bg-[#111315] text-white text-[12px] font-normal leading-snug px-3 py-2 shadow-lg pointer-events-none animate-fade-in whitespace-normal text-left`}
        >
          {text}
        </span>
      )}
    </span>
  );
};
