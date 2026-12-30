import React, { useEffect, useRef } from 'react';
import { Check, Minus } from 'lucide-react';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
  label?: React.ReactNode;
  ariaLabel?: string;
  disabled?: boolean;
  indeterminate?: boolean;
  className?: string;
  stopPropagation?: boolean;
}

/**
 * Shared monochrome checkbox primitive.
 *
 * Uses a real visually-hidden `<input type="checkbox">` inside `<label>` so
 * keyboard navigation (Tab / Space), screen readers, and label clicks work natively.
 */
export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onChange,
  id,
  label,
  ariaLabel,
  disabled = false,
  indeterminate = false,
  className = '',
  stopPropagation = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = Boolean(indeterminate);
    }
  }, [indeterminate]);

  const isFilled = checked || indeterminate;

  return (
    <label
      htmlFor={id}
      onClick={stopPropagation ? (e) => e.stopPropagation() : undefined}
      className={`group/chk relative inline-flex items-center ${
        label != null ? 'gap-2.5' : ''
      } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'} ${className}`}
    >
      <input
        ref={inputRef}
        id={id}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only peer"
      />
      <span
        aria-hidden="true"
        className={`w-4 h-4 rounded-[4px] shrink-0 inline-flex items-center justify-center transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--accent)] ${
          isFilled
            ? 'bg-[var(--brand)] border-[1.5px] border-[var(--brand)] text-[var(--on-brand)]'
            : `bg-[var(--surface)] border-[1.5px] border-[var(--field-border)] ${
                disabled ? '' : 'group-hover/chk:border-[var(--ink)]'
              }`
        }`}
      >
        {indeterminate ? (
          <Minus className="w-3 h-3" strokeWidth={2.75} />
        ) : checked ? (
          <Check className="w-3 h-3" strokeWidth={2.75} />
        ) : null}
      </span>
      {label != null && <span className="select-none">{label}</span>}
    </label>
  );
};
