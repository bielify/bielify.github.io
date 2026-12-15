import React, { useState } from 'react';
import { CabeceraPagina } from './CabeceraPagina';
import { LogOut, RotateCcw } from 'lucide-react';
import { COPY } from '../data/seedData';
import { BackupSnapshot, DensityMode, Lang, ThemeId } from '../types/bielify';
import { useOptionalTipKit } from '../tipkit';

interface AjustesViewProps {
  theme: ThemeId;
  onChangeTheme: (t: ThemeId) => void;
  density: DensityMode;
  onChangeDensity: (d: DensityMode) => void;
  lang: Lang;
  onChangeLang: (l: Lang) => void;
  operatorName: string;
  onChangeOperator: (name: string) => void;
  backups: BackupSnapshot[];
  onCreateBackup: () => void;
  onRestoreBackup: (id: string) => void;
  onResetDemo?: () => void;
  cloudSynced?: boolean;
  sesionIniciada?: boolean;
  signedInEmail?: string;
  onSyncNow?: () => void;
  onSignOut?: () => void;
  showHints?: boolean;
  onChangeShowHints?: (show: boolean) => void;
  onResetTips?: () => void;
}

export const AjustesView: React.FC<AjustesViewProps> = ({
  lang,
  onChangeLang,
  operatorName,
  onChangeOperator,
  sesionIniciada = false,
  signedInEmail,
  onSignOut,
  showHints = true,
  onChangeShowHints,
  onResetTips,
}) => {
  const t = COPY[lang];
  const tipkit = useOptionalTipKit();
  const [nameInput, setNameInput] = useState(operatorName);

  const saveName = (e: React.FormEvent) => {
    e.preventDefault();
    onChangeOperator(nameInput.trim());
  };

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      <CabeceraPagina
        titulo={t.nav.ajustes}
        descripcion={
          lang === 'en'
            ? 'Operator name, application language, and interface hints.'
            : 'Nombre del operario, idioma de la aplicación y consejos de ayuda.'
        }
      />

      {/* Client Preferences */}
      <section className="tarjeta divide-y divide-[var(--line-soft)]">
        <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[14px] font-medium text-[var(--ink)]">
              {lang === 'en' ? 'Operator on this device' : 'Quién usa este dispositivo'}
            </div>
            <div className="text-[12px] text-[var(--muted)]">
              {lang === 'en'
                ? 'Saved alongside every new inspection, order, and work order.'
                : 'Se guarda automáticamente en cada inspección, pedido y hoja que anotes.'}
            </div>
          </div>
          <form onSubmit={saveName} className="flex items-center gap-2">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder={lang === 'en' ? 'Your name' : 'Tu nombre'}
              className="h-9 px-3 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] w-40"
            />
            <button
              type="submit"
              className="h-9 px-3.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] cursor-pointer"
            >
              {lang === 'en' ? 'Save' : 'Guardar'}
            </button>
          </form>
        </div>

        <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[14px] font-medium text-[var(--ink)]">
              {lang === 'en' ? 'Language' : 'Idioma de la aplicación'}
            </div>
            <div className="text-[12px] text-[var(--muted)]">
              {lang === 'en'
                ? 'Changes the language on every screen.'
                : 'Cambia el idioma en todas las pantallas.'}
            </div>
          </div>
          <div className="inline-flex p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]">
            <button
              type="button"
              onClick={() => onChangeLang('es')}
              className={`px-3 py-1.5 rounded-full text-[13px] transition-colors cursor-pointer ${
                lang === 'es'
                  ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Español
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-3 py-1.5 rounded-full text-[13px] transition-colors cursor-pointer ${
                lang === 'en'
                  ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {onChangeShowHints && (
          <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-medium text-[var(--ink)]">
                {lang === 'en' ? 'Contextual tips' : 'Consejos contextuales'}
              </div>
              <div className="text-[12px] text-[var(--muted)]">
                {lang === 'en'
                  ? 'Show inline tips that disappear automatically once you use each feature.'
                  : 'Muestra consejos integrados que desaparecen automáticamente al usar cada función.'}
              </div>
              {tipkit && tipkit.stats.learnedOrDismissed > 0 && (
                <div className="text-[12px] text-[var(--faint)] mt-1">
                  {lang === 'en'
                    ? `${tipkit.stats.learnedOrDismissed} of ${tipkit.stats.total} tips completed or dismissed`
                    : `${tipkit.stats.learnedOrDismissed} de ${tipkit.stats.total} consejos vistos o descartados`}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {tipkit && tipkit.stats.learnedOrDismissed > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    tipkit.resetDatastore();
                    onResetTips?.();
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-[var(--line)] hover:bg-[var(--surface-hover)] text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Reset tips' : 'Restablecer'}</span>
                </button>
              )}
              <div className="inline-flex p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => onChangeShowHints(true)}
                  className={`px-3 py-1.5 rounded-full text-[13px] transition-colors cursor-pointer ${
                    showHints
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {lang === 'en' ? 'On' : 'Activados'}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeShowHints(false)}
                  className={`px-3 py-1.5 rounded-full text-[13px] transition-colors cursor-pointer ${
                    !showHints
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {lang === 'en' ? 'Off' : 'Desactivados'}
                </button>
              </div>
            </div>
          </div>
        )}

        {sesionIniciada && onSignOut && (
          <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[14px] font-medium text-[var(--ink)]">
                {lang === 'en' ? 'Workshop account' : 'Cuenta del taller'}
              </div>
              <div className="text-[12px] text-[var(--muted)] mt-0.5">
                {signedInEmail ||
                  (lang === 'en' ? 'Signed in to your workshop.' : 'Sesión activa en tu taller.')}
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--line)] hover:bg-[var(--st-late-bg)] hover:text-[var(--st-late)] text-[12px] font-medium text-[var(--muted)] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Sign out' : 'Cerrar sesión'}</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
