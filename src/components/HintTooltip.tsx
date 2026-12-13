import React, { useState } from 'react';
import { HelpCircle, Info } from 'lucide-react';

/**
 * Subtle hover-revealed hint pill for card/section headers.
 * Add Tailwind `group` to the parent container so hovering anywhere over the
 * container gently reveals this plain-language explanation without layout shift.
 */
export const ContainerHoverHint: React.FC<{
  text: string;
  className?: string;
}> = ({ text, className = '' }) => {
  return (
    <div
      className={`pointer-events-none flex items-center gap-1.5 text-[12px] text-[var(--accent-ink)] bg-[var(--accent-soft)] px-2.5 py-1 rounded-full opacity-0 translate-y-0.5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-200 max-w-full ${className}`}
      role="note"
    >
      <Info className="w-3.5 h-3.5 shrink-0 text-[var(--accent)]" />
      <span className="truncate">{text}</span>
    </div>
  );
};

/**
 * Zero-layout-shift hover hint tooltip for large containers (Inspections, Orders,
 * Work area, Calendar, Analytics). Invisible at rest so cards stay sharp and
 * uncluttered; smoothly floats cleanly above the card top edge on hover without
 * covering any card content or truncating text.
 */
export const CardHoverTip: React.FC<{
  text: string;
  className?: string;
}> = ({ text }) => {
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute bottom-full mb-2 left-1/2 -translate-x-1/2 z-30 max-w-[min(calc(100%-8px),640px)] w-max rounded-[10px] bg-[#111315]/95 text-white text-[12px] font-medium leading-snug px-3.5 py-2 shadow-[0_8px_24px_rgba(13,15,18,0.22)] flex items-center gap-2 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200 backdrop-blur-xs whitespace-normal text-left"
    >
      <Info className="w-3.5 h-3.5 shrink-0 text-[#93c5fd]" />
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
          className={`absolute z-40 bottom-full mb-2 ${alignCls} w-64 max-w-[75vw] rounded-[10px] bg-[#111315] text-white text-[12px] font-normal leading-snug px-3 py-2 shadow-lg pointer-events-none animate-fade-in whitespace-normal text-left`}
        >
          {text}
        </span>
      )}
    </span>
  );
};
