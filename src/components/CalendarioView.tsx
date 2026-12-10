import React, { useEffect, useMemo, useState } from 'react';
import { CabeceraPagina } from './CabeceraPagina';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import { COPY, isoDaysAgo } from '../data/seedData';
import { CitaCalendario, Lang } from '../types/bielify';
import { Matricula } from './Matricula';

interface CalendarioViewProps {
  citas: CitaCalendario[];
  searchQuery: string;
  focusDate?: string;
  lang: Lang;
  onOpenNewCita: (defaultDate?: string) => void;
  onEditCita: (cita: CitaCalendario) => void;
  onCreateInspectionFromCita: (cita: CitaCalendario) => void;
  onDeleteCita: (id: string) => void;
}

const TIPO_LABEL: Record<CitaCalendario['tipo'], { es: string; en: string }> = {
  inspeccion: { es: 'Inspección', en: 'Inspection' },
  entrega: { es: 'Entrega', en: 'Handover' },
  carroceria: { es: 'Chapa y pintura', en: 'Bodywork' },
  mantenimiento: { es: 'Mantenimiento', en: 'Maintenance' },
};

export const CalendarioView: React.FC<CalendarioViewProps> = ({
  citas,
  searchQuery,
  focusDate,
  lang,
  onOpenNewCita,
  onEditCita,
  onCreateInspectionFromCita,
  onDeleteCita,
}) => {
  const t = COPY[lang];
  const todayIso = isoDaysAgo(0);
  const [selectedDate, setSelectedDate] = useState<string>(focusDate || todayIso);
  const [cursor, setCursor] = useState<Date>(() => {
    const base = focusDate || todayIso;
    const [y, m] = base.split('-').map(Number);
    return y && m ? new Date(y, m - 1, 1) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  });

  useEffect(() => {
    if (!focusDate) return;
    setSelectedDate(focusDate);
    const [y, m] = focusDate.split('-').map(Number);
    if (y && m) {
      setCursor(new Date(y, m - 1, 1));
    }
  }, [focusDate]);

  const q = searchQuery.trim().toLowerCase();

  const filteredCitas = useMemo(() => {
    if (!q) return citas;
    return citas.filter(
      (c) =>
        c.matricula.toLowerCase().includes(q) ||
        c.marca.toLowerCase().includes(q) ||
        c.cliente.toLowerCase().includes(q) ||
        (c.telefono || '').toLowerCase().includes(q) ||
        c.motivo.toLowerCase().includes(q) ||
        (c.notas || '').toLowerCase().includes(q)
    );
  }, [citas, q]);

  const citasByDate = useMemo(() => {
    const map = new Map<string, CitaCalendario[]>();
    filteredCitas.forEach((c) => {
      const arr = map.get(c.fecha) || [];
      arr.push(c);
      map.set(c.fecha, arr);
    });
    map.forEach((arr) => arr.sort((a, b) => a.hora.localeCompare(b.hora)));
    return map;
  }, [filteredCitas]);

  const calendarDays = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { iso: string; day: number; currentMonth: boolean }[] = [];

    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = firstWeekday - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const dt = new Date(year, month - 1, d);
      cells.push({
        iso: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
          dt.getDate()
        ).padStart(2, '0')}`,
        day: d,
        currentMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        iso: `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
        day: d,
        currentMonth: true,
      });
    }

    while (cells.length < 42) {
      const d = cells.length - firstWeekday - daysInMonth + 1;
      const dt = new Date(year, month + 1, d);
      cells.push({
        iso: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
          dt.getDate()
        ).padStart(2, '0')}`,
        day: d,
        currentMonth: false,
      });
    }

    return cells;
  }, [cursor]);

  const monthLabel = useMemo(() => {
    const s = cursor.toLocaleDateString(lang === 'en' ? 'en-GB' : 'es-ES', {
      month: 'long',
      year: 'numeric',
    });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }, [cursor, lang]);

  const selectedDayLabel = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    if (!y || !m || !d) return selectedDate;
    const s = new Date(y, m - 1, d).toLocaleDateString(lang === 'en' ? 'en-GB' : 'es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }, [selectedDate, lang]);

  const dayCitas = citasByDate.get(selectedDate) || [];
  const weekdays =
    lang === 'en'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  const shiftMonth = (delta: number) => {
    setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabecera común: título; debajo «Nueva cita» a la derecha */}
      <CabeceraPagina
        titulo={t.nav.calendario}
        descripcion={
          lang === 'en'
            ? 'Schedule vehicle drop-offs in 24-hour time. Click any appointment to edit, reschedule, or start an inspection.'
            : 'Organiza recepciones en horario europeo (24 h). Pulsa cualquier cita para editarla, cambiar la hora o abrir una inspección.'
        }
        accion={{ etiqueta: t.cta.calendario, onClick: () => onOpenNewCita(selectedDate) }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Month Grid (8 cols) */}
        <section className="lg:col-span-8 bg-[var(--surface)] border border-[var(--line)] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-4">
            <h2 className="text-[16px] font-semibold text-[var(--ink)]">{monthLabel}</h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="p-1.5 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[var(--ink-secondary)]"
                aria-label={lang === 'en' ? 'Previous month' : 'Mes anterior'}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCursor(new Date(now.getFullYear(), now.getMonth(), 1));
                  setSelectedDate(todayIso);
                }}
                className="px-3 py-1 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--ink-secondary)]"
              >
                {lang === 'en' ? 'Today' : 'Hoy'}
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="p-1.5 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[var(--ink-secondary)]"
                aria-label={lang === 'en' ? 'Next month' : 'Mes siguiente'}
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-[var(--line-soft)]">
            {weekdays.map((wd) => (
              <div
                key={wd}
                className="py-2.5 text-center text-[12px] font-medium text-[var(--muted)]"
              >
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-[var(--line-soft)]">
            {calendarDays.map((cell) => {
              const items = citasByDate.get(cell.iso) || [];
              const isSelected = cell.iso === selectedDate;
              const isToday = cell.iso === todayIso;
              return (
                <div
                  key={cell.iso}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedDate(cell.iso)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedDate(cell.iso);
                    }
                  }}
                  className={`min-h-[88px] p-2 text-left flex flex-col justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--accent-soft)]'
                      : 'hover:bg-[var(--surface-hover)]'
                  } ${!cell.currentMonth ? 'opacity-45' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-data text-[12px] w-6 h-6 rounded-md grid place-items-center tabular ${
                        isToday
                          ? 'bg-[var(--brand)] text-[var(--on-brand)] font-semibold'
                          : isSelected
                          ? 'text-[var(--accent-ink)] font-bold'
                          : 'text-[var(--ink-secondary)]'
                      }`}
                    >
                      {cell.day}
                    </span>
                    {items.length > 0 && (
                      <span className="font-data text-[11px] font-semibold text-[var(--accent-ink)] tabular">
                        {items.length}
                      </span>
                    )}
                  </div>

                  {items.length > 0 && (
                    <div className="mt-1 space-y-0.5 overflow-hidden">
                      {items.slice(0, 2).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDate(cell.iso);
                            onEditCita(c);
                          }}
                          title={`${c.hora} · ${c.matricula} · ${c.motivo}`}
                          className="w-full text-left px-1 py-0.5 -mx-1 rounded hover:bg-[var(--surface)] text-[11px] text-[var(--ink)] truncate leading-tight transition-colors block"
                        >
                          <span className="font-data text-[var(--muted)]">{c.hora}</span>{' '}
                          <span className="font-plate font-bold">{c.matricula}</span>
                        </button>
                      ))}
                      {items.length > 2 && (
                        <div className="text-[10px] text-[var(--muted)]">
                          +{items.length - 2} {lang === 'en' ? 'more' : 'más'}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Selected Day Agenda (4 cols) */}
        <aside className="lg:col-span-4 bg-[var(--surface)] border border-[var(--line)] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-[var(--ink)] truncate">
                {selectedDayLabel}
              </h2>
              <p className="text-[12px] text-[var(--muted)]">
                {dayCitas.length}{' '}
                {lang === 'en'
                  ? dayCitas.length === 1
                    ? 'appointment'
                    : 'appointments'
                  : dayCitas.length === 1
                  ? 'cita programada'
                  : 'citas programadas'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenNewCita(selectedDate)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--ink)] whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Add' : 'Añadir'}</span>
            </button>
          </div>

          {dayCitas.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-[13px] text-[var(--muted)]">
                {lang === 'en'
                  ? 'No appointments on this day.'
                  : 'Sin citas para este día.'}
              </p>
              <button
                type="button"
                onClick={() => onOpenNewCita(selectedDate)}
                className="mt-3 text-[13px] font-semibold text-[var(--accent-ink)] hover:underline"
              >
                + {lang === 'en' ? 'Schedule vehicle' : 'Programar vehículo'}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[var(--line-soft)]">
              {dayCitas.map((c) => (
                <div
                  key={c.id}
                  onClick={() => onEditCita(c)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onEditCita(c);
                    }
                  }}
                  className="@container px-5 py-4 hover:bg-[var(--surface-hover)] transition-colors cursor-pointer space-y-2"
                >
                  {/* Fila 1: hora · tipo  —  acciones a la derecha */}
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-data text-[13px] font-semibold text-[var(--ink)] tabular">
                        {c.hora}
                      </span>
                      <span className="text-[var(--faint)]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[12px] font-medium text-[var(--accent-ink)]">
                        {TIPO_LABEL[c.tipo][lang]}
                      </span>
                    </div>

                    <div
                      className="flex items-center gap-1 ml-auto shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onCreateInspectionFromCita(c)}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--ink)] transition-colors whitespace-nowrap"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5" />
                        <span>{lang === 'en' ? 'Create inspection' : 'Crear inspección'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCita(c.id)}
                        className="p-1.5 rounded-full text-[var(--faint)] hover:text-[var(--st-late)] hover:bg-[var(--surface-subtle)]"
                        aria-label={lang === 'en' ? 'Delete appointment' : 'Eliminar cita'}
                        title={lang === 'en' ? 'Delete appointment' : 'Eliminar cita'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Fila 2: matrícula y coche · cliente · teléfono.
                      En panel ancho va todo en una línea; en estrecho, cliente y
                      teléfono bajan a su propia línea (sin separador suelto). */}
                  <div className="flex flex-col gap-1 @md:flex-row @md:items-center @md:gap-2 text-[13px]">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="shrink-0">
                        <Matricula valor={c.matricula} tamano="md" />
                      </span>
                      <span className="font-medium text-[var(--ink-secondary)] truncate" title={c.marca}>
                        {c.marca}
                      </span>
                    </div>
                    {(c.cliente || c.telefono) && (
                      <div className="flex items-center gap-2 shrink-0 text-[var(--muted)]">
                        <span className="hidden @md:inline text-[var(--faint)]" aria-hidden="true">
                          ·
                        </span>
                        {c.cliente && <span className="whitespace-nowrap">{c.cliente}</span>}
                        {c.cliente && c.telefono && (
                          <span className="text-[var(--faint)]" aria-hidden="true">
                            ·
                          </span>
                        )}
                        {c.telefono && (
                          <span className="inline-flex items-center gap-1 font-data text-[12px] whitespace-nowrap">
                            <Phone className="w-3 h-3 text-[var(--faint)]" />
                            {c.telefono}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Fila 3: motivo y nota */}
                  <div className="text-[13px] text-[var(--ink)] leading-snug">
                    {c.motivo}
                  </div>

                  {c.notas && (
                    <div className="text-[12px] text-[var(--muted)] italic leading-snug">
                      “{c.notas}”
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
