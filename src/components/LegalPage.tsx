import React, { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  getLegalHref,
  LEGAL_PAGES,
  LEGAL_SLUGS,
  LegalSlug,
  TERMS_VERSION,
} from '../data/legal';
import { Lang } from '../types/bielify';

interface LegalPageProps {
  slug: LegalSlug;
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  onNavigateLegal: (slug: LegalSlug) => void;
  onBack: () => void;
}

export const LegalPage: React.FC<LegalPageProps> = ({
  slug,
  lang,
  onChangeLang,
  onNavigateLegal,
  onBack,
}) => {
  const page = LEGAL_PAGES[slug];
  const title = lang === 'en' ? page.titleEn : page.titleEs;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [slug]);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
      {/* Header matching Bielify landing navigation */}
      <header className="sticky top-0 z-40 bg-[var(--surface)]/95 backdrop-blur-md border-b border-[var(--line)]">
        <div className="max-w-[960px] mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 h-8 pl-2 pr-3 rounded-full text-[13px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={2.2} />
              <span>{lang === 'en' ? 'Back' : 'Volver'}</span>
            </button>
            <span className="h-4 w-px bg-[var(--line)] shrink-0" aria-hidden="true" />
            <span className="font-logo text-[24px] text-[var(--ink)] leading-none shrink-0">
              BIELIFY
            </span>
          </div>

          <div
            className="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)] text-[12px] font-medium text-[var(--muted)]"
            role="group"
            aria-label={lang === 'en' ? 'Language' : 'Idioma'}
          >
            <button
              type="button"
              onClick={() => onChangeLang('es')}
              aria-pressed={lang === 'es'}
              className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                lang === 'es'
                  ? 'bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] font-semibold'
                  : 'border border-transparent hover:text-[var(--ink)]'
              }`}
            >
              ES
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              aria-pressed={lang === 'en'}
              className={`px-2.5 py-1 rounded-full transition-colors cursor-pointer ${
                lang === 'en'
                  ? 'bg-[var(--surface)] border border-[var(--line)] text-[var(--ink)] font-semibold'
                  : 'border border-transparent hover:text-[var(--ink)]'
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      {/* Main legal document container */}
      <main className="flex-1 w-full max-w-[960px] mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2.5 text-[12px] text-[var(--muted)]">
            <span className="font-data">/{page.slug}</span>
            <span aria-hidden="true">·</span>
            <span className="font-data">
              {lang === 'en' ? `Version ${TERMS_VERSION}` : `Versión ${TERMS_VERSION}`}
            </span>
          </div>
          <h1 className="font-heading text-[28px] sm:text-[36px] font-bold tracking-[-0.02em] text-[var(--ink)] leading-tight">
            {title}
          </h1>
        </div>

        {/* Calm document status notice */}
        <div className="rounded-[var(--radius-panel)] border border-[var(--line)] bg-[var(--surface-subtle)] px-4 py-3.5 flex items-start gap-2.5 text-[13.5px] text-[var(--ink-secondary)] leading-relaxed">
          <span
            className="status-led-dot bg-[var(--sig-warn)] mt-[6px]"
            aria-hidden="true"
          />
          <div>
            <span className="font-semibold text-[var(--ink)]">
              {lang === 'en'
                ? 'Draft pending legal review'
                : 'Borrador pendiente de revisión legal'}
            </span>{' '}
            <span>
              {lang === 'en'
                ? '— This page is pending the final lawyer-reviewed legal text.'
                : '— Esta página está pendiente del texto legal definitivo revisado por asesoría jurídica.'}
            </span>
          </div>
        </div>

        {/* Document sections */}
        <article className="tarjeta tarjeta-sin-inset divide-y divide-[var(--line-soft)] overflow-hidden">
          {page.sections.map((section) => (
            <section key={section.headingEs} className="p-5 sm:p-6 space-y-2">
              <h2 className="text-[16px] font-semibold text-[var(--ink)]">
                {lang === 'en' ? section.headingEn : section.headingEs}
              </h2>
              <p className="text-[14px] text-[var(--muted)] leading-relaxed">
                {(lang === 'en' ? section.markerEn : section.markerEs).replace(
                  /^\[PENDIENTE\]\s*/,
                  ''
                )}
              </p>
            </section>
          ))}
        </article>
      </main>

      {/* Footer cross-links between all 4 legal pages */}
      <footer className="border-t border-[var(--line)] bg-[var(--surface)]">
        <div className="max-w-[960px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[13px] text-[var(--muted)]">
          <span>© {new Date().getFullYear()} Bielify</span>
          <nav
            className="flex flex-wrap items-center gap-x-5 gap-y-2"
            aria-label={lang === 'en' ? 'Legal pages' : 'Páginas legales'}
          >
            {LEGAL_SLUGS.map((itemSlug) => {
              const item = LEGAL_PAGES[itemSlug];
              const isCurrent = itemSlug === slug;
              return (
                <a
                  key={itemSlug}
                  href={getLegalHref(itemSlug)}
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                    e.preventDefault();
                    onNavigateLegal(itemSlug);
                  }}
                  aria-current={isCurrent ? 'page' : undefined}
                  className={`transition-colors ${
                    isCurrent
                      ? 'font-semibold text-[var(--ink)]'
                      : 'hover:text-[var(--ink)]'
                  }`}
                >
                  {lang === 'en' ? item.shortLabelEn : item.shortLabelEs}
                </a>
              );
            })}
          </nav>
        </div>
      </footer>
    </div>
  );
};
