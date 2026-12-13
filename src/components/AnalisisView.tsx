import React, { useMemo, useState } from 'react';
import { CabeceraPagina, claseBotonSecundario } from './CabeceraPagina';
import { CardHoverTip, ContainerHoverHint } from './HintTooltip';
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
  formatEur,
  formatPanelCount,
  formatShortDate,
  IVA_RATE,
  netPrice,
  sumPanels,
  withVat,
} from '../data/seedData';
import { DensityMode, HojaTrabajo, Inspeccion, Lang, Pedido } from '../types/bielify';
import { Matricula } from './Matricula';
import { PiezasPorMes } from './PiezasPorMes';

interface AnalisisViewProps {
  pedidos: Pedido[];
  inspecciones: Inspeccion[];
  hojas: HojaTrabajo[];
  searchQuery: string;
  density: DensityMode;
  lang: Lang;
  onExport: () => void;
}

type PartSort = 'spend' | 'count' | 'discount';

function daysBetween(startIso: string, endIso: string): number {
  const [y1, m1, d1] = startIso.split('-').map(Number);
  const [y2, m2, d2] = endIso.split('-').map(Number);
  if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 0;
  const a = new Date(y1, m1 - 1, d1).getTime();
  const b = new Date(y2, m2 - 1, d2).getTime();
  return Math.max(0, Math.round((b - a) / 86400000));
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
  const avgDisc = pedidos.length
    ? pedidos.reduce((s, p) => s + (p.descuento || 0), 0) / pedidos.length
    : 0;

  lines.push(
    lang === 'en'
      ? 'SECTION,METRIC,VALUE'
      : 'SECCION,METRICA,VALOR'
  );
  lines.push([q('Resumen'), q('Pedidos'), q(pedidos.length)].join(','));
  lines.push([q('Resumen'), q('PVP Bruto (EUR)'), q(gross.toFixed(2))].join(','));
  lines.push([q('Resumen'), q('Ahorro Descuentos (EUR)'), q(saved.toFixed(2))].join(','));
  lines.push([q('Resumen'), q('Descuento Medio (%)'), q(avgDisc.toFixed(1))].join(','));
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
    'TRABAJADOR,HOJAS_ABIERTAS,HOJAS_TERMINADAS,PIEZAS,REPARAR,SUSTITUIR,PINTAR,DIFUMINAR,PULIR'
  );
  const wMap = new Map<
    string,
    {
      open: number;
      done: number;
      panels: number;
      rep: number;
      sust: number;
      pint: number;
      difum: number;
      pulir: number;
    }
  >();
  hojas.forEach((h) => {
    const c = wMap.get(h.trabajador) || {
      open: 0,
      done: 0,
      panels: 0,
      rep: 0,
      sust: 0,
      pint: 0,
      difum: 0,
      pulir: 0,
    };
    if (h.estado === 'abierta') c.open += 1;
    else c.done += 1;
    c.panels += sumPanels(h.piezas);
    h.piezas.forEach((pz) => {
      if (pz.acciones.includes('reparar')) c.rep += 1;
      if (pz.acciones.includes('sustituir')) c.sust += 1;
      if (pz.acciones.includes('pintar')) c.pint += 1;
      if (pz.acciones.includes('difuminar')) c.difum += 1;
      if (pz.acciones.includes('pulir')) c.pulir += 1;
    });
    wMap.set(h.trabajador, c);
  });
  [...wMap.entries()].forEach(([name, v]) => {
    lines.push(
      [q(name), v.open, v.done, v.panels, v.rep, v.sust, v.pint, v.difum, v.pulir].join(',')
    );
  });

  return lines.join('\n');
}

export const AnalisisView: React.FC<AnalisisViewProps> = ({
  pedidos,
  inspecciones,
  hojas,
  searchQuery,
  density,
  lang,
  onExport,
}) => {
  const t = COPY[lang];
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [suppliersOpen, setSuppliersOpen] = useState(false);
  const [partsOpen, setPartsOpen] = useState(false);
  const [workersOpen, setWorkersOpen] = useState(false);
  const [partSort, setPartSort] = useState<PartSort>('spend');
  const [expandedSupplier, setExpandedSupplier] = useState<string | null>(null);
  const [expandedWorker, setExpandedWorker] = useState<string | null>(null);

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
        if (daysSince(p.fechaPedido) >= 5) lateCount += 1;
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
      curr.vehicles.add(p.matricula.toUpperCase());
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
        if (daysSince(p.fechaPedido) >= 5) curr.late += 1;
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
              o.pieza.toLowerCase().includes(q) || o.matricula.toLowerCase().includes(q)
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
        existing.vehicles.add(p.matricula.toUpperCase());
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
          vehicles: new Set([p.matricula.toUpperCase()]),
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

    // 4) Bodywork by Workers
    const workerMap = new Map<
      string,
      {
        nombre: string;
        sheets: HojaTrabajo[];
        abiertas: number;
        terminadas: number;
        paneles: number;
        reparar: number;
        sustituir: number;
        pintar: number;
        difuminar: number;
        pulir: number;
      }
    >();
    scopedHojas.forEach((h) => {
      const curr = workerMap.get(h.trabajador) || {
        nombre: h.trabajador,
        sheets: [],
        abiertas: 0,
        terminadas: 0,
        paneles: 0,
        reparar: 0,
        sustituir: 0,
        pintar: 0,
        difuminar: 0,
        pulir: 0,
      };
      curr.sheets.push(h);
      if (h.estado === 'abierta') curr.abiertas += 1;
      else curr.terminadas += 1;
      curr.paneles += sumPanels(h.piezas);
      h.piezas.forEach((pz) => {
        if (pz.acciones.includes('reparar')) curr.reparar += 1;
        if (pz.acciones.includes('sustituir')) curr.sustituir += 1;
        if (pz.acciones.includes('pintar')) curr.pintar += 1;
        if (pz.acciones.includes('difuminar')) curr.difuminar += 1;
        if (pz.acciones.includes('pulir')) curr.pulir += 1;
      });
      workerMap.set(h.trabajador, curr);
    });
    const workers = [...workerMap.values()]
      .map((w) => ({
        ...w,
        totalSheets: w.abiertas + w.terminadas,
        avgPanelsPerSheet: w.sheets.length ? w.paneles / w.sheets.length : 0,
      }))
      .filter(
        (w) =>
          !q ||
          w.nombre.toLowerCase().includes(q) ||
          w.sheets.some(
            (s) =>
              s.matricula.toLowerCase().includes(q) || s.marca.toLowerCase().includes(q)
          )
      )
      .sort((a, b) => b.paneles - a.paneles);

    const totalBodyPanels = workers.reduce((s, w) => s + w.paneles, 0);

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
      workers,
      totalBodyPanels,
    };
  }, [scopedPedidos, scopedHojas, inspecciones, partSort, q]);

  const maxMonthVat = Math.max(1, ...metrics.monthlySpend.map((m) => m.vat));
  const maxSupplierVat = Math.max(1, ...metrics.suppliers.map((s) => s.totalVat));
  const maxWorkerPanels = Math.max(1, ...metrics.workers.map((w) => w.paneles));

  const rowPy = density === 'compact' ? 'py-2.5' : 'py-3.5';
  const hasPeriodFilter = Boolean(selectedYear || selectedMonth);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabecera común: título; debajo periodo + CSV a la izquierda (aquí no hay nada que crear) */}
      <CabeceraPagina
        titulo={t.nav.analisis}
        descripcion={
          lang === 'en'
            ? 'Detailed parts spend, supplier discounts, per-supplier & per-part stats, and bodywork by worker.'
            : 'Desglose de gasto en piezas, descuentos, estadísticas por proveedor y recambio, y carrocería por técnico.'
        }
        herramientas={
          <>
        <select
          aria-label={lang === 'en' ? 'Filter by year' : 'Filtrar por año'}
          value={selectedYear}
          onChange={(e) => {
            setSelectedYear(e.target.value);
            setSelectedMonth('');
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
          onChange={(e) => setSelectedMonth(e.target.value)}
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
          nota={`${formatEur(metrics.netTotal)} ${t.base} · ${formatEur(metrics.vatAmount)} IVA`}
          pista={
            lang === 'en'
              ? 'Total real parts spend with 21% VAT from your actual supplier orders (never adjuster estimates).'
              : 'Gasto real en piezas con IVA 21 % según tus pedidos reales a recambistas (nunca tarifas del perito).'
          }
        />
        <TarjetaDato
          etiqueta={lang === 'en' ? 'Discount saved' : 'Ahorro'}
          importe={metrics.discountSavedBase}
          tono="ok"
          nota={`${metrics.effectiveDiscountPct.toFixed(1)}% ${lang === 'en' ? 'effective' : 'efectivo'} · ${metrics.minDiscount}%–${metrics.maxDiscount}%`}
          pista={
            lang === 'en'
              ? 'Money saved on base list prices thanks to supplier discounts negotiated across this period.'
              : 'Ahorro real sobre el PVP bruto gracias a los descuentos negociados con tus recambistas.'
          }
        />
        <TarjetaDato
          etiqueta={lang === 'en' ? 'Avg. per part' : 'Ticket medio'}
          importe={metrics.avgOrderVat}
          nota={`${scopedPedidos.length} ${lang === 'en' ? 'orders' : 'pedidos'} · ${metrics.parts.length} ${
            lang === 'en' ? 'distinct parts' : 'piezas distintas'
          }`}
          pista={
            lang === 'en'
              ? 'Average cost per ordered part including 21% VAT in the selected period.'
              : 'Coste medio por recambio pedido con IVA 21 % incluido en el periodo seleccionado.'
          }
        />
        <TarjetaDato
          etiqueta={lang === 'en' ? 'Bodywork' : 'Carrocería'}
          valor={formatPanelCount(metrics.totalBodyPanels, lang)}
          unidad={lang === 'en' ? 'panels' : 'piezas'}
          nota={`${scopedHojas.length} ${lang === 'en' ? 'work orders' : 'hojas'} · ${metrics.workers.length} ${
            lang === 'en' ? 'workers' : 'técnicos'
          }`}
          pista={
            lang === 'en'
              ? 'Total bodywork panels logged across work orders (blend-only operations count as 0.5 panel).'
              : 'Total de piezas de chapa y pintura registradas (difuminar cuenta automáticamente como 0,5 pieza).'
          }
        />
      </RejillaDatos>

      {/* SECTION 1 & 2: Detailed Total Parts Spent + Monthly Spend & Discount Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Detailed Parts Spend Accounting Breakdown (5 cols) */}
        <section className="lg:col-span-5 tarjeta group">
          <div className="px-5 py-4 border-b border-[var(--line)]">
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
          <CardHoverTip
            text={
              lang === 'en'
                ? 'Calculated from real supplier orders & discounts — use "Export summary" above for your accountant.'
                : 'Calculado con tus pedidos y descuentos reales — pulsa «Exportar resumen» arriba para tu gestoría.'
            }
          />

          <div className="divide-y divide-[var(--line-soft)] text-[13px]">
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="min-w-0 text-[var(--ink-secondary)]">
                {lang === 'en' ? 'Gross list price (before discounts)' : 'PVP bruto (sin descuento)'}
              </span>
              <span className="font-data font-medium text-[var(--ink)] tabular whitespace-nowrap shrink-0 text-right">
                {formatEur(metrics.grossTotal)}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="min-w-0 text-[var(--ink-secondary)]">
                {lang === 'en'
                  ? `Supplier discounts (${metrics.avgDiscountPct.toFixed(1)}% avg)`
                  : `Descuentos de proveedor (${metrics.avgDiscountPct.toFixed(1)}% med.)`}
              </span>
              <span className="font-data font-semibold text-[var(--st-ok)] tabular whitespace-nowrap shrink-0 text-right">
                −{formatEur(metrics.discountSavedBase)}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="min-w-0 text-[var(--ink-secondary)]">
                {lang === 'en' ? 'Net base (excl. VAT)' : 'Base imponible neta (sin IVA)'}
              </span>
              <span className="font-data font-medium text-[var(--ink)] tabular whitespace-nowrap shrink-0 text-right">
                {formatEur(metrics.netTotal)}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="min-w-0 text-[var(--ink-secondary)]">
                {lang === 'en' ? 'VAT (21%)' : 'IVA soportado (21%)'}
              </span>
              <span className="font-data font-medium text-[var(--ink)] tabular whitespace-nowrap shrink-0 text-right">
                {formatEur(metrics.vatAmount)}
              </span>
            </div>
          </div>

          <div className="px-5 py-3.5 flex items-center justify-between gap-4 bg-[var(--surface-subtle)]/75 text-[13px]">
            <span className="min-w-0 font-semibold text-[var(--ink)]">
              {lang === 'en' ? 'Total spend (incl. VAT)' : 'Gasto total (con IVA)'}
            </span>
            <span className="font-data text-[15px] font-semibold text-[var(--ink)] tabular whitespace-nowrap shrink-0 text-right">
              {formatEur(metrics.totalWithVat)}
            </span>
          </div>

          <div className="divide-y divide-[var(--line-soft)] text-[12px]">
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="min-w-0 text-[var(--muted)]">
                {lang === 'en'
                  ? `Received (${metrics.receivedCount} orders)`
                  : `Recibido (${metrics.receivedCount} pedidos)`}
              </span>
              <span className="font-data font-medium text-[var(--st-ok)] tabular whitespace-nowrap shrink-0 text-right">
                {formatEur(metrics.receivedVat)}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="min-w-0 text-[var(--muted)]">
                {lang === 'en'
                  ? `In transit (${metrics.pendingCount} orders)`
                  : `En camino (${metrics.pendingCount} pedidos)`}
              </span>
              <span className="font-data font-medium text-[var(--ink-secondary)] tabular whitespace-nowrap shrink-0 text-right">
                {formatEur(metrics.pendingVat)}
              </span>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-4">
              <span className="min-w-0 text-[var(--muted)]">
                {lang === 'en'
                  ? 'Estimated gross margin (quoted inspections)'
                  : 'Margen bruto estimado (piezas cotizadas)'}
              </span>
              <span className="font-data font-medium text-[var(--ink)] tabular whitespace-nowrap shrink-0 text-right">
                {formatEur(metrics.marginEur)} ({metrics.marginPct.toFixed(1)}%)
              </span>
            </div>
          </div>
        </section>

        {/* Monthly Parts Spend Trend Table (7 cols) */}
        <section className="lg:col-span-7 tarjeta group overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                {lang === 'en' ? 'Monthly parts spend' : 'Gasto mensual en recambios'}
              </h2>
              <p className="text-[12px] text-[var(--muted)] mt-0.5">
                {lang === 'en'
                  ? 'Chronological spend and discount savings per month.'
                  : 'Evolución mensual de compras, ahorro por descuento y total con IVA.'}
              </p>
            </div>
            <ContainerHoverHint
              text={
                lang === 'en'
                  ? 'Use the Year / Month filters above to isolate any month'
                  : 'Usa los filtros de Año y Mes arriba para aislar cualquier periodo'
              }
              className="hidden sm:flex"
            />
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
                          {m.orders}
                        </td>
                        <td
                          className={`${rowPy} px-3 text-right font-data text-[13px] text-[var(--st-ok)] tabular`}
                        >
                          {formatEur(m.saved)}
                        </td>
                        <td
                          className={`${rowPy} pl-3 pr-5 text-right font-data text-[13px] font-semibold text-[var(--ink)] tabular`}
                        >
                          {formatEur(m.vat)}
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

      {/* SECTION 3: Detailed Statistics for Each Supplier (Collapsible) */}
      <section className="tarjeta group overflow-hidden">
        <button
          type="button"
          onClick={() => setSuppliersOpen((v) => !v)}
          aria-expanded={suppliersOpen}
          className={`w-full px-5 py-4 ${
            suppliersOpen ? 'border-b border-[var(--line)]' : ''
          } flex items-center justify-between gap-3 text-left hover:bg-[var(--surface-hover)] transition-colors cursor-pointer`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[var(--muted)] shrink-0">
              {suppliersOpen ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                  {lang === 'en' ? 'Statistics by supplier' : 'Estadísticas por proveedor'}
                </h2>
                <ContainerHoverHint
                  text={
                    lang === 'en'
                      ? 'Click header to expand or collapse · Compare real average discounts per supplier'
                      : 'Pulsa para desplegar o plegar · Compara qué proveedor te da mejor descuento real'
                  }
                  className="hidden md:flex"
                />
              </div>
              <p className="text-[12px] text-[var(--muted)] mt-0.5">
                {lang === 'en'
                  ? 'Volume, average & range of discounts, savings, delivery speed, and delays. Click a row to inspect orders.'
                  : 'Volumen, descuento medio y rango, ahorro logrado, plazo medio de entrega y retrasos. Pulsa para ver sus pedidos.'}
              </p>
            </div>
          </div>
          <span className="font-data text-[12px] text-[var(--muted)] tabular shrink-0">
            {metrics.suppliers.length}{' '}
            {lang === 'en'
              ? metrics.suppliers.length === 1
                ? 'supplier'
                : 'suppliers'
              : metrics.suppliers.length === 1
              ? 'proveedor'
              : 'proveedores'}
          </span>
        </button>

        {suppliersOpen && (metrics.suppliers.length === 0 ? (
          <div className="px-5 py-10 text-center text-[13px] text-[var(--muted)]">
            {t.emptySearch}
          </div>
        ) : (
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
                {metrics.suppliers.map((sup) => {
                  const pct = Math.round((sup.totalVat / maxSupplierVat) * 100);
                  const isOpen = expandedSupplier === sup.nombre;
                  return (
                    <React.Fragment key={sup.nombre}>
                      <tr
                        onClick={() =>
                          setExpandedSupplier(isOpen ? null : sup.nombre)
                        }
                        className="hover:bg-[var(--surface-hover)] cursor-pointer transition-colors"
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
                                <span className="font-data text-[11px] text-[var(--muted)] tabular">
                                  {sup.sharePct.toFixed(0)}%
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
                                  {sup.vehicleCount}{' '}
                                  {lang === 'en' ? 'vehicles' : 'coches'} · {sup.received}{' '}
                                  {lang === 'en' ? 'rec.' : 'recib.'}
                                </span>
                                {sup.late > 0 && (
                                  <span className="inline-flex items-center gap-1 text-[var(--st-late)] font-semibold">
                                    <AlertTriangle className="w-3 h-3" />
                                    {sup.late}{' '}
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
                          {sup.count}
                        </td>

                        <td className={`${rowPy} px-3 text-right align-middle whitespace-nowrap`}>
                          <div className="font-data text-[13px] font-semibold text-[var(--ink)] tabular">
                            {sup.avgDisc.toFixed(1)}%
                          </div>
                          <div className="font-data text-[11px] text-[var(--faint)] tabular">
                            {sup.minDisc === sup.maxDisc
                              ? `${sup.minDisc}%`
                              : `${sup.minDisc}%–${sup.maxDisc}%`}
                          </div>
                        </td>

                        <td
                          className={`${rowPy} px-3 text-right align-middle font-data text-[13px] font-medium text-[var(--st-ok)] tabular whitespace-nowrap`}
                        >
                          {formatEur(sup.saved)}
                        </td>

                        <td
                          className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular whitespace-nowrap`}
                        >
                          {sup.avgLeadDays !== null
                            ? `${sup.avgLeadDays.toFixed(1)}d`
                            : '—'}
                        </td>

                        <td className={`${rowPy} pl-3 pr-5 text-right align-middle whitespace-nowrap`}>
                          <div className="font-data text-[13px] font-semibold text-[var(--ink)] tabular">
                            {formatEur(sup.totalVat)}
                          </div>
                          <div className="font-data text-[11px] text-[var(--muted)] tabular">
                            {formatEur(sup.net)} {t.base}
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
                                    <span className="text-[var(--st-ok)]">-{o.descuento}%</span>
                                    <span className="font-semibold text-[var(--ink)]">
                                      {formatEur(withVat(netPrice(o.precio, o.descuento)))}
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
        ))}
      </section>

      {/* SECTION 4: Statistics for Each Car Part (Collapsible) */}
      <section className="tarjeta group overflow-hidden">
        <div
          className={`px-5 py-4 ${
            partsOpen ? 'border-b border-[var(--line)]' : ''
          } flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
        >
          <button
            type="button"
            onClick={() => setPartsOpen((v) => !v)}
            aria-expanded={partsOpen}
            className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
          >
            <span className="text-[var(--muted)] group-hover:text-[var(--ink)] shrink-0">
              {partsOpen ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                  {lang === 'en' ? 'Statistics by car part' : 'Estadísticas por pieza'}
                </h2>
                <ContainerHoverHint
                  text={
                    lang === 'en'
                      ? 'Click to expand · See which supplier gives you the lowest price per recurring part'
                      : 'Pulsa para desplegar · Mira qué recambista te sale más barato en cada pieza'
                  }
                  className="hidden md:flex"
                />
              </div>
              <p className="text-[12px] text-[var(--muted)] mt-0.5">
                {lang === 'en'
                  ? 'Frequency, average net cost, supplier discount, best supplier, and total spend per part.'
                  : 'Frecuencia de compra, coste neto medio, descuento, mejor proveedor y gasto acumulado por recambio.'}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-3 shrink-0 self-start sm:self-auto">
            {partsOpen ? (
              <div className="inline-flex items-center p-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)]">
                {(
                  [
                    { id: 'spend', es: 'Mayor gasto', en: 'Top spend' },
                    { id: 'count', es: 'Más pedidas', en: 'Most ordered' },
                    { id: 'discount', es: 'Mayor dto.', en: 'Best discount' },
                  ] as const
                ).map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setPartSort(btn.id)}
                    className={`px-2.5 py-1 rounded-full text-[12px] transition-colors whitespace-nowrap ${
                      partSort === btn.id
                        ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {lang === 'en' ? btn.en : btn.es}
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPartsOpen(true)}
                className="font-data text-[12px] text-[var(--muted)] hover:text-[var(--ink)] tabular"
              >
                {metrics.parts.length}{' '}
                {lang === 'en'
                  ? metrics.parts.length === 1
                    ? 'part'
                    : 'parts'
                  : metrics.parts.length === 1
                  ? 'pieza'
                  : 'piezas'}
              </button>
            )}
          </div>
        </div>

        {partsOpen && (metrics.parts.length === 0 ? (
          <div className="px-5 py-10 text-center text-[13px] text-[var(--muted)]">
            {t.emptySearch}
          </div>
        ) : (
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
                {metrics.parts.map((pt) => (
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
                            <span className="font-data text-[11px]">{pt.referencia}</span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span>
                          {pt.vehicleCount}{' '}
                          {lang === 'en'
                            ? pt.vehicleCount === 1
                              ? 'vehicle'
                              : 'vehicles'
                            : pt.vehicleCount === 1
                            ? 'coche'
                            : 'coches'}
                        </span>
                      </div>
                    </td>
                    <td className={`${rowPy} px-3 align-middle`}>
                      <div className="text-[13px] font-medium text-[var(--ink-secondary)]">
                        {pt.bestSupplier}
                      </div>
                      {pt.supplierList.length > 1 && (
                        <div className="text-[11px] text-[var(--faint)]">
                          +{pt.supplierList.length - 1}{' '}
                          {lang === 'en' ? 'other' : 'más'}
                        </div>
                      )}
                    </td>
                    <td
                      className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                    >
                      {pt.count}
                    </td>
                    <td
                      className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular whitespace-nowrap`}
                    >
                      {formatEur(pt.avgNet)}
                    </td>
                    <td
                      className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--st-ok)] font-medium tabular`}
                    >
                      {pt.avgDisc.toFixed(0)}%
                    </td>
                    <td
                      className={`${rowPy} pl-3 pr-5 text-right align-middle font-data text-[13px] font-semibold text-[var(--ink)] tabular whitespace-nowrap`}
                    >
                      {formatEur(pt.totalVat)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </section>

      {/* SECTION 5: Bodywork by Workers (Collapsible) */}
      <section className="tarjeta group overflow-hidden">
        <button
          type="button"
          onClick={() => setWorkersOpen((v) => !v)}
          aria-expanded={workersOpen}
          className={`w-full px-5 py-4 ${
            workersOpen ? 'border-b border-[var(--line)]' : ''
          } flex items-center justify-between gap-3 text-left hover:bg-[var(--surface-hover)] transition-colors cursor-pointer`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[var(--muted)] shrink-0">
              {workersOpen ? (
                <ChevronDown className="w-4 h-4" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                  {lang === 'en' ? 'Bodywork by workers' : 'Chapa y pintura por trabajador'}
                </h2>
                <ContainerHoverHint
                  text={
                    lang === 'en'
                      ? 'Click to expand · Tracks panels completed per technician (blend = 0.5)'
                      : 'Pulsa para desplegar · Mide piezas reales por chapista y pintor (difuminado = 0,5)'
                  }
                  className="hidden md:flex"
                />
              </div>
              <p className="text-[12px] text-[var(--muted)] mt-0.5">
                {lang === 'en'
                  ? 'Open vs. completed sheets, total panels (blend = 0.5), and operation split per technician.'
                  : 'Hojas abiertas y terminadas, piezas totales (difuminar = 0,5) y reparto de operaciones por técnico.'}
              </p>
            </div>
          </div>
          <span className="font-data text-[12px] text-[var(--muted)] tabular shrink-0">
            {metrics.workers.length}{' '}
            {lang === 'en' ? 'workers' : 'técnicos'}
          </span>
        </button>

        {workersOpen && (
          <>
            <PiezasPorMes
              hojas={hojas}
              lang={lang}
              selectedYear={selectedYear}
              selectedMonth={selectedMonth}
            />

            {metrics.workers.length === 0 ? (
          <div className="px-5 py-10 text-center text-[13px] text-[var(--muted)]">
            {lang === 'en'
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
                    {lang === 'en' ? 'Paint' : 'Pintar'}
                  </th>
                  <th className="py-2.5 px-3 font-medium text-right">
                    {lang === 'en' ? 'Blend' : 'Difuminar'}
                  </th>
                  <th className="py-2.5 px-3 font-medium text-right">
                    {lang === 'en' ? 'Polish' : 'Pulir'}
                  </th>
                  <th className="py-2.5 pl-3 pr-5 font-medium text-right">
                    {lang === 'en' ? 'Total panels' : 'Total piezas'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line-soft)]">
                {metrics.workers.map((w) => {
                  const pct = Math.round((w.paneles / maxWorkerPanels) * 100);
                  const isOpen = expandedWorker === w.nombre;
                  return (
                    <React.Fragment key={w.nombre}>
                      <tr
                        onClick={() => setExpandedWorker(isOpen ? null : w.nombre)}
                        className="hover:bg-[var(--surface-hover)] cursor-pointer transition-colors"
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
                              <div className="text-[14px] font-semibold text-[var(--ink)]">
                                {w.nombre}
                              </div>
                              <div className="mt-1.5 h-1.5 w-full max-w-[180px] rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[var(--accent)]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <div className="mt-1 text-[12px] text-[var(--muted)]">
                                {w.avgPanelsPerSheet.toFixed(1)}{' '}
                                {lang === 'en' ? 'panels / sheet avg' : 'piezas/hoja de media'}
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
                          {w.reparar}
                        </td>
                        <td
                          className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                        >
                          {w.sustituir}
                        </td>
                        <td
                          className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                        >
                          {w.pintar}
                        </td>
                        <td
                          className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                        >
                          {w.difuminar}
                        </td>
                        <td
                          className={`${rowPy} px-3 text-right align-middle font-data text-[13px] text-[var(--ink-secondary)] tabular`}
                        >
                          {w.pulir}
                        </td>
                        <td
                          className={`${rowPy} pl-3 pr-5 text-right align-middle font-data text-[14px] font-semibold text-[var(--ink)] tabular`}
                        >
                          {formatPanelCount(w.paneles, lang)}
                        </td>
                      </tr>

                      {isOpen && (
                        <tr>
                          <td
                            colSpan={8}
                            className="bg-[var(--surface)] border-t border-[var(--line-soft)] px-5 py-3"
                          >
                            <div className="divide-y divide-[var(--line-soft)]">
                              {w.sheets.map((s) => (
                                <div
                                  key={s.id}
                                  className="py-2 flex flex-wrap items-center justify-between gap-2 text-[12px]"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <Matricula valor={s.matricula} tamano="sm" />
                                    <span className="text-[var(--ink)] font-medium">
                                      {s.marca}
                                    </span>
                                    <span className="text-[var(--muted)]">
                                      · {formatPanelCount(sumPanels(s.piezas), lang)}{' '}
                                      {lang === 'en' ? 'panels' : 'piezas'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-3">
                                    <span
                                      className={`font-medium ${
                                        s.estado === 'terminada'
                                          ? 'text-[var(--st-ok)]'
                                          : 'text-[var(--accent-ink)]'
                                      }`}
                                    >
                                      {s.estado === 'terminada'
                                        ? lang === 'en'
                                          ? 'Completed'
                                          : 'Terminada'
                                        : lang === 'en'
                                        ? 'Open'
                                        : 'Abierta'}
                                    </span>
                                    <span className="font-data text-[var(--muted)]">
                                      {formatShortDate(s.fechaEntrega, lang)}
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
        )}
          </>
        )}
      </section>
    </div>
  );
};
