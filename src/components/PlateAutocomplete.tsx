import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);

  const suggestions = useMemo(
    () => searchKnownVehicles(vehicles, value, 7),
    [vehicles, value]
  );

  const updatePosition = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPos({
      top: rect.bottom + 4,
      left: rect.left,
      width: Math.max(rect.width, 280),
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
      />

      {error && (
        <p role="alert" className="mt-1 text-[12px] font-medium text-[var(--st-late)]">
          {error}
        </p>
      )}

      {showUnknownHint && (
        <p className="mt-1 flex items-start gap-1.5 text-[11.5px] font-normal text-[var(--muted)] leading-snug">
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
            role="listbox"
            aria-label={lang === 'en' ? 'Existing vehicles' : 'Coches existentes'}
            style={{
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              width: pos.width,
              zIndex: 9999,
            }}
            className="rounded-[12px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_12px_32px_rgba(13,15,18,0.14)] py-1 max-h-60 overflow-y-auto"
          >
            <li className="px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)] border-b border-[var(--line-soft)]">
              {lang === 'en' ? 'Existing cars in workshop' : 'Coches existentes en el taller'}
            </li>
            {suggestions.map((v, idx) => {
              const isSelected = currentKey.length > 0 && v.key === currentKey;
              const isActive = idx === activeIdx;
              const sub = [v.cliente, v.telefono].filter(Boolean).join(' · ');
              return (
                <li key={v.key} role="option" aria-selected={isSelected}>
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
                          <div className="text-[11.5px] text-[var(--muted)] truncate">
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
