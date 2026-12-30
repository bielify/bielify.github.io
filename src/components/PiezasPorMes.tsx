import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { sumPanels } from '../data/seedData';
import { HojaTrabajo, Lang } from '../types/bielify';
import { formatCount, formatNumber, formatPanelCount, formatPct, pluralize } from '../utils/format';
import { getMadridNowParts } from '../utils/madridDate';
import { attributeHojaWork } from '../utils/workOrderRoles';
import { UnderlineTabs } from './UnderlineTabs';

// Piezas trabajadas por mes (12 meses), por técnico o de todo el taller.
// El mes de cada hoja es el de su fecha de recepción, igual que el resto de
// Análisis, para que las cifras cuadren con la tabla de técnicos.

const MESES_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MESES_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

interface Props {
  hojas: HojaTrabajo[];
  lang: Lang;
  selectedYear: string;
  selectedMonth: string;
  selectedWorker?: string;
  onSelectWorker?: (worker: string) => void;
  selectedMonthYm?: string;
  onSelectMonthYm?: (ym: string) => void;
}

type Mes = { clave: string; anio: number; mes: number }; // mes 0-11

const claveDe = (anio: number, mes: number) => `${anio}-${String(mes + 1).padStart(2, '0')}`;

type VistaTipo = 'todas' | 'pintadas' | 'preparadas';

interface TechMonthStats {
  piezas: number;
  pintadas: number;
  preparadas: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export const PiezasPorMes: React.FC<Props> = ({
  hojas,
  lang,
  selectedYear,
  selectedMonth,
  selectedWorker,
  onSelectWorker,
  selectedMonthYm,
  onSelectMonthYm,
}) => {
  const nombres = lang === 'en' ? MESES_EN : MESES_ES;
  const [tecnicoLocal, setTecnicoLocal] = useState<string>(''); // '' = todo el taller
  const [vista, setVista] = useState<VistaTipo>('todas');
  const [elegidoLocal, setElegidoLocal] = useState<string | null>(null); // mes a comparar
  const [encima, setEncima] = useState<number | null>(null);
  const barRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number } | null>(null);

  const updateTooltipPos = useCallback(() => {
    if (encima === null || typeof window === 'undefined') {
      setTooltipPos(null);
      return;
    }
    const barEl = barRefs.current[encima];
    if (!barEl) {
      setTooltipPos(null);
      return;
    }
    const barRect = barEl.getBoundingClientRect();
    const tipRect = tooltipRef.current?.getBoundingClientRect();
    const margin = 12;
    const gap = 8;
    const width = tipRect && tipRect.width > 0 ? tipRect.width : 210;
    const height = tipRect && tipRect.height > 0 ? tipRect.height : 72;

    const maxLeft = Math.max(margin, window.innerWidth - width - margin);
    const left = Math.max(
      margin,
      Math.min(barRect.left + barRect.width / 2 - width / 2, maxLeft)
    );

    const spaceAbove = barRect.top - margin;
    const spaceBelow = window.innerHeight - barRect.bottom - margin;
    const placeAbove = spaceAbove >= height + gap || spaceAbove >= spaceBelow;
    const rawTop = placeAbove ? barRect.top - height - gap : barRect.bottom + gap;
    const maxTop = Math.max(margin, window.innerHeight - height - margin);
    const top = Math.max(margin, Math.min(rawTop, maxTop));

    setTooltipPos({ top, left });
  }, [encima]);

  useLayoutEffect(() => {
    if (encima === null) {
      setTooltipPos(null);
      return;
    }
    updateTooltipPos();
  }, [encima, updateTooltipPos]);

  useEffect(() => {
    if (encima === null || typeof window === 'undefined') return;
    const handleScroll = () => setEncima(null);
    const handleResize = () => updateTooltipPos();
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleResize);
    };
  }, [encima, updateTooltipPos]);

  const tecnico = selectedWorker !== undefined ? selectedWorker : tecnicoLocal;
  const elegido =
    selectedMonthYm !== undefined ? (selectedMonthYm || null) : elegidoLocal;

  const seleccionarTecnico = (next: string) => {
    setTecnicoLocal(next);
    onSelectWorker?.(next);
    setVista('todas');
  };

  const seleccionarMes = (clave: string) => {
    setElegidoLocal(clave);
    if (onSelectMonthYm) {
      onSelectMonthYm(selectedMonthYm === clave ? '' : clave);
    }
  };

  // Ventana de 12 meses: acaba en el mes filtrado, en diciembre del año
  // filtrado (o el mes actual en Europe/Madrid si es este año) o, sin filtro, en el mes actual.
  const madridNow = getMadridNowParts();
  const meses: Mes[] = useMemo(() => {
    let anio = madridNow.year;
    let mes = madridNow.month - 1;
    if (selectedYear) {
      anio = Number(selectedYear);
      if (selectedMonth) mes = Number(selectedMonth) - 1;
      else if (anio !== madridNow.year) mes = 11;
    }
    const out: Mes[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(Date.UTC(anio, mes - i, 1));
      out.push({
        clave: claveDe(d.getUTCFullYear(), d.getUTCMonth()),
        anio: d.getUTCFullYear(),
        mes: d.getUTCMonth(),
      });
    }
    return out;
  }, [selectedYear, selectedMonth, madridNow.year, madridNow.month]);

  // Piezas y hojas por mes y técnico (pintadas y preparadas por separado, sin duplicar)
  const datos = useMemo(() => {
    const porMes = new Map<
      string,
      {
        piezas: number;
        pintadas: number;
        preparadas: number;
        hojas: number;
        porTecnico: Map<string, TechMonthStats>;
      }
    >();
    meses.forEach((m) =>
      porMes.set(m.clave, {
        piezas: 0,
        pintadas: 0,
        preparadas: 0,
        hojas: 0,
        porTecnico: new Map(),
      })
    );
    const totalTecnico = new Map<string, TechMonthStats>();

    hojas.forEach((h) => {
      const fila = porMes.get((h.fechaRecepcion || '').slice(0, 7));
      if (!fila) return;
      const attrs = attributeHojaWork(h);
      const perTechThisHoja = new Map<string, TechMonthStats>();
      for (const a of attrs) {
        const prev = perTechThisHoja.get(a.name) || {
          piezas: 0,
          pintadas: 0,
          preparadas: 0,
        };
        // Avoid double-counting the same sheet if a worker has multiple roles (e.g. Painter + Prep)
        prev.piezas = Math.max(prev.piezas, a.panels);
        if (a.role === 'pintor' || a.role === 'general') {
          prev.pintadas = round2(prev.pintadas + a.actions.pintar + a.actions.difuminar * 0.5);
        }
        if (a.role === 'preparador' || a.role === 'general') {
          prev.preparadas = round2(prev.preparadas + a.prepOps + a.prepBlendOps * 0.5);
        }
        perTechThisHoja.set(a.name, prev);
      }

      perTechThisHoja.forEach((stats, nombre) => {
        const prevMes = fila.porTecnico.get(nombre) || { piezas: 0, pintadas: 0, preparadas: 0 };
        fila.porTecnico.set(nombre, {
          piezas: round2(prevMes.piezas + stats.piezas),
          pintadas: round2(prevMes.pintadas + stats.pintadas),
          preparadas: round2(prevMes.preparadas + stats.preparadas),
        });
        const prevTot = totalTecnico.get(nombre) || { piezas: 0, pintadas: 0, preparadas: 0 };
        totalTecnico.set(nombre, {
          piezas: round2(prevTot.piezas + stats.piezas),
          pintadas: round2(prevTot.pintadas + stats.pintadas),
          preparadas: round2(prevTot.preparadas + stats.preparadas),
        });
      });

      if (!tecnico) {
        fila.piezas = round2(fila.piezas + sumPanels(h.piezas));
        fila.hojas += 1;
      } else if (perTechThisHoja.has(tecnico)) {
        const s = perTechThisHoja.get(tecnico)!;
        fila.piezas = round2(fila.piezas + s.piezas);
        fila.pintadas = round2(fila.pintadas + s.pintadas);
        fila.preparadas = round2(fila.preparadas + s.preparadas);
        fila.hojas += 1;
      }
    });

    const tecnicos = [...totalTecnico.entries()]
      .sort((a, b) => b[1].piezas - a[1].piezas)
      .map(([n]) => n);
    return { porMes, tecnicos, totalTecnico };
  }, [hojas, meses, tecnico]);

  const techTotals = tecnico ? datos.totalTecnico.get(tecnico) : undefined;
  const hasBothPaintAndPrep = Boolean(
    tecnico && techTotals && techTotals.pintadas > 0 && techTotals.preparadas > 0
  );
  const vistaActiva: VistaTipo = hasBothPaintAndPrep ? vista : 'todas';

  const getMetricValue = (v: { piezas: number; pintadas: number; preparadas: number }) => {
    if (vistaActiva === 'pintadas') return v.pintadas;
    if (vistaActiva === 'preparadas') return v.preparadas;
    return v.piezas;
  };

  const valores = meses.map((m) => datos.porMes.get(m.clave)!);
  const maximo = Math.max(...valores.map((v) => getMetricValue(v)), 0);
  // Escala «redonda» para el eje: 5, 10, 20, 50…
  const tope = (() => {
    if (maximo <= 4) return 4;
    const mag = 10 ** Math.floor(Math.log10(maximo / 4));
    const factores = mag >= 10 ? [1, 2, 2.5, 5, 10] : [1, 2, 5, 10];
    return factores.map((f) => f * mag).find((p) => p * 4 >= maximo)! * 4;
  })();
  const lineas = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(tope * f));

  // Mes que se compara (el pulsado o el último de la ventana) y el anterior
  const iFoco = Math.max(0, elegido ? meses.findIndex((m) => m.clave === elegido) : meses.length - 1);
  const foco = meses[iFoco];
  const rowFoco = valores[iFoco];
  const vFoco = getMetricValue(rowFoco);
  const vAntes = iFoco > 0 ? getMetricValue(valores[iFoco - 1]) : null;
  const diff = vAntes === null ? null : round2(vFoco - vAntes);
  const pct = vAntes ? Math.round(((vFoco - vAntes) / vAntes) * 100) : null;
  const total12 = valores.reduce((s, v) => s + getMetricValue(v), 0);
  const media = total12 / 12;

  const nombreMes = (m: Mes) => `${nombres[m.mes]} ${m.anio}`;
  const corto = (m: Mes) => nombres[m.mes].slice(0, 3);

  const metricUnitFor = (val: number) =>
    vistaActiva === 'pintadas'
      ? pluralize(val, 'pintada', lang)
      : vistaActiva === 'preparadas'
      ? pluralize(val, 'preparada', lang)
      : pluralize(val, 'piezaCarroceria', lang);

  if (datos.tecnicos.length === 0) return null;

  return (
    <div className="px-5 py-4 border-b border-[var(--line)] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-[13px] font-semibold text-[var(--ink)]">
          {lang === 'en' ? 'Panels per month' : 'Piezas por mes'}
          <span className="font-normal text-[var(--muted)]">
            {' '}· {lang === 'en' ? 'last 12 months' : 'últimos 12 meses'}
          </span>
        </h3>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={lang === 'en' ? 'Technician' : 'Técnico'}>
            {['', ...datos.tecnicos].map((n) => (
              <button
                key={n || '__todos'}
                type="button"
                onClick={() => seleccionarTecnico(n)}
                aria-pressed={tecnico === n}
                className={`px-2.5 py-1 rounded-full text-[12px] border transition-colors cursor-pointer ${
                  tecnico === n
                    ? 'bg-[var(--accent-soft)] border-[var(--field-border)] hover:bg-[var(--line)] text-[var(--ink)] font-semibold'
                    : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)] hover:border-[var(--field-border)] font-medium'
                }`}
              >
                {n || (lang === 'en' ? 'Whole workshop' : 'Todo el taller')}
              </button>
            ))}
          </div>

          {hasBothPaintAndPrep && (
            <UnderlineTabs<VistaTipo>
              items={[
                { id: 'todas', label: lang === 'en' ? 'All' : 'Todas' },
                { id: 'pintadas', label: lang === 'en' ? 'Painted' : 'Pintadas' },
                { id: 'preparadas', label: lang === 'en' ? 'Prepped' : 'Preparadas' },
              ]}
              activeId={vistaActiva}
              onChange={setVista}
              ariaLabel={lang === 'en' ? 'Role breakdown' : 'Desglose por tarea'}
              size="sm"
              hideTrackLine
            />
          )}
        </div>
      </div>

      {/* Comparación: mes elegido frente al anterior */}
      <div className="grid grid-cols-2 sm:grid-cols-4 rounded-[var(--radius-panel)] bg-[var(--surface-subtle)] overflow-hidden">
        <div className="px-3.5 py-2.5 border-r border-b sm:border-b-0 border-[var(--line-soft)]">
          <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] first-letter:uppercase">
            {nombreMes(foco)}
            {foco.clave === madridNow.monthKey && (
              <span className="normal-case tracking-normal font-medium text-[var(--accent-ink)]">
                {' '}· {lang === 'en' ? 'in progress' : 'en curso'}
              </span>
            )}
          </div>
          <div className="mt-1 font-data text-[20px] font-semibold text-[var(--ink)] tabular">
            {formatPanelCount(vFoco, lang)}{' '}
            <span className="text-[12px] font-normal text-[var(--muted)]">
              {metricUnitFor(vFoco)}
            </span>
          </div>
          {tecnico && vistaActiva === 'todas' && rowFoco.pintadas > 0 && rowFoco.preparadas > 0 && (
            <div className="mt-0.5 font-data text-[12px] text-[var(--muted)] tabular">
              {formatPanelCount(rowFoco.pintadas, lang)} {lang === 'en' ? 'paint' : 'pint'} ·{' '}
              {formatPanelCount(rowFoco.preparadas, lang)} {lang === 'en' ? 'prep' : 'prep'}
            </div>
          )}
        </div>
        <div className="px-3.5 py-2.5 border-b sm:border-b-0 sm:border-r border-[var(--line-soft)]">
          <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            {iFoco > 0 ? nombreMes(meses[iFoco - 1]) : lang === 'en' ? 'Previous month' : 'Mes anterior'}
          </div>
          <div className="mt-1 font-data text-[20px] font-semibold text-[var(--ink-secondary)] tabular">
            {vAntes === null ? '—' : formatPanelCount(vAntes, lang)}
          </div>
        </div>
        <div className="px-3.5 py-2.5 border-r border-[var(--line-soft)]">
          <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            {lang === 'en' ? 'Change' : 'Diferencia'}
          </div>
          <div
            className={`mt-1 font-data text-[20px] font-semibold tabular ${
              diff === null || diff === 0
                ? 'text-[var(--ink-secondary)]'
                : diff > 0
                ? 'text-[var(--st-ok)]'
                : 'text-[var(--st-late)]'
            }`}
          >
            {diff === null
              ? '—'
              : `${diff > 0 ? '▲ +' : diff < 0 ? '▼ ' : ''}${formatPanelCount(diff, lang)}`}
            {pct !== null && diff !== 0 && (
              <span className="text-[12px] font-medium">
                {' '}({pct > 0 ? '+' : ''}
                {formatPct(pct, lang, { maximumFractionDigits: 0 })})
              </span>
            )}
          </div>
        </div>
        <div className="px-3.5 py-2.5">
          <div className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            {lang === 'en' ? 'Monthly average' : 'Media mensual'}
          </div>
          <div className="mt-1 font-data text-[20px] font-semibold text-[var(--ink-secondary)] tabular">
            {formatNumber(media, lang, { maximumFractionDigits: 1 })}
          </div>
        </div>
      </div>

      {/* Gráfico de barras */}
      <div className="flex gap-2">
        <div className="relative w-9 h-[180px] shrink-0 font-data text-[12px] text-[var(--faint)] tabular">
          {lineas.map((v, i) => (
            <span key={i} className="absolute right-0" style={{ bottom: `${(i / 4) * 100}%`, transform: 'translateY(50%)' }}>
              {v}
            </span>
          ))}
        </div>
        <div className="flex-1 min-w-0">
          <div className="relative h-[180px]">
            {lineas.map((_, i) => (
              <div
                key={i}
                className={`absolute inset-x-0 border-t ${i === 0 ? 'border-[var(--line)]' : 'border-[var(--line-soft)]'}`}
                style={{ bottom: `${(i / 4) * 100}%` }}
              />
            ))}
            <div className="absolute inset-0 flex items-end gap-[2px]">
              {meses.map((m, i) => {
                const v = valores[i];
                const val = getMetricValue(v);
                const alto = tope ? (val / tope) * 100 : 0;
                const esFoco = i === iFoco;
                const esAntes = i === iFoco - 1;
                const piezasTxt = formatPanelCount(val, lang);
                const unitTxt = metricUnitFor(val);
                return (
                  <button
                    key={m.clave}
                    ref={(el) => {
                      barRefs.current[i] = el;
                    }}
                    type="button"
                    data-compact-control=""
                    onClick={() => seleccionarMes(m.clave)}
                    onMouseEnter={() => setEncima(i)}
                    onMouseLeave={() => setEncima(null)}
                    onFocus={() => setEncima(i)}
                    onBlur={() => setEncima(null)}
                    aria-label={`${nombreMes(m)}: ${piezasTxt} ${unitTxt}`}
                    className="relative flex-1 h-full flex flex-col justify-end items-center group outline-none"
                  >
                    {(esFoco || esAntes) && val > 0 && (
                      <span className="mb-1 font-data text-[12px] font-semibold text-[var(--ink)] tabular">
                        {piezasTxt}
                      </span>
                    )}
                    <span
                      className={`w-full max-w-[34px] rounded-t-[4px] transition-colors ${
                        esFoco
                          ? 'bg-[var(--accent)]'
                          : esAntes
                          ? 'bg-[color-mix(in_srgb,var(--accent)_55%,var(--surface))]'
                          : 'bg-[color-mix(in_srgb,var(--ink)_22%,var(--surface))] group-hover:bg-[color-mix(in_srgb,var(--ink)_38%,var(--surface))]'
                      } group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-[var(--ink)]`}
                      style={{ height: `${alto}%`, minHeight: val > 0 ? 2 : 0 }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
          {encima !== null &&
            meses[encima] &&
            typeof document !== 'undefined' &&
            (() => {
              const m = meses[encima];
              const v = valores[encima];
              const val = getMetricValue(v);
              const piezasTxt = formatPanelCount(val, lang);
              const unitTxt = metricUnitFor(val);
              const desglose = [...v.porTecnico.entries()]
                .filter(([n]) => !tecnico || n === tecnico)
                .sort((a, b) => b[1].piezas - a[1].piezas);
              return createPortal(
                <div
                  ref={tooltipRef}
                  role="tooltip"
                  style={{
                    position: 'fixed',
                    zIndex: 60,
                    top: tooltipPos ? `${tooltipPos.top}px` : 0,
                    left: tooltipPos ? `${tooltipPos.left}px` : 0,
                    visibility: tooltipPos ? 'visible' : 'hidden',
                  }}
                  className="no-print w-max max-w-[240px] px-3 py-2 rounded-[var(--radius-panel)] bg-[var(--ink)] text-[var(--surface)] text-left text-[12px] shadow-[var(--shadow-popover)] pointer-events-none"
                >
                  <span className="block font-semibold first-letter:uppercase">{nombreMes(m)}</span>
                  <span className="block font-data">
                    {piezasTxt} {unitTxt} · {formatCount(v.hojas, 'hojaCorta', lang)}
                  </span>
                  {tecnico && v.pintadas > 0 && v.preparadas > 0 && (
                    <span className="block text-[var(--surface)]/80 font-data text-[12px]">
                      {formatPanelCount(v.pintadas, lang)} {lang === 'en' ? 'paint' : 'pint'} ·{' '}
                      {formatPanelCount(v.preparadas, lang)} {lang === 'en' ? 'prep' : 'prep'}
                    </span>
                  )}
                  {!tecnico &&
                    desglose.map(([n, st]) => (
                      <span key={n} className="block text-[var(--surface)]/85">
                        {n}: <span className="font-data">{formatPanelCount(st.piezas, lang)}</span>
                        {st.pintadas > 0 && st.preparadas > 0 && (
                          <span className="font-data text-[12px] text-[var(--surface)]/75">
                            {' '}({formatPanelCount(st.pintadas, lang)}p / {formatPanelCount(st.preparadas, lang)}pr)
                          </span>
                        )}
                      </span>
                    ))}
                </div>,
                document.body
              );
            })()}
          <div className="mt-1.5 flex gap-[2px]">
            {meses.map((m, i) => (
              <span
                key={m.clave}
                className={`flex-1 text-center text-[12px] sm:text-[12px] ${
                  i === iFoco ? 'font-semibold text-[var(--ink)]' : 'text-[var(--muted)]'
                }`}
              >
                <span className="sm:hidden">{nombres[m.mes][0].toUpperCase()}</span>
                <span className="hidden sm:inline">{corto(m)}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className="text-[12px] text-[var(--faint)]">
        {lang === 'en'
          ? 'Click a month to compare it with the one before. Month = reception date of the sheet. Painted and prepped panels are counted separately.'
          : 'Pulsa un mes para compararlo con el anterior. El mes es el de la fecha de recepción de la hoja. Pintadas y preparadas se cuentan por separado.'}
      </p>
    </div>
  );
};
