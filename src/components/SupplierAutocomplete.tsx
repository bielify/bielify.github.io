import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import { Lang, Proveedor } from '../types/bielify';

interface SupplierAutocompleteProps {
  value: string;
  onChange: (next: string) => void;
  proveedores: Proveedor[];
  placeholder?: string;
  required?: boolean;
  className?: string;
  inputClassName?: string;
  error?: string;
  lang?: Lang;
}

function foldText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export const SupplierAutocomplete: React.FC<SupplierAutocompleteProps> = ({
  value,
  onChange,
  proveedores,
  placeholder,
  required = false,
  className = '',
  inputClassName = '',
  error,
  lang = 'es',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);

  const uniqueNames = useMemo(() => {
    const seen = new Map<string, string>();
    for (const pr of proveedores) {
      const clean = (pr?.nombre || '').trim();
      if (!clean) continue;
      const key = foldText(clean);
      if (!seen.has(key)) seen.set(key, clean);
    }
    return Array.from(seen.values());
  }, [proveedores]);

  const suggestions = useMemo(() => {
    const q = foldText(value);
    if (!q) return uniqueNames.slice(0, 8);
    const prefix: string[] = [];
    const contains: string[] = [];
    for (const name of uniqueNames) {
      const folded = foldText(name);
      if (folded.startsWith(q)) prefix.push(name);
      else if (folded.includes(q)) contains.push(name);
    }
    return [...prefix, ...contains].slice(0, 8);
  }, [uniqueNames, value]);

  const updatePosition = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPos({
      top: rect.bottom + 4,
      left: rect.left,
      width: Math.max(rect.width, 200),
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const onScrollOrResize = () => updatePosition();
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [open, updatePosition, value]);

  useEffect(() => {
    setActiveIdx(0);
  }, [value, open]);

  const handleSelect = (name: string) => {
    onChange(name);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter' && suggestions[activeIdx]) {
      // Only intercept Enter when actively choosing a different suggestion
      if (foldText(suggestions[activeIdx]) !== foldText(value)) {
        e.preventDefault();
        handleSelect(suggestions[activeIdx]);
      } else {
        setOpen(false);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const showDropdown = open && suggestions.length > 0 && pos !== null;

  return (
    <div className={`relative ${className}`}>
      <input
        ref={inputRef}
        type="text"
        autoComplete="off"
        aria-required={required || undefined}
        aria-invalid={Boolean(error) || undefined}
        value={value}
        onFocus={() => {
          updatePosition();
          setOpen(true);
        }}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={`${inputClassName}${error ? ' !border-[var(--st-late)]' : ''}`}
        role="combobox"
        aria-expanded={showDropdown}
        aria-autocomplete="list"
      />
      {error && (
        <p role="alert" className="mt-1 text-[12px] font-medium text-[var(--st-late)]">
          {error}
        </p>
      )}

      {showDropdown &&
        typeof document !== 'undefined' &&
        createPortal(
          <ul
            role="listbox"
            aria-label={lang === 'en' ? 'Saved suppliers' : 'Proveedores guardados'}
            style={{
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              width: pos.width,
              zIndex: 9999,
            }}
            className="rounded-[12px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_12px_32px_rgba(13,15,18,0.14)] py-1 max-h-52 overflow-y-auto"
          >
            {suggestions.map((name, idx) => {
              const isSelected = foldText(name) === foldText(value);
              const isActive = idx === activeIdx;
              return (
                <li key={name} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(name);
                    }}
                    onMouseEnter={() => setActiveIdx(idx)}
                    className={`w-full px-3 py-2 text-left text-[13px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--surface-hover)] text-[var(--ink)] font-medium'
                        : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    <span className="truncate">{name}</span>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>,
          document.body
        )}
    </div>
  );
};
