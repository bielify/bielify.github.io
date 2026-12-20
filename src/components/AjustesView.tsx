import React, { useState } from 'react';
import { CabeceraPagina } from './CabeceraPagina';
import { LogOut, Plus, RotateCcw, Sliders, Users, X } from 'lucide-react';
import { COPY } from '../data/seedData';
import {
  AccionCarroceria,
  BackupSnapshot,
  ConfigTaller,
  DensityMode,
  Lang,
  ThemeId,
  TipoTaller,
} from '../types/bielify';
import { useOptionalTipKit } from '../tipkit';
import {
  ALL_WORK_TYPES,
  buildShopPreset,
  createCustomRole,
  loadWorkshopConfig,
} from '../utils/workshopConfig';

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
  workshopConfig?: ConfigTaller;
  onChangeWorkshopConfig?: (next: ConfigTaller) => void;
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
  workshopConfig,
  onChangeWorkshopConfig,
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
  const [newRoleInput, setNewRoleInput] = useState('');
  const [localWorkshopConfig, setLocalWorkshopConfig] = useState<ConfigTaller>(() =>
    loadWorkshopConfig()
  );
  const activeWorkshopConfig = workshopConfig ?? localWorkshopConfig;

  const commitWorkshopConfig = (next: ConfigTaller) => {
    setLocalWorkshopConfig(next);
    onChangeWorkshopConfig?.(next);
  };

  const handleSelectShopType = (tipo: TipoTaller) => {
    commitWorkshopConfig(buildShopPreset(tipo));
  };

  const handleAddRole = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newRoleInput.trim();
    if (!clean) return;
    const created = createCustomRole(clean);
    if (activeWorkshopConfig.roles.some((r) => r.id === created.id)) {
      setNewRoleInput('');
      return;
    }
    commitWorkshopConfig({
      ...activeWorkshopConfig,
      roles: [...activeWorkshopConfig.roles, created],
    });
    setNewRoleInput('');
  };

  const handleRemoveRole = (roleId: string) => {
    if (activeWorkshopConfig.roles.length <= 1) return;
    commitWorkshopConfig({
      ...activeWorkshopConfig,
      roles: activeWorkshopConfig.roles.filter((r) => r.id !== roleId),
    });
  };

  const handleToggleWorkType = (action: AccionCarroceria) => {
    const exists = activeWorkshopConfig.tiposTrabajo.includes(action);
    if (exists && activeWorkshopConfig.tiposTrabajo.length <= 1) return;
    const next = exists
      ? activeWorkshopConfig.tiposTrabajo.filter((a) => a !== action)
      : [...activeWorkshopConfig.tiposTrabajo, action];
    commitWorkshopConfig({
      ...activeWorkshopConfig,
      tiposTrabajo: next,
    });
  };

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
    <div className="space-y-6 animate-fade-in">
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

      {/* Configurable Shop Type, Roles & Work Types */}
      <section className="tarjeta px-5 py-4 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--ink)]">
              <Sliders className="w-4 h-4 text-[var(--muted)]" />
              <span>
                {lang === 'en'
                  ? 'Shop type, roles & work types'
                  : 'Tipo de taller, roles y tipos de trabajo'}
              </span>
            </div>
            <div className="text-[12px] text-[var(--muted)] mt-0.5">
              {lang === 'en'
                ? 'Choose your shop preset or customize roles and work types. Work orders and technician productivity analytics adapt automatically.'
                : 'Elige el tipo de taller o personaliza los roles y trabajos. Las hojas de trabajo y el análisis de productividad por técnico se adaptan automáticamente.'}
            </div>
          </div>

          <div
            className="inline-flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]"
            role="radiogroup"
            aria-label={lang === 'en' ? 'Shop type' : 'Tipo de taller'}
          >
            {(
              [
                {
                  id: 'carroceria' as TipoTaller,
                  es: 'Chapa y pintura',
                  en: 'Body & paint',
                },
                {
                  id: 'mecanica' as TipoTaller,
                  es: 'Mecánica',
                  en: 'Mechanical',
                },
                {
                  id: 'mixto' as TipoTaller,
                  es: 'Mixto',
                  en: 'Mixed',
                },
              ]
            ).map((opt) => {
              const active = activeWorkshopConfig.tipoTaller === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectShopType(opt.id)}
                  className={`px-3 py-1 rounded-full text-[12px] transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[var(--brand)] text-[var(--on-brand)] font-semibold'
                      : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                  }`}
                >
                  {lang === 'en' ? opt.en : opt.es}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Roles */}
        <div className="pt-4 border-t border-[var(--line-soft)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[13px] font-semibold text-[var(--ink)]">
                {lang === 'en' ? 'Roles on work orders' : 'Roles en hojas de trabajo'}
              </div>
              <div className="text-[12px] text-[var(--muted)]">
                {lang === 'en'
                  ? 'Each role gets its own technician selector and separate tracking in Analytics.'
                  : 'Cada rol tiene su propio selector de técnico y recuento separado en Análisis.'}
              </div>
            </div>
            <form onSubmit={handleAddRole} className="flex items-center gap-2">
              <input
                type="text"
                value={newRoleInput}
                onChange={(e) => setNewRoleInput(e.target.value)}
                placeholder={
                  lang === 'en' ? 'e.g. Installer, Wrapping…' : 'Ej. Instalador, Lunas…'
                }
                className="h-9 px-3 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] w-44"
              />
              <button
                type="submit"
                disabled={!newRoleInput.trim()}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] disabled:opacity-45 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Add role' : 'Añadir rol'}</span>
              </button>
            </form>
          </div>

          <div className="flex flex-wrap gap-2">
            {activeWorkshopConfig.roles.map((r) => (
              <span
                key={r.id}
                className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-full border border-[var(--line)] bg-[var(--surface-subtle)] text-[13px] font-medium text-[var(--ink)]"
              >
                <span>{lang === 'en' ? r.labelEn : r.labelEs}</span>
                {activeWorkshopConfig.roles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveRole(r.id)}
                    className="p-0.5 rounded-full text-[var(--muted)] hover:text-[var(--st-late)] hover:bg-[var(--st-late-bg)] transition-colors cursor-pointer"
                    aria-label={
                      lang === 'en' ? `Remove ${r.labelEn}` : `Quitar ${r.labelEs}`
                    }
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Active Work Types */}
        <div className="pt-4 border-t border-[var(--line-soft)] space-y-2.5">
          <div>
            <div className="text-[13px] font-semibold text-[var(--ink)]">
              {lang === 'en' ? 'Active work types' : 'Tipos de trabajo activos'}
            </div>
            <div className="text-[12px] text-[var(--muted)]">
              {lang === 'en'
                ? 'Choose which operations appear when logging a work order.'
                : 'Elige qué operaciones aparecen al rellenar una hoja de trabajo.'}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {ALL_WORK_TYPES.map((wt) => {
              const active = activeWorkshopConfig.tiposTrabajo.includes(wt.id);
              return (
                <button
                  key={wt.id}
                  type="button"
                  onClick={() => handleToggleWorkType(wt.id)}
                  className={`px-3 py-1.5 rounded-full text-[12.5px] font-medium border transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                      : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--field-border)]'
                  }`}
                >
                  {lang === 'en' ? wt.labelEn : wt.labelEs}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
