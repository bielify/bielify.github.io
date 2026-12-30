import React, { useId, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Lang } from '../types/bielify';

interface TechnicianSelectProps {
  label: string;
  hint?: string;
  value: string;
  options: string[];
  lang: Lang;
  required?: boolean;
  dimmed?: boolean;
  onChange: (next: string) => void;
  onCommitNewTechnician?: (name: string) => void;
}

const CUSTOM_SENTINEL = '__custom_new_tech__';

export const TechnicianSelect: React.FC<TechnicianSelectProps> = ({
  label,
  hint,
  value,
  options,
  lang,
  required = false,
  dimmed = false,
  onChange,
  onCommitNewTechnician,
}) => {
  const [customMode, setCustomMode] = useState(false);
  const controlId = useId();

  const mergedOptions = React.useMemo(() => {
    const set = new Set<string>(options);
    if (value.trim()) set.add(value.trim());
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [options, value]);

  const commitCustom = () => {
    const clean = value.trim();
    if (clean) {
      onChange(clean);
      onCommitNewTechnician?.(clean);
    }
    setCustomMode(false);
  };

  const inputCls =
    'mt-1 w-full h-9 px-3 rounded-[var(--radius-control)] border border-[var(--field-border)] bg-[var(--surface)] text-[14px] text-[var(--ink)] placeholder:text-[var(--faint)] focus:border-[var(--accent)] transition-colors';

  return (
    <div className={dimmed ? 'opacity-65' : ''}>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={controlId}
          className="text-[12px] font-semibold text-[var(--ink-secondary)]"
        >
          {label}
          {required && <span className="text-[var(--accent)]"> *</span>}
        </label>
        {hint && (
          <span className="text-[12px] text-[var(--muted)] truncate">{hint}</span>
        )}
      </div>

      {customMode ? (
        <div className="relative mt-1 flex items-center gap-1.5">
          <input
            id={controlId}
            type="text"
            autoFocus
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitCustom();
              } else if (e.key === 'Escape') {
                setCustomMode(false);
              }
            }}
            placeholder={
              lang === 'en' ? 'Technician name…' : 'Nombre del técnico…'
            }
            className="w-full h-9 px-3 rounded-[var(--radius-control)] border border-[var(--accent)] bg-[var(--surface)] text-[14px] text-[var(--ink)] placeholder:text-[var(--faint)] transition-colors"
          />
          {value.trim() && (
            <button
              type="button"
              onClick={commitCustom}
              className="w-9 h-9 inline-flex items-center justify-center rounded-full bg-[var(--brand)] text-[var(--on-brand)] hover:bg-[var(--brand-hover)] shrink-0 cursor-pointer transition-colors"
              title={lang === 'en' ? 'Add technician' : 'Añadir trabajador'}
              aria-label={lang === 'en' ? 'Add technician' : 'Añadir trabajador'}
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setCustomMode(false)}
            className="w-9 h-9 inline-flex items-center justify-center rounded-full border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] shrink-0 cursor-pointer transition-colors"
            title={lang === 'en' ? 'Back to list' : 'Volver a la lista'}
            aria-label={lang === 'en' ? 'Back to list' : 'Volver a la lista'}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <select
          id={controlId}
          value={value}
          onChange={(e) => {
            if (e.target.value === CUSTOM_SENTINEL) {
              setCustomMode(true);
              onChange('');
            } else {
              onChange(e.target.value);
            }
          }}
          className={inputCls}
        >
          <option value="">
            {lang === 'en' ? '— Unassigned —' : '— Sin asignar —'}
          </option>
          {mergedOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
          <option value={CUSTOM_SENTINEL}>
            {lang === 'en' ? '+ Add new technician…' : '+ Añadir nuevo técnico…'}
          </option>
        </select>
      )}
    </div>
  );
};
