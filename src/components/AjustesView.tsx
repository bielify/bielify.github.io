import React, { useState } from 'react';
import { CabeceraPagina } from './CabeceraPagina';
import { LogOut, Plus, RotateCcw, Users, X } from 'lucide-react';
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
  technicians?: string[];
  onAddTechnician?: (name: string) => void;
  onRemoveTechnician?: (name: string) => void;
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
  showUrgentAlerts?: boolean;
  onChangeShowUrgentAlerts?: (show: boolean) => void;
  onClearSnoozes?: () => void;
}

export const AjustesView: React.FC<AjustesViewProps> = ({
  lang,
  onChangeLang,
  operatorName,
  onChangeOperator,
  technicians = [],
  onAddTechnician,
  onRemoveTechnician,
  sesionIniciada = false,
  signedInEmail,
  onSignOut,
  showHints = true,
  onChangeShowHints,
  onResetTips,
  showUrgentAlerts = true,
  onChangeShowUrgentAlerts,
  onClearSnoozes,
}) => {
  const t = COPY[lang];
  const tipkit = useOptionalTipKit();
  const [nameInput, setNameInput] = useState(operatorName);
  const [newTechInput, setNewTechInput] = useState('');

  const saveName = (e: React.FormEvent) => {
    e.preventDefault();
    onChangeOperator(nameInput.trim());
  };

  const handleAddTech = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTechInput.trim();
    if (!clean || !onAddTechnician) return;
    onAddTechnician(clean);
    setNewTechInput('');
  };

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      <CabeceraPagina
        titulo={t.nav.ajustes}
        descripcion={
          lang === 'en'
            ? 'Operator name, workshop team, application language, and interface hints.'
            : 'Nombre del operario, equipo del taller, idioma y consejos de ayuda.'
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
                {lang === 'en' ? 'Help & learning tips' : 'Consejos de ayuda'}
              </div>
              <div className="text-[12px] text-[var(--muted)]">
                {lang === 'en'
                  ? 'Inline onboarding tips that auto-retire once used, plus hover details on cards and appraisals. Turn off anytime once you know the app.'
                  : 'Consejos integrados que desaparecen al usarlos y detalles al pasar el cursor sobre tarjetas y peritaciones. Desactívalos cuando ya domines la app.'}
              </div>
              {tipkit && tipkit.stats.learnedOrDismissed > 0 && (
                <div className="text-[12px] text-[var(--faint)] mt-1">
                  {lang === 'en'
                    ? `${tipkit.stats.learnedOrDismissed} of ${tipkit.stats.total} tips completed`
                    : `${tipkit.stats.learnedOrDismissed} de ${tipkit.stats.total} consejos vistos`}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {tipkit && tipkit.stats.learnedOrDismissed > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    tipkit.resetTips();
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

        {onChangeShowUrgentAlerts && (
          <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-medium text-[var(--ink)]">
                {lang === 'en' ? 'Urgent operational alerts' : 'Avisos urgentes del taller'}
              </div>
              <div className="text-[12px] text-[var(--muted)]">
                {lang === 'en'
                  ? 'Single highlighted alert when a part is overdue (> 5 days) or a supplier quote is missing.'
                  : 'Aviso destacado (máx. 1 por vista) cuando una pieza lleva retraso (> 5 días) o falta un precio de recambista.'}
              </div>
              {tipkit && tipkit.stats.activeSnoozes > 0 && (
                <div className="text-[12px] text-[var(--faint)] mt-1">
                  {lang === 'en'
                    ? `${tipkit.stats.activeSnoozes} alert${tipkit.stats.activeSnoozes === 1 ? '' : 's'} snoozed for 48h`
                    : `${tipkit.stats.activeSnoozes} aviso${tipkit.stats.activeSnoozes === 1 ? '' : 's'} pospuesto${tipkit.stats.activeSnoozes === 1 ? '' : 's'} 48 h`}
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {tipkit && tipkit.stats.activeSnoozes > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    tipkit.clearSnoozes();
                    onClearSnoozes?.();
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-[var(--line)] hover:bg-[var(--surface-hover)] text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Show again' : 'Reactivar'}</span>
                </button>
              )}
              <div className="inline-flex p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => onChangeShowUrgentAlerts(true)}
                  className={`px-3 py-1.5 rounded-full text-[13px] transition-colors cursor-pointer ${
                    showUrgentAlerts
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {lang === 'en' ? 'On' : 'Activados'}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeShowUrgentAlerts(false)}
                  className={`px-3 py-1.5 rounded-full text-[13px] transition-colors cursor-pointer ${
                    !showUrgentAlerts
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

      {/* Workshop team (add & remove technicians) */}
      {(onAddTechnician || onRemoveTechnician) && (
        <section className="tarjeta px-5 py-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--ink)]">
                <Users className="w-4 h-4 text-[var(--muted)]" />
                <span>
                  {lang === 'en'
                    ? 'Workshop team (technicians)'
                    : 'Equipo del taller (técnicos)'}
                </span>
              </div>
              <div className="text-[12px] text-[var(--muted)] mt-0.5">
                {lang === 'en'
                  ? 'Add or remove workers available in work order role selectors. Removing a worker keeps their past work in Analytics.'
                  : 'Añade o elimina los trabajadores que aparecen en los selectores de Hoja de trabajo. Eliminar un trabajador mantiene su historial en Análisis.'}
              </div>
            </div>
            {onAddTechnician && (
              <form onSubmit={handleAddTech} className="flex items-center gap-2">
                <input
                  type="text"
                  value={newTechInput}
                  onChange={(e) => setNewTechInput(e.target.value)}
                  placeholder={lang === 'en' ? 'e.g. David, Sergio…' : 'Ej. David, Sergio…'}
                  className="h-9 px-3 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] w-44"
                />
                <button
                  type="submit"
                  disabled={!newTechInput.trim()}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] disabled:opacity-45 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Add' : 'Añadir'}</span>
                </button>
              </form>
            )}
          </div>

          {technicians.length === 0 ? (
            <div className="text-[12.5px] text-[var(--muted)] py-2">
              {lang === 'en'
                ? 'No technicians in the team list yet. Add your first worker above.'
                : 'No hay trabajadores en la lista todavía. Añade el primero arriba.'}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {technicians.map((name) => (
                <span
                  key={name}
                  className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-subtle)] text-[13px] font-medium text-[var(--ink)]"
                >
                  <span>{name}</span>
                  {onRemoveTechnician && (
                    <button
                      type="button"
                      onClick={() => onRemoveTechnician(name)}
                      className="p-0.5 rounded-full text-[var(--muted)] hover:text-[var(--st-late)] hover:bg-[var(--st-late-bg)] transition-colors cursor-pointer"
                      aria-label={
                        lang === 'en'
                          ? `Remove ${name}`
                          : `Eliminar a ${name}`
                      }
                      title={
                        lang === 'en'
                          ? `Remove ${name} from team`
                          : `Eliminar a ${name} del equipo`
                      }
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
