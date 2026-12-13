import React from 'react';
import { HelpCircle, Menu, Search, X } from 'lucide-react';
import { COPY } from '../data/seedData';
import { Lang, NavSection } from '../types/bielify';

interface TopBarProps {
  active: NavSection;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenMobile: () => void;
  onHome: () => void;
  onOpenTour?: () => void;
  lang: Lang;
}

export const TopBar: React.FC<TopBarProps> = ({
  active,
  searchQuery,
  onSearchChange,
  onOpenMobile,
  onHome,
  onOpenTour,
  lang,
}) => {
  const t = COPY[lang];

  return (
    <header className="sticky top-0 z-30 h-16 bg-[var(--surface)] border-b border-[var(--line)] no-print">
      <div className="h-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-4 sm:gap-6">
        {/* Zone 1: Contextual Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0 shrink-0 lg:w-[220px]">
          <button
            type="button"
            onClick={onOpenMobile}
            className="lg:hidden p-2 -ml-2 rounded-full text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
            aria-label={lang === 'en' ? 'Open menu' : 'Abrir menú'}
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 text-[14px] whitespace-nowrap">
            <button
              type="button"
              onClick={onHome}
              title={lang === 'en' ? 'Go to Home' : 'Ir a Inicio'}
              className="hidden sm:inline font-heading font-semibold tracking-[-0.015em] text-[var(--muted)] hover:text-[var(--ink)] hover:underline underline-offset-4 transition-colors cursor-pointer"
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
              className="w-4 h-4 text-[var(--faint)] absolute left-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full h-9 pl-10 pr-8 rounded-full bg-[var(--surface-subtle)] border border-transparent focus:border-[var(--field-border)] focus:bg-[var(--surface)] text-[14px] text-[var(--ink)] placeholder:text-[var(--faint)] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute right-2 p-1 rounded-full text-[var(--muted)] hover:text-[var(--ink)]"
                aria-label={lang === 'en' ? 'Clear search' : 'Limpiar búsqueda'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Zone 3: Replayable Interactive Guide button */}
        {onOpenTour && (
          <button
            type="button"
            onClick={onOpenTour}
            className="ml-auto inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[13px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={lang === 'en' ? 'Start interactive guide' : 'Ver guía interactiva'}
          >
            <HelpCircle className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="hidden sm:inline">{lang === 'en' ? 'Guide' : 'Guía'}</span>
          </button>
        )}
      </div>
    </header>
  );
};
