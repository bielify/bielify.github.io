import React from 'react';
import { ArrowLeft, Database, Download, Menu, Plus, Search, X } from 'lucide-react';
import { COPY } from '../data/seedData';
import { Lang, NavSection } from '../types/bielify';

interface TopBarProps {
  active: NavSection;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onPrimaryAction: () => void;
  onOpenMobile: () => void;
  puedeVolver: boolean;
  onBack: () => void;
  onHome: () => void;
  lang: Lang;
}

export const TopBar: React.FC<TopBarProps> = ({
  active,
  searchQuery,
  onSearchChange,
  onPrimaryAction,
  onOpenMobile,
  puedeVolver,
  onBack,
  onHome,
  lang,
}) => {
  const t = COPY[lang];

  const renderCtaIcon = () => {
    if (active === 'analisis') return <Download className="w-4 h-4 shrink-0" strokeWidth={2.2} />;
    if (active === 'ajustes') return <Database className="w-4 h-4 shrink-0" strokeWidth={2.2} />;
    return <Plus className="w-4 h-4 shrink-0" strokeWidth={2.2} />;
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-[var(--surface)] border-b border-[var(--line)] no-print">
      <div className="h-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Contextual Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <button
            type="button"
            onClick={onOpenMobile}
            className="lg:hidden p-2 -ml-2 rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
            aria-label={lang === 'en' ? 'Open menu' : 'Abrir menú'}
          >
            <Menu className="w-5 h-5" />
          </button>
          {puedeVolver && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 h-9 pl-2 pr-2 sm:pr-3 -ml-1 rounded-lg border border-[var(--line)] text-[13px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors"
              aria-label={lang === 'en' ? 'Back' : 'Atrás'}
              title={lang === 'en' ? 'Back' : 'Atrás'}
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={2.2} />
              <span className="hidden sm:inline">{lang === 'en' ? 'Back' : 'Atrás'}</span>
            </button>
          )}
          <div className="flex items-center gap-2 text-[14px] whitespace-nowrap">
            <button
              type="button"
              onClick={onHome}
              className="hidden sm:inline text-[var(--muted)] hover:text-[var(--ink)] hover:underline underline-offset-2"
            >
              Bielify
            </button>
            <span className="hidden sm:inline text-[var(--faint)]" aria-hidden="true">
              /
            </span>
            <span className="font-semibold text-[var(--ink)]">{t.nav[active]}</span>
          </div>
        </div>

        {/* Zone 2: Global Workshop Search */}
        <div className="flex-1 max-w-md min-w-0">
          <div className="relative flex items-center">
            <Search
              className="w-4 h-4 text-[var(--faint)] absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full h-9 pl-9 pr-8 rounded-lg bg-[var(--surface-subtle)] border border-transparent focus:border-[var(--field-border)] focus:bg-[var(--surface)] text-[14px] text-[var(--ink)] placeholder:text-[var(--faint)] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2 p-1 rounded text-[var(--muted)] hover:text-[var(--ink)]"
                aria-label={lang === 'en' ? 'Clear search' : 'Limpiar búsqueda'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Zone 3: Single Primary Action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            {renderCtaIcon()}
            <span>{t.cta[active]}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
