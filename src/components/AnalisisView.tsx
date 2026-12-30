import React, { useMemo, useState } from 'react';
import { CabeceraPagina, claseBotonSecundario } from './CabeceraPagina';
import { ContainerHoverInfo, InlineTipView } from '../tipkit';
import { RejillaDatos, TarjetaDato } from './TarjetaDato';
import {
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Download,
} from 'lucide-react';
import {
  COPY,
  daysSince,
  formatShortDate,
  IVA_RATE,
  netPrice,
  sumPanels,
  withVat,
} from '../data/seedData';
import {
  formatCount,
  formatEur,
  formatNumber,
  formatPanelCount,
  formatPct,
  pluralize,
} from '../utils/format';
import { DensityMode, HojaTrabajo, Inspeccion, Lang, Pedido, PlanId } from '../types/bielify';
import { ConfigNomina } from '../data/payroll';
import { attributeHojaWork, roleLabel } from '../utils/workOrderRoles';
import { plateKey, plateMatchesQuery } from '../utils/companion';
import { daysBetweenIso, getMadridNowParts } from '../utils/madridDate';
import { buildWorkerMonthlyStats } from '../utils/workerMonthlyStats';
import { Matricula } from './Matricula';
import { PiezasPorMes } from './PiezasPorMes';
import { SupplierSavingsCard } from './SupplierSavingsCard';
import { UnderlineTabs } from './UnderlineTabs';

interface AnalisisViewProps {
  pedidos: Pedido[];
  inspecciones: Inspeccion[];
  hojas: HojaTrabajo[];
  plan?: PlanId;
  searchQuery: string;
  density: DensityMode;
  lang: Lang;
  onExport: () => void;
  payrollConfig?: ConfigNomina;
  onChangePayrollConfig?: (next: ConfigNomina) => void;
  payrollCloudSynced?: boolean;
  payrollSyncing?: boolean;
}

type PartSort = 'spend' | 'count' | 'discount';

function daysBetween(startIso: string, endIso: string): number {
  return daysBetweenIso(startIso, endIso);
}

function monthLabel(monthStr: string, lang: Lang): string {
  const m = parseInt(monthStr, 10);
  if (!m || m < 1 || m > 12) return monthStr;
  const s = new Date(2026, m - 1, 1).toLocaleDateString(
    lang === 'en' ? 'en-GB' : 'es-ES',
    { month: 'long' }
  );
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function formatYm(ym: string, lang: Lang): string {
  const [y, m] = ym.split('-');
  if (!y || !m) return ym;
  return `${monthLabel(m, lang)} ${y}`;
}

export function buildAnalyticsCsv(
  pedidos: Pedido[],
  hojas: HojaTrabajo[],
  lang: Lang
): string {
  const lines: string[] = [];
  const q = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;

  const gross = pedidos.reduce((s, p) => s + (Number(p.precio) || 0), 0);
  const net = pedidos.reduce((s, p) => s + netPrice(p.precio, p.descuento), 0);
  const saved = Math.max(0, gross - net);
  const vatOnly = net * IVA_RATE;
  const totalVat = withVat(net);
  const effectiveDisc = gross > 0 ? (saved / gross) * 100 : 0;

  lines.push(
    lang === 'en'
      ? 'SECTION,METRIC,VALUE'
      : 'SECCION,METRICA,VALOR'
  );
  lines.push([q('Resumen'), q('Pedidos'), q(pedidos.length)].join(','));
  lines.push([q('Resumen'), q('PVP Bruto (EUR)'), q(gross.toFixed(2))].join(','));
  lines.push([q('Resumen'), q('Ahorro Descuentos (EUR)'), q(saved.toFixed(2))].join(','));
  lines.push([q('Resumen'), q('Descuento Efectivo (%)'), q(effectiveDisc.toFixed(1))].join(','));
  lines.push([q('Resumen'), q('Base Neta (EUR)'), q(net.toFixed(2))].join(','));
  lines.push([q('Resumen'), q('IVA 21% (EUR)'), q(vatOnly.toFixed(2))].join(','));
  lines.push([q('Resumen'), q('Total con IVA (EUR)'), q(totalVat.toFixed(2))].join(','));
  lines.push('');

  // Supplier table
  lines.push('PROVEEDOR,PEDIDOS,DTO_MEDIO_%,AHORRO_EUR,BASE_NETA_EUR,TOTAL_IVA_EUR');
  const supMap = new Map<
    string,
    { count: number; discSum: number; gross: number; net: number }
  >();
  pedidos.forEach((p) => {
    const c = supMap.get(p.proveedor) || { count: 0, discSum: 0, gross: 0, net: 0 };
    c.count += 1;
    c.discSum += p.descuento || 0;
    c.gross += Number(p.precio) || 0;
    c.net += netPrice(p.precio, p.descuento);
    supMap.set(p.proveedor, c);
  });
  [...supMap.entries()]
    .sort((a, b) => b[1].net - a[1].net)
    .forEach(([name, v]) => {
      lines.push(
        [
          q(name),
          v.count,
          (v.discSum / v.count).toFixed(1),
          (v.gross - v.net).toFixed(2),
          v.net.toFixed(2),
          withVat(v.net).toFixed(2),
        ].join(',')
      );
    });
  lines.push('');

  // Workers bodywork table
  lines.push(
    'TRABAJADOR,HOJAS_ABIERTAS,HOJAS_TERMINADAS,PIEZAS,REPARAR,SUSTITUIR,PREPARAR,PINTAR,DIFUMINAR,PULIR'
  );
  const wMap = new Map<
    string,
    {
      open: number;
      done: number;
      panels: number;
      rep: number;
      sust: number;
      prep: number;
      pint: number;
      difum: number;
      pulir: number;
    }
  >();
  const wSeen = new Map<string, Map<string, number>>();
  hojas.forEach((h) => {
    for (const attr of attributeHojaWork(h)) {
      const c = wMap.get(attr.name) || {
        open: 0,
        done: 0,
        panels: 0,
        rep: 0,
        sust: 0,
        prep: 0,
        pint: 0,
        difum: 0,
        pulir: 0,
      };
      let seen = wSeen.get(attr.name);
      if (!seen) {
        seen = new Map();
        wSeen.set(attr.name, seen);
      }
      if (!seen.has(h.id)) {
        seen.set(h.id, attr.panels);
        if (h.estado === 'abierta') c.open += 1;
        else c.done += 1;
        c.panels = Math.round((c.panels + attr.panels) * 100) / 100;
      } else {
        const prevMax = seen.get(h.id)!;
        if (attr.panels > prevMax) {
          seen.set(h.id, attr.panels);
          c.panels = Math.round((c.panels + (attr.panels - prevMax)) * 100) / 100;
        }
      }
      c.rep = Math.round((c.rep + attr.actions.reparar) * 100) / 100;
      c.sust = Math.round((c.sust + attr.actions.sustituir) * 100) / 100;
      c.prep = Math.round((c.prep + attr.prepOps + attr.prepBlendOps * 0.5) * 100) / 100;
      c.pint = Math.round((c.pint + attr.actions.pintar) * 100) / 100;
      c.difum = Math.round((c.difum + attr.actions.difuminar) * 100) / 100;
      c.pulir = Math.round((c.pulir + attr.actions.pulir) * 100) / 100;
      wMap.set(attr.name, c);
    }
  });
  [...wMap.entries()].forEach(([name, v]) => {
    lines.push(
      [q(name), v.open, v.done, v.panels, v.rep, v.sust, v.prep, v.pint, v.difum, v.pulir].join(',')
    );
  });

  return lines.join('\n');
}

export const AnalisisView: React.FC<AnalisisViewProps> = ({
  pedidos,
  inspecciones,
  hojas,
  plan,
  searchQuery,
  density,
  lang,
  onExport,
  payrollConfig,
  onChangePayrollConfig,
  payrollCloudSynced,
  payrollSyncing,
}) => {
  const t = COPY[lang];
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [suppliersShowAll, setSuppliersShowAll] = useState(false);
  const [partsShowAll, setPartsShowAll] = useState(false);
  const [workersListOpen, setWorkersListOpen] = useState(false);
  const [partSort, setPartSort] = useState<PartSort>('spend');
  const [expandedSupplier, setExpandedSupplier] = useState<string | null>(null);
  const [expandedWorker, setExpandedWorker] = useState<string | null>(null);
  const [selectedWorkerFilter, setSelectedWorkerFilter] = useState<string>('');
  const [selectedWorkerMonthYm, setSelectedWorkerMonthYm] = useState<string>('');
  const [expandedWorkerMonth, setExpandedWorkerMonth] = useState<string | null>(null);

  const scrollExpandedRowIntoView = (rowEl: HTMLTableRowElement | null) => {
    if (!rowEl) return;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const detailRow = rowEl.nextElementSibling as HTMLElement | null;
        if (!detailRow) return;
        const rect = detailRow.getBoundingClientRect();
        if (rect.bottom > window.innerHeight - 16) {
          const prefersReduced =
            typeof window !== 'undefined' &&
            window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
          detailRow.scrollIntoView({
            behavior: prefersReduced ? 'auto' : 'smooth',
            block: 'nearest',
          });
        }
      });
    });
  };

  const q = searchQuery.trim().toLowerCase();

  // Period options derived from orders + work orders
  const yearOptions = useMemo(() => {
    const set = new Set<string>();
    pedidos.forEach((p) => {
      const y = (p.fechaRecibido || p.fechaPedido).slice(0, 4);
      if (y) set.add(y);
    });
    hojas.forEach((h) => {
      const y = h.fechaRecepcion.slice(0, 4);
      if (y) set.add(y);
    });
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [pedidos, hojas]);

  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    pedidos.forEach((p) => {
      const dt = p.fechaRecibido || p.fechaPedido;
      if (selectedYear && dt.slice(0, 4) !== selectedYear) return;
      const m = dt.slice(5, 7);
      if (m) set.add(m);
    });
    hojas.forEach((h) => {
      if (selectedYear && h.fechaRecepcion.slice(0, 4) !== selectedYear) return;
      const m = h.fechaRecepcion.slice(5, 7);
      if (m) set.add(m);
    });
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [pedidos, hojas, selectedYear]);

  // Period-filtered orders & work orders
  const scopedPedidos = useMemo(() => {
    return pedidos.filter((p) => {
      const dt = p.fechaRecibido || p.fechaPedido;
      if (selectedYear && dt.slice(0, 4) !== selectedYear) return false;
      if (selectedMonth && dt.slice(5, 7) !== selectedMonth) return false;
      return true;
    });
  }, [pedidos, selectedYear, selectedMonth]);

  const scopedHojas = useMemo(() => {
    return hojas.filter((h) => {
      if (selectedYear && h.fechaRecepcion.slice(0, 4) !== selectedYear) return false;
      if (selectedMonth && h.fechaRecepcion.slice(5, 7) !== selectedMonth) return false;
      return true;
    });
  }, [hojas, selectedYear, selectedMonth]);

  const metrics = useMemo(() => {
    // 1) Detailed Total Parts Spend + Supplier Discounts
    let grossTotal = 0;
    let netTotal = 0;
    let receivedNet = 0;
    let pendingNet = 0;
    let receivedCount = 0;
    let pendingCount = 0;
    let lateCount = 0;
    let discountSum = 0;
    let maxDiscount = 0;
    let minDiscount = scopedPedidos.length ? 100 : 0;

    scopedPedidos.forEach((p) => {
      const gross = Number(p.precio) || 0;
      const disc = Number(p.descuento) || 0;
      const net = netPrice(gross, disc);
      grossTotal += gross;
      netTotal += net;
      discountSum += disc;
      if (disc > maxDiscount) maxDiscount = disc;
      if (disc < minDiscount) minDiscount = disc;

      if (p.estado === 'recibido') {
        receivedCount += 1;
        receivedNet += net;
      } else {
        pendingCount += 1;
        pendingNet += net;
        if (p.estado === 'pedido' && daysSince(p.fechaPedido) >= 5) lateCount += 1;
      }
    });

    const discountSavedBase = Math.max(0, grossTotal - netTotal);
    const effectiveDiscountPct = grossTotal > 0 ? (discountSavedBase / grossTotal) * 100 : 0;
    const avgDiscountPct = scopedPedidos.length ? discountSum / scopedPedidos.length : 0;
    const vatAmount = netTotal * IVA_RATE;
    const totalWithVat = withVat(netTotal);
    const avgOrderVat = scopedPedidos.length ? totalWithVat / scopedPedidos.length : 0;

    // Estimated margin from quoted inspection items
    let costSum = 0;
    let clientSum = 0;
    inspecciones.forEach((insp) => {
      insp.piezas.forEach((pz) => {
        if (pz.precioCliente && pz.precios.length > 0) {
          const bestNet = Math.min(...pz.precios.map((qt) => netPrice(qt.precio, qt.descuento)));
          costSum += bestNet;
          clientSum += pz.precioCliente;
        }
      });
    });
    const marginEur = Math.max(0, clientSum - costSum);
    const marginPct = clientSum > 0 ? (marginEur / clientSum) * 100 : 0;

    // Monthly spend breakdown (descending)
    const monthMap = new Map<
      string,
      { ym: string; orders: number; gross: number; net: number; vat: number; saved: number }
    >();
    scopedPedidos.forEach((p) => {
      const ym = (p.fechaRecibido || p.fechaPedido).slice(0, 7);
      const curr = monthMap.get(ym) || { ym, orders: 0, gross: 0, net: 0, vat: 0, saved: 0 };
      const gross = Number(p.precio) || 0;
      const net = netPrice(gross, p.descuento);
      curr.orders += 1;
      curr.gross += gross;
      curr.net += net;
      curr.vat += withVat(net);
      curr.saved += Math.max(0, gross - net);
      monthMap.set(ym, curr);
    });
    const monthlySpend = [...monthMap.values()].sort((a, b) => b.ym.localeCompare(a.ym));

    // 2) Detailed Statistics for Each Supplier
    const supMap = new Map<
      string,
      {
        nombre: string;
        orders: Pedido[];
        vehicles: Set<string>;
        gross: number;
        net: number;
        saved: number;
        discSum: number;
        minDisc: number;
        maxDisc: number;
        received: number;
        pending: number;
        late: number;
        leadDaysSum: number;
        leadDaysCount: number;
      }
    >();
    scopedPedidos.forEach((p) => {
      const gross = Number(p.precio) || 0;
      const disc = Number(p.descuento) || 0;
      const net = netPrice(gross, disc);
      const curr = supMap.get(p.proveedor) || {
        nombre: p.proveedor,
        orders: [],
        vehicles: new Set<string>(),
        gross: 0,
        net: 0,
        saved: 0,
        discSum: 0,
        minDisc: 100,
        maxDisc: 0,
        received: 0,
        pending: 0,
        late: 0,
        leadDaysSum: 0,
        leadDaysCount: 0,
      };
      curr.orders.push(p);
      curr.vehicles.add(plateKey(p.matricula));
      curr.gross += gross;
      curr.net += net;
      curr.saved += Math.max(0, gross - net);
      curr.discSum += disc;
      if (disc < curr.minDisc) curr.minDisc = disc;
      if (disc > curr.maxDisc) curr.maxDisc = disc;
      if (p.estado === 'recibido') {
        curr.received += 1;
        if (p.fechaRecibido) {
          curr.leadDaysSum += daysBetween(p.fechaPedido, p.fechaRecibido);
          curr.leadDaysCount += 1;
        }
      } else {
        curr.pending += 1;
        if (p.estado === 'pedido' && daysSince(p.fechaPedido) >= 5) curr.late += 1;
      }
      supMap.set(p.proveedor, curr);
    });
    const suppliers = [...supMap.values()]
      .map((s) => ({
        ...s,
        count: s.orders.length,
        vehicleCount: s.vehicles.size,
        totalVat: withVat(s.net),
        avgDisc: s.orders.length ? s.discSum / s.orders.length : 0,
        avgLeadDays: s.leadDaysCount ? s.leadDaysSum / s.leadDaysCount : null,
        sharePct: totalWithVat > 0 ? (withVat(s.net) / totalWithVat) * 100 : 0,
      }))
      .filter(
        (s) =>
          !q ||
          s.nombre.toLowerCase().includes(q) ||
          s.orders.some(
            (o) =>
              o.pieza.toLowerCase().includes(q) || plateMatchesQuery(o.matricula, q)
          )
      )
      .sort((a, b) => b.totalVat - a.totalVat);

    // 3) Statistics for Each Car Part
    const partMap = new Map<
      string,
      {
        key: string;
        nombre: string;
        referencia?: string;
        count: number;
        vehicles: Set<string>;
        suppliers: Set<string>;
        grossSum: number;
        netSum: number;
        discSum: number;
        bestNet: number;
        bestSupplier: string;
        lastDate: string;
      }
    >();
    scopedPedidos.forEach((p) => {
      const key = p.pieza.trim().toLowerCase();
      const gross = Number(p.precio) || 0;
      const disc = Number(p.descuento) || 0;
      const net = netPrice(gross, disc);
      const existing = partMap.get(key);
      if (existing) {
        existing.count += 1;
        existing.vehicles.add(plateKey(p.matricula));
        existing.suppliers.add(p.proveedor);
        existing.grossSum += gross;
        existing.netSum += net;
        existing.discSum += disc;
        if (!existing.referencia && p.referencia) existing.referencia = p.referencia;
        if (net < existing.bestNet) {
          existing.bestNet = net;
          existing.bestSupplier = p.proveedor;
        }
        if (p.fechaPedido > existing.lastDate) existing.lastDate = p.fechaPedido;
      } else {
        partMap.set(key, {
          key,
          nombre: p.pieza.trim(),
          referencia: p.referencia,
          count: 1,
          vehicles: new Set([plateKey(p.matricula)]),
          suppliers: new Set([p.proveedor]),
          grossSum: gross,
          netSum: net,
          discSum: disc,
          bestNet: net,
          bestSupplier: p.proveedor,
          lastDate: p.fechaPedido,
        });
      }
    });
    const parts = [...partMap.values()]
      .map((pt) => ({
        ...pt,
        vehicleCount: pt.vehicles.size,
        supplierList: [...pt.suppliers],
        avgNet: pt.netSum / pt.count,
        avgDisc: pt.discSum / pt.count,
        saved: Math.max(0, pt.grossSum - pt.netSum),
        totalVat: withVat(pt.netSum),
      }))
      .filter(
        (pt) =>
          !q ||
          pt.nombre.toLowerCase().includes(q) ||
          (pt.referencia || '').toLowerCase().includes(q) ||
          pt.bestSupplier.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        if (partSort === 'count') return b.count - a.count || b.totalVat - a.totalVat;
        if (partSort === 'discount') return b.avgDisc - a.avgDisc || b.totalVat - a.totalVat;
        return b.totalVat - a.totalVat;
      });

    // 4) Bodywork by Workers (piezas pintadas y preparadas contadas aparte)
    const workerStatsAll = buildWorkerMonthlyStats(scopedHojas, { searchQuery: q });
    const workerStatsFiltered = selectedWorkerMonthYm
      ? buildWorkerMonthlyStats(scopedHojas, {
          monthYm: selectedWorkerMonthYm,
          searchQuery: q,
        })
      : workerStatsAll;

    // Unique vehicle panels across work orders in the selected period (never triple-counted across roles)
    const totalBodyPanels =
      Math.round(scopedHojas.reduce((s, h) => s + sumPanels(h.piezas), 0) * 2) / 2;
    const openHojasCount = scopedHojas.filter((h) => h.estado === 'abierta').length;
    const finishedHojasCount = scopedHojas.length - openHojasCount;

    return {
      grossTotal,
      netTotal,
      discountSavedBase,
      effectiveDiscountPct,
      avgDiscountPct,
      minDiscount,
      maxDiscount,
      vatAmount,
      totalWithVat,
      avgOrderVat,
      receivedNet,
      receivedVat: withVat(receivedNet),
      pendingNet,
      pendingVat: withVat(pendingNet),
      receivedCount,
      pendingCount,
      lateCount,
      marginEur,
      marginPct,
      monthlySpend,
      suppliers,
      parts,
      workers: workerStatsFiltered.workers,
      allWorkers: workerStatsAll.workers,
      workerSheetCountByMonth: workerStatsAll.sheetCountByMonth,
      workerMonthsWithData: workerStatsAll.monthsWithData,
      totalBodyPanels,
      openHojasCount,
      finishedHojasCount,
    };
  }, [scopedPedidos, scopedHojas, inspecciones, partSort, q, selectedWorkerMonthYm]);

  // All selectable months for worker statistics (last 12 months + any month with sheets, newest first)
  const workerMonthOptions = useMemo(() => {
    const set = new Set<string>(metrics.workerMonthsWithData);
    const now = getMadridNowParts();
    let endYear = now.year;
    let endMonth = now.month - 1;
    if (selectedYear) {
      endYear = Number(selectedYear);
      if (selectedMonth) endMonth = Number(selectedMonth) - 1;
      else if (endYear !== now.year) endMonth = 11;
    }
    if (selectedMonth && selectedYear) {
      set.add(`${selectedYear}-${selectedMonth}`);
    } else {
      for (let i = 0; i < 12; i++) {
        const d = new Date(Date.UTC(endYear, endMonth - i, 1));
        const ym = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
        if (!selectedYear || ym.startsWith(`${selectedYear}-`)) {
          set.add(ym);
        }
      }
    }
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [metrics.workerMonthsWithData, selectedYear, selectedMonth]);

  const activeWorkerRow = useMemo(
    () =>
      selectedWorkerFilter
        ? metrics.allWorkers.find((w) => w.nombre === selectedWorkerFilter) || null
        : null,
    [metrics.allWorkers, selectedWorkerFilter]
  );

  const activeWorkerMonths = useMemo(() => {
    if (!activeWorkerRow) return [];
    if (!selectedWorkerMonthYm) return activeWorkerRow.months;
    return activeWorkerRow.months.filter((m) => m.ym === selectedWorkerMonthYm);
  }, [activeWorkerRow, selectedWorkerMonthYm]);

  const maxMonthVat = Math.max(1, ...metrics.monthlySpend.map((m) => m.vat));
  const maxSupplierVat = Math.max(1, ...metrics.suppliers.map((s) => s.totalVat));
  const maxWorkerPanels = Math.max(1, ...metrics.workers.map((w) => w.paneles));
  const maxActiveWorkerMonthPanels = Math.max(
    1,
    ...activeWorkerMonths.map((m) => m.paneles)
  );

  const rowPy = density === 'compact' ? 'py-2.5' : 'py-3.5';
  const hasPeriodFilter = Boolean(selectedYear || selectedMonth);

  const SUPPLIERS_PREVIEW_LIMIT = 4;
  const visibleSuppliers = suppliersShowAll
    ? metrics.suppliers
    : metrics.suppliers.slice(0, SUPPLIERS_PREVIEW_LIMIT);
  const hiddenSuppliersCount = Math.max(0, metrics.suppliers.length - SUPPLIERS_PREVIEW_LIMIT);
  const canToggleSuppliers = metrics.suppliers.length > SUPPLIERS_PREVIEW_LIMIT;

  const PARTS_PREVIEW_LIMIT = 4;
  const visibleParts = partsShowAll
    ? metrics.parts
    : metrics.parts.slice(0, PARTS_PREVIEW_LIMIT);
  const hiddenPartsCount = Math.max(0, metrics.parts.length - PARTS_PREVIEW_LIMIT);
  const canToggleParts = metrics.parts.length > PARTS_PREVIEW_LIMIT;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabecera común: título; debajo periodo + CSV a la izquierda (aquí no hay nada que crear) */}
      <CabeceraPagina
        titulo={t.nav.analisis}
        herramientas={
          <>
        <select
          aria-label={lang === 'en' ? 'Filter by year' : 'Filtrar por año'}
          value={selectedYear}
          onChange={(e) => {
            setSelectedYear(e.target.value);
            setSelectedMonth('');
            setSelectedWorkerMonthYm('');
            setExpandedWorkerMonth(null);
          }}
          className="h-9 px-3 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)]"
        >
          <option value="">{lang === 'en' ? 'All years' : 'Todos los años'}</option>
          {yearOptions.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>

        <select
          aria-label={lang === 'en' ? 'Filter by month' : 'Filtrar por mes'}
          value={selectedMonth}
          onChange={(e) => {
            setSelectedMonth(e.target.value);
            setSelectedWorkerMonthYm('');
            setExpandedWorkerMonth(null);
          }}
          className="h-9 px-3 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)]"
        >
          <option value="">{lang === 'en' ? 'All months' : 'Todos los meses'}</option>
          {monthOptions.map((m) => (
            <option key={m} value={m}>
              {monthLabel(m, lang)}
            </option>
          ))}
        </select>

        {hasPeriodFilter && (
          <button
            type="button"
            onClick={() => {
              setSelectedYear('');
              setSelectedMonth('');
              setSelectedWorkerMonthYm('');
              setExpandedWorkerMonth(null);
            }}
            className="inline-flex items-center gap-1 h-9 px-3 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--accent-ink)]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'en' ? 'Reset' : 'Todo'}</span>
          </button>
        )}
            <button type="button" onClick={onExport} className={claseBotonSecundario}>
              <Download className="w-4 h-4" />
              <span>CSV</span>
            </button>
          </>
        }
      />

      {/* Cifras principales del periodo en tarjetas de cifra */}
      <RejillaDatos etiqueta={lang === 'en' ? 'Key figures' : 'Cifras principales'}>
        <TarjetaDato
          etiqueta={lang === 'en' ? 'Parts spend' : 'Gasto en piezas'}
          importe={metrics.totalWithVat}
          lang={lang}
          nota={`${formatEur(metrics.netTotal, lang)} ${t.base} · ${formatEur(metrics.vatAmount, lang)} ${lang === 'en' ? 'VAT' : 'IVA'}`}
          pista={
            lang === 'en'
              ? 'Real spend incl. 21% VAT from actual supplier orders.'
              : 'Gasto real con IVA 21 % según tus pedidos a recambistas.'
          }
        />
        <TarjetaDato
          etiqueta={lang === 'en' ? 'Discount saved' : 'Ahorro en descuentos'}
          importe={metrics.discountSavedBase}
          lang={lang}
          tono="ok"
          nota={`${formatPct(metrics.effectiveDiscountPct, lang, {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          })} ${lang === 'en' ? 'effective' : 'efectivo'} · ${formatPct(
            metrics.minDiscount,
            lang,
            { maximumFractionDigits: 1 }
          )}–${formatPct(metrics.maxDiscount, lang, { maximumFractionDigits: 1 })}`}
          pista={
            lang === 'en'
              ? 'Weighted effective discount on gross list prices across all supplier orders.'
              : 'Descuento efectivo ponderado sobre el PVP bruto de todos tus pedidos.'
          }
        />
        <TarjetaDato
          etiqueta={lang === 'en' ? 'Avg. per part' : 'Ticket medio'}
          importe={metrics.avgOrderVat}
          lang={lang}
          nota={`${formatCount(scopedPedidos.length, 'pedido', lang)} · ${formatCount(
            metrics.parts.length,
            'piezaDistinta',
            lang
          )}`}
          pista={
            lang === 'en'
              ? 'Average cost per ordered part incl. 21% VAT.'
              : 'Coste medio por recambio pedido con IVA 21 %.'
          }
        />
        <TarjetaDato
          etiqueta={lang === 'en' ? 'Bodywork (all sheets)' : 'Carrocería (periodo)'}
          valor={formatPanelCount(metrics.totalBodyPanels, lang)}
          unidad={pluralize(metrics.totalBodyPanels, 'piezaCarroceria', lang)}
          nota={`${formatCount(scopedHojas.length, 'hoja', lang)} (${
            metrics.openHojasCount
          } ${
            lang === 'en'
              ? 'open'
              : metrics.openHojasCount === 1
              ? 'abierta'
              : 'abiertas'
          } · ${formatCount(metrics.finishedHojasCount, 'hojaTerminada', lang)})`}
          pista={
            lang === 'en'
              ? 'Unique vehicle panels across all open and completed work orders in this period (blend & mirrors = 0.5). Home shows open sheets only.'
              : 'Piezas únicas de carrocería de todas las hojas del periodo, abiertas y terminadas (difuminar y retrovisores = 0,5). Inicio muestra solo las abiertas.'
          }
        />
      </RejillaDatos>

      <InlineTipView tipId="analisis.erp_export" onAction={onExport} />

      {/* SECTION 1 & 2: Detailed Total Parts Spent + Monthly Spend & Discount Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Detailed Parts Spend Accounting Breakdown (5 cols) */}
        <section className="lg:col-span-5 tarjeta tarjeta-sin-inset group overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--line)] flex items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                {lang === 'en'
                  ? 'Detailed parts spend & discounts'
                  : 'Desglose de gasto y descuentos'}
              </h2>
              <p className="text-[12px] text-[var(--muted)] mt-0.5">
                {lang === 'en'
                  ? 'Gross list value, negotiated supplier discounts, net base, and 21% VAT.'
                  : 'Desde el PVP bruto hasta el total con IVA, separando recibidos y en camino.'}
              </p>
            </div>
            <ContainerHoverInfo
              title={lang === 'en' ? 'How it’s calculated' : 'Cómo se calcula'}
              text={
                lang === 'en'
                  ? 'Built strictly from real supplier orders and weighted effective discounts—never mixed with insurance adjuster estimates.'
                  : 'Calculado solo con tus pedidos reales y el descuento efectivo ponderado sobre el PVP bruto, sin mezclar estimaciones del perito.'
              }
            />
          </div>

          <div className="divide-y divide-[var(--line-soft)] text-[13px]">
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="min-w-0 text-[var(--ink-secondary)]">
                {lang === 'en' ? 'Gross list price (before discounts)' : 'PVP bruto (sin descuento)'}
              </span>
              <span className="font-data font-medium text-[var(--ink)] tabular whitespace-nowrap shrink-0 text-right">
                {formatEur(metrics.grossTotal, lang)}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="min-w-0 text-[var(--ink-secondary)]">
                {lang === 'en'
                  ? `Supplier discounts (${formatPct(metrics.effectiveDiscountPct, lang, {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })} effective)`
                  : `Descuentos de proveedor (${formatPct(metrics.effectiveDiscountPct, lang, {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })} efectivo)`}
              </span>
              <span className="font-data font-semibold text-[var(--st-ok)] tabular whitespace-nowrap shrink-0 text-right">
                −{formatEur(metrics.discountSavedBase, lang)}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="min-w-0 text-[var(--ink-secondary)]">
                {lang === 'en' ? 'Net base (excl. VAT)' : 'Base imponible neta (sin IVA)'}
              </span>
              <span className="font-data font-medium text-[var(--ink)] tabular whitespace-nowrap shrink-0 text-right">
                {formatEur(metrics.netTotal, lang)}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="min-w-0 text-[var(--ink-secondary)]">
                {lang === 'en'
                  ? `VAT (${formatPct(21, lang, { maximumFractionDigits: 0 })})`
                  : `IVA soportado (${formatPct(21, lang, { maximumFractionDigits: 0 })})`}
              </span>
              <span className="font-data font-medium text-[var(--ink)] tabular whitespace-nowrap shrink-0 text-right">
                {formatEur(metrics.vatAmount, lang)}
              </span>
            </div>
          </div>

          <div className="px-5 py-3.5 border-y border-[var(--line)] flex items-center justify-between gap-4 bg-[var(--surface-subtle)] text-[13px]">
            <span className="min-w-0 font-semibold text-[var(--ink)]">
              {lang === 'en' ? 'Total spend (incl. VAT)' : 'Gasto total (con IVA)'}
            </span>
            <span className="font-data text-[15px] font-semibold text-[var(--ink)] tabular whitespace-nowrap shrink-0 text-right">
              {formatEur(metrics.totalWithVat, lang)}
            </span>
          </div>

          <div className="divide-y divide-[var(--line-soft)] text-[12px]">
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="min-w-0 text-[var(--muted)]">
                {lang === 'en'
                  ? `Received (${formatCount(metrics.receivedCount, 'pedido', 'en')})`
                  : `Recibido (${formatCount(metrics.receivedCount, 'pedido', 'es')})`}
              </span>
              <span className="font-data font-medium text-[var(--st-ok)] tabular whitespace-nowrap shrink-0 text-right">
                {formatEur(metrics.receivedVat, lang)}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="min-w-0 text-[var(--muted)]">
                {lang === 'en'
                  ? `In transit (${formatCount(metrics.pendingCount, 'pedido', 'en')})`
                  : `En camino (${formatCount(metrics.pendingCount, 'pedido', 'es')})`}
              </span>
              <span className="font-data font-medium text-[var(--ink-secondary)] tabular whitespace-nowrap shrink-0 text-right">
                {formatEur(metrics.pendingVat, lang)}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="min-w-0 text-[var(--muted)]">
                {lang === 'en'
                  ? 'Estimated gross margin (quoted inspections)'
                  : 'Margen bruto estimado (piezas cotizadas)'}
              </span>
              <span className="font-data font-medium text-[var(--ink)] tabular whitespace-nowrap shrink-0 text-right">
                {formatEur(metrics.marginEur, lang)} (
                {formatPct(metrics.marginPct, lang, {
                  minimumFractionDigits: 1,
                  maximumFractionDigits: 1,
                })}
                )
              </span>
            </div>
          </div>
        </section>

        {/* Monthly Parts Spend Trend Table (7 cols) */}
        <section className="lg:col-span-7 tarjeta group overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--line)]">
            <h2 className="text-[15px] font-semibold text-[var(--ink)]">
              {lang === 'en' ? 'Monthly parts spend' : 'Gasto mensual en recambios'}
            </h2>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">
              {lang === 'en'
                ? 'Chronological spend and discount savings per month.'
                : 'Evolución mensual de compras, ahorro por descuento y total con IVA.'}
            </p>
          </div>

          {metrics.monthlySpend.length === 0 ? (
            <div className="px-5 py-10 text-center text-[13px] text-[var(--muted)]">
              {lang === 'en' ? 'No orders in selected period.' : 'Sin pedidos en este periodo.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--line-soft)] text-[12px] text-[var(--muted)]">
                    <th className="py-2.5 pl-5 pr-3 font-medium">
                      {lang === 'en' ? 'Month' : 'Mes'}
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      {lang === 'en' ? 'Orders' : 'Pedidos'}
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      {lang === 'en' ? 'Saved' : 'Ahorro dto.'}
                    </th>
                    <th className="py-2.5 pl-3 pr-5 font-medium text-right">
                      {lang === 'en' ? 'Total (VAT)' : 'Total (IVA)'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-soft)]">
                  {metrics.monthlySpend.map((m) => {
                    const pct = Math.round((m.vat / maxMonthVat) * 100);
                    return (
                      <tr key={m.ym}>
                        <td className={`${rowPy} pl-5 pr-3`}>
                          <div className="text-[14px] font-medium text-[var(--ink)]">
                            {formatYm(m.ym, lang)}
                          </div>
                          <div className="mt-1.5 h-1.5 w-full max-w-[220px] rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[var(--accent)]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td
                          className={`${rowPy} px-3 text-right font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                        >
                          {formatNumber(m.orders, lang)}
                        </td>
                        <td
                          className={`${rowPy} px-3 text-right font-data text-[13px] text-[var(--st-ok)] tabular`}
                        >
                          {formatEur(m.saved, lang)}
                        </td>
                        <td
                          className={`${rowPy} pl-3 pr-5 text-right font-data text-[13px] font-semibold text-[var(--ink)] tabular`}
                        >
                          {formatEur(m.vat, lang)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* SECTION 2B: Best-Price Supplier Win Rate & Subscription ROI */}
      <SupplierSavingsCard
        inspecciones={inspecciones}
        pedidos={scopedPedidos}
        plan={plan}
        lang={lang}
      />

      {/* SECTION 3: Detailed Statistics for Each Supplier (Always open, 4-row preview + Show more / Show less) */}
      <section className="tarjeta group overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold text-[var(--ink)]">
              {lang === 'en' ? 'Statistics by supplier' : 'Estadísticas por proveedor'}
            </h2>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">
              {lang === 'en'
                ? 'Volume, average & range of discounts, savings, delivery speed, and delays. Click a row to inspect orders.'
                : 'Volumen, descuento medio y rango, ahorro logrado, plazo medio de entrega y retrasos. Pulsa para ver sus pedidos.'}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-data text-[12px] text-[var(--muted)] tabular">
              {formatCount(metrics.suppliers.length, 'proveedor', lang)}
            </span>
            {canToggleSuppliers && suppliersShowAll && (
              <button
                type="button"
                onClick={() => setSuppliersShowAll(false)}
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{lang === 'en' ? 'Show less' : 'Mostrar menos'}</span>
                <ChevronDown className="w-3.5 h-3.5 rotate-180" />
              </button>
            )}
          </div>
        </div>

        {metrics.suppliers.length === 0 ? (
          <div className="px-5 py-10 text-center text-[13px] text-[var(--muted)]">
            {t.emptySearch}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--line-soft)] text-[12px] text-[var(--muted)]">
                    <th className="py-2.5 pl-5 pr-3 font-medium">
                      {lang === 'en' ? 'Supplier' : 'Proveedor'}
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      {lang === 'en' ? 'Orders' : 'Pedidos'}
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      {lang === 'en' ? 'Discount' : 'Descuento'}
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      {lang === 'en' ? 'Saved' : 'Ahorro'}
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      {lang === 'en' ? 'Avg. delivery' : 'Plazo med.'}
                    </th>
                    <th className="py-2.5 pl-3 pr-5 font-medium text-right">
                      {lang === 'en' ? 'Total (VAT)' : 'Total (IVA)'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-soft)]">
                  {visibleSuppliers.map((sup) => {
                  const pct = Math.round((sup.totalVat / maxSupplierVat) * 100);
                  const isOpen = expandedSupplier === sup.nombre;
                  return (
                    <React.Fragment key={sup.nombre}>
                      <tr
                        tabIndex={0}
                        aria-expanded={isOpen}
                        onClick={(e) => {
                          const nextOpen = !isOpen;
                          setExpandedSupplier(nextOpen ? sup.nombre : null);
                          if (nextOpen) scrollExpandedRowIntoView(e.currentTarget);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            const nextOpen = !isOpen;
                            setExpandedSupplier(nextOpen ? sup.nombre : null);
                            if (nextOpen) scrollExpandedRowIntoView(e.currentTarget);
                          }
                        }}
                        className="hover:bg-[var(--surface-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)] cursor-pointer transition-colors"
                      >
                        <td className={`${rowPy} pl-5 pr-3 align-middle`}>
                          <div className="flex items-start gap-2.5">
                            <span className="mt-0.5 text-[var(--muted)] shrink-0">
                              {isOpen ? (
                                <ChevronDown className="w-4 h-4" />
                              ) : (
                                <ChevronRight className="w-4 h-4" />
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[14px] font-semibold text-[var(--ink)]">
                                  {sup.nombre}
                                </span>
                                <span className="font-data text-[12px] text-[var(--muted)] tabular">
                                  {formatPct(sup.sharePct, lang, { maximumFractionDigits: 0 })}
                                </span>
                              </div>
                              <div className="mt-1.5 h-1.5 w-full max-w-[200px] rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[var(--accent)]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <div className="mt-1 text-[12px] text-[var(--muted)] flex items-center gap-2 flex-wrap">
                                <span>
                                  {formatCount(
                                    sup.vehicleCount,
                                    lang === 'en' ? 'vehiculo' : 'coche',
                                    lang
                                  )}{' '}
                                  · {formatNumber(sup.received, lang)}{' '}
                                  {lang === 'en' ? 'rec.' : 'recib.'}
                                </span>
                                {sup.late > 0 && (
                                  <span className="inline-flex items-center gap-1 text-[var(--st-late)] font-semibold">
                                    <AlertTriangle className="w-3 h-3" />
                                    {formatNumber(sup.late, lang)}{' '}
                                    {lang === 'en' ? 'overdue' : 'con retraso'}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td
                          className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                        >
                          {formatNumber(sup.count, lang)}
                        </td>

                        <td className={`${rowPy} px-3 text-right align-middle whitespace-nowrap`}>
                          <div className="font-data text-[13px] font-semibold text-[var(--ink)] tabular">
                            {formatPct(sup.avgDisc, lang, {
                              minimumFractionDigits: 1,
                              maximumFractionDigits: 1,
                            })}
                          </div>
                          <div className="font-data text-[12px] text-[var(--faint)] tabular">
                            {sup.minDisc === sup.maxDisc
                              ? formatPct(sup.minDisc, lang, { maximumFractionDigits: 1 })
                              : `${formatPct(sup.minDisc, lang, {
                                  maximumFractionDigits: 1,
                                })}–${formatPct(sup.maxDisc, lang, {
                                  maximumFractionDigits: 1,
                                })}`}
                          </div>
                        </td>

                        <td
                          className={`${rowPy} px-3 text-right align-middle font-data text-[13px] font-medium text-[var(--st-ok)] tabular whitespace-nowrap`}
                        >
                          {formatEur(sup.saved, lang)}
                        </td>

                        <td
                          className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular whitespace-nowrap`}
                        >
                          {sup.avgLeadDays !== null
                            ? `${formatNumber(sup.avgLeadDays, lang, {
                                minimumFractionDigits: 1,
                                maximumFractionDigits: 1,
                              })} d`
                            : '—'}
                        </td>

                        <td className={`${rowPy} pl-3 pr-5 text-right align-middle whitespace-nowrap`}>
                          <div className="font-data text-[13px] font-semibold text-[var(--ink)] tabular">
                            {formatEur(sup.totalVat, lang)}
                          </div>
                          <div className="font-data text-[12px] text-[var(--muted)] tabular">
                            {formatEur(sup.net, lang)} {t.base}
                          </div>
                        </td>
                      </tr>

                      {isOpen && (
                        <tr>
                          <td
                            colSpan={6}
                            className="bg-[var(--surface)] border-t border-[var(--line-soft)] px-5 py-3"
                          >
                            <div className="divide-y divide-[var(--line-soft)]">
                              {sup.orders.map((o) => (
                                <div
                                  key={o.id}
                                  className="py-2 flex flex-wrap items-center justify-between gap-2 text-[12px]"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <Matricula valor={o.matricula} tamano="sm" />
                                    <span className="text-[var(--ink)] font-medium truncate">
                                      {o.pieza}
                                    </span>
                                    <span className="text-[var(--muted)]">
                                      · {formatShortDate(o.fechaPedido, lang)}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-3 font-data tabular">
                                    <span className="text-[var(--st-ok)]">-{formatPct(o.descuento, lang)}</span>
                                    <span className="font-semibold text-[var(--ink)]">
                                      {formatEur(withVat(netPrice(o.precio, o.descuento)), lang)}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
                </tbody>
              </table>
            </div>

            {canToggleSuppliers && (
              <button
                type="button"
                onClick={() => setSuppliersShowAll((v) => !v)}
                className="w-full px-5 py-3 border-t border-[var(--line-soft)] flex items-center justify-center gap-1.5 text-[13px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
              >
                <span>
                  {suppliersShowAll
                    ? lang === 'en'
                      ? 'Show less'
                      : 'Mostrar menos'
                    : lang === 'en'
                    ? `Show all ${metrics.suppliers.length} (${hiddenSuppliersCount} more)`
                    : `Mostrar los ${metrics.suppliers.length} (${hiddenSuppliersCount} más)`}
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    suppliersShowAll ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}
          </>
        )}
      </section>

      {/* SECTION 4: Bodywork by Workers (Moved above Car Parts; graph always shown, workers list toggleable) */}
      <section className="tarjeta group overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold text-[var(--ink)]">
              {lang === 'en' ? 'Bodywork by workers' : 'Chapa y pintura por trabajador'}
            </h2>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">
              {lang === 'en'
                ? 'Panels credited to each technician by role and by month (mirrors & blend = 0.5; polishing separate). The workshop total above counts each vehicle panel once.'
                : 'Piezas atribuidas a cada técnico por rol y por mes (retrovisores y difuminar = 0,5; pulido aparte). El total del taller de arriba cuenta cada pieza del coche una sola vez.'}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-data text-[12px] text-[var(--muted)] tabular">
              {formatCount(metrics.allWorkers.length, 'tecnico', lang)}
            </span>
          </div>
        </div>

        <PiezasPorMes
          hojas={hojas}
          lang={lang}
          selectedYear={selectedYear}
          selectedMonth={selectedMonth}
          selectedWorker={selectedWorkerFilter}
          onSelectWorker={(next) => {
            setSelectedWorkerFilter(next);
            setExpandedWorkerMonth(null);
          }}
          selectedMonthYm={selectedWorkerMonthYm}
          onSelectMonthYm={(ym) => {
            setSelectedWorkerMonthYm(ym);
            setExpandedWorkerMonth(null);
          }}
        />

        {metrics.allWorkers.length === 0 && (
          <div className="px-5 py-10 text-center text-[13px] text-[var(--muted)]">
            {lang === 'en' ? 'No work orders in this period.' : 'Sin hojas de trabajo en este periodo.'}
          </div>
        )}

        {workersListOpen && metrics.allWorkers.length > 0 && (
          <>
            {/* Per-worker & per-month filter bar */}
            <div
              data-worker-monthly-controls
              className="px-5 py-3 border-b border-[var(--line-soft)] bg-[var(--surface-subtle)]/50 flex flex-wrap items-center justify-between gap-2.5"
            >
                <div className="text-[12px] font-semibold text-[var(--ink-secondary)]">
                  {selectedWorkerFilter
                    ? lang === 'en'
                      ? `Monthly statistics · ${selectedWorkerFilter}`
                      : `Estadísticas por mes · ${selectedWorkerFilter}`
                    : selectedWorkerMonthYm
                    ? lang === 'en'
                      ? `All workers · ${formatYm(selectedWorkerMonthYm, lang)}`
                      : `Todos los trabajadores · ${formatYm(selectedWorkerMonthYm, lang)}`
                    : lang === 'en'
                    ? 'Statistics by worker & month'
                    : 'Estadísticas por trabajador y mes'}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={lang === 'en' ? 'Filter by worker' : 'Filtrar por trabajador'}
                    value={selectedWorkerFilter}
                    onChange={(e) => {
                      setSelectedWorkerFilter(e.target.value);
                      setExpandedWorkerMonth(null);
                    }}
                    className="h-9 px-3 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)]"
                  >
                    <option value="">
                      {lang === 'en' ? 'All workers' : 'Todos los trabajadores'}
                    </option>
                    {metrics.allWorkers.map((w) => (
                      <option key={w.nombre} value={w.nombre}>
                        {w.nombre}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label={lang === 'en' ? 'Filter worker stats by month' : 'Filtrar estadísticas por mes'}
                    value={selectedWorkerMonthYm}
                    onChange={(e) => {
                      setSelectedWorkerMonthYm(e.target.value);
                      setExpandedWorkerMonth(null);
                    }}
                    className="h-9 px-3 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)]"
                  >
                    <option value="">
                      {lang === 'en' ? 'All months' : 'Todos los meses'}
                    </option>
                    {workerMonthOptions.map((ym) => {
                      const count = metrics.workerSheetCountByMonth.get(ym) || 0;
                      return (
                        <option key={ym} value={ym}>
                          {formatYm(ym, lang)}
                          {count > 0 ? ` (${formatCount(count, 'hoja', lang)})` : ''}
                        </option>
                      );
                    })}
                  </select>

                  {(selectedWorkerFilter || selectedWorkerMonthYm) && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedWorkerFilter('');
                        setSelectedWorkerMonthYm('');
                        setExpandedWorkerMonth(null);
                      }}
                      className="inline-flex items-center gap-1 h-9 px-3 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12px] font-semibold text-[var(--accent-ink)] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{lang === 'en' ? 'All' : 'Ver todo'}</span>
                    </button>
                  )}
                </div>
              </div>

            {/* Single-worker separate monthly statistics view */}
            {activeWorkerRow ? (
              activeWorkerMonths.length === 0 ? (
                <div className="px-5 py-10 text-center text-[13px] text-[var(--muted)]">
                  {selectedWorkerMonthYm
                    ? lang === 'en'
                      ? `${activeWorkerRow.nombre} has no recorded work orders in ${formatYm(selectedWorkerMonthYm, lang)}.`
                      : `${activeWorkerRow.nombre} no tiene hojas registradas en ${formatYm(selectedWorkerMonthYm, lang)}.`
                    : lang === 'en'
                    ? 'No work orders in this period.'
                    : 'Sin hojas de trabajo en este periodo.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--line-soft)] text-[12px] text-[var(--muted)]">
                        <th className="py-2.5 pl-5 pr-3 font-medium">
                          {lang === 'en' ? 'Month' : 'Mes'}
                        </th>
                        <th className="py-2.5 px-3 font-medium text-right">
                          {lang === 'en' ? 'Open / Done' : 'Abiertas / Term.'}
                        </th>
                        <th className="py-2.5 px-3 font-medium text-right">
                          {lang === 'en' ? 'Repair' : 'Reparar'}
                        </th>
                        <th className="py-2.5 px-3 font-medium text-right">
                          {lang === 'en' ? 'Replace' : 'Sustituir'}
                        </th>
                        <th className="py-2.5 px-3 font-medium text-right">
                          {lang === 'en' ? 'Prep' : 'Preparar'}
                        </th>
                        <th className="py-2.5 px-3 font-medium text-right">
                          {lang === 'en' ? 'Paint' : 'Pintar'}
                        </th>
                        <th className="py-2.5 px-3 font-medium text-right">
                          {lang === 'en' ? 'Blend' : 'Difuminar'}
                        </th>
                        <th className="py-2.5 px-3 font-medium text-right">
                          {lang === 'en' ? 'Polish' : 'Pulir'}
                        </th>
                        <th className="py-2.5 pl-3 pr-5 font-medium text-right">
                          {lang === 'en' ? 'Worker panels' : 'Piezas del técnico'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--line-soft)]">
                      {activeWorkerMonths.map((mRow) => {
                        const pct = Math.round(
                          (mRow.paneles / maxActiveWorkerMonthPanels) * 100
                        );
                        const rowKey = `${activeWorkerRow.nombre}::${mRow.ym}`;
                        const isMonthOpen =
                          Boolean(selectedWorkerMonthYm) || expandedWorkerMonth === rowKey;
                        const paintedTotal =
                          Math.round((mRow.pintar + mRow.difuminar * 0.5) * 2) / 2;
                        const hasBothPaintAndPrep = mRow.preparar > 0 && paintedTotal > 0;
                        return (
                          <React.Fragment key={rowKey}>
                            <tr
                              tabIndex={0}
                              aria-expanded={isMonthOpen}
                              onClick={(e) => {
                                const nextOpen = !isMonthOpen;
                                setExpandedWorkerMonth(nextOpen ? rowKey : null);
                                if (nextOpen) scrollExpandedRowIntoView(e.currentTarget);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  const nextOpen = !isMonthOpen;
                                  setExpandedWorkerMonth(nextOpen ? rowKey : null);
                                  if (nextOpen) scrollExpandedRowIntoView(e.currentTarget);
                                }
                              }}
                              className="hover:bg-[var(--surface-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)] cursor-pointer transition-colors"
                            >
                              <td className={`${rowPy} pl-5 pr-3 align-middle`}>
                                <div className="flex items-start gap-2.5">
                                  <span className="mt-0.5 text-[var(--muted)] shrink-0">
                                    {isMonthOpen ? (
                                      <ChevronDown className="w-4 h-4" />
                                    ) : (
                                      <ChevronRight className="w-4 h-4" />
                                    )}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <div className="text-[14px] font-semibold text-[var(--ink)]">
                                      {formatYm(mRow.ym, lang)}
                                    </div>
                                    <div className="mt-1.5 h-1.5 w-full max-w-[180px] rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                                      <div
                                        className="h-full rounded-full bg-[var(--accent)]"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                    <div className="mt-1 text-[12px] text-[var(--muted)]">
                                      {formatCount(mRow.totalSheets, 'hoja', lang)}
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td
                                className={`${rowPy} px-3 text-right align-middle font-data text-[13px] tabular whitespace-nowrap`}
                              >
                                <span className="font-semibold text-[var(--ink)]">
                                  {mRow.abiertas}
                                </span>
                                <span className="text-[var(--faint)]"> / </span>
                                <span className="text-[var(--st-ok)] font-medium">
                                  {mRow.terminadas}
                                </span>
                              </td>
                              <td
                                className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                              >
                                {formatPanelCount(mRow.reparar, lang)}
                              </td>
                              <td
                                className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                              >
                                {formatPanelCount(mRow.sustituir, lang)}
                              </td>
                              <td
                                className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                              >
                                {formatPanelCount(mRow.preparar, lang)}
                              </td>
                              <td
                                className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                              >
                                {formatPanelCount(mRow.pintar, lang)}
                              </td>
                              <td
                                className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                              >
                                {formatPanelCount(mRow.difuminar, lang)}
                              </td>
                              <td
                                className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                              >
                                {formatPanelCount(mRow.pulir, lang)}
                              </td>
                              <td
                                className={`${rowPy} pl-3 pr-5 text-right align-middle font-data tabular`}
                              >
                                <div className="text-[14px] font-semibold text-[var(--ink)]">
                                  {formatPanelCount(mRow.paneles, lang)}
                                </div>
                                {hasBothPaintAndPrep && (
                                  <div className="text-[12px] font-normal text-[var(--muted)] whitespace-nowrap">
                                    {formatPanelCount(paintedTotal, lang)}{' '}
                                    {lang === 'en' ? 'paint' : 'pint'} ·{' '}
                                    {formatPanelCount(mRow.preparar, lang)}{' '}
                                    {lang === 'en' ? 'prep' : 'prep'}
                                  </div>
                                )}
                              </td>
                            </tr>

                            {isMonthOpen && (
                              <tr>
                                <td
                                  colSpan={9}
                                  className="bg-[var(--surface)] border-t border-[var(--line-soft)] px-5 py-3"
                                >
                                  <div className="divide-y divide-[var(--line-soft)]">
                                    {mRow.sheets.map((s) => {
                                      const rolesInSheet = mRow.sheetRoles.get(s.id) || [];
                                      return (
                                        <div
                                          key={s.id}
                                          className="py-2 flex flex-wrap items-center justify-between gap-2 text-[12px]"
                                        >
                                          <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                            <Matricula valor={s.matricula} tamano="sm" />
                                            <span className="text-[var(--ink)] font-medium">
                                              {s.marca}
                                            </span>
                                            {rolesInSheet.map((entry, idx) => (
                                              <span
                                                key={`${s.id}_${entry.role}_${idx}`}
                                                className="px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)] font-data tabular"
                                              >
                                                {entry.role === 'general'
                                                  ? `${formatPanelCount(entry.panels, lang)} ${pluralize(
                                                      entry.panels,
                                                      'piezaCarroceria',
                                                      lang
                                                    )}`
                                                  : entry.role === 'pulidor'
                                                  ? `${roleLabel('pulidor', lang)} · ${formatPanelCount(entry.polish, lang)}`
                                                  : `${roleLabel(entry.role, lang)} · ${formatPanelCount(entry.panels, lang)}`}
                                              </span>
                                            ))}
                                          </div>
                                          <div className="flex items-center gap-3">
                                            <span className="status-led-pill">
                                              <span
                                                className={`status-led-dot ${
                                                  s.estado === 'terminada'
                                                    ? 'bg-[var(--sig-ok)]'
                                                    : 'bg-[var(--sig-act)]'
                                                }`}
                                                aria-hidden="true"
                                              />
                                              <span>
                                                {s.estado === 'terminada'
                                                  ? lang === 'en'
                                                    ? 'Completed'
                                                    : 'Terminada'
                                                  : lang === 'en'
                                                  ? 'Open'
                                                  : 'Abierta'}
                                              </span>
                                            </span>
                                            <span className="font-data text-[var(--muted)]">
                                              {formatShortDate(s.fechaRecepcion, lang)}
                                            </span>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
            ) : metrics.workers.length === 0 ? (
              <div className="px-5 py-10 text-center text-[13px] text-[var(--muted)]">
                {selectedWorkerMonthYm
                  ? lang === 'en'
                    ? `No work orders recorded in ${formatYm(selectedWorkerMonthYm, lang)}.`
                    : `Sin hojas de trabajo registradas en ${formatYm(selectedWorkerMonthYm, lang)}.`
                  : lang === 'en'
                  ? 'No work orders in this period.'
                  : 'Sin hojas de trabajo en este periodo.'}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--line-soft)] text-[12px] text-[var(--muted)]">
                      <th className="py-2.5 pl-5 pr-3 font-medium">
                        {lang === 'en' ? 'Worker' : 'Trabajador'}
                      </th>
                      <th className="py-2.5 px-3 font-medium text-right">
                        {lang === 'en' ? 'Open / Done' : 'Abiertas / Term.'}
                      </th>
                      <th className="py-2.5 px-3 font-medium text-right">
                        {lang === 'en' ? 'Repair' : 'Reparar'}
                      </th>
                      <th className="py-2.5 px-3 font-medium text-right">
                        {lang === 'en' ? 'Replace' : 'Sustituir'}
                      </th>
                      <th className="py-2.5 px-3 font-medium text-right">
                        {lang === 'en' ? 'Prep' : 'Preparar'}
                      </th>
                      <th className="py-2.5 px-3 font-medium text-right">
                        {lang === 'en' ? 'Paint' : 'Pintar'}
                      </th>
                      <th className="py-2.5 px-3 font-medium text-right">
                        {lang === 'en' ? 'Blend' : 'Difuminar'}
                      </th>
                      <th className="py-2.5 px-3 font-medium text-right">
                        {lang === 'en' ? 'Polish' : 'Pulir'}
                      </th>
                      <th className="py-2.5 pl-3 pr-5 font-medium text-right">
                        {lang === 'en' ? 'Worker panels' : 'Piezas del técnico'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--line-soft)]">
                    {metrics.workers.map((w) => {
                      const pct = Math.round((w.paneles / maxWorkerPanels) * 100);
                      const isOpen = expandedWorker === w.nombre;
                      const paintedTotal = Math.round((w.pintar + w.difuminar * 0.5) * 2) / 2;
                      const hasBothPaintAndPrep = w.preparar > 0 && paintedTotal > 0;
                      return (
                        <React.Fragment key={w.nombre}>
                          <tr
                            tabIndex={0}
                            aria-expanded={isOpen}
                            onClick={(e) => {
                              const nextOpen = !isOpen;
                              setExpandedWorker(nextOpen ? w.nombre : null);
                              if (nextOpen) scrollExpandedRowIntoView(e.currentTarget);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                const nextOpen = !isOpen;
                                setExpandedWorker(nextOpen ? w.nombre : null);
                                if (nextOpen) scrollExpandedRowIntoView(e.currentTarget);
                              }
                            }}
                            className="hover:bg-[var(--surface-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent)] cursor-pointer transition-colors"
                          >
                            <td className={`${rowPy} pl-5 pr-3 align-middle`}>
                              <div className="flex items-start gap-2.5">
                                <span className="mt-0.5 text-[var(--muted)] shrink-0">
                                  {isOpen ? (
                                    <ChevronDown className="w-4 h-4" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4" />
                                  )}
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[14px] font-semibold text-[var(--ink)]">
                                      {w.nombre}
                                    </span>
                                    {w.roles.map((role) => (
                                      <span
                                        key={role}
                                        className="px-2 py-0.5 rounded-full bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)]"
                                      >
                                        {roleLabel(role, lang)}
                                      </span>
                                    ))}
                                  </div>
                                  <div className="mt-1.5 h-1.5 w-full max-w-[180px] rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-[var(--accent)]"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                  <div className="mt-1 text-[12px] text-[var(--muted)]">
                                    {formatNumber(w.avgPanelsPerSheet, lang, {
                                      minimumFractionDigits: 1,
                                      maximumFractionDigits: 1,
                                    })}{' '}
                                    {lang === 'en' ? 'panels / sheet avg' : 'piezas/hoja de media'}
                                    {w.months.length > 0 && (
                                      <>
                                        {' · '}
                                        {w.months.length}{' '}
                                        {lang === 'en'
                                          ? w.months.length === 1
                                            ? 'month'
                                            : 'months'
                                          : w.months.length === 1
                                          ? 'mes'
                                          : 'meses'}
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td
                              className={`${rowPy} px-3 text-right align-middle font-data text-[13px] tabular whitespace-nowrap`}
                            >
                              <span className="font-semibold text-[var(--ink)]">{w.abiertas}</span>
                              <span className="text-[var(--faint)]"> / </span>
                              <span className="text-[var(--st-ok)] font-medium">{w.terminadas}</span>
                            </td>
                            <td
                              className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                            >
                              {formatPanelCount(w.reparar, lang)}
                            </td>
                            <td
                              className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                            >
                              {formatPanelCount(w.sustituir, lang)}
                            </td>
                            <td
                              className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                            >
                              {formatPanelCount(w.preparar, lang)}
                            </td>
                            <td
                              className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                            >
                              {formatPanelCount(w.pintar, lang)}
                            </td>
                            <td
                              className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                            >
                              {formatPanelCount(w.difuminar, lang)}
                            </td>
                            <td
                              className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                            >
                              {formatPanelCount(w.pulir, lang)}
                            </td>
                            <td
                              className={`${rowPy} pl-3 pr-5 text-right align-middle font-data tabular`}
                            >
                              <div className="text-[14px] font-semibold text-[var(--ink)]">
                                {formatPanelCount(w.paneles, lang)}
                              </div>
                              {hasBothPaintAndPrep && (
                                <div className="text-[12px] font-normal text-[var(--muted)] whitespace-nowrap">
                                  {formatPanelCount(paintedTotal, lang)}{' '}
                                  {lang === 'en' ? 'paint' : 'pint'} ·{' '}
                                  {formatPanelCount(w.preparar, lang)}{' '}
                                  {lang === 'en' ? 'prep' : 'prep'}
                                </div>
                              )}
                            </td>
                          </tr>

                          {isOpen && (
                            <tr>
                              <td
                                colSpan={9}
                                className="bg-[var(--surface)] border-t border-[var(--line-soft)] px-5 py-3"
                              >
                                <div className="space-y-3">
                                  {w.months.map((mRow) => (
                                    <div
                                      key={`${w.nombre}_${mRow.ym}`}
                                      className="rounded-[var(--radius-panel)] bg-[var(--surface-subtle)] overflow-hidden"
                                    >
                                      <div className="px-3.5 py-2 border-b border-[var(--line-soft)] flex flex-wrap items-center justify-between gap-2 text-[12px]">
                                        <span className="font-semibold text-[var(--ink)]">
                                          {formatYm(mRow.ym, lang)}
                                        </span>
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-data tabular text-[var(--ink-secondary)]">
                                          <span>{formatCount(mRow.totalSheets, 'hoja', lang)}</span>
                                          {mRow.reparar > 0 && (
                                            <span>
                                              {lang === 'en' ? 'Rep' : 'Rep'}:{' '}
                                              {formatPanelCount(mRow.reparar, lang)}
                                            </span>
                                          )}
                                          {mRow.sustituir > 0 && (
                                            <span>
                                              {lang === 'en' ? 'Repl' : 'Sust'}:{' '}
                                              {formatPanelCount(mRow.sustituir, lang)}
                                            </span>
                                          )}
                                          {mRow.preparar > 0 && (
                                            <span>
                                              {lang === 'en' ? 'Prep' : 'Prep'}:{' '}
                                              {formatPanelCount(mRow.preparar, lang)}
                                            </span>
                                          )}
                                          {mRow.pintar > 0 && (
                                            <span>
                                              {lang === 'en' ? 'Paint' : 'Pint'}:{' '}
                                              {formatPanelCount(mRow.pintar, lang)}
                                            </span>
                                          )}
                                          {mRow.difuminar > 0 && (
                                            <span>
                                              {lang === 'en' ? 'Blend' : 'Dif'}:{' '}
                                              {formatPanelCount(mRow.difuminar, lang)}
                                            </span>
                                          )}
                                          {mRow.pulir > 0 && (
                                            <span>
                                              {lang === 'en' ? 'Polish' : 'Pul'}:{' '}
                                              {formatPanelCount(mRow.pulir, lang)}
                                            </span>
                                          )}
                                          <strong className="font-semibold text-[var(--ink)]">
                                            {formatPanelCount(mRow.paneles, lang)}{' '}
                                            {pluralize(mRow.paneles, 'piezaCarroceria', lang)}
                                          </strong>
                                        </div>
                                      </div>

                                      <div className="divide-y divide-[var(--line-soft)] px-3.5">
                                        {mRow.sheets.map((s) => {
                                          const rolesInSheet = mRow.sheetRoles.get(s.id) || [];
                                          return (
                                            <div
                                              key={s.id}
                                              className="py-2 flex flex-wrap items-center justify-between gap-2 text-[12px]"
                                            >
                                              <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                                <Matricula valor={s.matricula} tamano="sm" />
                                                <span className="text-[var(--ink)] font-medium">
                                                  {s.marca}
                                                </span>
                                                {rolesInSheet.map((entry, idx) => (
                                                  <span
                                                    key={`${s.id}_${entry.role}_${idx}`}
                                                    className="px-2 py-0.5 rounded-full bg-[var(--surface)] border border-[var(--line-soft)] text-[12px] font-medium text-[var(--ink-secondary)] font-data tabular"
                                                  >
                                                    {entry.role === 'general'
                                                      ? `${formatPanelCount(entry.panels, lang)} ${pluralize(
                                                          entry.panels,
                                                          'piezaCarroceria',
                                                          lang
                                                        )}`
                                                      : entry.role === 'pulidor'
                                                      ? `${roleLabel('pulidor', lang)} · ${formatPanelCount(entry.polish, lang)}`
                                                      : `${roleLabel(entry.role, lang)} · ${formatPanelCount(entry.panels, lang)}`}
                                                  </span>
                                                ))}
                                              </div>
                                              <div className="flex items-center gap-3">
                                                <span className="status-led-pill">
                                                  <span
                                                    className={`status-led-dot ${
                                                      s.estado === 'terminada'
                                                        ? 'bg-[var(--sig-ok)]'
                                                        : 'bg-[var(--sig-act)]'
                                                    }`}
                                                    aria-hidden="true"
                                                  />
                                                  <span>
                                                    {s.estado === 'terminada'
                                                      ? lang === 'en'
                                                        ? 'Completed'
                                                        : 'Terminada'
                                                      : lang === 'en'
                                                      ? 'Open'
                                                      : 'Abierta'}
                                                  </span>
                                                </span>
                                                <span className="font-data text-[var(--muted)]">
                                                  {formatShortDate(s.fechaEntrega, lang)}
                                                </span>
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {metrics.allWorkers.length > 0 && (
          <button
            type="button"
            onClick={() => setWorkersListOpen((v) => !v)}
            aria-expanded={workersListOpen}
            className={`w-full px-5 py-3 ${
              workersListOpen ? 'border-t border-[var(--line-soft)]' : ''
            } flex items-center justify-center gap-1.5 text-[13px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer`}
          >
            <span>
              {workersListOpen
                ? lang === 'en'
                  ? 'Hide workers list'
                  : 'Ocultar lista de trabajadores'
                : lang === 'en'
                ? `Show workers list (${metrics.allWorkers.length})`
                : `Mostrar lista de trabajadores (${metrics.allWorkers.length})`}
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform ${workersListOpen ? 'rotate-180' : ''}`}
            />
          </button>
        )}
      </section>

      {/* SECTION 5: Statistics for Each Car Part (Always open, 4-row preview + Show more / Show less) */}
      <section className="tarjeta group overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--line)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold text-[var(--ink)]">
              {lang === 'en' ? 'Statistics by car part' : 'Estadísticas por pieza'}
            </h2>
            <p className="text-[12px] text-[var(--muted)] mt-0.5">
              {lang === 'en'
                ? 'Frequency, average net cost, supplier discount, best supplier, and total spend per part.'
                : 'Frecuencia de compra, coste neto medio, descuento, mejor proveedor y gasto acumulado por recambio.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0 self-start sm:self-auto">
            <UnderlineTabs
              items={[
                { id: 'spend', label: lang === 'en' ? 'Top spend' : 'Mayor gasto' },
                { id: 'count', label: lang === 'en' ? 'Most ordered' : 'Más pedidas' },
                { id: 'discount', label: lang === 'en' ? 'Best discount' : 'Mayor dto.' },
              ]}
              activeId={partSort}
              onChange={setPartSort}
              ariaLabel={lang === 'en' ? 'Sort parts by' : 'Ordenar piezas por'}
              size="sm"
              hideTrackLine
            />
            {canToggleParts && partsShowAll && (
              <button
                type="button"
                onClick={() => setPartsShowAll(false)}
                className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{lang === 'en' ? 'Show less' : 'Mostrar menos'}</span>
                <ChevronDown className="w-3.5 h-3.5 rotate-180" />
              </button>
            )}
          </div>
        </div>

        {metrics.parts.length === 0 ? (
          <div className="px-5 py-10 text-center text-[13px] text-[var(--muted)]">
            {t.emptySearch}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--line-soft)] text-[12px] text-[var(--muted)]">
                    <th className="py-2.5 pl-5 pr-3 font-medium">
                      {lang === 'en' ? 'Car part' : 'Pieza / recambio'}
                    </th>
                    <th className="py-2.5 px-3 font-medium">
                      {lang === 'en' ? 'Best supplier' : 'Mejor proveedor'}
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      {lang === 'en' ? 'Orders' : 'Veces'}
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      {lang === 'en' ? 'Avg. net' : 'Neto med.'}
                    </th>
                    <th className="py-2.5 px-3 font-medium text-right">
                      {lang === 'en' ? 'Avg. disc.' : 'Dto. med.'}
                    </th>
                    <th className="py-2.5 pl-3 pr-5 font-medium text-right">
                      {lang === 'en' ? 'Total (VAT)' : 'Total (IVA)'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-soft)]">
                  {visibleParts.map((pt) => (
                    <tr
                      key={pt.key}
                      className="hover:bg-[var(--surface-hover)] transition-colors"
                    >
                      <td className={`${rowPy} pl-5 pr-3 align-middle`}>
                        <div className="text-[14px] font-medium text-[var(--ink)]">
                          {pt.nombre}
                        </div>
                        <div className="text-[12px] text-[var(--muted)] mt-0.5 flex items-center gap-1.5 flex-wrap">
                          {pt.referencia && (
                            <>
                              <span className="font-data text-[12px]">{pt.referencia}</span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span>
                            {formatCount(
                              pt.vehicleCount,
                              lang === 'en' ? 'vehiculo' : 'coche',
                              lang
                            )}
                          </span>
                        </div>
                      </td>
                      <td className={`${rowPy} px-3 align-middle`}>
                        <div className="text-[13px] font-medium text-[var(--ink-secondary)]">
                          {pt.bestSupplier}
                        </div>
                        {pt.supplierList.length > 1 && (
                          <div className="text-[12px] text-[var(--faint)]">
                            +{formatNumber(pt.supplierList.length - 1, lang)}{' '}
                            {lang === 'en' ? 'other' : 'más'}
                          </div>
                        )}
                      </td>
                      <td
                        className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                      >
                        {formatNumber(pt.count, lang)}
                      </td>
                      <td
                        className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular whitespace-nowrap`}
                      >
                        {formatEur(pt.avgNet, lang)}
                      </td>
                      <td
                        className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--st-ok)] font-medium tabular`}
                      >
                        {formatPct(pt.avgDisc, lang, { maximumFractionDigits: 0 })}
                      </td>
                      <td
                        className={`${rowPy} pl-3 pr-5 text-right align-middle font-data text-[13px] font-semibold text-[var(--ink)] tabular whitespace-nowrap`}
                      >
                        {formatEur(pt.totalVat, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {canToggleParts && (
              <button
                type="button"
                onClick={() => setPartsShowAll((v) => !v)}
                className="w-full px-5 py-3 border-t border-[var(--line-soft)] flex items-center justify-center gap-1.5 text-[13px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
              >
                <span>
                  {partsShowAll
                    ? lang === 'en'
                      ? 'Show less'
                      : 'Mostrar menos'
                    : lang === 'en'
                    ? `Show all ${metrics.parts.length} (${hiddenPartsCount} more)`
                    : `Mostrar las ${metrics.parts.length} (${hiddenPartsCount} más)`}
                </span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${partsShowAll ? 'rotate-180' : ''}`}
                />
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
};
