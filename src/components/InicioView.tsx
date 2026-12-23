import React, { useMemo, useState } from 'react';
import { CabeceraPagina } from './CabeceraPagina';
import { RejillaDatos, TarjetaDato } from './TarjetaDato';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  HelpCircle,
  MessageCircle,
  Package,
  Plus,
  ShoppingCart,
  Sparkles,
  Tag,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  COPY,
  daysSince,
  formatEur,
  formatPanelCount,
  formatShortDate,
  isoDaysAgo,
  netPrice,
  panelUnitLabel,
  sumPanels,
  withVat,
} from '../data/seedData';
import {
  CitaCalendario,
  DensityMode,
  HojaTrabajo,
  Inspeccion,
  Lang,
  NavSection,
  Pedido,
  UbicacionVehiculo,
} from '../types/bielify';
import { formatMadridTodayLong, todayMadridIso } from '../utils/madridDate';
import { normalizePlate, plateKey, plateMatchesQuery } from '../utils/companion';
import { findDuplicateCars, findUbicacionByPlate } from '../utils/vehicles';
import { getReadyForDeliveryCars } from '../utils/workOrderFinish';
import { agruparPorDia, DateSortOrder, etiquetaDia } from '../utils/dateGroups';
import { ContainerHoverInfo, InlineTipView, useOptionalTipKit } from '../tipkit';
import { DateSortToggle } from './DateSortToggle';
import { Matricula } from './Matricula';

interface InicioViewProps {
  inspecciones: Inspeccion[];
  pedidos: Pedido[];
  hojas: HojaTrabajo[];
  citas: CitaCalendario[];
  ubicaciones: Record<string, UbicacionVehiculo>;
  searchQuery: string;
  density: DensityMode;
  lang: Lang;
  onNavigate: (
    section: NavSection,
    focusPlate?: string,
    pedidosTab?: 'por-enviar' | 'pendientes'
  ) => void;
  onOpenVehicle: (plate: string) => void;
  onNewInspection: () => void;
  onNewWorkOrder?: () => void;
  onEditCita: (cita: CitaCalendario) => void;
  onMarkDelivered?: (plate: string) => void;
  onNotifyCustomerReady?: (plate: string, marca: string) => void;
  onLoadExampleCar?: () => void;
  onClearDemo?: () => void;
  onOpenTour?: () => void;
  cloudSynced?: boolean;
}

interface VehiclePipeline {
  matricula: string;
  marca: string;
  cliente: string;
  fecha: string;
  stage: 1 | 2 | 3 | 4; // 1=needs quote, 2=ready to order / pending to send, 3=in transit, 4=ready to fit
  stageLabel: string;
  detail: string;
  statusTone: 'late' | 'warn' | 'act' | 'ok';
  daysWaiting: number;
  targetSection: NavSection;
}

interface AttentionItem {
  id: string;
  priority: number;
  tone: 'late' | 'warn' | 'act' | 'ok';
  title: string;
  meta: string;
  plate: string;
  target: NavSection;
  pedidosTab?: 'por-enviar' | 'pendientes';
}

const ATTENTION_PREVIEW_LIMIT = 4;
const VEHICLES_PREVIEW_LIMIT = 8;

export const InicioView: React.FC<InicioViewProps> = ({
  inspecciones,
  pedidos,
  hojas,
  citas,
  ubicaciones,
  searchQuery,
  density,
  lang,
  onNavigate,
  onOpenVehicle,
  onNewInspection,
  onNewWorkOrder,
  onEditCita,
  onMarkDelivered,
  onNotifyCustomerReady,
  onLoadExampleCar,
  onClearDemo,
  onOpenTour,
  cloudSynced = false,
}) => {
  const t = COPY[lang];
  const tipkit = useOptionalTipKit();
  const q = searchQuery.trim().toLowerCase();
  const [hintDismissed, setHintDismissed] = useState(false);
  const [attentionCollapsed, setAttentionCollapsed] = useState(false);
  const [attentionShowAll, setAttentionShowAll] = useState(false);
  const [readyCollapsed, setReadyCollapsed] = useState(false);
  const [vehiclesCollapsed, setVehiclesCollapsed] = useState(false);
  const [vehiclesShowAll, setVehiclesShowAll] = useState(false);
  const [vehiclesSortOrder, setVehiclesSortOrder] = useState<DateSortOrder>('desc');

  const readyForDelivery = useMemo(() => {
    const cars = getReadyForDeliveryCars(hojas, inspecciones, citas, ubicaciones);
    if (!q) return cars;
    return cars.filter(
      (c) =>
        plateMatchesQuery(c.matricula, q) ||
        c.marca.toLowerCase().includes(q) ||
        c.cliente.toLowerCase().includes(q)
    );
  }, [hojas, inspecciones, citas, ubicaciones, q]);

  const duplicateCars = useMemo(
    () => findDuplicateCars(inspecciones, pedidos, hojas, citas, ubicaciones),
    [inspecciones, pedidos, hojas, citas, ubicaciones]
  );

  const resolveLoc = (plate: string) => {
    const saved = findUbicacionByPlate(ubicaciones, plate);
    if (saved && (saved.ubicacion || saved.llave)) {
      return { ubicacion: saved.ubicacion, llave: saved.llave };
    }
    const targetKey = plateKey(plate);
    const matchingHoja = hojas.find(
      (h) => plateKey(h.matricula) === targetKey && (h.ubicacion || h.llave)
    );
    return {
      ubicacion: matchingHoja?.ubicacion || '',
      llave: matchingHoja?.llave || '',
    };
  };

  const todayFormatted = useMemo(() => formatMadridTodayLong(lang), [lang]);

  // Build unified vehicle pipeline (mirrors Bielify's cochesDelTaller logic)
  const vehicles = useMemo<VehiclePipeline[]>(() => {
    const map = new Map<
      string,
      {
        matricula: string;
        marca: string;
        cliente: string;
        insp: Inspeccion | null;
        toSendOrders: Pedido[];
        pendingOrders: Pedido[];
        recentReceived: Pedido[];
        openHoja: HojaTrabajo | null;
        finishedHoja: HojaTrabajo | null;
        latestDate: string;
      }
    >();

    const ensure = (mat: string) => {
      const k = plateKey(mat);
      if (!map.has(k)) {
        map.set(k, {
          matricula: normalizePlate(mat),
          marca: '',
          cliente: '',
          insp: null,
          toSendOrders: [],
          pendingOrders: [],
          recentReceived: [],
          openHoja: null,
          finishedHoja: null,
          latestDate: '',
        });
      }
      return map.get(k)!;
    };

    const bumpDate = (v: { latestDate: string }, iso?: string) => {
      const clean = (iso || '').slice(0, 10);
      if (clean && (!v.latestDate || clean > v.latestDate)) {
        v.latestDate = clean;
      }
    };

    inspecciones.forEach((insp) => {
      const allOrdered =
        insp.piezas.length > 0 && insp.piezas.every((p) => p.estado === 'pedido');
      if (allOrdered) return;
      const v = ensure(insp.matricula);
      v.insp = insp;
      v.marca = v.marca || insp.marca;
      v.cliente = v.cliente || insp.cliente;
      bumpDate(v, insp.creada);
    });

    pedidos.forEach((p) => {
      if (p.estado === 'pendiente_enviar') {
        const v = ensure(p.matricula);
        v.toSendOrders.push(p);
        v.marca = v.marca || p.marca;
        bumpDate(v, p.fechaPedido);
      } else if (p.estado === 'pedido') {
        const v = ensure(p.matricula);
        v.pendingOrders.push(p);
        v.marca = v.marca || p.marca;
        bumpDate(v, p.fechaPedido);
      } else if (p.estado === 'recibido' && p.fechaRecibido && daysSince(p.fechaRecibido) <= 3) {
        const v = ensure(p.matricula);
        v.recentReceived.push(p);
        v.marca = v.marca || p.marca;
        bumpDate(v, p.fechaRecibido);
      }
    });

    hojas.forEach((h) => {
      const ubi = findUbicacionByPlate(ubicaciones, h.matricula);
      const isDelivered = Boolean(ubi?.entregadoEn);
      const isAwaitingDelivery =
        !isDelivered &&
        (Boolean(ubi?.listoEntregaDesde) ||
          ubi?.ubicacion === 'Listo entrega' ||
          h.ubicacion === 'Listo entrega');
      const isRecentFinished =
        h.estado === 'terminada' &&
        !isDelivered &&
        (isAwaitingDelivery || Boolean(h.fechaTerminada && daysSince(h.fechaTerminada) <= 3));
      if (h.estado !== 'abierta' && !isRecentFinished) return;
      const v = ensure(h.matricula);
      if (h.estado === 'abierta') v.openHoja = h;
      else if (!v.finishedHoja) v.finishedHoja = h;
      v.marca = v.marca || h.marca;
      bumpDate(v, h.estado === 'terminada' ? h.fechaTerminada || h.fechaEntrega : h.fechaRecepcion);
    });

    // Hydrate client names from inspections when the inspection was already completed
    const clientByPlate = new Map<string, string>();
    inspecciones.forEach((i) => {
      const k = plateKey(i.matricula);
      if (i.cliente && !clientByPlate.has(k)) clientByPlate.set(k, i.cliente);
    });

    const list: VehiclePipeline[] = [];
    map.forEach((v) => {
      if (!v.cliente) {
        v.cliente = clientByPlate.get(plateKey(v.matricula)) || '';
      }
      const piezas = v.insp?.piezas ?? [];
      const noQuote = piezas.filter((p) => p.estado === 'pendiente' && p.precios.length === 0);
      const readyToOrder = piezas.filter((p) => p.estado === 'pendiente' && p.precios.length > 0);
      const maxDays = v.pendingOrders.length
        ? Math.max(...v.pendingOrders.map((p) => daysSince(p.fechaPedido)))
        : 0;
      const isJustReceived =
        Boolean(v.insp) &&
        piezas.length === 0 &&
        v.toSendOrders.length === 0 &&
        v.pendingOrders.length === 0 &&
        v.recentReceived.length === 0 &&
        !v.openHoja &&
        !v.finishedHoja;

      let stage: 1 | 2 | 3 | 4 = 4;
      let stageLabel: string = t.readyToFit;
      let detail = lang === 'en' ? 'All parts received · ready to fit' : 'Todo recibido · listo para montar';
      let statusTone: 'late' | 'warn' | 'act' | 'ok' = 'ok';
      let targetSection: NavSection = 'pedidos';

      if (maxDays >= 5) {
        stage = 3;
        stageLabel = t.overdue;
        detail =
          lang === 'en'
            ? `${v.pendingOrders.length} parts in transit · ${maxDays}d waiting`
            : `${v.pendingOrders.length} ${v.pendingOrders.length === 1 ? 'pieza' : 'piezas'} en camino · ${maxDays} días`;
        statusTone = 'late';
        targetSection = 'pedidos';
      } else if (v.toSendOrders.length > 0) {
        stage = 2;
        stageLabel = t.pendingToSend;
        detail =
          lang === 'en'
            ? `${v.toSendOrders.length} ${v.toSendOrders.length === 1 ? 'part' : 'parts'} pending to send`
            : `${v.toSendOrders.length} ${v.toSendOrders.length === 1 ? 'pieza pendiente' : 'piezas pendientes'} de enviar`;
        statusTone = 'warn';
        targetSection = 'pedidos';
      } else if (noQuote.length > 0) {
        stage = 1;
        stageLabel = t.noQuote;
        detail =
          lang === 'en'
            ? `${noQuote.length} parts without supplier quote`
            : `${noQuote.length} ${noQuote.length === 1 ? 'pieza' : 'piezas'} sin precio de proveedor`;
        statusTone = 'warn';
        targetSection = 'inspecciones';
      } else if (readyToOrder.length > 0) {
        stage = 2;
        stageLabel = t.readyToOrder;
        detail =
          lang === 'en'
            ? `${readyToOrder.length} quoted parts ready to order`
            : `${readyToOrder.length} ${readyToOrder.length === 1 ? 'pieza lista' : 'piezas listas'} para pedir`;
        statusTone = 'act';
        targetSection = 'inspecciones';
      } else if (isJustReceived) {
        stage = 1;
        stageLabel = t.justReceived;
        detail =
          lang === 'en'
            ? 'Received · no parts logged yet'
            : 'Recepcionado · sin piezas anotadas todavía';
        statusTone = 'act';
        targetSection = 'inspecciones';
      } else if (v.pendingOrders.length > 0) {
        stage = 3;
        stageLabel = t.inTransit;
        detail =
          lang === 'en'
            ? `${v.pendingOrders.length} parts ordered · ${maxDays}d ago`
            : `${v.pendingOrders.length} ${v.pendingOrders.length === 1 ? 'pieza' : 'piezas'} en camino · hace ${maxDays} d`;
        statusTone = maxDays >= 3 ? 'warn' : 'act';
        targetSection = 'pedidos';
      } else if (v.openHoja) {
        stage = 3;
        stageLabel = t.inProgress;
        const panels = sumPanels(v.openHoja.piezas);
        detail =
          lang === 'en'
            ? `${formatPanelCount(panels, lang)} ${panelUnitLabel(panels, lang)} · due ${formatShortDate(v.openHoja.fechaEntrega, lang)}`
            : `${formatPanelCount(panels, lang)} ${panelUnitLabel(panels, lang)} · entrega ${formatShortDate(v.openHoja.fechaEntrega, lang)}`;
        statusTone = 'act';
        targetSection = 'trabajos';
      } else if (v.finishedHoja) {
        stage = 4;
        stageLabel = t.readyForDelivery;
        detail =
          lang === 'en'
            ? 'Work completed · ready for customer handover'
            : 'Trabajo terminado · listo para entregar al cliente';
        statusTone = 'ok';
        targetSection = 'trabajos';
      }

      list.push({
        matricula: v.matricula,
        marca: v.marca || (lang === 'en' ? 'Unspecified model' : 'Sin modelo'),
        cliente: v.cliente || '—',
        fecha: v.latestDate || isoDaysAgo(0),
        stage,
        stageLabel,
        detail,
        statusTone,
        daysWaiting: maxDays,
        targetSection,
      });
    });

    const filtered = q
      ? list.filter(
          (v) =>
            plateMatchesQuery(v.matricula, q) ||
            v.marca.toLowerCase().includes(q) ||
            v.cliente.toLowerCase().includes(q)
        )
      : list;

    const toneRank = { late: 0, warn: 1, act: 2, ok: 3 };
    return filtered.sort((a, b) => {
      const dateCmp =
        vehiclesSortOrder === 'desc'
          ? b.fecha.localeCompare(a.fecha)
          : a.fecha.localeCompare(b.fecha);
      if (dateCmp !== 0) return dateCmp;
      return toneRank[a.statusTone] - toneRank[b.statusTone] || b.daysWaiting - a.daysWaiting;
    });
  }, [inspecciones, pedidos, hojas, q, lang, t, vehiclesSortOrder]);

  // Prioritized attention queue
  const attentionItems = useMemo<AttentionItem[]>(() => {
    const out: AttentionItem[] = [];

    // 1) Overdue sent orders (>= 5 days since sent)
    const lateByPlate = new Map<string, Pedido[]>();
    pedidos
      .filter((p) => p.estado === 'pedido' && daysSince(p.fechaPedido) >= 5)
      .forEach((p) => {
        const arr = lateByPlate.get(p.matricula) || [];
        arr.push(p);
        lateByPlate.set(p.matricula, arr);
      });

    lateByPlate.forEach((items, plate) => {
      const provs = [...new Set(items.map((i) => i.proveedor))];
      const maxD = Math.max(...items.map((i) => daysSince(i.fechaPedido)));
      out.push({
        id: `late_${plate}`,
        priority: 0,
        tone: 'late',
        plate,
        title:
          lang === 'en'
            ? `Follow up with ${provs.join(', ')}`
            : `Reclamar a ${provs.join(', ')}`,
        meta: `${items[0].marca} · ${items.length} ${
          lang === 'en'
            ? items.length === 1
              ? 'part'
              : 'parts'
            : items.length === 1
            ? 'pieza'
            : 'piezas'
        } · ${maxD} ${t.daysWaiting}`,
        target: 'pedidos',
      });
    });

    // 2) Orders pending to send to supplier
    const toSendByPlate = new Map<string, Pedido[]>();
    pedidos
      .filter((p) => p.estado === 'pendiente_enviar')
      .forEach((p) => {
        const arr = toSendByPlate.get(p.matricula) || [];
        arr.push(p);
        toSendByPlate.set(p.matricula, arr);
      });

    toSendByPlate.forEach((items, plate) => {
      const provs = [...new Set(items.map((i) => i.proveedor))];
      out.push({
        id: `tosend_${plate}`,
        priority: 1,
        tone: 'warn',
        plate,
        title:
          lang === 'en'
            ? `Send order to ${provs.join(', ')}`
            : `Enviar pedido a ${provs.join(', ')}`,
        meta: `${items[0].marca} · ${items.length} ${
          lang === 'en'
            ? items.length === 1
              ? 'part pending to send'
              : 'parts pending to send'
            : items.length === 1
            ? 'pieza pendiente de enviar'
            : 'piezas pendientes de enviar'
        }`,
        target: 'pedidos',
        pedidosTab: 'por-enviar',
      });
    });

    // 3) Quoted inspection parts ready to order
    inspecciones.forEach((insp) => {
      const ready = insp.piezas.filter((p) => p.estado === 'pendiente' && p.precios.length > 0);
      if (ready.length > 0) {
        const bestTotal = ready.reduce(
          (acc, pz) => acc + Math.min(...pz.precios.map((c) => netPrice(c.precio, c.descuento))),
          0
        );
        out.push({
          id: `order_${insp.id}`,
          priority: 2,
          tone: 'act',
          plate: insp.matricula,
          title:
            lang === 'en'
              ? `Order ${ready.length} quoted ${ready.length === 1 ? 'part' : 'parts'}`
              : `Pedir ${ready.length} ${ready.length === 1 ? 'pieza' : 'piezas'} con precio`,
          meta: `${insp.marca} · ${lang === 'en' ? 'from' : 'desde'} ${formatEur(
            withVat(bestTotal)
          )} ${t.withVat}`,
          target: 'inspecciones',
        });
      }

      const missing = insp.piezas.filter((p) => p.estado === 'pendiente' && p.precios.length === 0);
      if (missing.length > 0) {
        out.push({
          id: `quote_${insp.id}`,
          priority: 3,
          tone: 'warn',
          plate: insp.matricula,
          title:
            lang === 'en'
              ? `Request quotes for ${missing.length} ${missing.length === 1 ? 'part' : 'parts'}`
              : `Pedir precio de ${missing.length} ${missing.length === 1 ? 'pieza' : 'piezas'}`,
          meta: `${insp.marca} · ${missing.map((m) => m.nombre).slice(0, 2).join(', ')}`,
          target: 'inspecciones',
        });
      }
    });

    const filtered = q
      ? out.filter(
          (item) =>
            item.plate.toLowerCase().includes(q) ||
            item.title.toLowerCase().includes(q) ||
            item.meta.toLowerCase().includes(q)
        )
      : out;

    return filtered.sort((a, b) => a.priority - b.priority);
  }, [inspecciones, pedidos, q, lang, t]);

  // KPI computations
  const toSendOrders = pedidos.filter((p) => p.estado === 'pendiente_enviar');
  const pendingOrders = pedidos.filter((p) => p.estado === 'pedido');
  const pendingTotalVat = pendingOrders.reduce(
    (sum, p) => sum + withVat(netPrice(p.precio, p.descuento)),
    0
  );
  const openHojas = hojas.filter((h) => h.estado === 'abierta');
  const totalOpenPanels = openHojas.reduce((sum, h) => sum + sumPanels(h.piezas), 0);
  const overdueCount = pendingOrders.filter((p) => daysSince(p.fechaPedido) >= 5).length;

  // Upcoming appointments (today & upcoming days in Europe/Madrid)
  const todayIso = todayMadridIso();
  const upcomingCitas = useMemo(
    () =>
      [...citas]
        .filter((c) => c.fecha >= todayIso)
        .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora))
        .slice(0, 6),
    [citas, todayIso]
  );

  // Recent activity feed derived from actual records
  const activityFeed = useMemo(() => {
    const events: {
      id: string;
      text: string;
      plate: string;
      who: string;
      date: string;
      target: NavSection;
    }[] = [];

    pedidos.slice(0, 4).forEach((p) => {
      events.push({
        id: `ev_p_${p.id}`,
        text:
          p.estado === 'recibido'
            ? lang === 'en'
              ? `Received ${p.pieza}`
              : `Recibido: ${p.pieza}`
            : p.estado === 'pendiente_enviar'
            ? lang === 'en'
              ? `Pending to send to ${p.proveedor}: ${p.pieza}`
              : `Pendiente de enviar a ${p.proveedor}: ${p.pieza}`
            : lang === 'en'
            ? `Ordered ${p.pieza} (${p.proveedor})`
            : `Pedido a ${p.proveedor}: ${p.pieza}`,
        plate: p.matricula,
        who: p.anotadoPor || 'Taller',
        date: p.fechaRecibido || p.fechaPedido,
        target: 'pedidos',
      });
    });

    inspecciones.slice(0, 3).forEach((i) => {
      events.push({
        id: `ev_i_${i.id}`,
        text:
          lang === 'en'
            ? `Inspection logged (${i.piezas.length} parts)`
            : `Inspección abierta (${i.piezas.length} piezas)`,
        plate: i.matricula,
        who: i.anotadoPor || 'Taller',
        date: i.creada,
        target: 'inspecciones',
      });
    });

    openHojas.slice(0, 2).forEach((h) => {
      events.push({
        id: `ev_h_${h.id}`,
        text:
          lang === 'en'
            ? `Work order assigned to ${h.trabajador}`
            : `Hoja asignada a ${h.trabajador}`,
        plate: h.matricula,
        who: h.anotadoPor || 'Taller',
        date: h.fechaRecepcion,
        target: 'trabajos',
      });
    });

    return events.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  }, [pedidos, inspecciones, openHojas, lang]);

  const rowPad = density === 'compact' ? 'py-2.5 px-4' : 'py-3.5 px-5';

  const toneDot: Record<'late' | 'warn' | 'act' | 'ok', string> = {
    late: 'bg-[var(--sig-late)]',
    warn: 'bg-[var(--sig-warn)]',
    act: 'bg-[var(--sig-act)]',
    ok: 'bg-[var(--sig-ok)]',
  };

  const toneIconColor: Record<'late' | 'warn' | 'act' | 'ok', string> = {
    late: 'text-[var(--sig-late)]',
    warn: 'text-[var(--sig-warn)]',
    act: 'text-[var(--sig-act)]',
    ok: 'text-[var(--sig-ok)]',
  };

  const renderToneIcon = (tone: 'late' | 'warn' | 'act' | 'ok') => {
    if (tone === 'late') return <AlertTriangle className="w-4 h-4 shrink-0" />;
    if (tone === 'warn') return <Tag className="w-4 h-4 shrink-0" />;
    if (tone === 'act') return <ShoppingCart className="w-4 h-4 shrink-0" />;
    return <CheckCircle2 className="w-4 h-4 shrink-0" />;
  };

  const isEmptyWorkshop =
    inspecciones.length === 0 &&
    pedidos.length === 0 &&
    hojas.length === 0 &&
    citas.length === 0;

  const isOnlyExampleCar =
    !cloudSynced &&
    inspecciones.length === 1 &&
    inspecciones[0]?.id === 'insp_example_1';

  const setupSteps = [
    {
      num: '01',
      done: inspecciones.length > 0,
      title: lang === 'en' ? 'Log your first car' : 'Registra tu primer coche',
      desc:
        lang === 'en'
          ? 'Enter a license plate & needed parts, or drop an Audatex / GT Motive PDF.'
          : 'Anota matrícula y piezas necesarias, o sube el PDF de Audatex / GT Motive.',
      cta: lang === 'en' ? 'New inspection' : 'Nueva inspección',
      onClick: onNewInspection,
    },
    {
      num: '02',
      done: pedidos.length > 0,
      title: lang === 'en' ? 'Compare & order a part' : 'Compara y pide un recambio',
      desc:
        lang === 'en'
          ? 'Compare net supplier prices with 21% VAT and turn the winner into an order in 1 click.'
          : 'Compara precios de recambistas con IVA 21 % y pasa el mejor a Pedidos en 1 clic.',
      cta: lang === 'en' ? 'Open Inspections' : 'Ir a Inspecciones',
      onClick: () => onNavigate('inspecciones'),
    },
    {
      num: '03',
      done: hojas.length > 0,
      title: lang === 'en' ? 'Create an A4 bodywork sheet' : 'Crea una hoja de chapa A4',
      desc:
        lang === 'en'
          ? 'Tap panels on the 18-zone car diagram (with 0.5 blend) and print a clean sheet for the bay.'
          : 'Marca zonas en el dibujo del coche (con difuminado 0,5) e imprime la hoja para cabina.',
      cta: lang === 'en' ? 'New work order' : 'Nueva hoja de chapa',
      onClick: () => (onNewWorkOrder ? onNewWorkOrder() : onNavigate('trabajos')),
    },
  ];

  const completedSteps = setupSteps.filter((s) => s.done).length;

  const sectionGuides: {
    id: NavSection;
    title: string;
    desc: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'inspecciones',
      title: t.nav.inspecciones,
      desc:
        lang === 'en'
          ? 'Every car entering the shop: log parts, import appraisal PDFs, and compare supplier quotes.'
          : 'Cada coche que entra: anota piezas, sube peritaciones PDF y compara precios de recambistas.',
      icon: <ClipboardCheck className="w-4 h-4 text-[var(--accent)]" />,
    },
    {
      id: 'pedidos',
      title: t.nav.pedidos,
      desc:
        lang === 'en'
          ? 'Parts already ordered, grouped by car. Flags delays over 5 days with 1-click WhatsApp follow-ups.'
          : 'Recambios ya pedidos agrupados por coche. Avisa si tardan más de 5 días con WhatsApp en 1 clic.',
      icon: <Package className="w-4 h-4 text-[var(--accent)]" />,
    },
    {
      id: 'trabajos',
      title: t.nav.trabajos,
      desc:
        lang === 'en'
          ? 'Body & paint work orders on the 18-zone schematic, technician workload, and printable A4 sheets.'
          : 'Hojas de chapa y pintura sobre el esquema de 18 zonas, reparto por técnico e impresión A4.',
      icon: <Wrench className="w-4 h-4 text-[var(--accent)]" />,
    },
    {
      id: 'calendario',
      title: lang === 'en' ? 'Calendar & Analytics' : 'Calendario y Análisis',
      desc:
        lang === 'en'
          ? 'Schedule appointments and deliveries, track real supplier discounts, and export CSVs for your ERP.'
          : 'Organiza citas y entregas, mide descuentos reales de proveedores y exporta CSV para facturar.',
      icon: <Calendar className="w-4 h-4 text-[var(--accent)]" />,
    },
  ];

  if (isEmptyWorkshop && !q) {
    return (
      <div className="space-y-6 animate-fade-in">
        <CabeceraPagina
          titulo={todayFormatted}
          descripcion={t.greeting}
          accion={{
            etiqueta: t.cta.inicio,
            onClick: onNewInspection,
            dataTour: 'cta-new-inspection',
          }}
        />

        {/* Hero Welcome & 3-Step Interactive Onboarding Card */}
        <section className="tarjeta p-6 sm:p-8 space-y-6">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
              <Sparkles className="w-3.5 h-3.5 text-[var(--ink)]" />
              <span>
                {lang === 'en' ? 'Clean workspace · Ready to try' : 'Taller limpio · Listo para empezar'}
              </span>
            </span>
            <h2 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.02em] text-[var(--ink)] leading-tight">
              {lang === 'en'
                ? 'Welcome to your Home board'
                : 'Bienvenido a tu pantalla de Inicio'}
            </h2>
            <p className="text-[14.5px] text-[var(--muted)] leading-relaxed">
              {lang === 'en'
                ? 'Every morning, this screen shows only what needs action today: parts waiting for quotes, overdue deliveries, and cars in your bays. Start with 3 simple steps below.'
                : 'Cada mañana verás aquí solo lo que requiere acción hoy: piezas sin precio, recambios con retraso y coches en nave. Empieza con estos 3 pasos:'}
            </p>
          </div>

          {/* 3-Step Interactive Checklist Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {setupSteps.map((step) => (
              <button
                key={step.num}
                type="button"
                onClick={step.onClick}
                className="group text-left rounded-[8px] bg-[var(--surface-subtle)]/75 hover:bg-[var(--surface-subtle)] p-5 flex flex-col justify-between gap-4 transition-all cursor-pointer ring-1 ring-black/[0.04] hover:ring-black/[0.10]"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[var(--surface)] ring-1 ring-black/[0.08] font-data text-[12px] font-semibold text-[var(--ink)]">
                      {step.num}
                    </span>
                    <ArrowRight className="w-4 h-4 text-[var(--faint)] group-hover:text-[var(--ink)] group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <h3 className="text-[15.5px] font-semibold text-[var(--ink)] tracking-[-0.015em]">
                    {step.title}
                  </h3>
                  <p className="text-[13px] text-[var(--muted)] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
                <span className="text-[12.5px] font-semibold text-[var(--accent)]">
                  {step.cta} →
                </span>
              </button>
            ))}
          </div>

          {/* Action Row */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onNewInspection}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[13.5px] font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'en' ? 'Add my first car' : 'Añadir mi primer coche'}</span>
            </button>

            {onLoadExampleCar && (
              <button
                type="button"
                onClick={onLoadExampleCar}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[var(--ink)] text-[13.5px] font-semibold transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-[var(--accent)]" />
                <span>
                  {lang === 'en' ? 'Load 1 example car' : 'Cargar 1 coche de ejemplo'}
                </span>
              </button>
            )}

            {onOpenTour && (
              <button
                type="button"
                onClick={onOpenTour}
                className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full text-[13px] font-medium text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                <HelpCircle className="w-4 h-4" />
                <span>
                  {lang === 'en' ? 'Interactive guide (5 steps)' : 'Guía interactiva (5 pasos)'}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Plain-Language Map of Each Sidebar Sheet */}
        <section className="space-y-3">
          <div className="px-1">
            <h2 className="text-[15px] font-semibold text-[var(--ink)]">
              {lang === 'en' ? 'What each screen is for' : 'Para qué sirve cada pantalla'}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {sectionGuides.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => onNavigate(g.id)}
                className="tarjeta tarjeta-pulsable p-5 text-left flex flex-col justify-between gap-3 cursor-pointer group"
              >
                <div className="space-y-2.5">
                  <div className="text-[var(--ink)]">
                    {g.icon}
                  </div>
                  <div className="text-[15px] font-semibold text-[var(--ink)] flex items-center justify-between gap-2">
                    <span>{g.title}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[var(--faint)] group-hover:text-[var(--ink)] group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <p className="text-[13px] text-[var(--muted)] leading-relaxed">
                    {g.desc}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabecera común: título y fecha; debajo «Nueva inspección» a la derecha */}
      <CabeceraPagina
        titulo={todayFormatted}
        descripcion={t.greeting}
        accion={{
          etiqueta: t.cta.inicio,
          onClick: onNewInspection,
          dataTour: 'cta-new-inspection',
        }}
      />

      {/* Compact Dismissible Demo / Onboarding Hint Banner */}
      {!cloudSynced && !hintDismissed && (isOnlyExampleCar || completedSteps < 3) && (
        <div className="tarjeta px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[var(--ink)] shrink-0">
              {isOnlyExampleCar ? <Sparkles className="w-4 h-4" /> : <Check className="w-4 h-4 text-[var(--sig-ok)]" />}
            </span>
            <div className="min-w-0 text-[13px] leading-snug">
              {isOnlyExampleCar ? (
                <>
                  <span className="font-semibold text-[var(--ink)]">
                    {lang === 'en' ? 'Exploring 1 example car (6612 HVB).' : 'Estás probando con 1 coche de ejemplo (6612 HVB).'}
                  </span>{' '}
                  <span className="text-[var(--muted)]">
                    {lang === 'en'
                      ? 'Click the plate to open its dossier, compare quotes in Inspections, or clear it to enter your own cars.'
                      : 'Pulsa la matrícula para abrir su ficha, compara precios en Inspecciones o vacíalo para meter tus propios coches.'}
                  </span>
                </>
              ) : (
                <>
                  <span className="font-semibold text-[var(--ink)]">
                    {lang === 'en'
                      ? `Getting started: ${completedSteps} of 3 steps done.`
                      : `Primeros pasos: ${completedSteps} de 3 completados.`}
                  </span>{' '}
                  <span className="text-[var(--muted)]">
                    {completedSteps === 1
                      ? lang === 'en'
                        ? 'Next: compare a supplier quote in Inspections and pass it to Orders.'
                        : 'Siguiente: compara un precio en Inspecciones y pásalo a Pedidos.'
                      : lang === 'en'
                      ? 'Next: create a printable A4 bodywork sheet in Work area.'
                      : 'Siguiente: crea una hoja A4 de chapa en Área de trabajo.'}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isOnlyExampleCar && onClearDemo && (
              <button
                type="button"
                onClick={onClearDemo}
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12px] font-medium text-[var(--ink-secondary)] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Clear example' : 'Vaciar ejemplo'}</span>
              </button>
            )}
            {onOpenTour && (
              <button
                type="button"
                onClick={onOpenTour}
                className="inline-flex items-center gap-1 h-8 px-3.5 rounded-full bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[12px] font-medium text-[var(--ink)] cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>{lang === 'en' ? 'Guide' : 'Guía'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setHintDismissed(true)}
              className="p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              aria-label={lang === 'en' ? 'Dismiss hint' : 'Ocultar aviso'}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Resumen en tarjetas de cifra */}
      <RejillaDatos etiqueta={lang === 'en' ? 'Workshop summary' : 'Resumen numérico'}>
        <TarjetaDato
          etiqueta={t.carsInShop}
          valor={vehicles.length}
          nota={`${inspecciones.length} ${lang === 'en' ? 'active inspections' : 'inspecciones registradas'}`}
          pista={
            lang === 'en'
              ? 'Cars with open inspections or ordered parts. Click to open.'
              : 'Coches con inspección abierta o piezas pedidas. Pulsa para abrir.'
          }
          onClick={() => onNavigate('inspecciones')}
        />
        <TarjetaDato
          etiqueta={t.attention}
          valor={attentionItems.length}
          tono={overdueCount > 0 ? 'retraso' : 'normal'}
          nota={
            overdueCount > 0
              ? lang === 'en'
                ? `${overdueCount} overdue > 5 days`
                : `${overdueCount} con retraso (+5 días)`
              : toSendOrders.length > 0
              ? lang === 'en'
                ? `${toSendOrders.length} pending to send`
                : `${toSendOrders.length} ${
                    toSendOrders.length === 1 ? 'pendiente de enviar' : 'pendientes de enviar'
                  }`
              : lang === 'en'
              ? 'No overdue parts'
              : 'Sin piezas con retraso'
          }
          pista={
            lang === 'en'
              ? 'Overdue deliveries (+5d), orders pending to send, unquoted parts, or quotes ready to order.'
              : 'Retrasos (+5 días), pedidos pendientes de enviar, piezas sin precio o presupuestos listos.'
          }
          onClick={() =>
            onNavigate('pedidos', undefined, toSendOrders.length > 0 ? 'por-enviar' : undefined)
          }
        />
        <TarjetaDato
          etiqueta={lang === 'en' ? 'Parts in transit' : 'Pedidos en camino'}
          importe={pendingTotalVat}
          nota={
            lang === 'en'
              ? `${pendingOrders.length} ${pendingOrders.length === 1 ? 'part' : 'parts'} · incl. VAT`
              : `${pendingOrders.length} ${pendingOrders.length === 1 ? 'pieza' : 'piezas'} · con IVA`
          }
          pista={
            lang === 'en'
              ? 'Real supplier cost (incl. 21% VAT) of parts currently in transit.'
              : 'Importe real (con IVA 21 %) de piezas pedidas aún en camino.'
          }
          onClick={() => onNavigate('pedidos')}
        />
        <TarjetaDato
          etiqueta={lang === 'en' ? 'Open work orders' : 'Hojas abiertas'}
          valor={openHojas.length}
          nota={`${formatPanelCount(totalOpenPanels, lang)} ${
            lang === 'en' ? 'body panels assigned' : 'piezas de carrocería asignadas'
          }`}
          pista={
            lang === 'en'
              ? 'Active body & paint sheets (blend-only counts as 0.5 panel).'
              : 'Hojas activas de chapa y pintura (difuminar cuenta 0,5 pieza).'
          }
          onClick={() => onNavigate('trabajos')}
        />
      </RejillaDatos>

      {/* Main 2-Column Asymmetric Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Primary Column (8 cols) */}
        <div className="lg:col-span-8 space-y-6 min-w-0">
          {duplicateCars.length > 0 && (
            <section
              className="tarjeta overflow-hidden"
              aria-label={
                lang === 'en' ? 'Duplicate cars found' : 'Coches duplicados detectados'
              }
            >
              <div className="px-5 py-3.5 min-h-[52px] border-b border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full bg-[var(--sig-warn)] shrink-0"
                    aria-hidden="true"
                  />
                  <h2 className="text-[15px] font-semibold text-[var(--ink)] truncate">
                    {lang === 'en'
                      ? 'Duplicate cars found'
                      : 'Coches duplicados detectados'}
                  </h2>
                  <span className="font-data text-[12px] text-[var(--muted)] tabular shrink-0">
                    {duplicateCars.length}
                  </span>
                </div>
                <span className="text-[12px] text-[var(--muted)]">
                  {lang === 'en'
                    ? 'Not merged automatically'
                    : 'No se fusionan automáticamente'}
                </span>
              </div>
              <div className="divide-y divide-[var(--line-soft)]">
                {duplicateCars.map((dup) => (
                  <div
                    key={dup.key}
                    className={`${rowPad} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                  >
                    <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3 min-w-0">
                      <span className="sm:w-[96px] shrink-0">
                        <Matricula valor={dup.canonicalPlate} tamano="sm" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-semibold text-[var(--ink)]">
                          {dup.rawPlates.length > 1
                            ? lang === 'en'
                              ? `Plate variants: ${dup.rawPlates.join(' / ')}`
                              : `Variantes de matrícula: ${dup.rawPlates.join(' / ')}`
                            : lang === 'en'
                            ? `${dup.inspectionCount} inspections for the same car`
                            : `${dup.inspectionCount} inspecciones para el mismo coche`}
                        </div>
                        <div className="text-[12px] text-[var(--muted)] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          {dup.models.length > 0 && <span>{dup.models.join(' · ')}</span>}
                          <span>
                            {[
                              dup.inspectionCount > 0
                                ? `${dup.inspectionCount} ${
                                    lang === 'en' ? 'insp.' : 'insp.'
                                  }`
                                : '',
                              dup.orderCount > 0
                                ? `${dup.orderCount} ${
                                    lang === 'en' ? 'orders' : 'pedidos'
                                  }`
                                : '',
                              dup.hojaCount > 0
                                ? `${dup.hojaCount} ${
                                    lang === 'en' ? 'sheets' : 'hojas'
                                  }`
                                : '',
                              dup.citaCount > 0
                                ? `${dup.citaCount} ${
                                    lang === 'en' ? 'appts' : 'citas'
                                  }`
                                : '',
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onNavigate('inspecciones', dup.canonicalPlate)}
                        className="px-3 py-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {lang === 'en' ? 'Review' : 'Revisar'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <InlineTipView tipId="inicio.attention" />

          {/* Action Queue: Needs Attention (collapsible + compact preview with Show more) */}
          {(() => {
            const isExpandedList = attentionShowAll || Boolean(q);
            const visibleAttention = isExpandedList
              ? attentionItems
              : attentionItems.slice(0, ATTENTION_PREVIEW_LIMIT);
            const hiddenAttentionCount = Math.max(
              0,
              attentionItems.length - visibleAttention.length
            );
            return (
              <section className="tarjeta group">
                <div
                  className={`px-5 py-3.5 min-h-[52px] flex items-center justify-between gap-3 rounded-t-[15px] ${
                    attentionCollapsed ? 'rounded-b-[15px]' : 'border-b border-[var(--line)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setAttentionCollapsed((v) => !v)}
                    aria-expanded={!attentionCollapsed}
                    className="flex items-center gap-2.5 text-left min-w-0 flex-1 py-0.5 cursor-pointer group/hdr focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:rounded-md"
                  >
                    <span className="text-[var(--muted)] group-hover/hdr:text-[var(--ink)] transition-colors shrink-0">
                      {attentionCollapsed ? (
                        <ChevronRight className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                    <h2 className="text-[15px] font-semibold text-[var(--ink)] truncate">
                      {t.attention}
                    </h2>
                    <span className="font-data text-[12px] text-[var(--muted)] tabular shrink-0">
                      {attentionItems.length}
                    </span>
                  </button>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <ContainerHoverInfo
                      title={lang === 'en' ? 'Action queue' : 'Cola de atención'}
                      text={
                        lang === 'en'
                          ? 'Click any row to jump directly to quoting, ordering, or claiming an overdue part.'
                          : 'Pulsa cualquier fila para ir directo a pedir precio, confirmar pedido o reclamar un retraso.'
                      }
                    />
                    <button
                      type="button"
                      onClick={() => setAttentionCollapsed((v) => !v)}
                      className="text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {attentionCollapsed
                        ? lang === 'en'
                          ? 'Expand'
                          : 'Extender'
                        : lang === 'en'
                        ? 'Collapse'
                        : 'Contraer'}
                    </button>
                  </div>
                </div>

                {!attentionCollapsed && (
                  <>
                    {attentionItems.length === 0 ? (
                      <div className="px-5 py-10 text-center text-[14px] text-[var(--muted)]">
                        {q
                          ? t.emptySearch
                          : lang === 'en'
                          ? 'All clear — nothing urgent pending right now.'
                          : 'Todo al día. No hay acciones urgentes pendientes.'}
                      </div>
                    ) : (
                      <>
                        <div className="divide-y divide-[var(--line-soft)]">
                          {visibleAttention.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                tipkit?.invalidateTip('inicio.attention', 'actionPerformed');
                                onNavigate(item.target, item.plate, item.pedidosTab);
                              }}
                              className={`w-full ${rowPad} flex items-center justify-between gap-4 text-left hover:bg-[var(--surface-hover)] transition-colors cursor-pointer group/row`}
                            >
                              {/* Matrícula primero (columna fija para que los textos queden alineados) y luego el texto */}
                              <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3 min-w-0 w-full flex-1">
                                <span className="sm:w-[96px] shrink-0">
                                  <Matricula valor={item.plate} tamano="sm" />
                                </span>
                                {/* Icono en su propia columna: título y detalle empiezan en la misma línea */}
                                <div className="flex items-center gap-3 min-w-0 w-full sm:w-auto sm:flex-1">
                                  <span
                                    className={`shrink-0 self-center ${toneIconColor[item.tone]}`}
                                  >
                                    {renderToneIcon(item.tone)}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <div className="text-[14px] font-semibold text-[var(--ink)] sm:truncate">
                                      {item.title}
                                    </div>
                                    <div className="text-[14px] sm:text-[13px] text-[var(--muted)] sm:truncate mt-0.5">
                                      {item.meta}
                                    </div>
                                  </div>
                                </div>
                              </div>
                              <ArrowRight className="w-4 h-4 text-[var(--faint)] group-hover/row:text-[var(--ink)] group-hover/row:translate-x-0.5 transition-all shrink-0" />
                            </button>
                          ))}
                        </div>

                        {!q && attentionItems.length > ATTENTION_PREVIEW_LIMIT && (
                          <button
                            type="button"
                            onClick={() => setAttentionShowAll((v) => !v)}
                            className="w-full px-5 py-3 border-t border-[var(--line-soft)] rounded-b-[15px] flex items-center justify-center gap-1.5 text-[13px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                          >
                            <span>
                              {attentionShowAll
                                ? lang === 'en'
                                  ? 'Show less'
                                  : 'Mostrar menos'
                                : lang === 'en'
                                ? `Show all ${attentionItems.length} (${hiddenAttentionCount} more)`
                                : `Mostrar los ${attentionItems.length} (${hiddenAttentionCount} más)`}
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 transition-transform ${
                                attentionShowAll ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        )}
                      </>
                    )}
                  </>
                )}
              </section>
            );
          })()}

          {/* Ready for Delivery ("Listos para entregar") */}
          <section className="tarjeta group" aria-label={lang === 'en' ? 'Ready for delivery' : 'Listos para entregar'}>
            <div
              className={`px-5 py-3.5 min-h-[52px] flex items-center justify-between gap-3 rounded-t-[15px] ${
                readyCollapsed ? 'rounded-b-[15px]' : 'border-b border-[var(--line)]'
              }`}
            >
              <button
                type="button"
                onClick={() => setReadyCollapsed((v) => !v)}
                aria-expanded={!readyCollapsed}
                className="flex items-center gap-2.5 text-left min-w-0 flex-1 py-0.5 cursor-pointer group/hdr focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:rounded-md"
              >
                <span className="text-[var(--muted)] group-hover/hdr:text-[var(--ink)] transition-colors shrink-0">
                  {readyCollapsed ? (
                    <ChevronRight className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </span>
                <span
                  className="w-2 h-2 rounded-full bg-[var(--sig-ok)] shrink-0"
                  aria-hidden="true"
                />
                <h2 className="text-[15px] font-semibold text-[var(--ink)] truncate">
                  {lang === 'en' ? 'Ready for delivery' : 'Listos para entregar'}
                </h2>
                <span className="font-data text-[12px] text-[var(--muted)] tabular shrink-0">
                  {readyForDelivery.length}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setReadyCollapsed((v) => !v)}
                className="text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {readyCollapsed
                  ? lang === 'en'
                    ? 'Expand'
                    : 'Extender'
                  : lang === 'en'
                  ? 'Collapse'
                  : 'Contraer'}
              </button>
            </div>

            {!readyCollapsed && (
              <>
                {readyForDelivery.length === 0 ? (
                  <div className="px-5 py-6 text-center text-[13.5px] text-[var(--muted)]">
                    {q
                      ? t.emptySearch
                      : lang === 'en'
                      ? 'No vehicles waiting for delivery right now.'
                      : 'No hay coches pendientes de entregar ahora mismo.'}
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--line-soft)]">
                    {readyForDelivery.map((car) => (
                      <div
                        key={car.matricula}
                        className={`${rowPad} flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--surface-hover)] transition-colors`}
                      >
                        <button
                          type="button"
                          onClick={() => onOpenVehicle(car.matricula)}
                          className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3 min-w-0 w-full flex-1 text-left cursor-pointer"
                        >
                          <span className="sm:w-[96px] shrink-0">
                            <Matricula valor={car.matricula} tamano="sm" />
                          </span>
                          <div className="min-w-0 w-full sm:w-auto sm:flex-1">
                            <div className="text-[14px] font-semibold text-[var(--ink)] truncate">
                              {car.marca || (lang === 'en' ? 'Unspecified model' : 'Sin modelo')}
                            </div>
                            <div className="text-[14px] sm:text-[12.5px] text-[var(--muted)] mt-0.5 truncate">
                              {car.cliente || '—'}
                              {car.fechaListo ? (
                                <>
                                  {' · '}
                                  {lang === 'en' ? 'Finished' : 'Terminado'}{' '}
                                  {formatShortDate(car.fechaListo, lang)}
                                </>
                              ) : null}
                            </div>
                          </div>
                        </button>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {onNotifyCustomerReady && (
                            <button
                              type="button"
                              onClick={() => onNotifyCustomerReady(car.matricula, car.marca)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12.5px] font-medium text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <MessageCircle className="w-3.5 h-3.5 text-[var(--sig-ok)]" />
                              <span>
                                {lang === 'en' ? 'Notify customer' : 'Avisar al cliente'}
                              </span>
                            </button>
                          )}
                          {onMarkDelivered && (
                            <button
                              type="button"
                              onClick={() => onMarkDelivered(car.matricula)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[12.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{lang === 'en' ? 'Delivered' : 'Entregado'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>

          <InlineTipView tipId="inicio.dossier" />

          {/* Vehicles in Workshop (collapsible, grouped by date, uniform edge-to-edge hover fill) */}
          {(() => {
            const isExpandedVehicles = vehiclesShowAll || Boolean(q);
            const visibleVehicles = isExpandedVehicles
              ? vehicles
              : vehicles.slice(0, VEHICLES_PREVIEW_LIMIT);
            const hiddenVehiclesCount = Math.max(0, vehicles.length - visibleVehicles.length);
            const groupedVehicles = agruparPorDia(
              visibleVehicles,
              (v) => v.fecha,
              vehiclesSortOrder
            );

            return (
              <section className="tarjeta group">
                <div
                  className={`px-5 py-3.5 min-h-[52px] flex flex-col gap-2.5 rounded-t-[15px] ${
                    vehiclesCollapsed ? 'rounded-b-[15px]' : 'border-b border-[var(--line)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => setVehiclesCollapsed((v) => !v)}
                      aria-expanded={!vehiclesCollapsed}
                      className="flex items-center gap-2 text-left min-w-0 flex-1 py-0.5 cursor-pointer group/hdr focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:rounded-md"
                    >
                      <span className="text-[var(--muted)] group-hover/hdr:text-[var(--ink)] transition-colors shrink-0">
                        {vehiclesCollapsed ? (
                          <ChevronRight className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                      <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                        <h2 className="text-[15px] font-semibold text-[var(--ink)] whitespace-nowrap">
                          {t.carsInShop}
                        </h2>
                        <span className="font-data text-[12px] text-[var(--muted)] tabular shrink-0">
                          {vehicles.length} {lang === 'en' ? 'vehicles' : 'vehículos'}
                        </span>
                      </span>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <ContainerHoverInfo
                        title={lang === 'en' ? 'Unified vehicle dossier' : 'Ficha completa del coche'}
                        text={
                          lang === 'en'
                            ? 'Click any row to open client contact, WhatsApp templates, and CSV export.'
                            : 'Pulsa cualquier coche para abrir contacto del cliente, WhatsApp y exportación CSV.'
                        }
                      />
                      <button
                        type="button"
                        onClick={() => setVehiclesCollapsed((v) => !v)}
                        className="text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap px-1"
                      >
                        {vehiclesCollapsed
                          ? lang === 'en'
                            ? 'Expand'
                            : 'Extender'
                          : lang === 'en'
                          ? 'Collapse'
                          : 'Contraer'}
                      </button>
                    </div>
                  </div>

                  {!vehiclesCollapsed && vehicles.length > 1 && (
                    <div className="flex items-center">
                      <DateSortToggle
                        order={vehiclesSortOrder}
                        onChange={setVehiclesSortOrder}
                        lang={lang}
                      />
                    </div>
                  )}
                </div>

                {!vehiclesCollapsed && (
                  <>
                    {vehicles.length === 0 ? (
                      <div className="px-5 py-10 text-center text-[14px] text-[var(--muted)]">
                        {q
                          ? t.emptySearch
                          : lang === 'en'
                          ? 'No active vehicles with open inspections or orders yet.'
                          : 'Todavía no hay coches activos con inspecciones o pedidos en marcha.'}
                      </div>
                    ) : (
                      <>
                        <div className="divide-y divide-[var(--line-soft)]">
                          {groupedVehicles.flatMap(({ dia, items: dayVehicles }) => [
                            <div
                              key={`dia_veh_${dia}`}
                              className="px-5 py-2.5 bg-[var(--surface)] flex items-baseline gap-2 flex-wrap"
                            >
                              <span className="text-[13px] font-semibold text-[var(--ink)]">
                                {etiquetaDia(dia, lang)}
                              </span>
                              <span className="text-[12px] text-[var(--muted)] font-data tabular">
                                {dayVehicles.length}{' '}
                                {lang === 'en'
                                  ? dayVehicles.length === 1
                                    ? 'vehicle'
                                    : 'vehicles'
                                  : dayVehicles.length === 1
                                  ? 'vehículo'
                                  : 'vehículos'}
                              </span>
                            </div>,
                            ...dayVehicles.map((v) => {
                              return (
                                <button
                                  key={v.matricula}
                                  type="button"
                                  onClick={() => onOpenVehicle(v.matricula)}
                                  className={`w-full ${rowPad} grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1.4fr)_minmax(0,0.95fr)_144px_48px] items-center gap-3 text-left hover:bg-[var(--surface-hover)] transition-colors cursor-pointer group/row`}
                                >
                                  {/* Plate + Model/Client */}
                                  <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3 min-w-0 w-full">
                                    <span className="sm:w-[96px] shrink-0">
                                      <Matricula valor={v.matricula} tamano="sm" />
                                    </span>
                                    <div className="min-w-0 w-full sm:w-auto sm:flex-1">
                                      <div className="text-[14px] font-semibold text-[var(--ink)] truncate">
                                        {v.marca}
                                      </div>
                                      <div className="text-[14px] sm:text-[12.5px] text-[var(--muted)] mt-0.5 truncate">
                                        {v.cliente}
                                        <span className="sm:hidden"> · {v.detail}</span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* 4-Step Progress Bar (sm+) */}
                                  <div className="hidden sm:block min-w-0">
                                    <div
                                      className="flex items-center gap-1 w-24"
                                      aria-label={`${v.stage} / 4`}
                                    >
                                      {[1, 2, 3, 4].map((step) => (
                                        <span
                                          key={step}
                                          className={`h-1.5 flex-1 rounded-full ${
                                            step <= v.stage
                                              ? v.statusTone === 'late' && step === v.stage
                                                ? 'bg-[var(--sig-late)]'
                                                : v.statusTone === 'warn'
                                                ? 'bg-[var(--sig-warn)]'
                                                : v.statusTone === 'ok'
                                                ? 'bg-[var(--sig-ok)]'
                                                : 'bg-[var(--sig-act)]'
                                              : 'bg-[var(--line)]'
                                          }`}
                                        />
                                      ))}
                                    </div>
                                    <div className="text-[12px] text-[var(--muted)] mt-1 truncate">
                                      {v.detail}
                                    </div>
                                  </div>

                                  {/* Status (stroke-free dot + label) */}
                                  <div className="whitespace-nowrap">
                                    <span
                                      className={`status-led-pill ${
                                        v.statusTone === 'late' ? 'status-led-pill--late' : ''
                                      }`}
                                    >
                                      <span
                                        className={`status-led-dot ${toneDot[v.statusTone]}`}
                                        aria-hidden="true"
                                      />
                                      <span>{v.stageLabel}</span>
                                    </span>
                                  </div>

                                  {/* Wait + Arrow */}
                                  <div className="hidden sm:flex items-center justify-end gap-2.5 whitespace-nowrap">
                                    <span className="font-data text-[12.5px] text-[var(--muted)] tabular min-w-[26px] text-right">
                                      {v.daysWaiting > 0 ? `${v.daysWaiting}d` : '—'}
                                    </span>
                                    <ArrowRight className="w-4 h-4 text-[var(--faint)] group-hover/row:text-[var(--ink)] group-hover/row:translate-x-0.5 transition-all shrink-0" />
                                  </div>
                                </button>
                              );
                            }),
                          ])}
                        </div>

                        {!q && vehicles.length > VEHICLES_PREVIEW_LIMIT && (
                          <button
                            type="button"
                            onClick={() => setVehiclesShowAll((v) => !v)}
                            className="w-full px-5 py-3 border-t border-[var(--line-soft)] rounded-b-[15px] flex items-center justify-center gap-1.5 text-[13px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                          >
                            <span>
                              {vehiclesShowAll
                                ? lang === 'en'
                                  ? 'Show less'
                                  : 'Mostrar menos'
                                : lang === 'en'
                                ? `Show all ${vehicles.length} (${hiddenVehiclesCount} more)`
                                : `Mostrar los ${vehicles.length} (${hiddenVehiclesCount} más)`}
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 transition-transform ${
                                vehiclesShowAll ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                        )}
                      </>
                    )}
                  </>
                )}
              </section>
            );
          })()}
        </div>

        {/* Right Secondary Column (4 cols) */}
        <aside className="lg:col-span-4 space-y-6 min-w-0">
          {/* Upcoming Schedule */}
          <section className="tarjeta group">
            <div className="px-5 py-3.5 min-h-[52px] border-b border-[var(--line)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <h2 className="text-[15px] font-semibold text-[var(--ink)] truncate">
                  {lang === 'en' ? 'Upcoming schedule' : 'Próximas citas'}
                </h2>
                <ContainerHoverInfo
                  align="left"
                  text={
                    lang === 'en'
                      ? 'Click any appointment to reschedule or turn it into an inspection on arrival.'
                      : 'Pulsa una cita para editarla o convertirla en inspección cuando llegue el coche.'
                  }
                />
              </div>
              <button
                type="button"
                onClick={() => onNavigate('calendario')}
                className="text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer"
              >
                {lang === 'en' ? 'View calendar' : 'Ver agenda'}
              </button>
            </div>
            <div className="divide-y divide-[var(--line-soft)]">
              {upcomingCitas.length === 0 ? (
                <div className="px-5 py-6 text-[13px] text-[var(--muted)]">
                  {lang === 'en' ? 'No upcoming appointments.' : 'Sin citas próximas.'}
                </div>
              ) : (
                upcomingCitas.map((c) => {
                  const isNote = c.tipo === 'nota';
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => onEditCita(c)}
                      className="w-full px-5 py-3 text-left hover:bg-[var(--surface-hover)] transition-colors cursor-pointer flex items-center gap-3"
                    >
                      <span className="w-[96px] shrink-0 self-center">
                        {c.matricula ? (
                          <Matricula valor={c.matricula} tamano="sm" />
                        ) : (
                          <span className="status-led-pill !text-[12.5px] font-semibold text-[var(--ink)]">
                            <span
                              className="status-led-dot bg-[var(--sig-warn)]"
                              aria-hidden="true"
                            />
                            <span>{lang === 'en' ? 'Note' : 'Nota'}</span>
                          </span>
                        )}
                      </span>
                      <div className="shrink-0 w-12 self-center">
                        <div className="font-data text-[13px] font-semibold text-[var(--ink)] tabular leading-5">
                          {c.hora || '—'}
                        </div>
                        <div className="text-[12px] text-[var(--faint)]">
                          {formatShortDate(c.fecha, lang)}
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        {isNote && !c.marca ? (
                          <div className="text-[13px] font-medium text-[var(--ink)] line-clamp-2 leading-snug">
                            {c.motivo}
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-1.5 min-w-0">
                              {isNote && (
                                <span
                                  className="w-1.5 h-1.5 rounded-full bg-[var(--sig-warn)] shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <div className="text-[13px] font-semibold text-[var(--ink)] truncate leading-5">
                                {c.marca}
                              </div>
                            </div>
                            <div className="text-[12px] text-[var(--muted)] line-clamp-2 mt-0.5">
                              {c.motivo}
                            </div>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* Active Bodywork Summary */}
          <section className="tarjeta group">
            <div className="px-5 py-3.5 min-h-[52px] border-b border-[var(--line)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <h2 className="text-[15px] font-semibold text-[var(--ink)] truncate">
                  {lang === 'en' ? 'Active bodywork' : 'Chapa y pintura'}
                </h2>
                <ContainerHoverInfo
                  align="left"
                  text={
                    lang === 'en'
                      ? 'Blend-only panels count as 0.5. Click any car to open or print its 1-page A4 sheet.'
                      : 'Los difuminados cuentan como 0,5 pieza. Pulsa un coche para abrir o imprimir su hoja A4.'
                  }
                />
              </div>
              <button
                type="button"
                onClick={() => onNavigate('trabajos')}
                className="text-[12px] font-medium text-[var(--muted)] hover:text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer"
              >
                {lang === 'en' ? 'All sheets' : 'Ver hojas'}
              </button>
            </div>
            <div className="divide-y divide-[var(--line-soft)]">
              {openHojas.length === 0 ? (
                <div className="px-5 py-6 text-[13px] text-[var(--muted)]">
                  {lang === 'en' ? 'No open work orders.' : 'Sin hojas abiertas.'}
                </div>
              ) : (
                openHojas.map((h) => {
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => onNavigate('trabajos', h.matricula)}
                      className="w-full px-5 py-3 text-left hover:bg-[var(--surface-hover)] transition-colors cursor-pointer flex items-start justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-[96px] shrink-0 self-center">
                          <Matricula valor={h.matricula} tamano="sm" />
                        </span>
                        <Wrench className="w-3.5 h-3.5 self-center text-[var(--accent)] shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-[var(--ink)] truncate leading-5">
                            {h.marca}
                          </div>
                          <div className="text-[12px] text-[var(--muted)] mt-0.5">
                            {h.trabajador} · {formatPanelCount(sumPanels(h.piezas), lang)}{' '}
                            {panelUnitLabel(sumPanels(h.piezas), lang)} ·{' '}
                            {lang === 'en' ? 'Due' : 'Entrega'} {formatShortDate(h.fechaEntrega, lang)}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* Recent Activity Feed */}
          <section className="tarjeta group">
            <div className="px-5 py-3.5 min-h-[52px] border-b border-[var(--line)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <h2 className="text-[15px] font-semibold text-[var(--ink)] truncate">
                  {t.recentActivity}
                </h2>
                <ContainerHoverInfo
                  align="left"
                  text={
                    lang === 'en'
                      ? 'Latest inspections, orders, and bay updates. Click any item to jump straight to that car.'
                      : 'Últimas inspecciones, pedidos y hojas. Pulsa cualquier movimiento para ir directo al coche.'
                  }
                />
              </div>
              <Clock className="w-4 h-4 text-[var(--faint)]" aria-hidden="true" />
            </div>
            <div className="divide-y divide-[var(--line-soft)]">
              {activityFeed.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onNavigate(ev.target, ev.plate)}
                  className="w-full px-5 py-3 text-left hover:bg-[var(--surface-hover)] transition-colors cursor-pointer flex items-center gap-3"
                >
                  <span className="w-[96px] shrink-0 self-center">
                    <Matricula valor={ev.plate} tamano="sm" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-medium text-[var(--ink)] leading-5">{ev.text}</div>
                    <div className="mt-0.5 text-[12px] text-[var(--muted)] truncate">
                      {ev.who} · {formatShortDate(ev.date, lang)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
