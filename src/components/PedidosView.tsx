import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  List,
  MessageSquare,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  COPY,
  daysSince,
  formatEur,
  formatShortDate,
  netPrice,
  withVat,
} from '../data/seedData';
import { DensityMode, Lang, Pedido, Proveedor } from '../types/bielify';
import { Matricula } from './Matricula';

interface PedidosViewProps {
  pedidos: Pedido[];
  proveedores: Proveedor[];
  searchQuery: string;
  density: DensityMode;
  lang: Lang;
  onMarkReceived: (id: string) => void;
  onReopenOrder: (id: string) => void;
  onDeleteOrder: (id: string) => void;
  onOpenNewOrder: () => void;
  onToast: (msg: string) => void;
}

type OrderFilter = 'pendientes' | 'retraso' | 'recibidos' | 'todos';
type ViewMode = 'table' | 'vehicle';

interface VehicleGroup {
  matricula: string;
  marca: string;
  orders: Pedido[];
  totalNet: number;
  totalVat: number;
  lateCount: number;
  pendingCount: number;
}

interface MonthBucket {
  key: string; // YYYY-MM
  label: string;
  orders: Pedido[];
  vehicleCount: number;
  totalNet: number;
  totalVat: number;
}

// Encabezado de cada día: «Hoy», «Ayer» o «Jueves, 3 de diciembre» (con año si no es el actual)
function etiquetaDia(iso: string, lang: Lang): string {
  const diff = daysSince(iso);
  if (diff === 0) return lang === 'en' ? 'Today' : 'Hoy';
  if (diff === 1) return lang === 'en' ? 'Yesterday' : 'Ayer';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const texto = new Date(y, m - 1, d).toLocaleDateString(lang === 'en' ? 'en-GB' : 'es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    ...(y !== new Date().getFullYear() ? { year: 'numeric' as const } : {}),
  });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Agrupa por día (el más reciente primero) sin cambiar el orden dentro de cada día
function agruparPorDia<T>(items: T[], fecha: (x: T) => string): { dia: string; items: T[] }[] {
  const mapa = new Map<string, T[]>();
  for (const x of items) {
    const k = (fecha(x) || '').slice(0, 10);
    const lista = mapa.get(k);
    if (lista) lista.push(x);
    else mapa.set(k, [x]);
  }
  return [...mapa.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([dia, lista]) => ({ dia, items: lista }));
}

function refDateOf(p: Pedido): string {
  return p.estado === 'recibido' && p.fechaRecibido ? p.fechaRecibido : p.fechaPedido;
}

function monthName(monthStr: string, lang: Lang): string {
  const m = parseInt(monthStr, 10);
  if (!m || m < 1 || m > 12) return monthStr;
  const s = new Date(2026, m - 1, 1).toLocaleDateString(
    lang === 'en' ? 'en-GB' : 'es-ES',
    { month: 'long' }
  );
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function formatMonthYear(ym: string, lang: Lang): string {
  const [y, m] = ym.split('-');
  if (!y || !m) return ym;
  return `${monthName(m, lang)} ${y}`;
}

export const PedidosView: React.FC<PedidosViewProps> = ({
  pedidos,
  proveedores,
  searchQuery,
  density,
  lang,
  onMarkReceived,
  onReopenOrder,
  onDeleteOrder,
  onOpenNewOrder,
  onToast,
}) => {
  const t = COPY[lang];
  const [filter, setFilter] = useState<OrderFilter>('pendientes');
  const [viewMode, setViewMode] = useState<ViewMode>('table');

  // Dedicated filter container state
  const [selectedPlate, setSelectedPlate] = useState<string>('');
  const [selectedSupplier, setSelectedSupplier] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>('');

  // Collapsible archive & vehicle expansion state
  const [monthOverrides, setMonthOverrides] = useState<Record<string, boolean>>({});
  const [expandedVehicles, setExpandedVehicles] = useState<Set<string>>(() => new Set());
  const [claimOrder, setClaimOrder] = useState<Pedido | null>(null);

  const q = searchQuery.trim().toLowerCase();

  // Status-level counts for top segmented tabs
  const tabCounts = useMemo(() => {
    const pending = pedidos.filter((p) => p.estado === 'pedido');
    const late = pending.filter((p) => daysSince(p.fechaPedido) >= 5);
    const received = pedidos.filter((p) => p.estado === 'recibido');
    return {
      pendingCount: pending.length,
      lateCount: late.length,
      receivedCount: received.length,
    };
  }, [pedidos]);

  // Orders matching the active status tab (used to populate contextual dropdown options)
  const statusScoped = useMemo(() => {
    return pedidos.filter((p) => {
      if (filter === 'pendientes') return p.estado === 'pedido';
      if (filter === 'retraso') return p.estado === 'pedido' && daysSince(p.fechaPedido) >= 5;
      if (filter === 'recibidos') return p.estado === 'recibido';
      return true;
    });
  }, [pedidos, filter]);

  // Unique Vehicle options (sorted alphabetically by plate, showing order counts)
  const vehicleOptions = useMemo(() => {
    const map = new Map<string, { matricula: string; marca: string; count: number }>();
    pedidos.forEach((p) => {
      const k = p.matricula.toUpperCase();
      const prev = map.get(k);
      if (prev) {
        prev.count += 1;
      } else {
        map.set(k, { matricula: k, marca: p.marca, count: 1 });
      }
    });
    return [...map.values()].sort((a, b) => a.matricula.localeCompare(b.matricula));
  }, [pedidos]);

  // Unique Supplier options
  const supplierOptions = useMemo(() => {
    const set = new Set<string>();
    pedidos.forEach((p) => set.add(p.proveedor));
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [pedidos]);

  // Unique Years (descending)
  const yearOptions = useMemo(() => {
    const set = new Set<string>();
    pedidos.forEach((p) => {
      const y = refDateOf(p).slice(0, 4);
      if (y) set.add(y);
    });
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [pedidos]);

  // Unique Months (scoped by selectedYear if chosen, descending 12 -> 01)
  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    pedidos.forEach((p) => {
      const dt = refDateOf(p);
      const y = dt.slice(0, 4);
      const m = dt.slice(5, 7);
      if (!m) return;
      if (selectedYear && y !== selectedYear) return;
      set.add(m);
    });
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [pedidos, selectedYear]);

  const hasActiveFilters = Boolean(
    selectedPlate || selectedSupplier || selectedYear || selectedMonth
  );

  const clearFilters = () => {
    setSelectedPlate('');
    setSelectedSupplier('');
    setSelectedYear('');
    setSelectedMonth('');
  };

  // Final filtered list combining status tab, 4 selectors, and global search
  const filtered = useMemo(() => {
    return statusScoped
      .filter((p) => {
        if (selectedPlate && p.matricula.toUpperCase() !== selectedPlate) return false;
        if (selectedSupplier && p.proveedor !== selectedSupplier) return false;
        const dt = refDateOf(p);
        if (selectedYear && dt.slice(0, 4) !== selectedYear) return false;
        if (selectedMonth && dt.slice(5, 7) !== selectedMonth) return false;
        if (!q) return true;
        return (
          p.matricula.toLowerCase().includes(q) ||
          p.marca.toLowerCase().includes(q) ||
          p.pieza.toLowerCase().includes(q) ||
          p.proveedor.toLowerCase().includes(q) ||
          (p.referencia || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (filter === 'recibidos') {
          return refDateOf(b).localeCompare(refDateOf(a));
        }
        if (a.estado !== b.estado) return a.estado === 'pedido' ? -1 : 1;
        return refDateOf(b).localeCompare(refDateOf(a));
      });
  }, [statusScoped, selectedPlate, selectedSupplier, selectedYear, selectedMonth, q, filter]);

  // KPI metrics for the currently displayed scope
  const summaryStats = useMemo(() => {
    const vehicleSet = new Set(filtered.map((p) => p.matricula.toUpperCase()));
    const lateCount = filtered.filter(
      (p) => p.estado === 'pedido' && daysSince(p.fechaPedido) >= 5
    ).length;
    const baseTotal = filtered.reduce((s, p) => s + netPrice(p.precio, p.descuento), 0);
    const vatTotal = withVat(baseTotal);
    return {
      orderCount: filtered.length,
      vehicleCount: vehicleSet.size,
      lateCount,
      baseTotal,
      vatTotal,
    };
  }, [filtered]);

  // Collapsible Month · Year buckets (active on Recibidos and Todos)
  const useMonthArchive = filter === 'recibidos' || filter === 'todos';

  const monthBuckets = useMemo<MonthBucket[]>(() => {
    if (!useMonthArchive) return [];
    const map = new Map<string, Pedido[]>();
    filtered.forEach((p) => {
      const ym = refDateOf(p).slice(0, 7) || 'Sin fecha';
      const arr = map.get(ym) || [];
      arr.push(p);
      map.set(ym, arr);
    });
    return [...map.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, orders]) => {
        const totalNet = orders.reduce((s, p) => s + netPrice(p.precio, p.descuento), 0);
        const vehicleCount = new Set(orders.map((o) => o.matricula.toUpperCase())).size;
        return {
          key,
          label: formatMonthYear(key, lang),
          orders,
          vehicleCount,
          totalNet,
          totalVat: withVat(totalNet),
        };
      });
  }, [filtered, useMonthArchive, lang]);

  const isMonthExpanded = (ym: string, index: number) => {
    if (ym in monthOverrides) return monthOverrides[ym];
    // Auto-expand all matching months when actively filtered or searched; otherwise open latest month only
    if (hasActiveFilters || q) return true;
    return index === 0;
  };

  const toggleMonth = (ym: string, index: number) => {
    const curr = isMonthExpanded(ym, index);
    setMonthOverrides((prev) => ({ ...prev, [ym]: !curr }));
  };

  const setAllMonths = (open: boolean) => {
    const next: Record<string, boolean> = {};
    monthBuckets.forEach((b) => {
      next[b.key] = open;
    });
    setMonthOverrides(next);
  };

  const groupOrdersByVehicle = (orders: Pedido[]): VehicleGroup[] => {
    const map = new Map<string, VehicleGroup>();
    orders.forEach((p) => {
      const k = p.matricula.toUpperCase();
      const net = netPrice(p.precio, p.descuento);
      const isLate = p.estado === 'pedido' && daysSince(p.fechaPedido) >= 5;
      const existing = map.get(k);
      if (existing) {
        existing.orders.push(p);
        existing.totalNet += net;
        existing.totalVat = withVat(existing.totalNet);
        if (isLate) existing.lateCount += 1;
        if (p.estado === 'pedido') existing.pendingCount += 1;
      } else {
        map.set(k, {
          matricula: k,
          marca: p.marca,
          orders: [p],
          totalNet: net,
          totalVat: withVat(net),
          lateCount: isLate ? 1 : 0,
          pendingCount: p.estado === 'pedido' ? 1 : 0,
        });
      }
    });
    return [...map.values()];
  };

  const toggleVehicle = (key: string) => {
    setExpandedVehicles((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleExportCsv = () => {
    const header = [
      'Matricula',
      'Modelo',
      'Pieza',
      'Referencia',
      'Proveedor',
      'PVP',
      'Descuento%',
      'Neto',
      'TotalConIVA',
      'FechaPedido',
      'FechaRecibido',
      'Estado',
    ];
    const rows = filtered.map((p) => {
      const n = netPrice(p.precio, p.descuento);
      return [
        p.matricula,
        p.marca,
        p.pieza,
        p.referencia || '',
        p.proveedor,
        p.precio.toFixed(2),
        p.descuento,
        n.toFixed(2),
        withVat(n).toFixed(2),
        p.fechaPedido,
        p.fechaRecibido || '',
        p.estado,
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bielify-pedidos-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast(lang === 'en' ? 'CSV exported.' : 'CSV de pedidos descargado.');
  };

  const supplierPhone = (name: string) =>
    proveedores.find((pr) => pr.nombre.toLowerCase() === name.toLowerCase())?.telefono ||
    '+34 600 000 000';

  const claimMessage = (p: Pedido) =>
    lang === 'en'
      ? `Hi ${p.proveedor}, checking status on our order from ${formatShortDate(
          p.fechaPedido,
          'en'
        )}: ${p.pieza} (${p.referencia || 'no ref'}) for ${p.marca} (${
          p.matricula
        }). Could you confirm ETA?`
      : `Hola ${p.proveedor}, consultamos por el pedido del ${formatShortDate(
          p.fechaPedido,
          'es'
        )}: ${p.pieza}${p.referencia ? ` (Ref. ${p.referencia})` : ''} para ${
          p.marca
        } (${p.matricula}). ¿Nos confirmáis fecha de entrega?`;

  const rowPy = density === 'compact' ? 'py-2.5' : 'py-3.5';

  const filterButtons: { id: OrderFilter; label: string; count: number }[] = [
    {
      id: 'pendientes',
      label: lang === 'en' ? 'In transit' : 'En camino',
      count: tabCounts.pendingCount,
    },
    {
      id: 'retraso',
      label: lang === 'en' ? 'Overdue' : 'Con retraso',
      count: tabCounts.lateCount,
    },
    {
      id: 'recibidos',
      label: lang === 'en' ? 'Received' : 'Recibidos',
      count: tabCounts.receivedCount,
    },
    {
      id: 'todos',
      label: lang === 'en' ? 'All' : 'Todos',
      count: pedidos.length,
    },
  ];

  const selectCls =
    'h-9 px-2.5 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] min-w-0';

  const renderOrderActions = (p: Pedido) => (
    <div className="inline-flex items-center gap-1.5">
      {p.estado === 'pedido' ? (
        <>
          <button
            type="button"
            onClick={() => setClaimOrder(p)}
            className="px-2.5 py-1.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)] inline-flex items-center gap-1 transition-colors"
            title={lang === 'en' ? 'Follow up with supplier' : 'Reclamar al proveedor'}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {lang === 'en' ? 'Follow up' : 'Reclamar'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onMarkReceived(p.id)}
            className="px-2.5 py-1.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[12px] font-semibold inline-flex items-center gap-1 transition-colors"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Receive' : 'Recibir'}</span>
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => onReopenOrder(p.id)}
          className="px-2.5 py-1.5 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors"
        >
          {lang === 'en' ? 'Reopen' : 'Reabrir'}
        </button>
      )}
      <button
        type="button"
        onClick={() => onDeleteOrder(p.id)}
        className="p-1.5 rounded-full text-[var(--faint)] hover:text-[var(--st-late)] hover:bg-[var(--surface-subtle)] transition-colors"
        aria-label={lang === 'en' ? 'Delete order' : 'Eliminar pedido'}
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  const renderStatusCell = (p: Pedido) => {
    const days = daysSince(p.fechaPedido);
    const isLate = p.estado === 'pedido' && days >= 5;
    if (p.estado === 'recibido') {
      return (
        <div>
          <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--st-ok)]">
            <CheckCircle2 className="w-4 h-4" />
            <span>{lang === 'en' ? 'Received' : 'Recibido'}</span>
          </div>
          <div className="text-[12px] text-[var(--faint)]">
            {formatShortDate(p.fechaRecibido, lang)}
          </div>
        </div>
      );
    }
    if (isLate) {
      return (
        <div>
          <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--st-late)]">
            <AlertTriangle className="w-4 h-4" />
            <span>
              {t.overdue} · {days}d
            </span>
          </div>
          <div className="text-[12px] text-[var(--muted)]">
            {lang === 'en' ? 'Ordered' : 'Pedido'} {formatShortDate(p.fechaPedido, lang)}
          </div>
        </div>
      );
    }
    return (
      <div>
        <div className="text-[13px] font-medium text-[var(--ink-secondary)]">
          {t.inTransit} · {days}d
        </div>
        <div className="text-[12px] text-[var(--faint)]">
          {formatShortDate(p.fechaPedido, lang)}
        </div>
      </div>
    );
  };

  // «Jueves, 3 de diciembre · 2 coches · 3 piezas»
  const renderCabeceraDia = (dia: string, pedidosDia: Pedido[]) => {
    const coches = new Set(pedidosDia.map((p) => p.matricula.toUpperCase())).size;
    const n = pedidosDia.length;
    return (
      <span className="flex items-baseline gap-2 flex-wrap">
        <span className="text-[13px] font-semibold text-[var(--ink)]">{etiquetaDia(dia, lang)}</span>
        <span className="text-[12px] text-[var(--muted)]">
          {coches} {lang === 'en' ? (coches === 1 ? 'vehicle' : 'vehicles') : coches === 1 ? 'coche' : 'coches'}
          {' · '}
          {n} {lang === 'en' ? (n === 1 ? 'part' : 'parts') : n === 1 ? 'pieza' : 'piezas'}
        </span>
      </span>
    );
  };

  const renderFlatTable = (orders: Pedido[]) => (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-[var(--line-soft)] text-[12px] text-[var(--muted)]">
            <th className="py-2.5 pl-5 pr-3 font-medium">
              {lang === 'en' ? 'Vehicle' : 'Vehículo'}
            </th>
            <th className="py-2.5 px-3 font-medium">
              {lang === 'en' ? 'Part & Supplier' : 'Pieza y proveedor'}
            </th>
            <th className="py-2.5 px-3 font-medium">
              {lang === 'en' ? 'Status' : 'Estado'}
            </th>
            <th className="py-2.5 px-3 font-medium text-left">
              {lang === 'en' ? 'Net' : 'Neto'}
            </th>
            <th className="py-2.5 px-3 font-medium text-left">
              {lang === 'en' ? 'Incl. VAT' : 'Con IVA'}
            </th>
            <th className="py-2.5 pl-3 pr-5 font-medium text-right">
              {lang === 'en' ? 'Actions' : 'Acciones'}
            </th>
          </tr>
        </thead>
        {agruparPorDia(orders, refDateOf).map(({ dia, items }) => (
        <tbody key={dia} className="divide-y divide-[var(--line-soft)] border-t border-[var(--line-soft)]">
          <tr className="bg-[var(--surface-subtle)]">
            <th colSpan={6} scope="rowgroup" className="py-2 pl-5 pr-5 text-left font-normal">
              {renderCabeceraDia(dia, items)}
            </th>
          </tr>
          {items.map((p) => {
            const net = netPrice(p.precio, p.descuento);
            const vat = withVat(net);
            return (
              <tr key={p.id} className="hover:bg-[var(--surface-hover)] transition-colors">
                <td className={`${rowPy} pl-5 pr-3 align-middle whitespace-nowrap`}>
                  <Matricula valor={p.matricula} tamano="md" />
                  <div className="mt-1.5 text-[12px] text-[var(--muted)] truncate max-w-[160px]">
                    {p.marca}
                  </div>
                </td>
                <td className={`${rowPy} px-3 align-middle`}>
                  <div className="text-[14px] font-medium text-[var(--ink)]">{p.pieza}</div>
                  <div className="text-[12px] text-[var(--muted)] mt-0.5 flex items-center gap-1.5 flex-wrap">
                    <span>{p.proveedor}</span>
                    {p.referencia && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-data text-[11px]">{p.referencia}</span>
                      </>
                    )}
                    {p.descuento > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-data text-[11px]">-{p.descuento}%</span>
                      </>
                    )}
                  </div>
                </td>
                <td className={`${rowPy} px-3 align-middle whitespace-nowrap`}>
                  {renderStatusCell(p)}
                </td>
                <td className={`${rowPy} px-3 align-middle text-left whitespace-nowrap`}>
                  <span className="font-data text-[13px] text-[var(--ink-secondary)] tabular">
                    {formatEur(net)}
                  </span>
                </td>
                <td className={`${rowPy} px-3 align-middle text-left whitespace-nowrap`}>
                  <span className="font-data text-[13px] font-semibold text-[var(--ink)] tabular">
                    {formatEur(vat)}
                  </span>
                </td>
                <td className={`${rowPy} pl-3 pr-5 align-middle text-right whitespace-nowrap`}>
                  {renderOrderActions(p)}
                </td>
              </tr>
            );
          })}
        </tbody>
        ))}
      </table>
    </div>
  );

  const renderGroupedByVehicle = (orders: Pedido[], scopeKey: string) => {
    const groups = groupOrdersByVehicle(orders);
    const ultimaFecha = (g: VehicleGroup) =>
      g.orders.reduce((max, p) => (refDateOf(p) > max ? refDateOf(p) : max), '');
    return (
      <div className="divide-y divide-[var(--line-soft)]">
        {agruparPorDia(groups, ultimaFecha).flatMap(({ dia, items: gruposDia }) => [
          <div key={`dia_${scopeKey}_${dia}`} className="px-5 py-2 bg-[var(--surface-subtle)]">
            {renderCabeceraDia(dia, gruposDia.flatMap((g) => g.orders.filter((p) => refDateOf(p).slice(0, 10) === dia)))}
          </div>,
          ...gruposDia.map((grp) => {
          const vKey = `${scopeKey}_${grp.matricula}`;
          const isExpanded =
            selectedPlate === grp.matricula ||
            groups.length === 1 ||
            expandedVehicles.has(vKey);

          return (
            <div key={vKey}>
              <button
                type="button"
                onClick={() => toggleVehicle(vKey)}
                className={`w-full ${
                  density === 'compact' ? 'py-2.5 px-5' : 'py-3.5 px-5'
                } flex items-center justify-between gap-4 text-left hover:bg-[var(--surface-hover)] transition-colors`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="text-[var(--muted)] shrink-0">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </span>
                  <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4 min-w-0">
                  <span className="shrink-0">
                    <Matricula valor={grp.matricula} tamano="md" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[14px] font-semibold text-[var(--ink)] truncate">
                        {grp.marca}
                      </span>
                    </div>
                    <div className="text-[12px] text-[var(--muted)] mt-0.5 flex items-center gap-2 flex-wrap">
                      <span>
                        {grp.orders.length}{' '}
                        {lang === 'en'
                          ? grp.orders.length === 1
                            ? 'part'
                            : 'parts'
                          : grp.orders.length === 1
                          ? 'pieza'
                          : 'piezas'}
                      </span>
                      {grp.lateCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[var(--st-late)] font-semibold inline-flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3" />
                            {grp.lateCount} {lang === 'en' ? 'overdue' : 'con retraso'}
                          </span>
                        </>
                      )}
                      {grp.lateCount === 0 && grp.pendingCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {grp.pendingCount} {lang === 'en' ? 'in transit' : 'en camino'}
                          </span>
                        </>
                      )}
                      {grp.pendingCount === 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[var(--st-ok)] font-medium">
                            {lang === 'en' ? 'All received' : 'Todo recibido'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="font-data text-[14px] font-semibold text-[var(--ink)] tabular">
                    {formatEur(grp.totalVat)}
                  </div>
                  <div className="font-data text-[11px] text-[var(--muted)] tabular">
                    {formatEur(grp.totalNet)} {t.base}
                  </div>
                </div>
              </button>

              {isExpanded && (
                <div className="bg-[var(--bg)]/60 border-t border-[var(--line-soft)] overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <tbody className="divide-y divide-[var(--line-soft)]">
                      {grp.orders.map((p) => {
                        const net = netPrice(p.precio, p.descuento);
                        const vat = withVat(net);
                        return (
                          <tr key={p.id}>
                            <td className="py-2.5 pl-12 pr-3 align-middle">
                              <div className="text-[14px] font-medium text-[var(--ink)]">
                                {p.pieza}
                              </div>
                              <div className="text-[12px] text-[var(--muted)] flex items-center gap-1.5 flex-wrap">
                                <span>{p.proveedor}</span>
                                {p.referencia && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-data text-[11px]">
                                      {p.referencia}
                                    </span>
                                  </>
                                )}
                                {p.descuento > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-data text-[11px]">
                                      -{p.descuento}%
                                    </span>
                                  </>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 align-middle whitespace-nowrap">
                              {renderStatusCell(p)}
                            </td>
                            <td className="py-2.5 px-3 align-middle text-left whitespace-nowrap">
                              <div className="font-data text-[13px] font-semibold text-[var(--ink)] tabular">
                                {formatEur(vat)}
                              </div>
                              <div className="font-data text-[11px] text-[var(--muted)] tabular">
                                {formatEur(net)} {t.base}
                              </div>
                            </td>
                            <td className="py-2.5 pl-3 pr-5 align-middle text-right whitespace-nowrap">
                              {renderOrderActions(p)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        }),
        ])}
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header + Status Tabs + CSV Export */}
      {/* Título y texto arriba; debajo, en una fila: pestañas y CSV a la izquierda, «Nuevo pedido» a la derecha */}
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-[24px] font-semibold tracking-[-0.02em] text-[var(--ink)] leading-tight">
            {t.nav.pedidos}
          </h1>
          <p className="text-[13px] text-[var(--muted)] mt-1">
            {lang === 'en'
              ? 'Filter by vehicle, supplier, year, or month. Received history groups automatically by month.'
              : 'Filtra por vehículo, proveedor, año o mes. Los recibidos se agrupan automáticamente por mes.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 max-w-full">
          <div
            className="inline-flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)] overflow-x-auto min-w-0"
            role="tablist"
          >
            {filterButtons.map((btn) => {
              const active = filter === btn.id;
              return (
                <button
                  key={btn.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(btn.id)}
                  className={`px-3 py-1.5 rounded-full text-[13px] transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    active
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                  }`}
                >
                  <span>{btn.label}</span>
                  <span
                    className={`font-data text-[11px] tabular ${
                      btn.id === 'retraso' && btn.count > 0
                        ? 'text-[var(--st-late)] font-semibold'
                        : 'opacity-75'
                    }`}
                  >
                    {btn.count}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[13px] font-medium text-[var(--ink-secondary)] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          </div>

          <button
            type="button"
            onClick={onOpenNewOrder}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'en' ? 'New order' : 'Nuevo pedido'}</span>
          </button>
        </div>
      </div>

      {/* Dedicated Filter Container: Vehicle, Supplier, Year, Month + View Toggle */}
      <section
        aria-label={lang === 'en' ? 'Order filters' : 'Filtros de pedidos'}
        className="bg-[var(--surface)] border border-[var(--line)] rounded-xl p-4 space-y-3"
      >
        <div className="flex flex-col 2xl:flex-row 2xl:items-end gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
            {/* Vehicle Selector */}
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-[12px] font-medium text-[var(--muted)]">
                {lang === 'en' ? 'Vehicle' : 'Vehículo'}
              </span>
              <select
                value={selectedPlate}
                onChange={(e) => setSelectedPlate(e.target.value)}
                className={selectCls}
              >
                <option value="">
                  {lang === 'en'
                    ? `All vehicles (${vehicleOptions.length})`
                    : `Todos los vehículos (${vehicleOptions.length})`}
                </option>
                {vehicleOptions.map((v) => (
                  <option key={v.matricula} value={v.matricula}>
                    {v.matricula} · {v.marca} ({v.count})
                  </option>
                ))}
              </select>
            </label>

            {/* Supplier Selector */}
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-[12px] font-medium text-[var(--muted)]">
                {lang === 'en' ? 'Supplier' : 'Proveedor'}
              </span>
              <select
                value={selectedSupplier}
                onChange={(e) => setSelectedSupplier(e.target.value)}
                className={selectCls}
              >
                <option value="">
                  {lang === 'en' ? 'All suppliers' : 'Todos los proveedores'}
                </option>
                {supplierOptions.map((sup) => (
                  <option key={sup} value={sup}>
                    {sup}
                  </option>
                ))}
              </select>
            </label>

            {/* Year Selector */}
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-[12px] font-medium text-[var(--muted)]">
                {lang === 'en' ? 'Year' : 'Año'}
              </span>
              <select
                value={selectedYear}
                onChange={(e) => {
                  const nextYear = e.target.value;
                  setSelectedYear(nextYear);
                  // Reset month if not present in the newly selected year
                  if (nextYear && selectedMonth) {
                    const existsInYear = pedidos.some(
                      (p) =>
                        refDateOf(p).slice(0, 4) === nextYear &&
                        refDateOf(p).slice(5, 7) === selectedMonth
                    );
                    if (!existsInYear) setSelectedMonth('');
                  }
                }}
                className={selectCls}
              >
                <option value="">
                  {lang === 'en' ? 'All years' : 'Todos los años'}
                </option>
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </label>

            {/* Month Selector */}
            <label className="flex flex-col gap-1 min-w-0">
              <span className="text-[12px] font-medium text-[var(--muted)]">
                {lang === 'en' ? 'Month' : 'Mes'}
              </span>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className={selectCls}
              >
                <option value="">
                  {lang === 'en' ? 'All months' : 'Todos los meses'}
                </option>
                {monthOptions.map((m) => (
                  <option key={m} value={m}>
                    {monthName(m, lang)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Flat Table vs. Grouped by Vehicle Switch */}
          <div className="flex flex-col gap-1 shrink-0">
            <span className="text-[12px] font-medium text-[var(--muted)]">
              {lang === 'en' ? 'View' : 'Vista'}
            </span>
            <div className="inline-flex items-center p-0.5 h-9 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)] self-start">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-pressed={viewMode === 'table'}
                className={`h-full px-3 rounded-full text-[13px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  viewMode === 'table'
                    ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Table' : 'Tabla'}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('vehicle')}
                aria-pressed={viewMode === 'vehicle'}
                className={`h-full px-3 rounded-full text-[13px] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  viewMode === 'vehicle'
                    ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                    : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                }`}
              >
                <Car className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'By vehicle' : 'Por vehículo'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Contextual Footer Line inside Filter Bar (Result count + Expand/Collapse + Reset) */}
        {(hasActiveFilters || (useMonthArchive && monthBuckets.length > 1)) && (
          <div className="pt-2.5 border-t border-[var(--line-soft)] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--muted)]">
            <div>
              <span className="font-data font-semibold text-[var(--ink)] tabular">
                {summaryStats.orderCount}
              </span>{' '}
              {lang === 'en'
                ? summaryStats.orderCount === 1
                  ? 'order'
                  : 'orders'
                : summaryStats.orderCount === 1
                ? 'pedido'
                : 'pedidos'}{' '}
              ·{' '}
              <span className="font-data font-semibold text-[var(--ink)] tabular">
                {summaryStats.vehicleCount}
              </span>{' '}
              {lang === 'en'
                ? summaryStats.vehicleCount === 1
                  ? 'vehicle'
                  : 'vehicles'
                : summaryStats.vehicleCount === 1
                ? 'vehículo'
                : 'vehículos'}
              {useMonthArchive && monthBuckets.length > 0 && (
                <>
                  {' '}
                  ·{' '}
                  <span className="font-data tabular">{monthBuckets.length}</span>{' '}
                  {lang === 'en'
                    ? monthBuckets.length === 1
                      ? 'month'
                      : 'months'
                    : monthBuckets.length === 1
                    ? 'mes'
                    : 'meses'}
                </>
              )}
            </div>

            <div className="flex items-center gap-3">
              {useMonthArchive && monthBuckets.length > 1 && (
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAllMonths(true)}
                    className="hover:text-[var(--ink)] font-medium transition-colors"
                  >
                    {lang === 'en' ? 'Expand all' : 'Abrir meses'}
                  </button>
                  <span aria-hidden="true" className="text-[var(--faint)]">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => setAllMonths(false)}
                    className="hover:text-[var(--ink)] font-medium transition-colors"
                  >
                    {lang === 'en' ? 'Collapse all' : 'Contraer meses'}
                  </button>
                </div>
              )}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--accent-ink)] hover:underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{lang === 'en' ? 'Clear filters' : 'Limpiar filtros'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Compact Horizontal Summary Strip (reflects active view/filter totals) */}
      <section className="bg-[var(--surface)] border border-[var(--line)] rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--line)]">
        <div className="px-5 py-4">
          <div className="text-[12px] text-[var(--muted)]">
            {lang === 'en' ? 'Orders shown' : 'Pedidos mostrados'}
          </div>
          <div className="mt-1 font-data text-[20px] font-semibold text-[var(--ink)] tabular">
            {summaryStats.orderCount}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-[12px] text-[var(--muted)]">
            {filter === 'recibidos'
              ? lang === 'en'
                ? 'Vehicles in period'
                : 'Vehículos en el periodo'
              : lang === 'en'
              ? 'Overdue (+5 days)'
              : 'Con retraso (+5 días)'}
          </div>
          <div
            className={`mt-1 font-data text-[20px] font-semibold tabular ${
              filter !== 'recibidos' && summaryStats.lateCount > 0
                ? 'text-[var(--st-late)]'
                : 'text-[var(--ink)]'
            }`}
          >
            {filter === 'recibidos' ? summaryStats.vehicleCount : summaryStats.lateCount}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-[12px] text-[var(--muted)]">
            {lang === 'en' ? 'Net total (excl. VAT)' : 'Total neto (base)'}
          </div>
          <div className="mt-1 font-data text-[20px] font-semibold text-[var(--ink)] tabular">
            {formatEur(summaryStats.baseTotal)}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-[12px] text-[var(--muted)]">
            {lang === 'en' ? 'Total (21% VAT)' : 'Total con IVA (21%)'}
          </div>
          <div className="mt-1 font-data text-[20px] font-semibold text-[var(--ink)] tabular">
            {formatEur(summaryStats.vatTotal)}
          </div>
        </div>
      </section>

      {/* Main Orders Content: Collapsible Month Archive (Recibidos / Todos) OR Direct List */}
      {filtered.length === 0 ? (
        <section className="bg-[var(--surface)] border border-[var(--line)] rounded-xl px-6 py-12 text-center">
          <p className="text-[14px] text-[var(--muted)]">
            {hasActiveFilters || q
              ? t.emptySearch
              : lang === 'en'
              ? 'No orders in this filter.'
              : 'No hay pedidos en este filtro.'}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[var(--field-border)] bg-[var(--surface)] text-[13px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Reset filters' : 'Quitar filtros'}</span>
            </button>
          ) : (
            !q && (
              <button
                type="button"
                onClick={onOpenNewOrder}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold"
              >
                <Plus className="w-4 h-4" />
                <span>{t.cta.pedidos}</span>
              </button>
            )
          )}
        </section>
      ) : useMonthArchive ? (
        <div className="space-y-4">
          {monthBuckets.map((bucket, idx) => {
            const open = isMonthExpanded(bucket.key, idx);
            return (
              <section
                key={bucket.key}
                className="bg-[var(--surface)] border border-[var(--line)] rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleMonth(bucket.key, idx)}
                  aria-expanded={open}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-4 bg-[var(--surface)] hover:bg-[var(--surface-hover)] transition-colors text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-[var(--muted)] shrink-0">
                      {open ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="flex items-baseline gap-2.5 flex-wrap min-w-0">
                      <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                        {bucket.label}
                      </h2>
                      <span className="text-[12px] text-[var(--muted)]">
                        {bucket.vehicleCount}{' '}
                        {lang === 'en'
                          ? bucket.vehicleCount === 1
                            ? 'vehicle'
                            : 'vehicles'
                          : bucket.vehicleCount === 1
                          ? 'coche'
                          : 'coches'}{' '}
                        · {bucket.orders.length}{' '}
                        {lang === 'en'
                          ? bucket.orders.length === 1
                            ? 'part'
                            : 'parts'
                          : bucket.orders.length === 1
                          ? 'pieza'
                          : 'piezas'}
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-data text-[14px] font-semibold text-[var(--ink)] tabular">
                      {formatEur(bucket.totalVat)}
                    </span>
                    <span className="hidden sm:inline font-data text-[11px] text-[var(--muted)] ml-2">
                      {t.withVat}
                    </span>
                  </div>
                </button>

                {open && (
                  <div className="border-t border-[var(--line)]">
                    {viewMode === 'table'
                      ? renderFlatTable(bucket.orders)
                      : renderGroupedByVehicle(bucket.orders, bucket.key)}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <section className="bg-[var(--surface)] border border-[var(--line)] rounded-xl overflow-hidden">
          {viewMode === 'table'
            ? renderFlatTable(filtered)
            : renderGroupedByVehicle(filtered, filter)}
        </section>
      )}

      {/* Supplier Claim / WhatsApp Message Modal */}
      {claimOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md bg-[var(--surface)] border border-[var(--line)] rounded-xl overflow-hidden animate-fade-in"
          >
            <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between">
              <h3 className="text-[16px] font-semibold text-[var(--ink)]">
                {lang === 'en' ? 'Supplier follow-up' : 'Reclamar al proveedor'}
              </h3>
              <button
                type="button"
                onClick={() => setClaimOrder(null)}
                className="p-1 rounded-full text-[var(--muted)] hover:text-[var(--ink)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="text-[13px] text-[var(--muted)]">
                <strong className="text-[var(--ink)]">{claimOrder.proveedor}</strong> ·{' '}
                <span className="font-data">{supplierPhone(claimOrder.proveedor)}</span>
              </div>
              <div className="p-3.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--line)] text-[13px] text-[var(--ink)] leading-relaxed">
                {claimMessage(claimOrder)}
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setClaimOrder(null)}
                  className="px-3.5 py-2 rounded-full text-[13px] font-medium text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  {lang === 'en' ? 'Close' : 'Cerrar'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(claimMessage(claimOrder));
                    onToast(
                      lang === 'en'
                        ? 'Message copied to clipboard.'
                        : 'Mensaje de reclamación copiado.'
                    );
                    setClaimOrder(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)]"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Copy message' : 'Copiar mensaje'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
