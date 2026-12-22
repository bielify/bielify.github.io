import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Cloud,
  Download,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  buildPayrollAccountantCsv,
  calculateMonthlyPayroll,
  ConfigNomina,
  DEFAULT_PAYROLL_RATES,
  getWorkOrderMonthKey,
  loadPayrollConfig,
  PayrollRateKey,
  savePayrollConfig,
} from '../data/payroll';
import {
  formatEur,
  formatPanelCount,
  formatShortDate,
  parseDecimalInput,
} from '../data/seedData';
import { getMadridMonthKey } from '../utils/madridDate';
import { HojaTrabajo, Lang } from '../types/bielify';
import { downloadTextFile } from '../utils/companion';
import { getDistinctTechnicians, roleLabel } from '../utils/workOrderRoles';
import { Matricula } from './Matricula';

interface PayrollSectionProps {
  hojas: HojaTrabajo[];
  lang: Lang;
  payrollConfig?: ConfigNomina;
  onChangePayrollConfig?: (next: ConfigNomina) => void;
  payrollCloudSynced?: boolean;
  payrollSyncing?: boolean;
}

const ACTION_FIELDS: {
  key: PayrollRateKey;
  es: string;
  en: string;
  category: 'carroceria' | 'mecanica' | 'both';
}[] = [
  { key: 'pintar', es: 'Pintar', en: 'Paint', category: 'carroceria' },
  { key: 'preparar', es: 'Preparar', en: 'Prep', category: 'carroceria' },
  { key: 'reparar', es: 'Reparar chapa', en: 'Body repair', category: 'carroceria' },
  { key: 'sustituir', es: 'Sustituir', en: 'Replace', category: 'both' },
  { key: 'difuminar', es: 'Difuminar', en: 'Blend', category: 'carroceria' },
  { key: 'pulir', es: 'Pulir', en: 'Polish', category: 'carroceria' },
  { key: 'mantenimiento', es: 'Mantenimiento', en: 'Service', category: 'mecanica' },
  { key: 'diagnostico', es: 'Diagnosis', en: 'Diagnostics', category: 'mecanica' },
  { key: 'reparacion_mecanica', es: 'Mecánica', en: 'Mech. repair', category: 'mecanica' },
  { key: 'electricidad', es: 'Electricidad', en: 'Electrical', category: 'mecanica' },
  { key: 'frenos_neumaticos', es: 'Frenos / Neum.', en: 'Brakes / Tires', category: 'mecanica' },
];

export const PayrollSection: React.FC<PayrollSectionProps> = ({
  hojas,
  lang,
  payrollConfig,
  onChangePayrollConfig,
  payrollCloudSynced = false,
  payrollSyncing = false,
}) => {
  const [localConfig, setLocalConfig] = useState<ConfigNomina>(() => loadPayrollConfig());
  const config = payrollConfig ?? localConfig;
  const commitConfig = (next: ConfigNomina) => {
    setLocalConfig(next);
    savePayrollConfig(next);
    onChangePayrollConfig?.(next);
  };
  const [collapsed, setCollapsed] = useState(false);
  const [showRatesPanel, setShowRatesPanel] = useState(false);
  const [editingWorker, setEditingWorker] = useState<string | null>(null);
  const [expandedWorker, setExpandedWorker] = useState<string | null>(null);

  // Month selector options derived from existing work orders + current month in Europe/Madrid
  const currentMonthKey = getMadridMonthKey();
  const monthOptions = useMemo(() => {
    const set = new Set<string>([currentMonthKey]);
    for (const h of hojas) {
      const mk = getWorkOrderMonthKey(h);
      if (mk) set.add(mk);
    }
    return Array.from(set).sort().reverse();
  }, [hojas, currentMonthKey]);

  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  // Default to including completed; if none completed yet, default to including open so user sees live math immediately
  const hasCompleted = useMemo(
    () => hojas.some((h) => h.estado === 'terminada'),
    [hojas]
  );
  const [includeOpen, setIncludeOpen] = useState<boolean>(() => !hasCompleted);

  const allWorkers = useMemo(() => getDistinctTechnicians(hojas), [hojas]);

  const rows = useMemo(
    () => calculateMonthlyPayroll(hojas, selectedMonth, config, includeOpen),
    [hojas, selectedMonth, config, includeOpen]
  );

  const totalPayrollEur = useMemo(
    () => rows.reduce((sum, r) => sum + r.totalEur, 0),
    [rows]
  );

  const formatMonthLabel = (mk: string) => {
    if (mk === 'all') return lang === 'en' ? 'All months' : 'Todos los meses';
    const [y, m] = mk.split('-').map(Number);
    if (!y || !m) return mk;
    const label = new Date(y, m - 1, 1).toLocaleDateString(
      lang === 'en' ? 'en-GB' : 'es-ES',
      { month: 'long', year: 'numeric' }
    );
    return label.charAt(0).toUpperCase() + label.slice(1);
  };

  const updateRate = (
    target: 'default' | string,
    action: PayrollRateKey,
    raw: string
  ) => {
    const parsed = parseDecimalInput(raw);
    const val = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    let next: ConfigNomina;
    if (target === 'default') {
      next = {
        ...config,
        defaultRates: { ...config.defaultRates, [action]: val },
      };
    } else {
      const base = config.byWorker[target] || { ...config.defaultRates };
      next = {
        ...config,
        byWorker: {
          ...config.byWorker,
          [target]: { ...base, [action]: val },
        },
      };
    }
    commitConfig(next);
  };

  const resetWorkerRates = (worker: string) => {
    const nextBy = { ...config.byWorker };
    delete nextBy[worker];
    commitConfig({ ...config, byWorker: nextBy });
  };

  const resetAllDefaults = () => {
    commitConfig({
      defaultRates: { ...DEFAULT_PAYROLL_RATES },
      byWorker: config.byWorker,
    });
  };

  const handleExportCsv = () => {
    const periodLabel = formatMonthLabel(selectedMonth);
    const csv = buildPayrollAccountantCsv(rows, periodLabel, lang);
    const slug = selectedMonth === 'all' ? 'historico' : selectedMonth;
    downloadTextFile(`bielify-nomina-${slug}.csv`, csv, 'text/csv;charset=utf-8');
  };

  return (
    <section className="tarjeta group overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-[var(--line)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="flex items-center gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
        >
          <span className="text-[var(--muted)] shrink-0">
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold text-[var(--ink)] leading-snug">
              {lang === 'en'
                ? 'Automatic technician payroll'
                : 'Cálculo automático de nómina por técnico'}
            </h2>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">
              {lang === 'en'
                ? 'Piecework calculation by work type (paint, repair, replace, blend, polish) with custom rates per technician and accountant CSV export.'
                : 'Cálculo por pieza y tipo de trabajo (pintar, reparar, sustituir, difuminar, pulir) con tarifas por técnico y exportación para gestoría.'}
            </p>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="font-data text-[15px] font-semibold text-[var(--ink)] tabular px-2">
            {formatEur(totalPayrollEur)}
          </span>

          <button
            type="button"
            onClick={() => {
              setCollapsed(false);
              setShowRatesPanel((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              showRatesPanel
                ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                : 'border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[var(--ink)]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Configure rates' : 'Tarifas (€/pieza)'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={rows.length === 0}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[12px] font-semibold transition-colors disabled:opacity-45 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>
              {lang === 'en' ? 'Export for accountant' : 'Exportar para gestoría'}
            </span>
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="p-5 space-y-4">
          {/* Controls Strip: Month Filter + Completed/All Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[var(--muted)]">
                <span>{lang === 'en' ? 'Period:' : 'Periodo:'}</span>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="h-8 pl-3 pr-8 rounded-full border border-[var(--field-border)] bg-[var(--surface)] text-[12.5px] font-medium text-[var(--ink)]"
                >
                  <option value="all">
                    {lang === 'en' ? 'All months' : 'Todos los meses'}
                  </option>
                  {monthOptions.map((mk) => (
                    <option key={mk} value={mk}>
                      {formatMonthLabel(mk)}
                    </option>
                  ))}
                </select>
              </label>

              <div className="inline-flex items-center p-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)] text-[12px]">
                <button
                  type="button"
                  onClick={() => setIncludeOpen(false)}
                  className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                    !includeOpen
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-2xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {lang === 'en' ? 'Completed only' : 'Solo terminadas'}
                </button>
                <button
                  type="button"
                  onClick={() => setIncludeOpen(true)}
                  className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                    includeOpen
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-2xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {lang === 'en' ? 'Completed + open' : 'Terminadas + abiertas'}
                </button>
              </div>
            </div>

            <div className="text-[12px] text-[var(--muted)] font-data tabular">
              {lang === 'en'
                ? `Default rates: Paint ${formatEur(config.defaultRates.pintar)} · Prep ${formatEur(config.defaultRates.preparar)} · Repair ${formatEur(config.defaultRates.reparar)} · Replace ${formatEur(config.defaultRates.sustituir)}`
                : `Tarifas base: Pintar ${formatEur(config.defaultRates.pintar)} · Preparar ${formatEur(config.defaultRates.preparar)} · Reparar ${formatEur(config.defaultRates.reparar)} · Sustituir ${formatEur(config.defaultRates.sustituir)}`}
            </div>
          </div>

          {/* Collapsible Rate Configuration Panel (Workshop Defaults + Per-Technician Overrides) */}
          {showRatesPanel && (
            <div className="p-4 rounded-[12px] bg-[var(--surface)] border border-[var(--line)] space-y-4 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[13px] font-semibold text-[var(--ink)]">
                      {lang === 'en'
                        ? 'Workshop piecework rates (€ per operation)'
                        : 'Tarifas base del taller (€ por operación)'}
                    </span>
                    {(payrollCloudSynced || payrollSyncing) && (
                      <span className="inline-flex items-center gap-1.5 text-[var(--st-ok)] text-[12px] font-medium">
                        <Cloud className="w-3.5 h-3.5" />
                        <span>
                          {payrollSyncing
                            ? lang === 'en'
                              ? 'Saving…'
                              : 'Guardando…'
                            : lang === 'en'
                            ? 'Cloud synced'
                            : 'Sincronizado'}
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="text-[12px] text-[var(--muted)]">
                    {lang === 'en'
                      ? 'Set a rate for each type of work, or override rates individually per technician below.'
                      : 'Define el importe por tipo de trabajo o personaliza tarifas distintas para cada técnico.'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={resetAllDefaults}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Reset defaults' : 'Restaurar base'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {ACTION_FIELDS.map((f) => (
                  <label key={f.key} className="text-[11.5px] font-medium text-[var(--muted)]">
                    {lang === 'en' ? `${f.en} (€)` : `${f.es} (€)`}
                    <input
                      type="text"
                      inputMode="decimal"
                      value={String(config.defaultRates[f.key])}
                      onChange={(e) => updateRate('default', f.key, e.target.value)}
                      className="mt-1 w-full h-8 px-2.5 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] font-data text-[var(--ink)]"
                    />
                  </label>
                ))}
              </div>

              {/* Per-technician custom rate selector */}
              {allWorkers.length > 0 && (
                <div className="pt-3 border-t border-[var(--line-soft)] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-[var(--ink)]">
                      {lang === 'en'
                        ? 'Custom rates per technician'
                        : 'Tarifas personalizadas por técnico'}
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {allWorkers.map((w) => {
                        const active = editingWorker === w;
                        const customized = Boolean(config.byWorker[w]);
                        return (
                          <button
                            key={w}
                            type="button"
                            onClick={() => setEditingWorker(active ? null : w)}
                            className={`px-2.5 py-1 rounded-full text-[12px] font-medium border transition-colors cursor-pointer ${
                              active
                                ? 'border-[var(--brand)] bg-[var(--brand)] text-[var(--on-brand)]'
                                : customized
                                ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                                : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)]'
                            }`}
                          >
                            {w}
                            {customized ? ' ★' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {editingWorker && (
                    <div className="p-3 rounded-[8px] border border-[var(--line)] bg-[var(--surface)] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] font-semibold text-[var(--ink)]">
                          {lang === 'en'
                            ? `Rates for ${editingWorker}`
                            : `Tarifas para ${editingWorker}`}
                        </span>
                        {config.byWorker[editingWorker] && (
                          <button
                            type="button"
                            onClick={() => resetWorkerRates(editingWorker)}
                            className="text-[11.5px] font-medium text-[var(--muted)] hover:text-[var(--st-late)] cursor-pointer"
                          >
                            {lang === 'en' ? 'Use workshop default' : 'Usar tarifa base'}
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                        {ACTION_FIELDS.map((f) => {
                          const currentVal = (
                            config.byWorker[editingWorker] || config.defaultRates
                          )[f.key];
                          return (
                            <label
                              key={f.key}
                              className="text-[11.5px] font-medium text-[var(--muted)]"
                            >
                              {lang === 'en' ? `${f.en} (€)` : `${f.es} (€)`}
                              <input
                                type="text"
                                inputMode="decimal"
                                value={String(currentVal)}
                                onChange={(e) =>
                                  updateRate(editingWorker, f.key, e.target.value)
                                }
                                className="mt-1 w-full h-8 px-2.5 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] font-data text-[var(--ink)]"
                              />
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Monthly Payroll Summary Table per Technician */}
          {rows.length === 0 ? (
            <div className="py-8 text-center text-[13px] text-[var(--muted)]">
              {lang === 'en'
                ? 'No work orders match this period yet. Switch to "Completed + open" or finish a sheet in Work area to calculate payroll automatically.'
                : 'Todavía no hay hojas en este periodo. Cambia a «Terminadas + abiertas» o finaliza una hoja en Área de trabajo para calcular la nómina.'}
            </div>
          ) : (
            <div className="rounded-[12px] border border-[var(--line)] overflow-hidden divide-y divide-[var(--line-soft)]">
              {rows.map((r) => {
                const isExp = expandedWorker === r.trabajador;
                const uniqueJobCount = r.jobsCompleted + r.jobsOpen;
                return (
                  <div key={r.trabajador} className="bg-[var(--surface)]">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setExpandedWorker(isExp ? null : r.trabajador)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setExpandedWorker(isExp ? null : r.trabajador);
                        }
                      }}
                      className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-[var(--muted)] shrink-0">
                          {isExp ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[14px] font-semibold text-[var(--ink)]">
                              {r.trabajador}
                            </span>
                            {r.roles.map((role) => (
                              <span
                                key={role}
                                className="px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[10.5px] font-medium text-[var(--ink-secondary)]"
                              >
                                {roleLabel(role, lang)}
                              </span>
                            ))}
                            {r.hasCustomRates && (
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-secondary)]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[var(--sig-act)]" />
                                {lang === 'en' ? 'Custom rate' : 'Tarifa propia'}
                              </span>
                            )}
                          </div>
                          <div className="text-[12px] text-[var(--muted)] mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-data tabular">
                            <span>
                              {uniqueJobCount}{' '}
                              {lang === 'en'
                                ? uniqueJobCount === 1
                                  ? 'sheet'
                                  : 'sheets'
                                : uniqueJobCount === 1
                                ? 'hoja'
                                : 'hojas'}
                            </span>
                            <span>·</span>
                            <span>
                              {formatPanelCount(r.totalPanels, lang)}{' '}
                              {lang === 'en'
                                ? r.totalPanels === 1
                                  ? 'panel'
                                  : 'panels'
                                : r.totalPanels === 1
                                ? 'pieza'
                                : 'piezas'}
                            </span>
                            {ACTION_FIELDS.filter((f) => r.counts[f.key] > 0).map((f) => (
                              <span key={f.key} className="text-[var(--ink-secondary)]">
                                · {lang === 'en' ? f.en : f.es}: {formatPanelCount(r.counts[f.key], lang)} (
                                {formatEur(r.subtotals[f.key])})
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0 ml-auto">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowRatesPanel(true);
                            setEditingWorker(r.trabajador);
                          }}
                          className="h-7 px-2.5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[11.5px] font-medium text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                        >
                          {lang === 'en' ? 'Rates' : 'Tarifas'}
                        </button>
                        <div className="text-right font-data tabular">
                          <div className="text-[16px] font-bold text-[var(--ink)]">
                            {formatEur(r.totalEur)}
                          </div>
                          <div className="text-[11px] text-[var(--muted)]">
                            {lang === 'en' ? 'earned' : 'devengado'}
                          </div>
                        </div>
                      </div>
                    </div>

                    {isExp && (
                      <div className="px-4 pb-3.5 pt-2 border-t border-[var(--line-soft)] space-y-1.5">
                        {r.jobs.map((job) => (
                          <div
                            key={job.id}
                            className="flex flex-wrap items-center justify-between gap-2 py-1.5 px-2.5 rounded-[8px] border border-[var(--line-soft)] text-[12.5px]"
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                              <Matricula valor={job.matricula} tamano="sm" />
                              <span className="font-medium text-[var(--ink)] truncate">
                                {job.marca}
                              </span>
                              {job.role !== 'general' && (
                                <span className="px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[10.5px] font-medium text-[var(--ink-secondary)]">
                                  {roleLabel(job.role, lang)}
                                </span>
                              )}
                              <span className="text-[var(--muted)] font-data text-[11.5px]">
                                {formatShortDate(job.fecha, lang)}
                              </span>
                              {job.estado === 'abierta' && (
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--ink)]">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--sig-act)]" />
                                  {lang === 'en' ? 'Open' : 'En curso'}
                                </span>
                              )}
                            </div>
                            <div className="font-data tabular font-semibold text-[var(--ink)]">
                              {formatEur(job.earnedEur)}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
