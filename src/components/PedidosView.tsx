import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  File as FileIcon,
  MessageSquare,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  COPY,
  daysSince,
  formatEur,
  formatPct,
  formatShortDate,
  isoDaysAgo,
  netPrice,
  withVat,
} from '../data/seedData';
import {
  DensityMode,
  Lang,
  Pedido,
  Proveedor,
  UbicacionVehiculo,
} from '../types/bielify';
import {
  buildSupplierOrderWaMessage,
  buildWhatsAppUrl,
  normalizePlate,
  plateKey,
  plateMatchesQuery,
  platesEqual,
} from '../utils/companion';
import { FrictionNudgeCard, InlineTipView, useOptionalTipKit } from '../tipkit';
import { Matricula } from './Matricula';
import { CabeceraPagina, claseBotonSecundario } from './CabeceraPagina';

interface PedidosViewProps {
  pedidos: Pedido[];
  proveedores: Proveedor[];
  ubicaciones: Record<string, UbicacionVehiculo>;
  vinByPlate?: Record<string, string>;
  searchQuery: string;
  initialFilter?: 'por-enviar' | 'pendientes';
  initialFilterSeq?: number;
  density: DensityMode;
  lang: Lang;
  onMarkSent: (ids: string[]) => void;
  onPromptConfirmSent: (orders: Pedido[]) => void;
  onMarkReceived: (id: string) => void;
  onReopenOrder: (id: string) => void;
  onDeleteOrder: (id: string) => void;
  onOpenNewOrder: () => void;
  onOpenVehicle: (plate: string) => void;
  onToast: (msg: string) => void;
}

type OrderFilter = 'por-enviar' | 'pendientes' | 'retraso' | 'recibidos' | 'todos';

interface VehicleGroup {
  matricula: string;
  marca: string;
  orders: Pedido[];
  totalNet: number;
  totalVat: number;
  toSendCount: number;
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

import { agruparPorDia, contarGruposDia, etiquetaDia } from '../utils/dateGroups';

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
  ubicaciones,
  vinByPlate = {},
  searchQuery,
  initialFilter,
  initialFilterSeq,
  density,
  lang,
  onMarkSent,
  onPromptConfirmSent,
  onMarkReceived,
  onReopenOrder,
  onDeleteOrder,
  onOpenNewOrder,
  onOpenVehicle,
  onToast,
}) => {
  const t = COPY[lang];
  const tipkit = useOptionalTipKit();
  const [filter, setFilter] = useState<OrderFilter>(initialFilter || 'pendientes');

  useEffect(() => {
    if (initialFilter) {
      setFilter(initialFilter);
    }
  }, [initialFilter, initialFilterSeq]);

  // Dedicated filter container state (hidden behind Filtros button by default)
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [selectedPlate, setSelectedPlate] = useState<string>('');
  const [selectedSupplier, setSelectedSupplier] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>('');

  // Collapsible archive & vehicle expansion state
  const [monthOverrides, setMonthOverrides] = useState<Record<string, boolean>>({});
  const [expandedVehicles, setExpandedVehicles] = useState<Set<string>>(() => new Set());
  const [claimOrder, setClaimOrder] = useState<Pedido | null>(null);
  const [actionMenu, setActionMenu] = useState<{
    order: Pedido;
    top: number;
    right: number;
  } | null>(null);
  const actionMenuRef = useRef<HTMLDivElement | null>(null);
  const [waGroup, setWaGroup] = useState<VehicleGroup | null>(null);
  const [waSupplier, setWaSupplier] = useState<string>('');
  const [waOnlySupplierParts, setWaOnlySupplierParts] = useState<boolean>(false);
  const [waIncludeRefs, setWaIncludeRefs] = useState<boolean>(true);
  const [waIncludeVin, setWaIncludeVin] = useState<boolean>(true);
  const [waVin, setWaVin] = useState<string>('');
  const [waMessageEdited, setWaMessageEdited] = useState<string | null>(null);
  const [showSupplierWaModal, setShowSupplierWaModal] = useState<boolean>(false);

  useEffect(() => {
    if (!actionMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      if (actionMenuRef.current && actionMenuRef.current.contains(e.target as Node)) return;
      setActionMenu(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActionMenu(null);
    };
    const onScrollOrResize = () => setActionMenu(null);
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScrollOrResize, true);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, [actionMenu]);

  const q = searchQuery.trim().toLowerCase();

  // Status-level counts for top segmented tabs
  const tabCounts = useMemo(() => {
    const toSend = pedidos.filter((p) => p.estado === 'pendiente_enviar');
    const pending = pedidos.filter((p) => p.estado === 'pedido');
    const late = pending.filter((p) => daysSince(p.fechaPedido) >= 5);
    const received = pedidos.filter((p) => p.estado === 'recibido');
    return {
      toSendCount: toSend.length,
      pendingCount: pending.length,
      lateCount: late.length,
      receivedCount: received.length,
    };
  }, [pedidos]);

  // Orders matching the active status tab (used to populate contextual dropdown options)
  const statusScoped = useMemo(() => {
    return pedidos.filter((p) => {
      if (filter === 'por-enviar') return p.estado === 'pendiente_enviar';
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
      const k = plateKey(p.matricula);
      if (!k) return;
      const prev = map.get(k);
      if (prev) {
        prev.count += 1;
      } else {
        map.set(k, { matricula: normalizePlate(p.matricula), marca: p.marca, count: 1 });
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

  const activeFilterCount =
    (selectedPlate ? 1 : 0) +
    (selectedSupplier ? 1 : 0) +
    (selectedYear ? 1 : 0) +
    (selectedMonth ? 1 : 0);
  const hasActiveFilters = activeFilterCount > 0;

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
        if (selectedPlate && !platesEqual(p.matricula, selectedPlate)) return false;
        if (selectedSupplier && p.proveedor !== selectedSupplier) return false;
        const dt = refDateOf(p);
        if (selectedYear && dt.slice(0, 4) !== selectedYear) return false;
        if (selectedMonth && dt.slice(5, 7) !== selectedMonth) return false;
        if (!q) return true;
        return (
          plateMatchesQuery(p.matricula, q) ||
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
        const rank = (estado: Pedido['estado']) =>
          estado === 'pendiente_enviar' ? 0 : estado === 'pedido' ? 1 : 2;
        if (a.estado !== b.estado) return rank(a.estado) - rank(b.estado);
        return refDateOf(b).localeCompare(refDateOf(a));
      });
  }, [statusScoped, selectedPlate, selectedSupplier, selectedYear, selectedMonth, q, filter]);

  // KPI metrics for the currently displayed scope
  const summaryStats = useMemo(() => {
    const vehicleSet = new Set(filtered.map((p) => plateKey(p.matricula)));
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
        const vehicleCount = new Set(orders.map((o) => plateKey(o.matricula))).size;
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
      const k = plateKey(p.matricula);
      const net = netPrice(p.precio, p.descuento);
      const isLate = p.estado === 'pedido' && daysSince(p.fechaPedido) >= 5;
      const existing = map.get(k);
      if (existing) {
        existing.orders.push(p);
        existing.totalNet += net;
        existing.totalVat = withVat(existing.totalNet);
        if (p.estado === 'pendiente_enviar') existing.toSendCount += 1;
        if (isLate) existing.lateCount += 1;
        if (p.estado === 'pedido') existing.pendingCount += 1;
      } else {
        map.set(k, {
          matricula: normalizePlate(p.matricula),
          marca: p.marca,
          orders: [p],
          totalNet: net,
          totalVat: withVat(net),
          toSendCount: p.estado === 'pendiente_enviar' ? 1 : 0,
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
    a.download = `bielify-pedidos-${isoDaysAgo(0)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast(lang === 'en' ? 'CSV exported.' : 'CSV de pedidos descargado.');
  };

  const rawSupplierPhone = (name: string) =>
    proveedores.find((pr) => pr.nombre.toLowerCase() === name.toLowerCase())?.telefono || '';

  const supplierPhone = (name: string) => rawSupplierPhone(name) || '+34 600 000 000';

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

  const openWaOrderModal = (grp: VehicleGroup) => {
    const firstSupplier = grp.orders[0]?.proveedor || proveedores[0]?.nombre || '';
    const uniqueSupCount = new Set(grp.orders.map((o) => o.proveedor)).size;
    const foundVin = vinByPlate[normalizePlate(grp.matricula)] || '';
    setWaGroup(grp);
    setWaSupplier(firstSupplier);
    setWaOnlySupplierParts(uniqueSupCount > 1);
    setWaIncludeRefs(grp.orders.some((o) => Boolean(o.referencia?.trim())));
    setWaIncludeVin(Boolean(foundVin));
    setWaVin(foundVin);
    setWaMessageEdited(null);
  };

  const waTargetOrders = useMemo(() => {
    if (!waGroup) return [];
    if (!waOnlySupplierParts || !waSupplier) return waGroup.orders;
    const matches = waGroup.orders.filter(
      (o) => o.proveedor.toLowerCase() === waSupplier.toLowerCase()
    );
    return matches.length > 0 ? matches : waGroup.orders;
  }, [waGroup, waOnlySupplierParts, waSupplier]);

  const generatedWaOrderMessage = useMemo(() => {
    if (!waGroup) return '';
    const sup = waSupplier.trim();
    const greet =
      lang === 'en'
        ? sup
          ? `Hello ${sup},`
          : 'Hello,'
        : sup
        ? `Hola ${sup},`
        : 'Hola,';
    const plate = normalizePlate(waGroup.matricula);
    const carLabel = waGroup.marca ? `${waGroup.marca} (${plate})` : plate;
    const header =
      lang === 'en'
        ? `${greet} for this car ${carLabel} I need:`
        : `${greet} para este coche ${carLabel} necesito:`;
    const groupedParts = new Map<string, { name: string; ref: string; qty: number }>();
    for (const o of waTargetOrders) {
      const refVal = waIncludeRefs && o.referencia?.trim() ? o.referencia.trim() : '';
      const key = `${o.pieza.trim().toLowerCase()}__${refVal.toLowerCase()}`;
      const existing = groupedParts.get(key);
      if (existing) existing.qty += 1;
      else groupedParts.set(key, { name: o.pieza.trim(), ref: refVal, qty: 1 });
    }
    const partLines = [...groupedParts.values()].map((item) => {
      const refTxt = item.ref ? ` · Ref. ${item.ref}` : '';
      return `- ${plate} · ${waGroup.marca || ''} · ${item.name}${refTxt} ×${item.qty}`.replace(/\s+·\s+·/g, ' ·');
    });
    const cleanVin = waVin.trim().toUpperCase();
    const lines = [header, ...partLines];
    if (waIncludeVin && cleanVin) {
      lines.push(
        lang === 'en' ? `VIN: ${cleanVin}` : `Bastidor (VIN): ${cleanVin}`
      );
    }
    return lines.join('\n');
  }, [waGroup, waSupplier, waTargetOrders, waIncludeRefs, waIncludeVin, waVin, lang]);

  const finalWaOrderMessage = waMessageEdited ?? generatedWaOrderMessage;

  // Automatic grouping of unsent orders (or in-transit if none unsent): one ready-to-send WhatsApp message per supplier
  const pendingBySupplierMessages = useMemo(() => {
    const unsent = pedidos.filter((p) => p.estado === 'pendiente_enviar');
    const source =
      unsent.length > 0 ? unsent : pedidos.filter((p) => p.estado === 'pedido');
    const bySup = new Map<string, Pedido[]>();
    for (const o of source) {
      const sup = (o.proveedor || '').trim() || (lang === 'en' ? 'Supplier' : 'Proveedor');
      const arr = bySup.get(sup) || [];
      arr.push(o);
      bySup.set(sup, arr);
    }
    return [...bySup.entries()]
      .sort((a, b) => a[0].localeCompare(b[0], 'es'))
      .map(([supplier, orders]) => {
        const grouped = new Map<
          string,
          { plate: string; model: string; part: string; ref: string; qty: number }
        >();
        for (const o of orders) {
          const plate = normalizePlate(o.matricula);
          const ref = (o.referencia || '').trim();
          const key = `${plate}__${o.pieza.trim().toLowerCase()}__${ref.toLowerCase()}`;
          const prev = grouped.get(key);
          if (prev) prev.qty += 1;
          else
            grouped.set(key, {
              plate,
              model: o.marca.trim(),
              part: o.pieza.trim(),
              ref,
              qty: 1,
            });
        }
        const greet =
          lang === 'en'
            ? `Hello ${supplier}, we need the following parts:`
            : `Hola ${supplier}, necesitamos las siguientes piezas:`;
        const lines = [...grouped.values()].map((item) => {
          const modelTxt = item.model ? ` ${item.model}` : '';
          const refTxt = item.ref ? ` · Ref. ${item.ref}` : '';
          return `- ${item.plate}${modelTxt} · ${item.part}${refTxt} ×${item.qty}`;
        });
        const phone = proveedores.find(
          (pr) => pr.nombre.toLowerCase() === supplier.toLowerCase()
        )?.telefono;
        return {
          supplier,
          phone: phone || '',
          orderCount: orders.length,
          unsentOrders: orders.filter((o) => o.estado === 'pendiente_enviar'),
          message: [greet, ...lines].join('\n'),
        };
      });
  }, [pedidos, proveedores, lang]);

  const waSupplierOptions = useMemo(() => {
    const set = new Set<string>();
    waGroup?.orders.forEach((o) => {
      if (o.proveedor.trim()) set.add(o.proveedor.trim());
    });
    proveedores.forEach((pr) => {
      if (pr.nombre.trim()) set.add(pr.nombre.trim());
    });
    return [...set];
  }, [waGroup, proveedores]);

  const filterButtons: { id: OrderFilter; label: string; count: number }[] = [
    {
      id: 'por-enviar',
      label: lang === 'en' ? 'Pending to send' : 'Pendientes de enviar',
      count: tabCounts.toSendCount,
    },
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

  const renderOrderActions = (p: Pedido) => {
    const isOverdue = p.estado === 'pedido' && daysSince(p.fechaPedido) >= 5;
    const menuOpen = actionMenu?.order.id === p.id;
    return (
      <div className="inline-flex items-center gap-1.5">
        {p.estado === 'pendiente_enviar' ? (
          <>
            <a
              href={buildWhatsAppUrl(
                rawSupplierPhone(p.proveedor),
                buildSupplierOrderWaMessage(p, lang, vinByPlate[normalizePlate(p.matricula)])
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onPromptConfirmSent([p])}
              className="px-2.5 py-1.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)] inline-flex items-center gap-1 transition-colors"
              title={lang === 'en' ? 'Send via WhatsApp' : 'Enviar por WhatsApp'}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => onMarkSent([p.id])}
              className="px-2.5 py-1.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[12px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
              title={
                lang === 'en'
                  ? 'Mark as sent (phone or email)'
                  : 'Marcar como enviado (teléfono o email)'
              }
            >
              <Send className="w-3 h-3" />
              <span>{lang === 'en' ? 'Mark as sent' : 'Marcar como enviado'}</span>
            </button>
          </>
        ) : p.estado === 'pedido' ? (
          <>
            {isOverdue && (
              <button
                type="button"
                onClick={() => {
                  tipkit?.invalidateTip('pedidos.receive_and_claim', 'actionPerformed');
                  setClaimOrder(p);
                }}
                className="px-2.5 py-1.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)] inline-flex items-center gap-1 transition-colors cursor-pointer"
                title={lang === 'en' ? 'Follow up with supplier' : 'Reclamar al proveedor'}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {lang === 'en' ? 'Follow up' : 'Reclamar'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onMarkReceived(p.id)}
              className="px-2.5 py-1.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[12px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Receive' : 'Recibir'}</span>
            </button>
            {!isOverdue && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (menuOpen) {
                    setActionMenu(null);
                    return;
                  }
                  const rect = e.currentTarget.getBoundingClientRect();
                  setActionMenu({
                    order: p,
                    top: rect.bottom + 6,
                    right: Math.max(12, window.innerWidth - rect.right),
                  });
                }}
                aria-label={lang === 'en' ? 'More actions' : 'Más acciones'}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="p-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
                title={lang === 'en' ? 'More actions' : 'Más acciones'}
              >
                <MoreHorizontal className="w-3.5 h-3.5" />
              </button>
            )}
          </>
        ) : (
          <button
            type="button"
            onClick={() => onReopenOrder(p.id)}
            className="px-2.5 py-1.5 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            {lang === 'en' ? 'Reopen' : 'Reabrir'}
          </button>
        )}
        <button
          type="button"
          onClick={() => onDeleteOrder(p.id)}
          className="p-1.5 rounded-full text-[var(--faint)] hover:text-[var(--st-late)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
          aria-label={lang === 'en' ? 'Delete order' : 'Eliminar pedido'}
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  const renderStatusCell = (p: Pedido) => {
    if (p.estado === 'pendiente_enviar') {
      return (
        <div>
          <span className="status-led-pill">
            <span className="status-led-dot bg-[var(--sig-warn)]" aria-hidden="true" />
            <span>{t.pendingToSend}</span>
          </span>
          <div className="text-[12px] text-[var(--faint)] mt-0.5">
            {lang === 'en' ? 'Added' : 'Añadido'} {formatShortDate(p.fechaPedido, lang)}
          </div>
        </div>
      );
    }
    const days = daysSince(p.fechaPedido);
    const isLate = p.estado === 'pedido' && days >= 5;
    if (p.estado === 'recibido') {
      return (
        <div>
          <span className="status-led-pill">
            <span className="status-led-dot bg-[var(--sig-ok)]" aria-hidden="true" />
            <span>{lang === 'en' ? 'Received' : 'Recibido'}</span>
          </span>
          <div className="text-[12px] text-[var(--faint)] mt-0.5">
            {formatShortDate(p.fechaRecibido, lang)}
          </div>
        </div>
      );
    }
    if (isLate) {
      return (
        <div>
          <span className="status-led-pill status-led-pill--late">
            <span className="status-led-dot bg-[var(--sig-late)]" aria-hidden="true" />
            <span>
              {t.overdue} · {days}d
            </span>
          </span>
          <div className="text-[12px] text-[var(--muted)] mt-0.5">
            {lang === 'en' ? 'Sent' : 'Enviado'} {formatShortDate(p.fechaPedido, lang)}
          </div>
        </div>
      );
    }
    return (
      <div>
        <span className="status-led-pill">
          <span className="status-led-dot bg-[var(--sig-act)]" aria-hidden="true" />
          <span>
            {t.inTransit} · {days}d
          </span>
        </span>
        <div className="text-[12px] text-[var(--faint)] mt-0.5">
          {lang === 'en' ? 'Sent' : 'Enviado'} {formatShortDate(p.fechaPedido, lang)}
        </div>
      </div>
    );
  };

  // «Jueves, 3 de diciembre · 2 coches · 3 piezas»
  const renderCabeceraDia = (dia: string, gruposDia: VehicleGroup[]) => {
    const { coches, piezas: n } = contarGruposDia(gruposDia);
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

  const renderGroupedByVehicle = (orders: Pedido[], scopeKey: string) => {
    const groups = groupOrdersByVehicle(orders);
    const ultimaFecha = (g: VehicleGroup) =>
      g.orders.reduce((max, p) => (refDateOf(p) > max ? refDateOf(p) : max), '');
    return (
      <div className="divide-y divide-[var(--line-soft)]">
        {agruparPorDia(groups, ultimaFecha).flatMap(({ dia, items: gruposDia }) => [
          <div key={`dia_${scopeKey}_${dia}`} className="px-5 py-2.5 bg-[var(--surface)]">
            {renderCabeceraDia(dia, gruposDia)}
          </div>,
          ...gruposDia.map((grp) => {
          const vKey = `${scopeKey}_${grp.matricula}`;
          const isExpanded =
            selectedPlate === grp.matricula ||
            groups.length === 1 ||
            expandedVehicles.has(vKey);

          return (
            <div key={vKey}>
              <div
                role="button"
                tabIndex={0}
                onClick={() => toggleVehicle(vKey)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleVehicle(vKey);
                  }
                }}
                className={`w-full ${
                  density === 'compact' ? 'py-2.5 px-5' : 'py-3.5 px-5'
                } flex items-center justify-between gap-4 text-left hover:bg-[var(--surface-hover)] cursor-pointer transition-colors`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="text-[var(--muted)] shrink-0">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </span>
                  <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-4 min-w-0 flex-1">
                  <span className="sm:w-[116px] shrink-0">
                    <Matricula valor={grp.matricula} tamano="md" />
                  </span>
                  <div className="min-w-0 w-full sm:w-auto sm:flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[14px] font-semibold text-[var(--ink)] truncate">
                        {grp.marca}
                      </span>
                    </div>
                    <div className="text-[14px] sm:text-[12px] text-[var(--muted)] mt-0.5 flex items-center gap-2 flex-wrap">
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
                      {grp.toSendCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1.5 text-[var(--ink)] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--sig-warn)] shrink-0" aria-hidden="true" />
                            <span>
                              {grp.toSendCount}{' '}
                              {lang === 'en'
                                ? 'pending to send'
                                : grp.toSendCount === 1
                                ? 'pendiente de enviar'
                                : 'pendientes de enviar'}
                            </span>
                          </span>
                        </>
                      )}
                      {grp.lateCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1.5 text-[var(--ink)] font-semibold">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--sig-late)] shrink-0" aria-hidden="true" />
                            <span>
                              {grp.lateCount} {lang === 'en' ? 'overdue' : 'con retraso'}
                            </span>
                          </span>
                        </>
                      )}
                      {grp.lateCount === 0 && grp.pendingCount > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1.5 text-[var(--ink)] font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--sig-act)] shrink-0" aria-hidden="true" />
                            <span>
                              {grp.pendingCount} {lang === 'en' ? 'in transit' : 'en camino'}
                            </span>
                          </span>
                        </>
                      )}
                      {grp.toSendCount === 0 && grp.pendingCount === 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1.5 text-[var(--ink)] font-medium">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--sig-ok)] shrink-0" aria-hidden="true" />
                            <span>
                              {lang === 'en' ? 'All received' : 'Todo recibido'}
                            </span>
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                  <div className="text-right min-w-[96px]">
                    <div className="font-data text-[14px] font-semibold text-[var(--ink)] tabular">
                      {formatEur(grp.totalVat)}
                    </div>
                    <div className="font-data text-[12px] text-[var(--muted)] tabular">
                      {formatEur(grp.totalNet)} {t.base}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openWaOrderModal(grp);
                    }}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)] transition-colors whitespace-nowrap cursor-pointer"
                    title={
                      lang === 'en'
                        ? 'Copy parts order for WhatsApp'
                        : 'Copiar pedido de piezas para WhatsApp'
                    }
                  >
                    <MessageSquare className="w-3 h-3 text-[var(--accent)]" />
                    <span className="hidden sm:inline">WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenVehicle(grp.matricula);
                    }}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)] transition-colors whitespace-nowrap cursor-pointer"
                    title={lang === 'en' ? 'Open vehicle dossier' : 'Abrir ficha del vehículo'}
                  >
                    <FileIcon className="w-3 h-3 text-[var(--accent)]" />
                    <span className="hidden sm:inline">
                      {lang === 'en' ? 'Dossier' : 'Ficha'}
                    </span>
                  </button>
                </div>
              </div>

              {isExpanded && (
                <div className="bg-[var(--surface)] border-t border-[var(--line-soft)] overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <tbody className="divide-y divide-[var(--line-soft)]">
                      {grp.orders.map((p) => {
                        const net = netPrice(p.precio, p.descuento);
                        const vat = withVat(net);
                        return (
                          <tr key={p.id}>
                            <td className="py-2.5 pl-[52px] pr-3 align-middle">
                              <div className="text-[14px] font-medium text-[var(--ink)]">
                                {p.pieza}
                              </div>
                              <div className="text-[12px] text-[var(--muted)] flex items-center gap-1.5 flex-wrap">
                                <span>{p.proveedor}</span>
                                {p.referencia && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-data text-[12px]">
                                      {p.referencia}
                                    </span>
                                  </>
                                )}
                                {p.descuento > 0 && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-data text-[12px]">
                                      -{formatPct(p.descuento, lang)}
                                    </span>
                                  </>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 align-middle whitespace-nowrap w-[175px]">
                              {renderStatusCell(p)}
                            </td>
                            <td className="py-2.5 px-3 align-middle text-right whitespace-nowrap w-[115px]">
                              <div className="font-data text-[13px] font-semibold text-[var(--ink)] tabular">
                                {formatEur(vat)}
                              </div>
                              <div className="font-data text-[12px] text-[var(--muted)] tabular">
                                {formatEur(net)} {t.base}
                              </div>
                            </td>
                            <td className="py-2.5 pl-3 pr-5 align-middle text-right whitespace-nowrap w-[280px]">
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
    <div className="space-y-4 animate-fade-in">
      {/* Cabecera común: título; debajo pestañas + Filtros + WhatsApp + CSV a la izquierda y «Nuevo pedido» a la derecha */}
      <CabeceraPagina
        titulo={t.nav.pedidos}
        descripcion={
          lang === 'en'
            ? 'Filter by vehicle, supplier, year, or month. Received history groups automatically by month.'
            : 'Filtra por vehículo, proveedor, año o mes. Los recibidos se agrupan automáticamente por mes.'
        }
        accion={{ etiqueta: t.cta.pedidos, onClick: onOpenNewOrder }}
        herramientas={
          <>
            <div
              className="inline-flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)] overflow-x-auto min-w-0 max-w-full"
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
                    className={`px-3 py-1.5 rounded-full text-[13px] transition-colors whitespace-nowrap shrink-0 flex items-baseline gap-1.5 ${
                      active
                        ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                        : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                    }`}
                  >
                    <span>{btn.label}</span>
                    <span
                      className={`font-data text-[13px] tabular ${
                        btn.id === 'retraso' && btn.count > 0
                          ? 'text-[var(--st-late)] font-semibold'
                          : btn.id === 'por-enviar' && btn.count > 0
                          ? 'text-[var(--st-warn)] font-semibold'
                          : 'text-[var(--faint)]'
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
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              aria-controls="pedidos-filters-panel"
              className={`${claseBotonSecundario}${
                showFilters || activeFilterCount > 0
                  ? ' !border-[var(--ink)]/35 !text-[var(--ink)]'
                  : ''
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Filters' : 'Filtros'}</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[12px] font-data font-semibold tabular">
                  {activeFilterCount}
                </span>
              )}
            </button>
            {pendingBySupplierMessages.length > 0 && (
              <button
                type="button"
                onClick={() => setShowSupplierWaModal(true)}
                className={claseBotonSecundario}
              >
                <MessageSquare className="w-4 h-4" />
                <span>
                  {lang === 'en' ? 'Send via WhatsApp' : 'Enviar por WhatsApp'}
                </span>
              </button>
            )}
            <button type="button" onClick={handleExportCsv} className={claseBotonSecundario}>
              <Download className="w-4 h-4" />
              <span>CSV</span>
            </button>
          </>
        }
      />

      {/* Dedicated Filter Container (opened via Filtros button) */}
      {showFilters && (
      <section
        id="pedidos-filters-panel"
        aria-label={lang === 'en' ? 'Order filters' : 'Filtros de pedidos'}
        className="tarjeta p-4 space-y-3 animate-fade-in"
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
      )}

      {/* Resumen compacto en una línea: pedidos, retrasos, total sin IVA, total con IVA */}
      <div
        aria-label={lang === 'en' ? 'Orders summary' : 'Resumen de pedidos'}
        className="tarjeta px-4 py-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-[14px] sm:text-[13px]"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-baseline gap-1.5">
            <strong className="font-data font-semibold text-[var(--ink)] tabular">
              {summaryStats.orderCount}
            </strong>
            <span className="text-[var(--muted)]">
              {lang === 'en'
                ? summaryStats.orderCount === 1
                  ? 'order'
                  : 'orders'
                : summaryStats.orderCount === 1
                ? 'pedido'
                : 'pedidos'}
            </span>
          </span>

          <span aria-hidden="true" className="text-[var(--faint)]">
            ·
          </span>

          <span className="inline-flex items-center gap-1.5">
            {summaryStats.lateCount > 0 && (
              <span className="status-led-dot bg-[var(--sig-late)]" aria-hidden="true" />
            )}
            <strong
              className={`font-data font-semibold tabular ${
                summaryStats.lateCount > 0 ? 'text-[var(--st-late)]' : 'text-[var(--ink)]'
              }`}
            >
              {summaryStats.lateCount}
            </strong>
            <span className="text-[var(--muted)]">
              {lang === 'en'
                ? summaryStats.lateCount === 1
                  ? 'delay'
                  : 'delays'
                : summaryStats.lateCount === 1
                ? 'retraso'
                : 'retrasos'}
            </span>
          </span>

          <span aria-hidden="true" className="text-[var(--faint)]">
            ·
          </span>

          <span className="inline-flex items-baseline gap-1.5">
            <span className="text-[var(--muted)]">
              {lang === 'en' ? 'Excl. VAT' : 'Sin IVA'}
            </span>
            <strong className="font-data font-semibold text-[var(--ink)] tabular">
              {formatEur(summaryStats.baseTotal)}
            </strong>
          </span>

          <span aria-hidden="true" className="text-[var(--faint)]">
            ·
          </span>

          <span className="inline-flex items-baseline gap-1.5">
            <span className="text-[var(--muted)]">
              {lang === 'en' ? 'Incl. VAT' : 'Con IVA'}
            </span>
            <strong className="font-data font-semibold text-[var(--ink)] tabular">
              {formatEur(summaryStats.vatTotal)}
            </strong>
          </span>
        </div>

        {(hasActiveFilters && !showFilters) || (useMonthArchive && monthBuckets.length > 1) ? (
          <div className="flex items-center gap-3 text-[12px] text-[var(--muted)]">
            {useMonthArchive && monthBuckets.length > 1 && (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAllMonths(true)}
                  className="hover:text-[var(--ink)] font-medium transition-colors cursor-pointer"
                >
                  {lang === 'en' ? 'Expand all' : 'Abrir meses'}
                </button>
                <span aria-hidden="true" className="text-[var(--faint)]">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => setAllMonths(false)}
                  className="hover:text-[var(--ink)] font-medium transition-colors cursor-pointer"
                >
                  {lang === 'en' ? 'Collapse all' : 'Contraer meses'}
                </button>
              </div>
            )}
            {hasActiveFilters && !showFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{lang === 'en' ? 'Clear filters' : 'Limpiar filtros'}</span>
              </button>
            )}
          </div>
        ) : null}
      </div>

      {(() => {
        const overdue = pedidos
          .filter((p) => p.estado === 'pedido' && daysSince(p.fechaPedido) >= 5)
          .sort((a, b) => daysSince(b.fechaPedido) - daysSince(a.fechaPedido));
        const top = overdue[0];
        if (!top) return null;
        const waited = daysSince(top.fechaPedido);
        const others = overdue.length - 1;
        return (
          <FrictionNudgeCard
            nudgeKey={`late-order:${top.id}`}
            plate={top.matricula}
            badge={
              lang === 'en'
                ? `${waited}d in transit${others > 0 ? ` · +${others} more` : ''}`
                : `${waited} días en camino${others > 0 ? ` · +${others} más` : ''}`
            }
            message={
              lang === 'en' ? (
                <>
                  <strong className="text-[var(--ink)]">{top.proveedor}</strong> has exceeded 5 days
                  on <em className="not-italic font-medium text-[var(--ink)]">{top.pieza}</em>.
                  Want to follow up now?
                </>
              ) : (
                <>
                  <strong className="text-[var(--ink)]">{top.proveedor}</strong> supera los 5 días
                  con <em className="not-italic font-medium text-[var(--ink)]">{top.pieza}</em>.
                  ¿Quieres reclamar ahora?
                </>
              )
            }
            primaryLabel={lang === 'en' ? 'Claim via WhatsApp' : 'Reclamar por WhatsApp'}
            onPrimary={() => {
              tipkit?.invalidateTip('pedidos.receive_and_claim', 'actionPerformed');
              setClaimOrder(top);
            }}
          />
        );
      })()}

      {/* Main Orders Content: Collapsible Month Archive (Recibidos / Todos) OR Direct List */}
      {filtered.length === 0 ? (
        <section className="tarjeta px-6 py-12 text-center">
          <div className="max-w-md mx-auto">
            <h3 className="text-[16px] font-semibold text-[var(--ink)]">
              {hasActiveFilters || q
                ? t.emptySearch
                : filter === 'por-enviar'
                ? lang === 'en'
                  ? 'No orders waiting to be sent'
                  : 'No hay pedidos pendientes de enviar'
                : lang === 'en'
                ? 'No part orders yet'
                : 'Todavía no hay pedidos de recambios'}
            </h3>
            {!hasActiveFilters && !q && (
              <p className="mt-1.5 text-[13.5px] text-[var(--muted)] leading-relaxed">
                {filter === 'por-enviar'
                  ? lang === 'en'
                    ? 'When you click "Order" in Inspections, the part appears here until you send it to the supplier via WhatsApp, phone, or email.'
                    : 'Al pulsar «Pedir» en Inspecciones, la pieza aparece aquí hasta que la envíes al proveedor por WhatsApp, teléfono o email.'
                  : lang === 'en'
                  ? 'Every part ordered from Inspections (or added here) stays grouped by vehicle. Bielify automatically flags orders waiting over 5 days.'
                  : 'Cada pieza que pidas desde Inspecciones (o añadas aquí) queda agrupada por coche. Bielify avisa en rojo si un recambio tarda más de 5 días.'}
              </p>
            )}
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] text-[13px] font-semibold text-[var(--ink)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Reset filters' : 'Quitar filtros'}</span>
              </button>
            ) : (
              !q && (
                <button
                  type="button"
                  onClick={onOpenNewOrder}
                  className="mt-5 inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t.cta.pedidos}</span>
                </button>
              )
            )}
          </div>
        </section>
      ) : useMonthArchive ? (
        <div className="space-y-4">
          {monthBuckets.map((bucket, idx) => {
            const open = isMonthExpanded(bucket.key, idx);
            return (
              <section
                key={bucket.key}
                className="tarjeta group overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggleMonth(bucket.key, idx)}
                  aria-expanded={open}
                  className="w-full px-5 py-3.5 flex items-center justify-between gap-4 bg-[var(--surface)] hover:bg-[var(--surface-hover)] transition-colors text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-[var(--muted)] shrink-0">
                      {open ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                      <h2 className="text-[15px] font-semibold text-[var(--ink)] shrink-0">
                        {bucket.label}
                      </h2>
                      <span className="text-[12px] text-[var(--muted)] shrink-0">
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
                    <span className="hidden sm:inline font-data text-[12px] text-[var(--muted)] ml-2">
                      {t.withVat}
                    </span>
                  </div>
                </button>

                {open && (
                  <div className="border-t border-[var(--line)]">
                    {renderGroupedByVehicle(bucket.orders, bucket.key)}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <section className="tarjeta group overflow-hidden">
          {renderGroupedByVehicle(filtered, filter)}
        </section>
      )}

      <InlineTipView tipId="pedidos.receive_and_claim" />

      {/* Overflow ⋯ menu for Reclamar before 5 days (portaled so overflow-hidden never clips it) */}
      {actionMenu &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={actionMenuRef}
            role="menu"
            style={{
              position: 'fixed',
              top: actionMenu.top,
              right: actionMenu.right,
              zIndex: 80,
            }}
            className="min-w-[168px] py-1 rounded-[12px] bg-[var(--surface)] border border-[var(--line)] shadow-[0_8px_24px_rgba(0,0,0,0.12)] animate-fade-in"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                const target = actionMenu.order;
                setActionMenu(null);
                tipkit?.invalidateTip('pedidos.receive_and_claim', 'actionPerformed');
                setClaimOrder(target);
              }}
              className="w-full px-3.5 py-2 text-left text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--surface-hover)] flex items-center gap-2 transition-colors cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[var(--muted)] shrink-0" />
              <span>{lang === 'en' ? 'Follow up' : 'Reclamar'}</span>
            </button>
          </div>,
          document.body
        )}

      {/* Supplier Claim / WhatsApp Message Modal */}
      {claimOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md tarjeta overflow-hidden animate-fade-in"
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
              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[13px] font-semibold text-[var(--ink)] transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Copy message' : 'Copiar mensaje'}</span>
                </button>
                <a
                  href={buildWhatsAppUrl(
                    supplierPhone(claimOrder.proveedor),
                    claimMessage(claimOrder)
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Open WhatsApp' : 'Abrir WhatsApp'}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Supplier Order WhatsApp Copy-Paste Modal */}
      {waGroup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          onClick={() => setWaGroup(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg tarjeta overflow-hidden animate-fade-in"
          >
            <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[16px] font-semibold text-[var(--ink)]">
                  {lang === 'en' ? 'Order parts via WhatsApp' : 'Pedir piezas por WhatsApp'}
                </h3>
                <div className="mt-0.5 text-[12px] text-[var(--muted)] truncate">
                  {waGroup.marca} · {normalizePlate(waGroup.matricula)} · {waTargetOrders.length}{' '}
                  {lang === 'en'
                    ? waTargetOrders.length === 1
                      ? 'part'
                      : 'parts'
                    : waTargetOrders.length === 1
                    ? 'pieza'
                    : 'piezas'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setWaGroup(null)}
                className="p-1 rounded-full text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="text-[12px] font-medium text-[var(--muted)] space-y-1">
                  <span>{lang === 'en' ? 'Supplier' : 'Proveedor'}</span>
                  <select
                    value={waSupplier}
                    onChange={(e) => {
                      setWaSupplier(e.target.value);
                      setWaMessageEdited(null);
                    }}
                    className="w-full h-9 px-2.5 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)]"
                  >
                    {waSupplierOptions.map((sup) => (
                      <option key={sup} value={sup}>
                        {sup}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="text-[12px] font-medium text-[var(--muted)] space-y-1">
                  <span>{lang === 'en' ? 'VIN (optional)' : 'Bastidor / VIN (opcional)'}</span>
                  <input
                    type="text"
                    value={waVin}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase();
                      setWaVin(val);
                      if (val.trim()) setWaIncludeVin(true);
                      setWaMessageEdited(null);
                    }}
                    placeholder="VSSZZZ..."
                    className="w-full h-9 px-2.5 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[13px] font-data text-[var(--ink)] placeholder:text-[var(--faint)]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[12.5px] text-[var(--ink-secondary)]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={waIncludeRefs}
                    onChange={(e) => {
                      setWaIncludeRefs(e.target.checked);
                      setWaMessageEdited(null);
                    }}
                    className="rounded border-[var(--field-border)] accent-[var(--brand)] cursor-pointer"
                  />
                  <span>{lang === 'en' ? 'Include references' : 'Incluir referencias'}</span>
                </label>

                <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={waIncludeVin}
                    onChange={(e) => {
                      setWaIncludeVin(e.target.checked);
                      setWaMessageEdited(null);
                    }}
                    className="rounded border-[var(--field-border)] accent-[var(--brand)] cursor-pointer"
                  />
                  <span>{lang === 'en' ? 'Include VIN' : 'Incluir bastidor (VIN)'}</span>
                </label>

                {new Set(waGroup.orders.map((o) => o.proveedor)).size > 1 && (
                  <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={waOnlySupplierParts}
                      onChange={(e) => {
                        setWaOnlySupplierParts(e.target.checked);
                        setWaMessageEdited(null);
                      }}
                      className="rounded border-[var(--field-border)] accent-[var(--brand)] cursor-pointer"
                    />
                    <span>
                      {lang === 'en'
                        ? "Only this supplier's parts"
                        : 'Solo piezas de este proveedor'}
                    </span>
                  </label>
                )}
              </div>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-[12px] font-medium text-[var(--muted)]">
                  <span>{lang === 'en' ? 'Message to copy / send' : 'Mensaje listo para copiar / enviar'}</span>
                  {waMessageEdited !== null && (
                    <button
                      type="button"
                      onClick={() => setWaMessageEdited(null)}
                      className="text-[12px] font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer"
                    >
                      {lang === 'en' ? 'Reset' : 'Restablecer'}
                    </button>
                  )}
                </div>
                <textarea
                  rows={Math.min(10, Math.max(4, finalWaOrderMessage.split('\n').length + 1))}
                  value={finalWaOrderMessage}
                  onChange={(e) => setWaMessageEdited(e.target.value)}
                  className="w-full p-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--line)] text-[13px] text-[var(--ink)] leading-relaxed resize-y focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
                />
              </label>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setWaGroup(null)}
                  className="px-3.5 py-2 rounded-full text-[13px] font-medium text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  {lang === 'en' ? 'Close' : 'Cerrar'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(finalWaOrderMessage);
                    onToast(
                      lang === 'en'
                        ? 'Order message copied for WhatsApp.'
                        : 'Mensaje de pedido copiado para WhatsApp.'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[13px] font-semibold text-[var(--ink)] transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Copy' : 'Copiar'}</span>
                </button>
                <a
                  href={buildWhatsAppUrl(
                    rawSupplierPhone(waSupplier),
                    finalWaOrderMessage
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    const unsent = waTargetOrders.filter(
                      (o) => o.estado === 'pendiente_enviar'
                    );
                    if (unsent.length > 0) {
                      setWaGroup(null);
                      onPromptConfirmSent(unsent);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Send via WhatsApp' : 'Enviar por WhatsApp'}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Grouped-by-Supplier WhatsApp Orders Modal (one message per supplier) */}
      {showSupplierWaModal && (
        <div
          className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setShowSupplierWaModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[85vh] flex flex-col tarjeta overflow-hidden animate-fade-in"
          >
            <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-3 shrink-0">
              <div>
                <h3 className="text-[16px] font-semibold text-[var(--ink)]">
                  {lang === 'en'
                    ? 'Send orders via WhatsApp (by supplier)'
                    : 'Enviar pedidos por WhatsApp (por proveedor)'}
                </h3>
                <p className="text-[12px] text-[var(--muted)] mt-0.5">
                  {lang === 'en'
                    ? `${pendingBySupplierMessages.length} supplier messages grouped automatically — one line per part.`
                    : `${pendingBySupplierMessages.length} mensajes agrupados automáticamente por proveedor — una línea por pieza.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowSupplierWaModal(false)}
                className="p-1 rounded-full text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {pendingBySupplierMessages.map((entry) => (
                <div
                  key={entry.supplier}
                  className="p-4 rounded-[12px] border border-[var(--line)] bg-[var(--surface)] space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[14px] font-semibold text-[var(--ink)]">
                        {entry.supplier}
                      </div>
                      <div className="text-[12px] text-[var(--muted)] font-data">
                        {entry.orderCount}{' '}
                        {lang === 'en'
                          ? entry.orderCount === 1
                            ? 'part'
                            : 'parts'
                          : entry.orderCount === 1
                          ? 'pieza'
                          : 'piezas'}
                        {entry.phone ? ` · ${entry.phone}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(entry.message);
                          onToast(
                            lang === 'en'
                              ? `Message for ${entry.supplier} copied.`
                              : `Mensaje para ${entry.supplier} copiado.`
                          );
                        }}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--ink)] transition-colors cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{lang === 'en' ? 'Copy' : 'Copiar'}</span>
                      </button>
                      <a
                        href={buildWhatsAppUrl(
                          entry.phone,
                          entry.message
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          if (entry.unsentOrders.length > 0) {
                            setShowSupplierWaModal(false);
                            onPromptConfirmSent(entry.unsentOrders);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[12px] font-semibold hover:bg-[var(--brand-hover)] transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'en' ? 'Send via WhatsApp' : 'Enviar por WhatsApp'}
                        </span>
                      </a>
                    </div>
                  </div>
                  <pre className="p-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--line-soft)] text-[12.5px] text-[var(--ink)] whitespace-pre-wrap font-sans leading-relaxed">
                    {entry.message}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
