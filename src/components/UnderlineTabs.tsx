import React from 'react';

export interface UnderlineTabItem<T extends string = string> {
  id: T;
  label: string;
  count?: number;
  countTone?: 'default' | 'late' | 'warn';
  dotClassName?: string;
}

interface UnderlineTabsProps<T extends string = string> {
  items: UnderlineTabItem<T>[];
  activeId: T;
  onChange: (id: T) => void;
  ariaLabel?: string;
  /** Compact size for inline card headers (e.g. Home, Calendar, Analytics). */
  size?: 'md' | 'sm';
  /** Keep font-semibold on both active and inactive tabs to prevent any 1px width shift. */
  stableWidth?: boolean;
  /** Render full-width bottom rule (great for drawer/page headers). */
  fullWidth?: boolean;
  /** Hide the bottom hairline when nested inside a container that already provides one. */
  hideTrackLine?: boolean;
  className?: string;
}

export function UnderlineTabs<T extends string = string>({
  items,
  activeId,
  onChange,
  ariaLabel,
  size = 'md',
  stableWidth = false,
  fullWidth = false,
  hideTrackLine = false,
  className = '',
}: UnderlineTabsProps<T>) {
  const isSmall = size === 'sm';
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`${fullWidth ? 'flex w-full' : 'inline-flex'} items-center ${
        isSmall ? 'gap-3.5 sm:gap-4' : 'gap-4 sm:gap-5'
      } ${
        hideTrackLine ? '' : 'shadow-[inset_0_-1px_0_var(--line)]'
      } overflow-x-auto overflow-y-hidden no-scrollbar max-w-full min-w-0 ${className}`}
    >
      {items.map((item) => {
        const active = item.id === activeId;
        const countToneClass =
          item.countTone === 'late' && (item.count ?? 0) > 0
            ? 'bg-[var(--st-late-bg)] text-[var(--st-late)] font-semibold'
            : item.countTone === 'warn' && (item.count ?? 0) > 0
            ? 'bg-[var(--st-warn-bg)] text-[var(--st-warn)] font-semibold'
            : active
            ? 'bg-[var(--line)] text-[var(--ink)] font-semibold'
            : 'bg-[var(--line-soft)] text-[var(--muted)] font-medium';

        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            data-compact-control={isSmall ? '' : undefined}
            onClick={() => onChange(item.id)}
            className={`relative ${
              isSmall ? 'pb-1.5 pt-1 text-[13px] gap-1.5' : 'pb-2.5 pt-1 text-[14px] gap-1.5'
            } inline-flex items-center whitespace-nowrap shrink-0 cursor-pointer transition-colors border-b-2 ${
              active
                ? 'border-[var(--ink)] text-[var(--ink)] font-semibold'
                : `border-transparent text-[var(--muted)] hover:text-[var(--ink)] ${
                    stableWidth ? 'font-semibold' : 'font-medium'
                  }`
            }`}
          >
            {item.dotClassName && (
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${item.dotClassName}`}
                aria-hidden="true"
              />
            )}
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={`inline-flex items-center justify-center min-w-[20px] h-[20px] px-1.5 rounded-full font-data text-[12px] leading-none tabular ${countToneClass}`}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
