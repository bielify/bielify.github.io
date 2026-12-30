import React, { useState } from 'react';
import { CabeceraPagina } from './CabeceraPagina';
import {
  Check,
  ChevronDown,
  Database,
  Download,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Sliders,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { COPY } from '../data/seedData';
import { formatCount } from '../utils/format';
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
  theme?: ThemeId;
  onChangeTheme?: (t: ThemeId) => void;
  density?: DensityMode;
  onChangeDensity?: (d: DensityMode) => void;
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
  onExportBackupJson?: () => void;
  onImportBackupJson?: (rawJson: string, fileName: string) => void;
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
  backups = [],
  onCreateBackup,
  onRestoreBackup,
  onExportBackupJson,
  onImportBackupJson,
  cloudSynced = false,
  sesionIniciada = false,
  signedInEmail,
  onSyncNow,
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
  const [showAllBackups, setShowAllBackups] = useState(false);
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    rawJson: string;
    fileName: string;
    summary: string;
  } | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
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

  const handleBackupFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onImportBackupJson) return;
    setImportError(null);
    try {
      const rawJson = await file.text();
      const parsed = JSON.parse(rawJson);
      const src = parsed?.payload && typeof parsed.payload === 'object' ? parsed.payload : parsed;
      if (
        !src ||
        typeof src !== 'object' ||
        (!Array.isArray(src.inspecciones) &&
          !Array.isArray(src.pedidos) &&
          !Array.isArray(src.hojas))
      ) {
        setImportError(
          lang === 'en'
            ? 'Invalid backup file. Choose a Bielify .json backup.'
            : 'Archivo no válido. Elige una copia .json descargada de Bielify.'
        );
        return;
      }
      const nIns = Array.isArray(src.inspecciones) ? src.inspecciones.length : 0;
      const nPed = Array.isArray(src.pedidos) ? src.pedidos.length : 0;
      const nHoj = Array.isArray(src.hojas) ? src.hojas.length : 0;
      const nCit = Array.isArray(src.citas) ? src.citas.length : 0;
      const summary =
        lang === 'en'
          ? `${nIns} insp · ${nPed} ord · ${nHoj} work orders · ${nCit} cal`
          : `${nIns} insp · ${nPed} ped · ${nHoj} hojas · ${nCit} citas`;
      setPendingImport({ rawJson, fileName: file.name, summary });
    } catch {
      setImportError(
        lang === 'en'
          ? 'Could not read JSON file. Check that the file is not corrupted.'
          : 'No se pudo leer el archivo JSON. Comprueba que no esté dañado.'
      );
    }
  };

  const visibleBackups = showAllBackups ? backups : backups.slice(0, 5);
  const hiddenBackupsCount = Math.max(0, backups.length - 5);

  return (
    <div className="space-y-6 animate-fade-in">
      <CabeceraPagina
        titulo={t.nav.ajustes}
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
          <div
            className="inline-flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]"
            role="radiogroup"
            aria-label={lang === 'en' ? 'Language' : 'Idioma de la aplicación'}
          >
            <button
              type="button"
              role="radio"
              aria-checked={lang === 'es'}
              onClick={() => onChangeLang('es')}
              className={`px-3 py-1 rounded-full text-[13px] border transition-colors cursor-pointer ${
                lang === 'es'
                  ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold border-[var(--line)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
              }`}
            >
              Español
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={lang === 'en'}
              onClick={() => onChangeLang('en')}
              className={`px-3 py-1 rounded-full text-[13px] border transition-colors cursor-pointer ${
                lang === 'en'
                  ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold border-[var(--line)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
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
              <div
                className="inline-flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]"
                role="radiogroup"
                aria-label={lang === 'en' ? 'Help & learning tips' : 'Consejos de ayuda'}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={showHints}
                  onClick={() => onChangeShowHints(true)}
                  className={`px-3 py-1 rounded-full text-[13px] border transition-colors cursor-pointer ${
                    showHints
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold border-[var(--line)]'
                      : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                  }`}
                >
                  {lang === 'en' ? 'On' : 'Activados'}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={!showHints}
                  onClick={() => onChangeShowHints(false)}
                  className={`px-3 py-1 rounded-full text-[13px] border transition-colors cursor-pointer ${
                    !showHints
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold border-[var(--line)]'
                      : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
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
                    ? `${formatCount(tipkit.stats.activeSnoozes, 'avisoPospuesto', 'en')} for 48h`
                    : `${formatCount(tipkit.stats.activeSnoozes, 'avisoPospuesto', 'es')} 48 h`}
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
              <div
                className="inline-flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]"
                role="radiogroup"
                aria-label={lang === 'en' ? 'Urgent operational alerts' : 'Avisos urgentes del taller'}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={showUrgentAlerts}
                  onClick={() => onChangeShowUrgentAlerts(true)}
                  className={`px-3 py-1 rounded-full text-[13px] border transition-colors cursor-pointer ${
                    showUrgentAlerts
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold border-[var(--line)]'
                      : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                  }`}
                >
                  {lang === 'en' ? 'On' : 'Activados'}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={!showUrgentAlerts}
                  onClick={() => onChangeShowUrgentAlerts(false)}
                  className={`px-3 py-1 rounded-full text-[13px] border transition-colors cursor-pointer ${
                    !showUrgentAlerts
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold border-[var(--line)]'
                      : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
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
            <div className="flex flex-wrap items-center gap-2">
              {onSyncNow && (
                <button
                  type="button"
                  onClick={onSyncNow}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--line)] hover:bg-[var(--surface-hover)] text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Sync now' : 'Sincronizar'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--line)] hover:bg-[var(--st-late-bg)] hover:text-[var(--st-late)] text-[12px] font-medium text-[var(--muted)] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Sign out' : 'Cerrar sesión'}</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Workshop team (add & remove technicians) */}
      {(onAddTechnician || onRemoveTechnician) && (
        <section className="tarjeta tarjeta-sin-inset px-5 py-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-[15px] font-semibold text-[var(--ink)]">
                <Users className="w-4 h-4 text-[var(--muted)]" />
                <span>
                  {lang === 'en'
                    ? 'Workshop team (technicians)'
                    : 'Equipo del taller (técnicos)'}
                </span>
              </h2>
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
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[var(--accent-soft)] border border-[var(--field-border)] hover:bg-[var(--line)] text-[var(--ink)] text-[13px] font-semibold disabled:opacity-45 transition-colors cursor-pointer"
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
                      data-compact-control=""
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
      <section className="tarjeta tarjeta-sin-inset px-5 py-4 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-[var(--ink)]">
              <Sliders className="w-4 h-4 text-[var(--muted)]" />
              <span>
                {lang === 'en'
                  ? 'Shop type, roles & work types'
                  : 'Tipo de taller, roles y tipos de trabajo'}
              </span>
            </h2>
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
                  role="radio"
                  aria-checked={active}
                  onClick={() => handleSelectShopType(opt.id)}
                  className={`px-3 py-1 rounded-full text-[13px] border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold border-[var(--line)]'
                      : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)] font-medium'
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
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[var(--accent-soft)] border border-[var(--field-border)] hover:bg-[var(--line)] text-[var(--ink)] text-[13px] font-semibold disabled:opacity-45 transition-colors cursor-pointer"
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
                    data-compact-control=""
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
                  aria-pressed={active}
                  onClick={() => handleToggleWorkType(wt.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-soft)] border-[var(--field-border)] hover:bg-[var(--line)] text-[var(--ink)] font-semibold'
                      : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--field-border)] font-medium'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                  <span>{lang === 'en' ? wt.labelEn : wt.labelEs}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Per-Workshop Backups, Restore & Offline JSON Export/Import */}
      <section className="tarjeta overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--line-soft)] flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold text-[var(--ink)]">
                <Database className="w-4 h-4 text-[var(--muted)]" />
                <span>
                  {lang === 'en' ? 'Workshop backups' : 'Copias de seguridad'}
                </span>
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)]">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    sesionIniciada && cloudSynced
                      ? 'bg-[var(--sig-ok)]'
                      : sesionIniciada
                      ? 'bg-[var(--sig-warn)]'
                      : 'bg-[var(--sig-act)]'
                  }`}
                />
                <span>
                  {sesionIniciada
                    ? lang === 'en'
                      ? 'Auto daily backup (last 30)'
                      : 'Copia diaria automática (últimas 30)'
                    : lang === 'en'
                    ? 'Local browser snapshots'
                    : 'Copias en este navegador'}
                </span>
              </span>
            </div>
            <p className="text-[12px] text-[var(--muted)]">
              {lang === 'en'
                ? 'Isolated per workshop. Restoring a point automatically saves a “before restoring” safety snapshot first. Download a .json file anytime as an offline copy.'
                : 'Aisladas por taller. Al restaurar un punto se guarda antes una copia automática «antes de restaurar» por seguridad. Descarga un archivo .json cuando quieras como copia offline.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onExportBackupJson && (
              <button
                type="button"
                onClick={onExportBackupJson}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Download JSON' : 'Descargar JSON'}</span>
              </button>
            )}
            {onImportBackupJson && (
              <label className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12.5px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Import JSON' : 'Importar JSON'}</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleBackupFileSelect}
                  className="sr-only"
                />
              </label>
            )}
            <button
              type="button"
              onClick={onCreateBackup}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[12.5px] font-semibold hover:bg-[var(--brand-hover)] transition-colors cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Create backup' : 'Crear copia'}</span>
            </button>
          </div>
        </div>

        {importError && (
          <div className="px-5 py-3 bg-[var(--st-late-bg)] text-[var(--st-late-ink)] text-[12.5px] flex items-center justify-between gap-3">
            <span>{importError}</span>
            <button
              type="button"
              data-compact-control=""
              onClick={() => setImportError(null)}
              className="p-1 rounded-full hover:bg-black/5 cursor-pointer"
              aria-label={lang === 'en' ? 'Dismiss' : 'Cerrar'}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {pendingImport && onImportBackupJson && (
          <div className="px-5 py-3.5 bg-[var(--surface-subtle)] border-b border-[var(--line-soft)] flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-[13px] font-semibold text-[var(--ink)]">
                {lang === 'en'
                  ? `Restore workshop from "${pendingImport.fileName}"?`
                  : `¿Restaurar el taller desde «${pendingImport.fileName}»?`}
              </div>
              <div className="text-[12px] text-[var(--muted)]">
                {pendingImport.summary} ·{' '}
                {lang === 'en'
                  ? 'A “before restoring” snapshot of current data will be saved first.'
                  : 'Se guardará primero una copia «antes de restaurar» con los datos actuales.'}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="h-8 px-3 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12px] font-medium text-[var(--ink-secondary)] cursor-pointer"
              >
                {lang === 'en' ? 'Cancel' : 'Cancelar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const item = pendingImport;
                  setPendingImport(null);
                  onImportBackupJson(item.rawJson, item.fileName);
                }}
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[12px] font-semibold hover:bg-[var(--brand-hover)] cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Restore file' : 'Restaurar archivo'}</span>
              </button>
            </div>
          </div>
        )}

        {backups.length === 0 ? (
          <div className="px-5 py-6 text-[13px] text-[var(--muted)]">
            {sesionIniciada
              ? lang === 'en'
                ? 'No snapshots recorded yet. An automatic daily snapshot is created once your workshop has data, or click “Create backup” above.'
                : 'Aún no hay copias registradas. Se crea una copia diaria automática en cuanto el taller tiene datos, o pulsa «Crear copia» arriba.'
              : lang === 'en'
              ? 'No snapshots created in this browser session yet. Click “Create backup” or “Download JSON” above.'
              : 'Todavía no hay copias en esta sesión. Pulsa «Crear copia» o «Descargar JSON» arriba.'}
          </div>
        ) : (
          <>
            <div className="divide-y divide-[var(--line-soft)]">
              {visibleBackups.map((b) => {
                const isConfirming = confirmRestoreId === b.id;
                const citasCount = b.citasCount ?? b.payload.citas.length;
                return (
                  <div
                    key={b.id}
                    className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13.5px] font-medium text-[var(--ink)]">
                          {b.etiqueta}
                        </span>
                        {b.etiqueta.startsWith('Auto ·') && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--muted)]">
                            {lang === 'en' ? 'Auto' : 'Automática'}
                          </span>
                        )}
                      </div>
                      <div className="text-[12px] text-[var(--muted)] font-data mt-0.5">
                        {b.createdAt ? `${b.createdAt} · ` : ''}
                        {b.inspeccionesCount} insp · {b.pedidosCount}{' '}
                        {lang === 'en' ? 'ord' : 'ped'} · {b.hojasCount}{' '}
                        {lang === 'en' ? 'work orders' : 'hojas'}
                        {b.citasIncluded || citasCount > 0
                          ? ` · ${citasCount} ${lang === 'en' ? 'cal' : 'citas'}`
                          : ''}
                      </div>
                    </div>

                    {isConfirming ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmRestoreId(null)}
                          className="h-8 px-3 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)] cursor-pointer"
                        >
                          {lang === 'en' ? 'Cancel' : 'Cancelar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmRestoreId(null);
                            onRestoreBackup(b.id);
                          }}
                          className="inline-flex items-center gap-1 h-8 px-3.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[12px] font-semibold hover:bg-[var(--brand-hover)] cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'en' ? 'Confirm restore' : 'Confirmar'}
                          </span>
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmRestoreId(b.id)}
                        className="h-8 px-3.5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--ink)] transition-colors cursor-pointer"
                      >
                        {lang === 'en' ? 'Restore' : 'Restaurar'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {backups.length > 5 && (
              <button
                type="button"
                onClick={() => setShowAllBackups((prev) => !prev)}
                className="w-full px-5 py-3 border-t border-[var(--line-soft)] flex items-center justify-center gap-1.5 text-[13px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
              >
                <span>
                  {showAllBackups
                    ? lang === 'en'
                      ? 'Show fewer backups'
                      : 'Mostrar menos copias'
                    : lang === 'en'
                    ? `Show all ${backups.length} (${hiddenBackupsCount} more)`
                    : `Mostrar las ${backups.length} (${hiddenBackupsCount} más)`}
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${showAllBackups ? 'rotate-180' : ''}`}
                />
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
};
