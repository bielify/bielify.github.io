import React, { useMemo, useState } from 'react';
import { formatPanelCount, sumPanels } from '../data/seedData';
import { HojaTrabajo, Lang } from '../types/bielify';
import { attributeHojaWork } from '../utils/workOrderRoles';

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
}

type Mes = { clave: string; anio: number; mes: number }; // mes 0-11

const claveDe = (anio: number, mes: number) => `${anio}-${String(mes + 1).padStart(2, '0')}`;

export const PiezasPorMes: React.FC<Props> = ({ hojas, lang, selectedYear, selectedMonth }) => {
  const nombres = lang === 'en' ? MESES_EN : MESES_ES;
  const [tecnico, setTecnico] = useState<string>(''); // '' = todo el taller
  const [elegido, setElegido] = useState<string | null>(null); // mes a comparar
  const [encima, setEncima] = useState<number | null>(null);

  // Ventana de 12 meses: acaba en el mes filtrado, en diciembre del año
  // filtrado (o el mes actual si es este año) o, sin filtro, en el mes actual.
  const meses: Mes[] = useMemo(() => {
    const hoy = new Date();
    let anio = hoy.getFullYear();
    let mes = hoy.getMonth();
    if (selectedYear) {
      anio = Number(selectedYear);
      if (selectedMonth) mes = Number(selectedMonth) - 1;
      else if (anio !== hoy.getFullYear()) mes = 11;
    }
    const out: Mes[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(anio, mes - i, 1);
      out.push({ clave: claveDe(d.getFullYear(), d.getMonth()), anio: d.getFullYear(), mes: d.getMonth() });
    }
    return out;
  }, [selectedYear, selectedMonth]);

  // Piezas y hojas por mes y técnico (desglosando cada función por separado)
  const datos = useMemo(() => {
    const porMes = new Map<string, { piezas: number; hojas: number; porTecnico: Map<string, number> }>();
    meses.forEach((m) => porMes.set(m.clave, { piezas: 0, hojas: 0, porTecnico: new Map() }));
    const totalTecnico = new Map<string, number>();
    hojas.forEach((h) => {
      const fila = porMes.get((h.fechaRecepcion || '').slice(0, 7));
      if (!fila) return;
      const attrs = attributeHojaWork(h);
      const perTechThisHoja = new Map<string, number>();
      for (const a of attrs) {
        perTechThisHoja.set(a.name, (perTechThisHoja.get(a.name) || 0) + a.panels);
      }
      perTechThisHoja.forEach((pCount, nombre) => {
        fila.porTecnico.set(nombre, (fila.porTecnico.get(nombre) || 0) + pCount);
        totalTecnico.set(nombre, (totalTecnico.get(nombre) || 0) + pCount);
      });
      if (!tecnico) {
        fila.piezas += sumPanels(h.piezas);
        fila.hojas += 1;
      } else if (perTechThisHoja.has(tecnico)) {
        fila.piezas += perTechThisHoja.get(tecnico)!;
        fila.hojas += 1;
      }
    });
    const tecnicos = [...totalTecnico.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n);
    return { porMes, tecnicos };
  }, [hojas, meses, tecnico]);

  const valores = meses.map((m) => datos.porMes.get(m.clave)!);
  const maximo = Math.max(...valores.map((v) => v.piezas), 0);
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
  const vFoco = valores[iFoco].piezas;
  const vAntes = iFoco > 0 ? valores[iFoco - 1].piezas : null;
  const diff = vAntes === null ? null : vFoco - vAntes;
  const pct = vAntes ? Math.round(((vFoco - vAntes) / vAntes) * 100) : null;
  const total12 = valores.reduce((s, v) => s + v.piezas, 0);
  const media = total12 / 12;

  const nombreMes = (m: Mes) => `${nombres[m.mes]} ${m.anio}`;
  const corto = (m: Mes) => nombres[m.mes].slice(0, 3);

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
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={lang === 'en' ? 'Technician' : 'Técnico'}>
          {['', ...datos.tecnicos].map((n) => (
            <button
              key={n || '__todos'}
              type="button"
              onClick={() => setTecnico(n)}
              aria-pressed={tecnico === n}
              className={`px-2.5 py-1 rounded-full text-[12px] font-semibold border transition-colors ${
                tecnico === n
                  ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--surface)]'
                  : 'border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              {n || (lang === 'en' ? 'Whole workshop' : 'Todo el taller')}
            </button>
          ))}
        </div>
      </div>

      {/* Comparación: mes elegido frente al anterior */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-[var(--line)] border border-[var(--line)] rounded-lg overflow-hidden">
        <div className="bg-[var(--surface)] px-3.5 py-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)] first-letter:uppercase">
            {nombreMes(foco)}
            {foco.clave === claveDe(new Date().getFullYear(), new Date().getMonth()) && (
              <span className="normal-case tracking-normal font-medium text-[var(--accent-ink)]">
                {' '}· {lang === 'en' ? 'in progress' : 'en curso'}
              </span>
            )}
          </div>
          <div className="mt-1 font-data text-[20px] font-semibold text-[var(--ink)] tabular">
            {formatPanelCount(vFoco, lang)}{' '}
            <span className="text-[12px] font-normal text-[var(--muted)]">
              {lang === 'en' ? 'panels' : 'piezas'}
            </span>
          </div>
        </div>
        <div className="bg-[var(--surface)] px-3.5 py-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            {iFoco > 0 ? nombreMes(meses[iFoco - 1]) : lang === 'en' ? 'Previous month' : 'Mes anterior'}
          </div>
          <div className="mt-1 font-data text-[20px] font-semibold text-[var(--ink-secondary)] tabular">
            {vAntes === null ? '—' : formatPanelCount(vAntes, lang)}
          </div>
        </div>
        <div className="bg-[var(--surface)] px-3.5 py-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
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
              <span className="text-[12px] font-medium"> ({pct > 0 ? '+' : ''}{pct} %)</span>
            )}
          </div>
        </div>
        <div className="bg-[var(--surface)] px-3.5 py-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
            {lang === 'en' ? 'Monthly average' : 'Media mensual'}
          </div>
          <div className="mt-1 font-data text-[20px] font-semibold text-[var(--ink-secondary)] tabular">
            {media.toLocaleString(lang === 'en' ? 'en-GB' : 'es-ES', { maximumFractionDigits: 1 })}
          </div>
        </div>
      </div>

      {/* Gráfico de barras */}
      <div className="flex gap-2">
        <div className="relative w-6 h-[180px] shrink-0 font-data text-[10px] text-[var(--faint)] tabular">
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
                const alto = tope ? (v.piezas / tope) * 100 : 0;
                const esFoco = i === iFoco;
                const esAntes = i === iFoco - 1;
                const desglose = [...v.porTecnico.entries()]
                  .filter(([n]) => !tecnico || n === tecnico)
                  .sort((a, b) => b[1] - a[1]);
                const piezasTxt = formatPanelCount(v.piezas, lang);
                return (
                  <button
                    key={m.clave}
                    type="button"
                    onClick={() => setElegido(m.clave)}
                    onMouseEnter={() => setEncima(i)}
                    onMouseLeave={() => setEncima(null)}
                    onFocus={() => setEncima(i)}
                    onBlur={() => setEncima(null)}
                    aria-label={`${nombreMes(m)}: ${piezasTxt} ${lang === 'en' ? 'panels' : 'piezas'}`}
                    className="relative flex-1 h-full flex flex-col justify-end items-center group outline-none"
                  >
                    {(esFoco || esAntes) && v.piezas > 0 && (
                      <span className="mb-1 font-data text-[11px] font-semibold text-[var(--ink)] tabular">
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
                      style={{ height: `${alto}%`, minHeight: v.piezas > 0 ? 2 : 0 }}
                    />
                    {encima === i && (
                      <span
                        role="tooltip"
                        className={`absolute bottom-full mb-2 z-10 w-max max-w-[200px] px-3 py-2 rounded-lg bg-[var(--ink)] text-[var(--surface)] text-left text-[12px] shadow-lg pointer-events-none ${
                          i < 2 ? 'left-0' : i > 9 ? 'right-0' : 'left-1/2 -translate-x-1/2'
                        }`}
                      >
                        <span className="block font-semibold first-letter:uppercase">{nombreMes(m)}</span>
                        <span className="block font-data">
                          {piezasTxt} {lang === 'en' ? 'panels' : 'piezas'} · {v.hojas}{' '}
                          {lang === 'en' ? (v.hojas === 1 ? 'sheet' : 'sheets') : v.hojas === 1 ? 'hoja' : 'hojas'}
                        </span>
                        {!tecnico &&
                          desglose.map(([n, c]) => (
                            <span key={n} className="block opacity-80">
                              {n}: <span className="font-data">{formatPanelCount(c, lang)}</span>
                            </span>
                          ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="mt-1.5 flex gap-[2px]">
            {meses.map((m, i) => (
              <span
                key={m.clave}
                className={`flex-1 text-center text-[10px] sm:text-[11px] ${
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
      <p className="text-[11px] text-[var(--faint)]">
        {lang === 'en'
          ? 'Click a month to compare it with the one before. Month = reception date of the sheet.'
          : 'Pulsa un mes para compararlo con el anterior. El mes es el de la fecha de recepción de la hoja.'}
      </p>
    </div>
  );
};
