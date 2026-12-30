import React from 'react';
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from 'lucide-react';
import { Lang } from '../types/bielify';
import { DateSortOrder } from '../utils/dateGroups';
import { claseBotonSecundario } from './CabeceraPagina';

interface DateSortToggleProps {
  order: DateSortOrder;
  onChange: (next: DateSortOrder) => void;
  lang: Lang;
}

export const DateSortToggle: React.FC<DateSortToggleProps> = ({
  order,
  onChange,
  lang,
}) => {
  const isDesc = order === 'desc';
  return (
    <button
      type="button"
      onClick={() => onChange(isDesc ? 'asc' : 'desc')}
      aria-label={
        lang === 'en'
          ? `Sort by date: ${isDesc ? 'Newest first' : 'Oldest first'}`
          : `Ordenar por fecha: ${isDesc ? 'Más recientes primero' : 'Más antiguos primero'}`
      }
      className={claseBotonSecundario}
    >
      {isDesc ? (
        <ArrowDownWideNarrow className="w-3.5 h-3.5 text-[var(--muted)]" />
      ) : (
        <ArrowUpNarrowWide className="w-3.5 h-3.5 text-[var(--muted)]" />
      )}
      <span>
        {isDesc
          ? lang === 'en'
            ? 'Newest first'
            : 'Más recientes primero'
          : lang === 'en'
          ? 'Oldest first'
          : 'Más antiguos primero'}
      </span>
    </button>
  );
};
