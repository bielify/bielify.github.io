import React, { useEffect, useMemo, useState } from 'react';
import { CabeceraPagina, claseBotonSecundario } from './CabeceraPagina';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  File as FileIcon,
  MessageSquare,
  Phone,
  Plus,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { COPY } from '../data/seedData';
import { CitaCalendario, Lang } from '../types/bielify';
import { formatCount } from '../utils/format';
import {
  buildAppointmentWaMessage,
  buildWhatsAppUrl,
  plateMatchesQuery,
} from '../utils/companion';
import {
  addDaysToIso,
  getMadridHour,
  getSpanishHoliday,
  mondayOfIso,
  todayMadridIso,
} from '../utils/madridDate';
import { InlineTipView } from '../tipkit';
import { Matricula } from './Matricula';
import { UnderlineTabs } from './UnderlineTabs';

interface CalendarioViewProps {
  citas: CitaCalendario[];
  searchQuery: string;
  focusDate?: string;
  workshopName: string;
  lang: Lang;
  onOpenNewCita: (
    defaultDate?: string,
    defaultHora?: string,
    defaultTipo?: CitaCalendario['tipo']
  ) => void;
  onEditCita: (cita: CitaCalendario) => void;
  onCreateInspectionFromCita: (cita: CitaCalendario) => void;
  onOpenVehicle: (plate: string) => void;
  onDeleteCita: (id: string) => void;
}

type Vista = 'ano' | 'mes' | 'semana' | 'dia';

const TIPO_LABEL: Record<CitaCalendario['tipo'], { es: string; en: string }> = {
  inspeccion: { es: 'Inspección', en: 'Inspection' },
  entrega: { es: 'Entrega', en: 'Handover' },
  carroceria: { es: 'Chapa y pintura', en: 'Bodywork' },
  mantenimiento: { es: 'Mantenimiento', en: 'Maintenance' },
  nota: { es: 'Nota', en: 'Note' },
};

const VISTAS: { id: Vista; es: string; en: string }[] = [
  { id: 'ano', es: 'Año', en: 'Year' },
  { id: 'mes', es: 'Mes', en: 'Month' },
  { id: 'semana', es: 'Semana', en: 'Week' },
  { id: 'dia', es: 'Día', en: 'Day' },
];

const CLAVE_VISTA = 'bielify_calendario_vista';

// ---------- Fechas (fuente única en Europe/Madrid, formato YYYY-MM-DD) ----------
const toIso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromIso = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y || 1970, (m || 1) - 1, d || 1);
};
const addDays = (iso: string, n: number) => addDaysToIso(iso, n);
const lunesDe = (iso: string) => mondayOfIso(iso);
const capitalizar = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const leerVista = (): Vista => {
  try {
    const v = localStorage.getItem(CLAVE_VISTA);
    return v === 'ano' || v === 'semana' || v === 'dia' ? v : 'mes';
  } catch {
    return 'mes';
  }
};

// ---------- Tarjeta de cita o nota (panel del día y vista Día) ----------
const TarjetaCita: React.FC<{
  c: CitaCalendario;
  workshopName: string;
  lang: Lang;
  className: string;
  compact?: boolean;
  onEdit: (c: CitaCalendario) => void;
  onDelete: (id: string) => void;
  onCreateInspection: (c: CitaCalendario) => void;
  onOpenVehicle: (plate: string) => void;
}> = ({
  c,
  workshopName,
  lang,
  className,
  compact = false,
  onEdit,
  onDelete,
  onCreateInspection,
  onOpenVehicle,
}) => {
  const isNota = c.tipo === 'nota';
  return (
    <div
      onClick={() => onEdit(c)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onEdit(c);
        }
      }}
      className={`space-y-2.5 transition-colors cursor-pointer ${className}`}
    >
      {/* 1. Header bar: time + type indicator on left, subtle delete on right */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-data text-[12.5px] font-bold text-[var(--ink)] tabular">
            {c.hora || (lang === 'en' ? 'All day' : 'Todo el día')}
          </span>
          <span className="text-[var(--faint)]">·</span>
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-secondary)] whitespace-nowrap">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isNota ? 'bg-[var(--sig-warn)]' : 'bg-[var(--sig-act)]'
              }`}
            />
            {TIPO_LABEL[c.tipo][lang]}
          </span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(c.id);
          }}
          onKeyDown={(e) => e.stopPropagation()}
          className="p-1.5 -mr-1.5 rounded-full text-[var(--faint)] hover:text-[var(--st-late)] hover:bg-[var(--surface-subtle)] shrink-0 transition-colors cursor-pointer"
          aria-label={
            isNota
              ? lang === 'en'
                ? 'Delete note'
                : 'Eliminar nota'
              : lang === 'en'
              ? 'Delete appointment'
              : 'Eliminar cita'
          }
          title={
            isNota
              ? lang === 'en'
                ? 'Delete note'
                : 'Eliminar nota'
              : lang === 'en'
              ? 'Delete appointment'
              : 'Eliminar cita'
          }
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {isNota ? (
        <>
          <div className="space-y-2">
            <div className="text-[13.5px] font-medium text-[var(--ink)] leading-relaxed whitespace-pre-wrap">
              {c.motivo}
            </div>
            {(c.matricula || c.marca) && (
              <div className="flex flex-wrap items-center gap-2">
                {c.matricula && <Matricula valor={c.matricula} tamano="sm" />}
                {c.marca && (
                  <span className="text-[12.5px] font-medium text-[var(--ink-secondary)] truncate">
                    {c.marca}
                  </span>
                )}
              </div>
            )}
          </div>

          {c.matricula && (
            <div
              className="pt-2.5 border-t border-[var(--line-soft)] flex flex-wrap items-center gap-2"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenVehicle(c.matricula);
                }}
                className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)] transition-colors whitespace-nowrap cursor-pointer"
                title={lang === 'en' ? 'Open vehicle dossier' : 'Abrir ficha del vehículo'}
              >
                <FileIcon className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>{lang === 'en' ? 'Dossier' : 'Ficha'}</span>
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          {/* 2. Vehicle + Client structured identity block */}
          {compact ? (
            <div className="space-y-1.5">
              <div className="space-y-1">
                <Matricula valor={c.matricula} tamano="md" />
                <div className="text-[14px] font-semibold text-[var(--ink)] leading-snug">
                  {c.marca}
                </div>
              </div>

              {(c.cliente || c.telefono) && (
                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[12px]">
                  <span
                    className="font-medium text-[var(--ink-secondary)] truncate min-w-0"
                    title={c.cliente}
                  >
                    {c.cliente || '—'}
                  </span>
                  {c.telefono && (
                    <span className="inline-flex items-center gap-1 font-data text-[var(--muted)] tabular whitespace-nowrap shrink-0">
                      <Phone className="w-3 h-3 text-[var(--faint)] shrink-0" />
                      <span>{c.telefono}</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="shrink-0">
                  <Matricula valor={c.matricula} tamano="md" />
                </span>
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-[var(--ink)] leading-snug truncate">
                    {c.marca}
                  </div>
                  {(c.cliente || c.telefono) && (
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12.5px] text-[var(--muted)]">
                      {c.cliente && (
                        <span className="font-medium text-[var(--ink-secondary)]">
                          {c.cliente}
                        </span>
                      )}
                      {c.telefono && (
                        <span className="inline-flex items-center gap-1 font-data tabular whitespace-nowrap">
                          <Phone className="w-3 h-3 text-[var(--faint)] shrink-0" />
                          <span>{c.telefono}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 3. Reason & notes */}
          <div className="space-y-0.5">
            <div className="text-[13px] font-medium text-[var(--ink)] leading-snug">
              {c.motivo}
            </div>
            {c.notas && (
              <div className="text-[12px] text-[var(--muted)] italic leading-snug">
                “{c.notas}”
              </div>
            )}
          </div>

          {/* 4. Clean aligned action footer */}
          <div
            className={`pt-2.5 border-t border-[var(--line-soft)] ${
              compact ? 'space-y-2' : 'flex flex-wrap items-center gap-2'
            }`}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => onCreateInspection(c)}
              className={`inline-flex items-center justify-center gap-1.5 h-8 px-3.5 rounded-full bg-[var(--accent-soft)] border border-[var(--field-border)] hover:bg-[var(--line)] text-[var(--ink)] text-[12px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                compact ? 'w-full' : ''
              }`}
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Create inspection' : 'Crear inspección'}</span>
            </button>

            <div className={compact ? 'grid grid-cols-2 gap-2' : 'contents'}>
              <a
                href={buildWhatsAppUrl(
                  c.telefono,
                  buildAppointmentWaMessage(c, workshopName, lang)
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--ink)] transition-colors whitespace-nowrap"
                title={lang === 'en' ? 'Send WhatsApp reminder' : 'Recordatorio por WhatsApp'}
              >
                <MessageSquare className="w-3.5 h-3.5 text-[var(--st-ok)]" />
                <span>WhatsApp</span>
              </a>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenVehicle(c.matricula);
                }}
                className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)] transition-colors whitespace-nowrap cursor-pointer"
                title={lang === 'en' ? 'Open vehicle dossier' : 'Abrir ficha del vehículo'}
              >
                <FileIcon className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>{lang === 'en' ? 'Dossier' : 'Ficha'}</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export const CalendarioView: React.FC<CalendarioViewProps> = ({
  citas,
  searchQuery,
  focusDate,
  workshopName,
  lang,
  onOpenNewCita,
  onEditCita,
  onCreateInspectionFromCita,
  onOpenVehicle,
  onDeleteCita,
}) => {
  const t = COPY[lang];
  const locale = lang === 'en' ? 'en-GB' : 'es-ES';
  const todayIso = todayMadridIso();
  const [vista, setVistaState] = useState<Vista>(leerVista);
  const [selectedDate, setSelectedDate] = useState<string>(focusDate || todayIso);
  const [cursor, setCursor] = useState<Date>(() => {
    const d = fromIso(focusDate || todayIso);
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const irAFecha = (iso: string) => {
    setSelectedDate(iso);
    const d = fromIso(iso);
    setCursor(new Date(d.getFullYear(), d.getMonth(), 1));
  };

  const setVista = (v: Vista) => {
    setVistaState(v);
    // Al volver a «Mes», enseñar el mes del día que se estaba mirando
    const d = fromIso(selectedDate);
    setCursor(new Date(d.getFullYear(), d.getMonth(), 1));
    try {
      localStorage.setItem(CLAVE_VISTA, v);
    } catch {
      /* sin almacenamiento: la vista no se recuerda */
    }
  };

  useEffect(() => {
    if (focusDate) irAFecha(focusDate);
  }, [focusDate]);

  const q = searchQuery.trim().toLowerCase();

  const filteredCitas = useMemo(() => {
    if (!q) return citas;
    return citas.filter(
      (c) =>
        plateMatchesQuery(c.matricula, q) ||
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

  // ---------- Mes: cuadrícula de 6 semanas ----------
  const calendarDays = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const inicio = lunesDe(toIso(new Date(year, month, 1)));
    return Array.from({ length: 42 }, (_, i) => {
      const iso = addDays(inicio, i);
      const d = fromIso(iso);
      return { iso, day: d.getDate(), currentMonth: d.getMonth() === month };
    });
  }, [cursor]);

  // ---------- Semana: lunes a domingo del día seleccionado ----------
  const weekDays = useMemo(() => {
    const lunes = lunesDe(selectedDate);
    return Array.from({ length: 7 }, (_, i) => addDays(lunes, i));
  }, [selectedDate]);

  const periodoLabel = useMemo(() => {
    if (vista === 'ano') {
      return String(cursor.getFullYear());
    }
    if (vista === 'mes') {
      return capitalizar(cursor.toLocaleDateString(locale, { month: 'long', year: 'numeric' }));
    }
    if (vista === 'dia') {
      return capitalizar(
        fromIso(selectedDate).toLocaleDateString(locale, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })
      );
    }
    const a = fromIso(weekDays[0]);
    const b = fromIso(weekDays[6]);
    if (a.getMonth() === b.getMonth()) {
      const mes = b.toLocaleDateString(locale, { month: 'long' });
      return lang === 'en'
        ? `${a.getDate()}–${b.getDate()} ${mes} ${b.getFullYear()}`
        : `${a.getDate()}–${b.getDate()} de ${mes} de ${b.getFullYear()}`;
    }
    const corto = (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    return `${corto(a)} – ${corto(b)} ${b.getFullYear()}`;
  }, [vista, cursor, selectedDate, weekDays, locale, lang]);

  // Versión corta del periodo para pantallas estrechas (móvil)
  const periodoCorto = useMemo(() => {
    const corto = (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'short' }).replace('.', '');
    if (vista === 'ano' || vista === 'mes') return periodoLabel;
    if (vista === 'dia') {
      const d = fromIso(selectedDate);
      return capitalizar(`${d.toLocaleDateString(locale, { weekday: 'short' }).replace('.', '')}, ${corto(d)}`);
    }
    const a = fromIso(weekDays[0]);
    const b = fromIso(weekDays[6]);
    return a.getMonth() === b.getMonth() ? `${a.getDate()}–${corto(b)}` : `${corto(a)} – ${corto(b)}`;
  }, [vista, periodoLabel, selectedDate, weekDays, locale]);

  const selectedDayLabel = useMemo(
    () =>
      capitalizar(
        fromIso(selectedDate).toLocaleDateString(locale, {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })
      ),
    [selectedDate, locale]
  );

  const dayCitas = citasByDate.get(selectedDate) || [];
  const selectedHoliday = getSpanishHoliday(selectedDate);
  const holidayTag = lang === 'en' ? 'Public holiday' : 'Festivo nacional';
  const weekdays =
    lang === 'en'
      ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
      : ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  const mover = (delta: number) => {
    if (vista === 'ano') {
      setCursor((prev) => new Date(prev.getFullYear() + delta, prev.getMonth(), 1));
    } else if (vista === 'mes') {
      setCursor((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
    } else {
      irAFecha(addDays(selectedDate, delta * (vista === 'semana' ? 7 : 1)));
    }
  };

  const etiquetaMover = (delta: number) => {
    const en = lang === 'en';
    if (vista === 'ano') return delta < 0 ? (en ? 'Previous year' : 'Año anterior') : en ? 'Next year' : 'Año siguiente';
    if (vista === 'mes') return delta < 0 ? (en ? 'Previous month' : 'Mes anterior') : en ? 'Next month' : 'Mes siguiente';
    if (vista === 'semana') return delta < 0 ? (en ? 'Previous week' : 'Semana anterior') : en ? 'Next week' : 'Semana siguiente';
    return delta < 0 ? (en ? 'Previous day' : 'Día anterior') : en ? 'Next day' : 'Día siguiente';
  };

  // ---------- Día: franjas de una hora (8:00–19:00, o más si hay citas fuera) ----------
  const horasDia = useMemo(() => {
    const horas = dayCitas.map((c) => parseInt(c.hora, 10)).filter((h) => !Number.isNaN(h));
    const desde = Math.min(8, ...horas);
    const hasta = Math.max(19, ...horas);
    return Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);
  }, [dayCitas]);
  const horaActual = getMadridHour();

  const tarjetaProps = {
    workshopName,
    lang,
    onEdit: onEditCita,
    onDelete: onDeleteCita,
    onCreateInspection: onCreateInspectionFromCita,
    onOpenVehicle,
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabecera común: título a la izquierda, «Nueva nota» + «Nueva cita» a la derecha */}
      <CabeceraPagina
        titulo={t.nav.calendario}
        accionesExtra={
          <button
            type="button"
            onClick={() => onOpenNewCita(selectedDate, '', 'nota')}
            className={claseBotonSecundario}
          >
            <StickyNote className="w-4 h-4 text-[var(--st-warn)] shrink-0" />
            <span>{lang === 'en' ? 'New note' : 'Nueva nota'}</span>
          </button>
        }
        accion={{ etiqueta: t.cta.calendario, onClick: () => onOpenNewCita(selectedDate) }}
      />

      <InlineTipView tipId="calendario.to_inspection" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          className={`${
            vista === 'mes' ? 'lg:col-span-8' : 'lg:col-span-12'
          } tarjeta tarjeta-sin-inset group overflow-hidden`}
        >
          {/* Cabecera interior del calendario: periodo, selector Año/Mes/Semana/Día y navegación */}
          <div className="px-5 py-3.5 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[16px] font-semibold text-[var(--ink)] min-w-0 truncate" title={periodoLabel}>
              <span className="sm:hidden">{periodoCorto}</span>
              <span className="hidden sm:inline">{periodoLabel}</span>
            </h2>

            <div className="flex flex-wrap items-center gap-2.5 min-w-0 max-w-full">
              {/* Menú interior de escala: Año / Mes / Semana / Día */}
              <UnderlineTabs
                items={VISTAS.map((v) => ({ id: v.id, label: v[lang] }))}
                activeId={vista}
                onChange={setVista}
                ariaLabel={lang === 'en' ? 'Calendar view' : 'Vista del calendario'}
                size="sm"
                hideTrackLine
              />

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => mover(-1)}
                  className="p-1.5 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[var(--ink-secondary)]"
                  aria-label={etiquetaMover(-1)}
                  title={etiquetaMover(-1)}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => irAFecha(todayIso)}
                  className="px-3 py-1 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--ink-secondary)]"
                >
                  {lang === 'en' ? 'Today' : 'Hoy'}
                </button>
                <button
                  type="button"
                  onClick={() => mover(1)}
                  className="p-1.5 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[var(--ink-secondary)]"
                  aria-label={etiquetaMover(1)}
                  title={etiquetaMover(1)}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* ===================== AÑO (12 meses) ===================== */}
          {vista === 'ano' && (() => {
            const year = cursor.getFullYear();
            const wdShort =
              lang === 'en'
                ? ['M', 'T', 'W', 'T', 'F', 'S', 'S']
                : ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
            return (
              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {Array.from({ length: 12 }, (_, mIdx) => {
                  const first = new Date(year, mIdx, 1);
                  const monthTitle = capitalizar(first.toLocaleDateString(locale, { month: 'long' }));
                  const startIso = lunesDe(toIso(first));
                  const cells = Array.from({ length: 42 }, (_, i) => {
                    const iso = addDays(startIso, i);
                    const d = fromIso(iso);
                    return { iso, day: d.getDate(), inMonth: d.getMonth() === mIdx };
                  });
                  const monthPrefix = `${year}-${String(mIdx + 1).padStart(2, '0')}-`;
                  const monthCount = filteredCitas.filter((c) => c.fecha.startsWith(monthPrefix)).length;

                  return (
                    <div
                      key={mIdx}
                      className="rounded-[8px] bg-[var(--surface)] border border-[var(--line)] p-3.5 flex flex-col gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setCursor(new Date(year, mIdx, 1));
                          setSelectedDate(toIso(new Date(year, mIdx, 1)));
                          setVista('mes');
                        }}
                        className="flex items-center justify-between gap-2 text-left group"
                      >
                        <span className="text-[14px] font-semibold text-[var(--ink)] group-hover:text-[var(--accent)] transition-colors">
                          {monthTitle}
                        </span>
                        {monthCount > 0 && (
                          <span className="font-data text-[12px] font-semibold text-[var(--accent-ink)] bg-[var(--accent-soft)] px-2 py-0.5 rounded-full tabular">
                            {monthCount}
                          </span>
                        )}
                      </button>

                      <div className="grid grid-cols-7 text-center text-[12px] font-medium text-[var(--faint)]">
                        {wdShort.map((w, wi) => (
                          <span key={wi} className="py-0.5">{w}</span>
                        ))}
                      </div>

                      <div className="grid grid-cols-7 gap-y-0.5 text-center">
                        {cells.map((cell) => {
                          const count = (citasByDate.get(cell.iso) || []).length;
                          const isToday = cell.iso === todayIso;
                          const holiday = cell.inMonth ? getSpanishHoliday(cell.iso) : null;
                          const titleParts: string[] = [];
                          if (holiday) {
                            const [y, m, d] = cell.iso.split('-');
                            titleParts.push(`${d}/${m}/${y} — ${holiday[lang]}`);
                          }
                          if (count > 0) {
                            titleParts.push(formatCount(count, 'cita', lang));
                          }
                          return (
                            <button
                              key={cell.iso}
                              type="button"
                              data-calendar-mini-day
                              onClick={() => {
                                irAFecha(cell.iso);
                                setVista(count > 0 ? 'dia' : 'mes');
                              }}
                              className={`min-h-[44px] w-full md:min-h-0 md:h-6 md:w-6 mx-auto rounded-full text-[12px] font-data tabular flex flex-col items-center justify-center relative transition-colors ${
                                !cell.inMonth
                                  ? 'text-[var(--faint)]'
                                  : isToday
                                  ? 'bg-[var(--brand)] text-[var(--on-brand)] font-semibold'
                                  : holiday
                                  ? count > 0
                                    ? 'bg-[var(--st-late-bg)] text-[var(--st-late)] font-semibold hover:bg-[var(--brand)] hover:text-[var(--on-brand)]'
                                    : 'bg-[var(--st-late-bg)] text-[var(--st-late)] font-semibold hover:bg-[var(--surface-subtle)]'
                                  : count > 0
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent-ink)] font-semibold hover:bg-[var(--brand)] hover:text-[var(--on-brand)]'
                                  : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
                              }`}
                              title={titleParts.length > 0 ? titleParts.join(' · ') : undefined}
                            >
                              {cell.day}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {/* ===================== MES ===================== */}
          {vista === 'mes' && (
            <>
              <div className="grid grid-cols-7 border-b border-[var(--line-soft)]">
                {weekdays.map((wd) => (
                  <div key={wd} className="py-2.5 text-center text-[12px] font-medium text-[var(--muted)]">
                    {wd}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-px bg-[var(--line-soft)]">
                {calendarDays.map((cell) => {
                  const items = citasByDate.get(cell.iso) || [];
                  const isSelected = cell.iso === selectedDate;
                  const isToday = cell.iso === todayIso;
                  const holiday = getSpanishHoliday(cell.iso);
                  return (
                    <div
                      key={cell.iso}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedDate(cell.iso)}
                      onDoubleClick={() => {
                        setSelectedDate(cell.iso);
                        setVista('dia');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedDate(cell.iso);
                        }
                      }}
                      title={holiday ? `${holidayTag} · ${holiday[lang]}` : undefined}
                      className={`min-w-0 min-h-[88px] p-2 text-left flex flex-col justify-between transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--accent-soft)]'
                          : !cell.currentMonth
                          ? 'bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)]'
                          : 'bg-[var(--surface)] hover:bg-[var(--surface-hover)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            className={`font-data text-[12px] w-6 h-6 rounded-[8px] grid place-items-center tabular shrink-0 ${
                              isToday
                                ? 'bg-[var(--brand)] text-[var(--on-brand)] font-semibold'
                                : isSelected
                                ? 'text-[var(--accent-ink)] font-bold'
                                : holiday
                                ? `text-[var(--st-late)] font-semibold${!cell.currentMonth ? ' opacity-60' : ''}`
                                : !cell.currentMonth
                                ? 'text-[var(--faint)]'
                                : 'text-[var(--ink-secondary)]'
                            }`}
                          >
                            {cell.day}
                          </span>
                          {holiday && (isSelected || isToday) && (
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[var(--sig-late)] shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        {items.length > 0 && (
                          <span className="font-data text-[12px] font-semibold text-[var(--accent-ink)] tabular">
                            {items.length}
                          </span>
                        )}
                      </div>

                      {(holiday || items.length > 0) && (
                        <div
                          className={`mt-1 space-y-0.5 overflow-hidden ${
                            items.length === 0 ? 'hidden sm:block' : ''
                          }`}
                        >
                          {holiday && (
                            <div
                              className={`hidden sm:flex items-center gap-1 text-[12px] font-medium text-[var(--st-late)] leading-tight${
                                !cell.currentMonth ? ' opacity-60' : ''
                              }`}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-[var(--sig-late)] shrink-0"
                                aria-hidden="true"
                              />
                              <span className="truncate">{holiday[lang]}</span>
                            </div>
                          )}
                          {items.slice(0, 2).map((c) => {
                            const isNota = c.tipo === 'nota';
                            return (
                              <button
                                key={c.id}
                                type="button"
                                data-compact-control=""
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedDate(cell.iso);
                                  onEditCita(c);
                                }}
                                title={
                                  isNota
                                    ? `${c.hora ? `${c.hora} · ` : ''}${
                                        c.matricula ? `${c.matricula} · ` : ''
                                      }${c.motivo}`
                                    : `${c.hora} · ${c.matricula} · ${c.motivo}`
                                }
                                className="w-full text-left px-1 py-0.5 -mx-1 rounded hover:bg-[var(--surface)] text-[12px] text-[var(--ink)] truncate leading-tight transition-colors flex items-center gap-1"
                              >
                                {isNota && (
                                  <span
                                    className="w-1.5 h-1.5 rounded-full bg-[var(--sig-warn)] shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                                {c.hora && (
                                  <span className="font-data text-[var(--muted)] shrink-0">
                                    {c.hora}
                                  </span>
                                )}
                                {c.matricula ? (
                                  <span className="font-plate font-bold truncate">
                                    {c.matricula}
                                  </span>
                                ) : (
                                  <span className="font-medium truncate">{c.motivo}</span>
                                )}
                              </button>
                            );
                          })}
                          {items.length > 2 && (
                            <div className="text-[12px] text-[var(--muted)]">
                              +{items.length - 2} {lang === 'en' ? 'more' : 'más'}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* ===================== SEMANA ===================== */}
          {vista === 'semana' && (
            <div className="grid grid-cols-1 md:grid-cols-7 divide-y md:divide-y-0 md:divide-x divide-[var(--line-soft)]">
              {weekDays.map((iso, i) => {
                const items = citasByDate.get(iso) || [];
                const isSelected = iso === selectedDate;
                const isToday = iso === todayIso;
                const holiday = getSpanishHoliday(iso);
                return (
                  <div key={iso} className={`flex flex-col min-w-0 md:min-h-[460px] ${isSelected ? 'bg-[var(--accent-soft)]' : ''}`}>
                    {/* Cabecera del día: un clic lo abre en la vista Día */}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(iso);
                        setVista('dia');
                      }}
                      title={
                        holiday
                          ? `${holidayTag} · ${holiday[lang]}`
                          : lang === 'en'
                          ? 'Open day'
                          : 'Ver el día'
                      }
                      className={`flex md:flex-col items-center md:items-stretch gap-2 md:gap-1 px-3 py-2.5 text-left md:text-center md:border-b border-[var(--line-soft)] hover:bg-[var(--surface-hover)] transition-colors ${items.length > 0 ? 'border-b' : ''}`}
                    >
                      <span className="text-[12px] font-medium text-[var(--muted)] shrink-0">{weekdays[i]}</span>
                      <span className="md:mx-auto shrink-0">
                        <span
                          className={`font-data text-[13px] w-7 h-7 rounded-[8px] grid place-items-center tabular ${
                            isToday
                              ? 'bg-[var(--brand)] text-[var(--on-brand)] font-semibold'
                              : holiday
                              ? 'text-[var(--st-late)] font-bold'
                              : isSelected
                              ? 'text-[var(--accent-ink)] font-bold'
                              : 'text-[var(--ink)] font-semibold'
                          }`}
                        >
                          {fromIso(iso).getDate()}
                        </span>
                      </span>
                      {holiday && (
                        <span className="inline-flex items-center md:justify-center gap-1 min-w-0 text-[12px] font-medium text-[var(--st-late)] leading-tight">
                          <span
                            className="w-1.5 h-1.5 rounded-full bg-[var(--sig-late)] shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{holiday[lang]}</span>
                        </span>
                      )}
                      {items.length > 0 && (
                        <span className="ml-auto md:hidden font-data text-[12px] font-semibold text-[var(--accent-ink)] tabular shrink-0">
                          {items.length}
                        </span>
                      )}
                    </button>

                    <div className={`p-2 space-y-1.5 flex-1 ${items.length === 0 ? 'hidden md:block' : ''}`}>
                      {items.map((c) => {
                        const isNota = c.tipo === 'nota';
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              setSelectedDate(iso);
                              onEditCita(c);
                            }}
                            title={
                              isNota
                                ? `${c.hora ? `${c.hora} · ` : ''}${
                                    c.matricula ? `${c.matricula} · ` : ''
                                  }${c.motivo}`
                                : `${c.hora} · ${c.matricula} · ${c.marca} · ${c.motivo}`
                            }
                            className="w-full text-left rounded-lg border border-[var(--line)] bg-[var(--surface)] hover:border-[var(--field-border)] px-2.5 py-2 transition-all space-y-1"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                  isNota ? 'bg-[var(--sig-warn)]' : 'bg-[var(--sig-act)]'
                                }`}
                                aria-hidden="true"
                              />
                              {c.hora && (
                                <span className="font-data text-[12px] font-semibold text-[var(--ink)] tabular">
                                  {c.hora}
                                </span>
                              )}
                              <span className="text-[12px] font-medium text-[var(--accent-ink)] truncate">
                                {TIPO_LABEL[c.tipo][lang]}
                              </span>
                            </div>
                            {c.matricula && (
                              <div className="font-plate font-bold text-[14px] text-[var(--ink)] leading-none tracking-wide">
                                {c.matricula}
                              </div>
                            )}
                            <div className="text-[12px] text-[var(--muted)] line-clamp-2">
                              {isNota ? c.motivo : c.marca}
                            </div>
                          </button>
                        );
                      })}
                      {items.length === 0 && (
                        <button
                          type="button"
                          onClick={() => onOpenNewCita(iso)}
                          className="w-full h-full min-h-[36px] rounded-lg text-[12px] text-transparent hover:text-[var(--muted)] hover:bg-[var(--surface-hover)] focus-visible:text-[var(--muted)] transition-colors"
                        >
                          + {lang === 'en' ? 'Add' : 'Añadir'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ===================== DÍA ===================== */}
          {vista === 'dia' && (() => {
            const allDayItems = dayCitas.filter((c) => Number.isNaN(parseInt(c.hora, 10)));
            return (
              <>
                {selectedHoliday && (
                  <div
                    className="px-5 py-2.5 bg-[var(--surface-subtle)] border-b border-[var(--line-soft)] flex items-center gap-2 text-[13px]"
                    title={`${holidayTag} · ${selectedHoliday[lang]}`}
                  >
                    <span
                      className="w-2 h-2 rounded-full bg-[var(--sig-late)] shrink-0"
                      aria-hidden="true"
                    />
                    <span className="font-semibold text-[var(--st-late)] shrink-0">
                      {holidayTag}
                    </span>
                    <span className="text-[var(--faint)]" aria-hidden="true">·</span>
                    <span className="text-[var(--ink)] font-medium truncate">
                      {selectedHoliday[lang]}
                    </span>
                  </div>
                )}

                <div className="divide-y divide-[var(--line-soft)]">
                  {allDayItems.length > 0 && (
                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 px-3 sm:px-5 py-3">
                    <div className="w-12 shrink-0 pt-2">
                      <span className="inline-flex items-center gap-1 text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--muted)]">
                        {lang === 'en' ? 'Notes' : 'Notas'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0 space-y-2">
                      {allDayItems.map((c) => (
                        <TarjetaCita
                          key={c.id}
                          c={c}
                          {...tarjetaProps}
                          className="rounded-[var(--radius-panel)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] px-4 py-3"
                        />
                      ))}
                    </div>
                  </div>
                )}

                {horasDia.map((h) => {
                  const hh = `${String(h).padStart(2, '0')}:00`;
                  const items = dayCitas.filter((c) => parseInt(c.hora, 10) === h);
                  const esAhora = selectedDate === todayIso && h === horaActual;
                  const etiquetaHora = (
                    <span
                      className={`w-12 shrink-0 font-data text-[12px] tabular ${
                        esAhora ? 'text-[var(--accent-ink)] font-semibold' : 'text-[var(--muted)]'
                      }`}
                    >
                      {hh}
                    </span>
                  );
                  if (items.length === 0) {
                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() => onOpenNewCita(selectedDate, hh)}
                        className="group w-full flex items-center gap-3 sm:gap-4 px-3 sm:px-5 min-h-[48px] text-left hover:bg-[var(--surface-hover)] transition-colors"
                      >
                        {etiquetaHora}
                        <span className="text-[12px] text-transparent group-hover:text-[var(--muted)] group-focus-visible:text-[var(--muted)] transition-colors">
                          + {lang === 'en' ? `Add appointment at ${hh}` : `Añadir cita a las ${hh}`}
                        </span>
                      </button>
                    );
                  }
                  return (
                    <div key={h} className="flex flex-col sm:flex-row gap-1 sm:gap-4 px-3 sm:px-5 py-2">
                      <div className="pt-2 sm:pt-3">{etiquetaHora}</div>
                      <div className="flex-1 min-w-0 space-y-2">
                        {items.map((c) => (
                          <TarjetaCita
                            key={c.id}
                            c={c}
                            {...tarjetaProps}
                            className="rounded-[var(--radius-panel)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] px-4 py-3"
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
                </div>
              </>
            );
          })()}
        </section>

        {/* Agenda del día seleccionado: solo en «Mes» (en Semana y Día el calendario ya enseña las citas) */}
        {vista === 'mes' && (() => {
          const citasCount = dayCitas.filter((c) => c.tipo !== 'nota').length;
          const notasCount = dayCitas.filter((c) => c.tipo === 'nota').length;
          const summaryParts: string[] = [];
          if (citasCount > 0 || notasCount === 0) {
            summaryParts.push(formatCount(citasCount, 'cita', lang));
          }
          if (notasCount > 0) {
            summaryParts.push(formatCount(notasCount, 'nota', lang));
          }

          return (
            <aside className="lg:col-span-4 tarjeta tarjeta-sin-inset group overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="text-[15px] font-semibold text-[var(--ink)] truncate">
                    {selectedDayLabel}
                  </h2>
                  <p className="text-[12px] text-[var(--muted)]">
                    {summaryParts.join(' · ')}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenNewCita(selectedDate, '', 'nota')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)] whitespace-nowrap cursor-pointer"
                    title={lang === 'en' ? 'Add note on this day' : 'Añadir nota para este día'}
                  >
                    <StickyNote className="w-3.5 h-3.5 text-[var(--st-warn)]" />
                    <span>{lang === 'en' ? 'Note' : 'Nota'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenNewCita(selectedDate)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--ink)] whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{lang === 'en' ? 'Add' : 'Cita'}</span>
                  </button>
                </div>
              </div>

              {selectedHoliday && (
                <div
                  className="px-5 py-2.5 bg-[var(--surface-subtle)] border-b border-[var(--line-soft)] flex items-center gap-2 text-[12px]"
                  title={`${holidayTag} · ${selectedHoliday[lang]}`}
                >
                  <span
                    className="w-2 h-2 rounded-full bg-[var(--sig-late)] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-semibold text-[var(--st-late)] shrink-0">
                    {holidayTag}
                  </span>
                  <span className="text-[var(--faint)]" aria-hidden="true">·</span>
                  <span className="text-[var(--ink)] font-medium truncate">
                    {selectedHoliday[lang]}
                  </span>
                </div>
              )}

              {dayCitas.length === 0 ? (
                <div className="px-5 py-10 text-center space-y-2.5">
                  <p className="text-[13px] text-[var(--muted)]">
                    {lang === 'en'
                      ? 'No appointments or notes on this day.'
                      : 'Sin citas ni notas para este día.'}
                  </p>
                  <div className="flex items-center justify-center gap-4">
                    <button
                      type="button"
                      onClick={() => onOpenNewCita(selectedDate)}
                      className="text-[13px] font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer"
                    >
                      + {lang === 'en' ? 'Schedule vehicle' : 'Programar vehículo'}
                    </button>
                    <span className="text-[var(--faint)]">·</span>
                    <button
                      type="button"
                      onClick={() => onOpenNewCita(selectedDate, '', 'nota')}
                      className="text-[13px] font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer"
                    >
                      + {lang === 'en' ? 'Add note' : 'Añadir nota'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-[var(--line-soft)]">
                  {dayCitas.map((c) => (
                    <TarjetaCita
                      key={c.id}
                      c={c}
                      compact
                      {...tarjetaProps}
                      className="px-5 py-4 hover:bg-[var(--surface-hover)]"
                    />
                  ))}
                </div>
              )}
            </aside>
          );
        })()}
      </div>
    </div>
  );
};
