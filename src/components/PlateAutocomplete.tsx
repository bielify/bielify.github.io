import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';
import { Lang } from '../types/bielify';
import {
  formatPlateWhileTyping,
  normalizePlate,
  plateKey,
  validateSpanishPlate,
} from '../utils/companion';
import { KnownVehicle, searchKnownVehicles } from '../utils/vehicles';
import { Matricula } from './Matricula';

interface PlateAutocompleteProps {
  value: string;
  onChange: (next: string) => void;
  onSelectVehicle: (vehicle: KnownVehicle) => void;
  vehicles: KnownVehicle[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  inputClassName?: string;
  onBlur?: () => void;
  error?: string;
  showFormatWarning?: boolean;
  lang?: Lang;
}

export const PlateAutocomplete: React.FC<PlateAutocompleteProps> = ({
  value,
  onChange,
  onSelectVehicle,
  vehicles,
  placeholder = '1234 ABC',
  required = false,
  disabled = false,
  className = '',
  inputClassName = '',
  onBlur,
  error,
  showFormatWarning = true,
  lang = 'es',
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = useId();
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [pos, setPos] = useState<{
    top?: number;
    bottom?: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

  const suggestions = useMemo(
    () => searchKnownVehicles(vehicles, value, 7),
    [vehicles, value]
  );

  const updatePosition = useCallback(() => {
    const el = inputRef.current;
    if (!el || typeof window === 'undefined') return;
    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = 12;
    const maxDropdownH = 240;
    const width = Math.min(Math.max(rect.width, 280), Math.max(0, vw - margin * 2));
    const left = Math.max(margin, Math.min(rect.left, vw - width - margin));
    const spaceBelow = vh - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    if (spaceBelow < maxDropdownH && spaceAbove > spaceBelow) {
      setPos({
        bottom: vh - rect.top + 4,
        left,
        width,
        maxHeight: Math.min(maxDropdownH, Math.max(120, spaceAbove - 4)),
      });
    } else {
      setPos({
        top: rect.bottom + 4,
        left,
        width,
        maxHeight: Math.min(maxDropdownH, Math.max(120, spaceBelow - 4)),
      });
    }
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

  const handleSelect = (v: KnownVehicle) => {
    onChange(normalizePlate(v.matricula));
    onSelectVehicle(v);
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
      const target = suggestions[activeIdx];
      if (plateKey(target.matricula) !== plateKey(value)) {
        e.preventDefault();
        handleSelect(target);
      } else {
        setOpen(false);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  const showDropdown = !disabled && open && suggestions.length > 0 && pos !== null;
  const currentKey = plateKey(value);
  const validation = validateSpanishPlate(value);
  const showUnknownHint =
    showFormatWarning && !error && value.trim().length >= 3 && validation.kind === 'unknown';

  return (
    <div className={`relative ${className}`}>
      <input
        ref={inputRef}
        type="text"
        autoComplete="off"
        aria-required={required || undefined}
        aria-invalid={Boolean(error) || undefined}
        disabled={disabled}
        value={value}
        onFocus={() => {
          updatePosition();
          setOpen(true);
        }}
        onBlur={() => {
          setOpen(false);
          if (value.trim()) {
            const formatted = normalizePlate(value);
            if (formatted && formatted !== value) {
              onChange(formatted);
            }
          }
          onBlur?.();
        }}
        onChange={(e) => {
          const formatted = formatPlateWhileTyping(e.target.value);
          onChange(formatted);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        className={`${inputClassName}${error ? ' !border-[var(--st-late)]' : ''}`}
        role="combobox"
        aria-expanded={showDropdown}
        aria-autocomplete="list"
        aria-controls={showDropdown ? listboxId : undefined}
        aria-activedescendant={
          showDropdown && suggestions[activeIdx] ? `${listboxId}-opt-${activeIdx}` : undefined
        }
      />

      {error && (
        <p role="alert" className="mt-1 text-[12px] font-medium text-[var(--st-late)]">
          {error}
        </p>
      )}

      {showUnknownHint && (
        <p className="mt-1 flex items-start gap-1.5 text-[12px] font-normal text-[var(--muted)] leading-snug">
          <span className="status-led-dot bg-[var(--sig-warn)] shrink-0 mt-[4px]" aria-hidden="true" />
          <span>
            <strong className="font-medium text-[var(--ink)]">
              {lang === 'en'
                ? 'Is this license plate correct?'
                : '¿Es correcta esta matrícula?'}
            </strong>{' '}
            {lang === 'en'
              ? 'You can still save foreign, temporary, or special plates.'
              : 'Puedes guardar igualmente si es extranjera, temporal o especial.'}
          </span>
        </p>
      )}

      {showDropdown &&
        typeof document !== 'undefined' &&
        createPortal(
          <ul
            id={listboxId}
            role="listbox"
            aria-label={lang === 'en' ? 'Existing vehicles' : 'Coches existentes'}
            style={{
              position: 'fixed',
              top: pos.top,
              bottom: pos.bottom,
              left: pos.left,
              width: pos.width,
              maxHeight: pos.maxHeight,
              zIndex: 9999,
            }}
            className="rounded-[var(--radius-panel)] border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-popover)] py-1 overflow-y-auto"
          >
            <li
              role="presentation"
              className="px-3 py-1 text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)] border-b border-[var(--line-soft)]"
            >
              {lang === 'en' ? 'Existing cars in workshop' : 'Coches existentes en el taller'}
            </li>
            {suggestions.map((v, idx) => {
              const isSelected = currentKey.length > 0 && v.key === currentKey;
              const isActive = idx === activeIdx;
              const sub = [v.cliente, v.telefono].filter(Boolean).join(' · ');
              return (
                <li
                  key={v.key}
                  id={`${listboxId}-opt-${idx}`}
                  role="option"
                  aria-selected={isSelected}
                >
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelect(v);
                    }}
                    onMouseEnter={() => setActiveIdx(idx)}
                    className={`w-full px-3 py-2 text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[var(--surface-subtle)]'
                        : 'hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="shrink-0">
                        <Matricula valor={v.matricula} tamano="sm" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
                          {v.marca || (lang === 'en' ? 'Unspecified model' : 'Sin modelo')}
                        </div>
                        {sub && (
                          <div className="text-[12px] text-[var(--muted)] truncate">
                            {sub}
                          </div>
                        )}
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-[var(--ink)] shrink-0" />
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
