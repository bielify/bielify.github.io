import React, { useState } from 'react';
import { Check, Cloud, Database, LogOut, RefreshCw, RotateCcw } from 'lucide-react';
import { COPY } from '../data/seedData';
import { BackupSnapshot, DensityMode, Lang, ThemeId } from '../types/bielify';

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
  /** Sin sesión (modo demo) solamente: con el taller real no se ofrece. */
  onResetDemo?: () => void;
  cloudSynced?: boolean;
  /** Hay sesión del taller aunque la última carga haya fallado. */
  sesionIniciada?: boolean;
  signedInEmail?: string;
  onSyncNow?: () => void;
  onSignOut?: () => void;
}

const THEMES: {
  id: ThemeId;
  name: string;
  descEs: string;
  descEn: string;
  swatches: [string, string, string, string];
}[] = [
  {
    id: 'stone',
    name: 'Warm Stone',
    descEs: 'Identidad Bielify refinada: piedra neutra, blanco limpio y acento ámbar.',
    descEn: 'Refined Bielify identity: warm neutral stone, crisp white, amber accent.',
    swatches: ['#F6F6F3', '#FFFFFF', '#141512', '#D98A1C'],
  },
  {
    id: 'carbon',
    name: 'Garage Carbon',
    descEs: 'Modo oscuro de alto contraste pensado para pantallas de taller.',
    descEn: 'High-contrast dark console tailored for low-glare workshop displays.',
    swatches: ['#0E1012', '#16191D', '#F3F4F6', '#F0A840'],
  },
];

export const AjustesView: React.FC<AjustesViewProps> = ({
  theme,
  onChangeTheme,
  density,
  onChangeDensity,
  lang,
  onChangeLang,
  operatorName,
  onChangeOperator,
  backups,
  onCreateBackup,
  onRestoreBackup,
  onResetDemo,
  cloudSynced = false,
  sesionIniciada = false,
  signedInEmail,
  onSyncNow,
  onSignOut,
}) => {
  const t = COPY[lang];
  const [nameInput, setNameInput] = useState(operatorName);
  // Confirmación en el sitio antes de restaurar (id de la copia o 'demo')
  const [confirmar, setConfirmar] = useState<string | null>(null);

  const saveName = (e: React.FormEvent) => {
    e.preventDefault();
    onChangeOperator(nameInput.trim());
  };

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      <div>
        <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[var(--ink)] leading-tight">
          {t.nav.ajustes}
        </h1>
        <p className="text-[13px] text-[var(--muted)] mt-1">
          {lang === 'en'
            ? 'Appearance, language, who uses this device and backups.'
            : 'Aspecto, idioma, quién usa este dispositivo y copias de seguridad.'}
        </p>
      </div>

      {/* Appearance & Palette Explorer */}
      <section className="bg-[var(--surface)] border border-[var(--line)] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--line)]">
          <h2 className="text-[15px] font-semibold text-[var(--ink)]">
            {lang === 'en' ? 'Colour theme' : 'Tema de color'}
          </h2>
          <p className="text-[12px] text-[var(--muted)] mt-0.5">
            {lang === 'en'
              ? 'Choose how the app looks: light or dark.'
              : 'Elige cómo se ve la aplicación: clara u oscura.'}
          </p>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {THEMES.map((item) => {
            const selected = theme === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTheme(item.id)}
                className={`p-4 rounded-lg border text-left transition-colors flex flex-col justify-between gap-3 ${
                  selected
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--line)] hover:border-[var(--field-border)] bg-[var(--surface)]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-semibold text-[var(--ink)]">
                      {item.name}
                    </span>
                    {selected && (
                      <Check className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    )}
                  </div>
                  <p className="text-[12px] text-[var(--muted)] leading-snug">
                    {lang === 'en' ? item.descEn : item.descEs}
                  </p>
                </div>

                {/* Color Swatch Bar */}
                <div className="flex items-center gap-1.5 pt-1">
                  {item.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="h-5 flex-1 rounded border border-black/10"
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <div className="px-5 py-4 border-t border-[var(--line-soft)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[14px] font-medium text-[var(--ink)]">
              {lang === 'en' ? 'List & table density' : 'Densidad de listas y tablas'}
            </div>
            <div className="text-[12px] text-[var(--muted)]">
              {lang === 'en'
                ? 'Adjust vertical rhythm between rows across views.'
                : 'Ajusta el espaciado vertical entre filas en todas las vistas.'}
            </div>
          </div>

          <div className="inline-flex p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]">
            <button
              type="button"
              onClick={() => onChangeDensity('comfortable')}
              className={`px-3 py-1.5 rounded-full text-[13px] transition-colors ${
                density === 'comfortable'
                  ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {lang === 'en' ? 'Comfortable' : 'Cómoda'}
            </button>
            <button
              type="button"
              onClick={() => onChangeDensity('compact')}
              className={`px-3 py-1.5 rounded-full text-[13px] transition-colors ${
                density === 'compact'
                  ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {lang === 'en' ? 'Compact' : 'Compacta'}
            </button>
          </div>
        </div>
      </section>

      {/* Device Preferences */}
      <section className="bg-[var(--surface)] border border-[var(--line)] rounded-xl divide-y divide-[var(--line-soft)]">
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
              className="h-9 px-3 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] w-40"
            />
            <button
              type="submit"
              className="h-9 px-3.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)]"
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
              className={`px-3 py-1.5 rounded-full text-[13px] transition-colors ${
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
              className={`px-3 py-1.5 rounded-full text-[13px] transition-colors ${
                lang === 'en'
                  ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                  : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              English
            </button>
          </div>
        </div>

        <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-[14px] font-medium text-[var(--ink)] flex items-center gap-2">
              <Cloud
                className={`w-4 h-4 ${
                  cloudSynced
                    ? 'text-[var(--st-ok)]'
                    : sesionIniciada
                    ? 'text-[var(--st-late)]'
                    : 'text-[var(--muted)]'
                }`}
              />
              <span>
                {cloudSynced
                  ? lang === 'en'
                    ? 'Supabase cloud sync active'
                    : 'Sincronización Supabase activa'
                  : sesionIniciada
                  ? lang === 'en'
                    ? 'Workshop data not loaded'
                    : 'Datos del taller sin cargar'
                  : lang === 'en'
                  ? 'Local browser mode'
                  : 'Modo local del navegador'}
              </span>
            </div>
            <div className="text-[12px] text-[var(--muted)] mt-0.5">
              {cloudSynced
                ? signedInEmail ||
                  (lang === 'en'
                    ? 'Changes are shared in real time across workshop devices.'
                    : 'Los cambios se comparten en tiempo real entre dispositivos del taller.')
                : sesionIniciada
                ? lang === 'en'
                  ? 'The last load from Supabase failed. Copies and restores are paused until it loads.'
                  : 'La última carga desde Supabase falló. Las copias y restauraciones esperan hasta que carguen.'
                : lang === 'en'
                ? 'Sign in from the landing page to sync with your Supabase workshop database.'
                : 'Inicia sesión desde la portada para sincronizar con la base de datos Supabase del taller.'}
            </div>
          </div>
          {(cloudSynced || sesionIniciada) && (
            <div className="flex items-center gap-2">
              {onSyncNow && (
                <button
                  type="button"
                  onClick={onSyncNow}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink)]"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Sync now' : 'Sincronizar'}</span>
                </button>
              )}
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--line)] hover:bg-[var(--st-late-bg)] hover:text-[var(--st-late)] text-[12px] font-medium text-[var(--muted)]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Sign out' : 'Cerrar sesión'}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Backups & Demo Reset */}
      <section className="bg-[var(--surface)] border border-[var(--line)] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--ink)]">
              {lang === 'en' ? 'Workshop backups' : 'Copias de seguridad'}
            </h2>
            <p className="text-[12px] text-[var(--muted)]">
              {lang === 'en'
                ? 'Save a copy of your data before big changes, and go back to it if something goes wrong.'
                : 'Guarda una copia de tus datos antes de cambios grandes y vuelve a ella si algo sale mal.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onResetDemo && (
              <button
                type="button"
                onClick={() => setConfirmar('demo')}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Reset sample data' : 'Restaurar datos demo'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onCreateBackup}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[12px] font-semibold hover:bg-[var(--brand-hover)]"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Create backup' : 'Crear copia'}</span>
            </button>
          </div>
        </div>

        {confirmar === 'demo' && onResetDemo && (
          <div className="px-5 py-3 border-b border-[var(--line)] bg-[var(--st-warn-bg)] flex flex-wrap items-center justify-between gap-3 text-[13px]">
            <span className="text-[var(--ink)]">
              {lang === 'en'
                ? 'Replace everything with the sample data? Your current data will be lost.'
                : '¿Cambiar todo por los datos de demostración? Se perderán los datos actuales.'}
            </span>
            <span className="flex gap-2">
              <button type="button" onClick={() => setConfirmar(null)} className="px-3 py-1 rounded-full border border-[var(--field-border)] bg-[var(--surface)] text-[12px] font-semibold text-[var(--ink)]">
                {lang === 'en' ? 'Cancel' : 'Cancelar'}
              </button>
              <button type="button" onClick={() => { setConfirmar(null); onResetDemo(); }} className="px-3 py-1 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[12px] font-semibold">
                {lang === 'en' ? 'Yes, reset' : 'Sí, cambiar'}
              </button>
            </span>
          </div>
        )}

        {backups.length === 0 ? (
          <div className="px-5 py-6 text-[13px] text-[var(--muted)]">
            {lang === 'en'
              ? 'No manual snapshots created yet.'
              : 'Todavía no hay copias creadas en esta sesión.'}
          </div>
        ) : (
          <div className="divide-y divide-[var(--line-soft)]">
            {backups.map((b) => (
              <div
                key={b.id}
                className="px-5 py-3 flex items-center justify-between gap-4 text-[13px]"
              >
                <div>
                  <div className="font-medium text-[var(--ink)]">{b.etiqueta}</div>
                  <div className="text-[12px] text-[var(--muted)] font-data">
                    {b.createdAt} · {b.inspeccionesCount}{' '}
                    {lang === 'en' ? 'inspections' : b.inspeccionesCount === 1 ? 'inspección' : 'inspecciones'} ·{' '}
                    {b.pedidosCount} {lang === 'en' ? 'orders' : b.pedidosCount === 1 ? 'pedido' : 'pedidos'} ·{' '}
                    {b.hojasCount} {lang === 'en' ? 'work orders' : b.hojasCount === 1 ? 'hoja' : 'hojas'}
                  </div>
                </div>
                {confirmar === b.id ? (
                  <span className="flex flex-wrap items-center justify-end gap-2">
                    <span className="text-[12px] text-[var(--ink-secondary)]">
                      {lang === 'en'
                        ? 'Your current data will be replaced by this backup.'
                        : 'Los datos actuales se cambiarán por los de esta copia.'}
                    </span>
                    <button type="button" onClick={() => setConfirmar(null)} className="px-3 py-1 rounded-full border border-[var(--field-border)] text-[12px] font-semibold text-[var(--ink)]">
                      {lang === 'en' ? 'Cancel' : 'Cancelar'}
                    </button>
                    <button type="button" onClick={() => { setConfirmar(null); onRestoreBackup(b.id); }} className="px-3 py-1 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[12px] font-semibold">
                      {lang === 'en' ? 'Yes, restore' : 'Sí, restaurar'}
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmar(b.id)}
                    className="shrink-0 px-3 py-1 rounded-full border border-[var(--field-border)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--ink)]"
                  >
                    {lang === 'en' ? 'Restore' : 'Restaurar'}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
