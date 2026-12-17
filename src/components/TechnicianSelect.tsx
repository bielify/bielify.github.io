import React, { useState } from 'react';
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
    'mt-1 w-full px-3 py-2 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[13.5px] text-[var(--ink)] placeholder:text-[var(--faint)] focus:outline-none focus:border-[var(--accent)] transition-colors';

  return (
    <div className={dimmed ? 'opacity-65' : ''}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[12.5px] font-semibold text-[var(--ink-secondary)]">
          {label}
          {required && <span className="text-[var(--accent)]"> *</span>}
        </span>
        {hint && (
          <span className="text-[11px] text-[var(--muted)] truncate">{hint}</span>
        )}
      </div>

      {customMode ? (
        <div className="relative mt-1 flex items-center gap-1.5">
          <input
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
            className="w-full px-3 py-2 rounded-lg border border-[var(--accent)] bg-[var(--surface)] text-[13.5px] text-[var(--ink)] placeholder:text-[var(--faint)] focus:outline-none"
          />
          {value.trim() && (
            <button
              type="button"
              onClick={commitCustom}
              className="p-2 rounded-lg bg-[var(--brand)] text-[var(--on-brand)] hover:bg-[var(--brand-hover)] shrink-0 cursor-pointer"
              title={lang === 'en' ? 'Add technician' : 'Añadir trabajador'}
            >
              <Check className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setCustomMode(false)}
            className="p-2 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] shrink-0 cursor-pointer"
            title={lang === 'en' ? 'Back to list' : 'Volver a la lista'}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <select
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
