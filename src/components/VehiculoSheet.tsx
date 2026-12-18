import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileText,
  KeyRound,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  Plus,
  ShoppingCart,
  Smartphone,
  Wrench,
  X,
} from 'lucide-react';
import {
  actionShort,
  daysSince,
  formatEur,
  formatPanelCount,
  formatShortDate,
  isBlendOnly,
  isoDaysAgo,
  netPrice,
  panelUnitLabel,
  sumPanels,
  withVat,
} from '../data/seedData';
import {
  CitaCalendario,
  FotoVehiculo,
  HojaTrabajo,
  Inspeccion,
  Lang,
  NavSection,
  Pedido,
  UbicacionVehiculo,
} from '../types/bielify';
import {
  buildAppointmentWaMessage,
  buildClientWhatsAppTemplates,
  buildSmsUrl,
  buildVehicleErpCsv,
  buildVehicleErpSummaryText,
  buildWhatsAppUrl,
  canonicalizeZone,
  ClientWaTemplateId,
  compressIntakePhoto,
  downloadTextFile,
  formatZoneLabel,
  normalizePlate,
  WORKSHOP_ZONES,
} from '../utils/companion';
import { HojaTrabajoModal } from './HojaTrabajoModal';
import { Matricula } from './Matricula';

interface VehiculoSheetProps {
  plate: string;
  inspecciones: Inspeccion[];
  pedidos: Pedido[];
  hojas: HojaTrabajo[];
  citas: CitaCalendario[];
  ubicaciones: Record<string, UbicacionVehiculo>;
  workshopName: string;
  lang: Lang;
  suspended?: boolean;
  onClose: () => void;
  onSaveUbicacion: (
    plate: string,
    data: { ubicacion: string; llave: string; cliente?: string; telefonoCliente?: string }
  ) => void;
  onNavigate: (section: NavSection, plate?: string) => void;
  onCreateInspection: (prefill: {
    matricula: string;
    marca?: string;
    cliente?: string;
  }) => void;
  onCreateWorkOrder: (prefill: {
    matricula: string;
    marca?: string;
    ubicacion?: string;
    llave?: string;
  }) => void;
  onCreateAppointment: (prefill: {
    matricula: string;
    marca?: string;
    cliente?: string;
    telefono?: string;
  }) => void;
  onEditHoja: (hoja: HojaTrabajo) => void;
  onEditCita: (cita: CitaCalendario) => void;
  onUpdateInspPhotos?: (inspId: string, fotos: FotoVehiculo[]) => void;
  onToast: (msg: string) => void;
}

type DossierTab = 'historial' | 'piezas' | 'carroceria' | 'citas';

interface TimelineEntry {
  id: string;
  sortKey: string;
  date: string;
  time?: string;
  kind: 'cita' | 'insp' | 'pedido' | 'recibido' | 'hoja-abierta' | 'hoja-terminada';
  title: string;
  detail: string;
  badge?: string;
  tone?: 'ok' | 'act' | 'warn' | 'late';
  onOpen: () => void;
}

export const VehiculoSheet: React.FC<VehiculoSheetProps> = ({
  plate,
  inspecciones,
  pedidos,
  hojas,
  citas,
  ubicaciones,
  workshopName,
  lang,
  suspended = false,
  onClose,
  onSaveUbicacion,
  onNavigate,
  onCreateInspection,
  onCreateWorkOrder,
  onCreateAppointment,
  onEditHoja,
  onEditCita,
  onUpdateInspPhotos,
  onToast,
}) => {
  const normPlate = useMemo(() => normalizePlate(plate), [plate]);
  const [tab, setTab] = useState<DossierTab>('historial');
  const [previewHoja, setPreviewHoja] = useState<HojaTrabajo | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<FotoVehiculo | null>(null);

  const vehInspecciones = useMemo(
    () => inspecciones.filter((i) => normalizePlate(i.matricula) === normPlate),
    [inspecciones, normPlate]
  );
  const vehPedidos = useMemo(
    () =>
      [...pedidos]
        .filter((p) => normalizePlate(p.matricula) === normPlate)
        .sort((a, b) => b.fechaPedido.localeCompare(a.fechaPedido)),
    [pedidos, normPlate]
  );
  const vehHojas = useMemo(
    () => hojas.filter((h) => normalizePlate(h.matricula) === normPlate),
    [hojas, normPlate]
  );
  const vehCitas = useMemo(
    () =>
      [...citas]
        .filter((c) => normalizePlate(c.matricula) === normPlate)
        .sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora)),
    [citas, normPlate]
  );

  const marca = useMemo(() => {
    return (
      vehInspecciones[0]?.marca ||
      vehHojas[0]?.marca ||
      vehCitas[0]?.marca ||
      vehPedidos[0]?.marca ||
      (lang === 'en' ? 'Vehicle' : 'Vehículo')
    );
  }, [vehInspecciones, vehHojas, vehCitas, vehPedidos, lang]);

  const savedUbicacion = useMemo(() => {
    const direct = ubicaciones[normPlate];
    if (direct) return direct;
    const hojaFallback = vehHojas.find((h) => h.ubicacion || h.llave);
    const citaPhone = vehCitas.find((c) => c.telefono)?.telefono;
    if (hojaFallback || citaPhone) {
      return {
        matricula: normPlate,
        ubicacion: hojaFallback?.ubicacion || '',
        llave: hojaFallback?.llave || '',
        telefonoCliente: citaPhone,
        updatedAt: isoDaysAgo(0),
      } satisfies UbicacionVehiculo;
    }
    return undefined;
  }, [ubicaciones, normPlate, vehHojas, vehCitas]);

  const cliente = useMemo(() => {
    const fromLoc = savedUbicacion?.cliente?.trim();
    if (fromLoc && fromLoc !== '—') return fromLoc;
    const fromInsp = vehInspecciones.find((i) => i.cliente && i.cliente !== '—')?.cliente;
    if (fromInsp) return fromInsp;
    const fromCita = vehCitas.find((c) => c.cliente && c.cliente !== '—')?.cliente;
    return fromCita || '—';
  }, [savedUbicacion, vehInspecciones, vehCitas]);

  const bastidor = useMemo(
    () => vehInspecciones.find((i) => Boolean(i.bastidor))?.bastidor || '',
    [vehInspecciones]
  );

  const seguro = useMemo(
    () => vehInspecciones.find((i) => Boolean(i.seguro?.compania))?.seguro,
    [vehInspecciones]
  );

  const [ubicacionInput, setUbicacionInput] = useState(
    formatZoneLabel(savedUbicacion?.ubicacion, lang)
  );
  const [llaveInput, setLlaveInput] = useState(savedUbicacion?.llave || '');
  const [clienteInput, setClienteInput] = useState(cliente !== '—' ? cliente : '');
  const [phoneInput, setPhoneInput] = useState(
    savedUbicacion?.telefonoCliente || vehCitas.find((c) => c.telefono)?.telefono || ''
  );

  useEffect(() => {
    setUbicacionInput(formatZoneLabel(savedUbicacion?.ubicacion, lang));
    setLlaveInput(savedUbicacion?.llave || '');
    setClienteInput(cliente !== '—' ? cliente : '');
    setPhoneInput(
      savedUbicacion?.telefonoCliente || vehCitas.find((c) => c.telefono)?.telefono || ''
    );
  }, [normPlate, savedUbicacion, cliente, vehCitas, lang]);

  // Keep current normalized comparison to enable Save button cleanly
  const isLocDirty = useMemo(() => {
    const nextBay = canonicalizeZone(ubicacionInput);
    const prevBay = canonicalizeZone(savedUbicacion?.ubicacion || '');
    const nextKey = llaveInput.trim();
    const prevKey = (savedUbicacion?.llave || '').trim();
    const nextClient = clienteInput.trim();
    const prevClient = (cliente !== '—' ? cliente : '').trim();
    const nextPhone = phoneInput.trim();
    const prevPhone = (
      savedUbicacion?.telefonoCliente ||
      vehCitas.find((c) => c.telefono)?.telefono ||
      ''
    ).trim();
    return (
      nextBay !== prevBay ||
      nextKey !== prevKey ||
      nextClient !== prevClient ||
      nextPhone !== prevPhone
    );
  }, [ubicacionInput, llaveInput, clienteInput, phoneInput, savedUbicacion, cliente, vehCitas]);

  const commitUbicacion = (overrideBayCanonical?: string) => {
    const bayCanonical =
      overrideBayCanonical !== undefined
        ? overrideBayCanonical
        : canonicalizeZone(ubicacionInput);
    onSaveUbicacion(normPlate, {
      ubicacion: bayCanonical,
      llave: llaveInput.trim(),
      cliente: clienteInput.trim() || undefined,
      telefonoCliente: phoneInput.trim() || undefined,
    });
  };

  const handleLocSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    commitUbicacion();
    onToast(
      lang === 'en'
        ? `Vehicle & client details saved for ${normPlate}.`
        : `Datos del vehículo y cliente guardados para ${normPlate}.`
    );
  };

  // Close on Escape (only when nested A4 modal or stacked sheet is not open)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !previewHoja && !suspended) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, previewHoja, suspended]);

  // Metrics & WA context
  const orderedStats = useMemo(() => {
    const net = vehPedidos.reduce((sum, p) => sum + netPrice(p.precio, p.descuento), 0);
    const vat = withVat(net);
    const pendingInTransit = vehPedidos.filter((p) => p.estado === 'pedido').length;
    return { net, vat, pendingInTransit };
  }, [vehPedidos]);

  const pendingInspStats = useMemo(() => {
    const allPending = vehInspecciones.flatMap((i) =>
      i.piezas.filter((p) => p.estado === 'pendiente')
    );
    const quotedTotalVat = allPending.reduce((sum, p) => {
      if (p.precios.length === 0) return sum;
      const bestNet = Math.min(...p.precios.map((q) => netPrice(q.precio, q.descuento)));
      return sum + withVat(bestNet);
    }, 0);
    return { count: allPending.length, quotedTotalVat };
  }, [vehInspecciones]);

  const totalBodyworkPanels = useMemo(
    () => vehHojas.reduce((sum, h) => sum + sumPanels(h.piezas), 0),
    [vehHojas]
  );

  const todayIso = isoDaysAgo(0);
  const nextCita = useMemo(() => {
    const upcoming = [...vehCitas]
      .filter((c) => c.fecha >= todayIso)
      .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + a.hora));
    return upcoming[0] || vehCitas[0] || null;
  }, [vehCitas, todayIso]);

  // Client WhatsApp inline composer
  const [waOpen, setWaOpen] = useState(false);
  const [waTemplate, setWaTemplate] = useState<ClientWaTemplateId>('listo');
  const waTemplates = useMemo(
    () =>
      buildClientWhatsAppTemplates({
        matricula: normPlate,
        marca,
        cliente,
        workshopName,
        nextCita,
        quotedVatTotal: pendingInspStats.quotedTotalVat,
        pendingPartsCount: orderedStats.pendingInTransit,
        lang,
      }),
    [
      normPlate,
      marca,
      cliente,
      workshopName,
      nextCita,
      pendingInspStats.quotedTotalVat,
      orderedStats.pendingInTransit,
      lang,
    ]
  );

  const [waDraft, setWaDraft] = useState('');
  useEffect(() => {
    const found = waTemplates.find((t) => t.id === waTemplate) || waTemplates[0];
    if (found) setWaDraft(found.message);
  }, [waTemplate, waTemplates]);

  // ERP Export Handlers
  const buildErpPayload = () => ({
    matricula: normPlate,
    marca,
    cliente,
    bastidor: bastidor || undefined,
    seguro,
    ubicacion: {
      matricula: normPlate,
      ubicacion: canonicalizeZone(ubicacionInput),
      llave: llaveInput.trim(),
      telefonoCliente: phoneInput.trim() || undefined,
      updatedAt: savedUbicacion?.updatedAt || isoDaysAgo(0),
    },
    inspecciones: vehInspecciones,
    pedidos: vehPedidos,
    hojas: vehHojas,
    lang,
  });

  const handleExportErpCsv = () => {
    const csv = buildVehicleErpCsv(buildErpPayload());
    const cleanPlate = normPlate.replace(/\s+/g, '');
    const file = `bielify-${cleanPlate}-erp-${new Date().toISOString().slice(0, 10)}.csv`;
    downloadTextFile(file, csv, 'text/csv;charset=utf-8;');
    onToast(
      lang === 'en'
        ? `Billing CSV exported for ${normPlate}.`
        : `CSV de facturación exportado (${normPlate}).`
    );
  };

  const handleCopyErpSummary = () => {
    const text = buildVehicleErpSummaryText(buildErpPayload());
    navigator.clipboard?.writeText(text);
    onToast(
      lang === 'en'
        ? `ERP summary copied for ${normPlate}.`
        : `Resumen para facturar copiado (${normPlate}).`
    );
  };

  // Unified Chronological Timeline
  const timeline = useMemo<TimelineEntry[]>(() => {
    const entries: TimelineEntry[] = [];

    vehCitas.forEach((c) => {
      entries.push({
        id: `tl_cita_${c.id}`,
        sortKey: `${c.fecha}T${c.hora}`,
        date: c.fecha,
        time: c.hora,
        kind: 'cita',
        title:
          lang === 'en'
            ? `Appointment · ${c.motivo}`
            : `Cita programada · ${c.motivo}`,
        detail: `${c.cliente !== '—' ? `${c.cliente} · ` : ''}${c.hora}${
          c.notas ? ` — ${c.notas}` : ''
        }`,
        badge: lang === 'en' ? 'Appointment' : 'Cita',
        tone: 'act',
        onOpen: () => onEditCita(c),
      });
    });

    vehInspecciones.forEach((insp) => {
      const quoted = insp.piezas.filter((p) => p.precios.length > 0).length;
      const ordered = insp.piezas.filter((p) => p.estado === 'pedido').length;
      entries.push({
        id: `tl_insp_${insp.id}`,
        sortKey: `${insp.creada}T12:00`,
        date: insp.creada,
        kind: 'insp',
        title:
          lang === 'en'
            ? `Inspection logged (${insp.piezas.length} ${
                insp.piezas.length === 1 ? 'part' : 'parts'
              })`
            : `Inspección abierta (${insp.piezas.length} ${
                insp.piezas.length === 1 ? 'pieza' : 'piezas'
              })`,
        detail: `${insp.anotadoPor ? `${insp.anotadoPor} · ` : ''}${
          lang === 'en'
            ? `${ordered} ordered, ${quoted} quoted`
            : `${ordered} pedidas, ${quoted} con precio`
        }`,
        badge: lang === 'en' ? 'Inspection' : 'Inspección',
        tone: ordered === insp.piezas.length && insp.piezas.length > 0 ? 'ok' : 'warn',
        onOpen: () => {
          onNavigate('inspecciones', normPlate);
          onClose();
        },
      });
    });

    vehPedidos.forEach((p) => {
      const vat = withVat(netPrice(p.precio, p.descuento));
      const days = daysSince(p.fechaPedido);
      const isLate = p.estado === 'pedido' && days >= 5;
      entries.push({
        id: `tl_ped_${p.id}`,
        sortKey: `${p.fechaPedido}T11:00`,
        date: p.fechaPedido,
        kind: 'pedido',
        title:
          lang === 'en'
            ? `Ordered: ${p.pieza}`
            : `Pedido a ${p.proveedor}: ${p.pieza}`,
        detail: `${p.referencia ? `Ref. ${p.referencia} · ` : ''}${formatEur(vat)} ${
          lang === 'en' ? 'incl. VAT' : 'con IVA'
        }${isLate ? ` · ${days}d` : ''}`,
        badge: isLate
          ? lang === 'en'
            ? 'Overdue'
            : 'Retraso'
          : lang === 'en'
          ? 'Ordered'
          : 'Pedido',
        tone: isLate ? 'late' : 'act',
        onOpen: () => {
          onNavigate('pedidos', normPlate);
          onClose();
        },
      });

      if (p.estado === 'recibido' && p.fechaRecibido) {
        entries.push({
          id: `tl_rec_${p.id}`,
          sortKey: `${p.fechaRecibido}T16:00`,
          date: p.fechaRecibido,
          kind: 'recibido',
          title:
            lang === 'en'
              ? `Received: ${p.pieza}`
              : `Pieza recibida: ${p.pieza}`,
          detail: `${p.proveedor}${p.referencia ? ` · Ref. ${p.referencia}` : ''}`,
          badge: lang === 'en' ? 'Received' : 'Recibido',
          tone: 'ok',
          onOpen: () => {
            onNavigate('pedidos', normPlate);
            onClose();
          },
        });
      }
    });

    vehHojas.forEach((h) => {
      const panels = sumPanels(h.piezas);
      entries.push({
        id: `tl_hoj_open_${h.id}`,
        sortKey: `${h.fechaRecepcion}T10:00`,
        date: h.fechaRecepcion,
        kind: 'hoja-abierta',
        title:
          lang === 'en'
            ? `Bodywork sheet · ${h.trabajador}`
            : `Hoja de carrocería · ${h.trabajador}`,
        detail: `${formatPanelCount(panels, lang)} ${panelUnitLabel(panels, lang)}${
          h.notas ? ` · ${h.notas}` : ''
        }`,
        badge: lang === 'en' ? 'Work area' : 'Carrocería',
        tone: h.estado === 'terminada' ? 'ok' : 'act',
        onOpen: () =>
          setPreviewHoja({
            ...h,
            ubicacion: canonicalizeZone(ubicacionInput) || h.ubicacion,
            llave: llaveInput.trim() || h.llave,
          }),
      });

      if (h.estado === 'terminada' && h.fechaTerminada) {
        entries.push({
          id: `tl_hoj_done_${h.id}`,
          sortKey: `${h.fechaTerminada}T18:00`,
          date: h.fechaTerminada,
          kind: 'hoja-terminada',
          title:
            lang === 'en'
              ? `Bodywork completed (${h.trabajador})`
              : `Carrocería terminada (${h.trabajador})`,
          detail: `${formatPanelCount(panels, lang)} ${panelUnitLabel(panels, lang)}`,
          badge: lang === 'en' ? 'Completed' : 'Terminada',
          tone: 'ok',
          onOpen: () =>
            setPreviewHoja({
              ...h,
              ubicacion: canonicalizeZone(ubicacionInput) || h.ubicacion,
              llave: llaveInput.trim() || h.llave,
            }),
        });
      }
    });

    return entries.sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }, [
    vehCitas,
    vehInspecciones,
    vehPedidos,
    vehHojas,
    lang,
    normPlate,
    ubicacionInput,
    llaveInput,
    onEditCita,
    onNavigate,
    onClose,
  ]);

  const pendingPartsCount = vehInspecciones.reduce(
    (s, i) => s + i.piezas.filter((p) => p.estado !== 'pedido').length,
    0
  );

  const totalRecordsCount =
    vehInspecciones.length + vehPedidos.length + vehHojas.length + vehCitas.length;

  const toneBadgeClass = (tone?: TimelineEntry['tone']) => {
    if (tone === 'late') return 'bg-[var(--st-late-bg)] text-[var(--st-late-ink)]';
    if (tone === 'warn') return 'bg-[var(--st-warn-bg)] text-[var(--st-warn-ink)]';
    if (tone === 'ok') return 'bg-[var(--st-ok-bg)] text-[var(--st-ok-ink)]';
    return 'bg-[var(--st-act-bg)] text-[var(--st-act-ink)]';
  };

  const renderTimelineIcon = (kind: TimelineEntry['kind']) => {
    if (kind === 'cita') return <Calendar className="w-3.5 h-3.5" />;
    if (kind === 'insp') return <ClipboardCheck className="w-3.5 h-3.5" />;
    if (kind === 'pedido') return <ShoppingCart className="w-3.5 h-3.5" />;
    if (kind === 'recibido') return <CheckCircle2 className="w-3.5 h-3.5" />;
    return <Wrench className="w-3.5 h-3.5" />;
  };

  const tabs: { id: DossierTab; label: string; count?: number }[] = [
    {
      id: 'historial',
      label: lang === 'en' ? 'Timeline' : 'Historial',
      count: timeline.length,
    },
    {
      id: 'piezas',
      label: lang === 'en' ? 'Parts & Orders' : 'Piezas y pedidos',
      count: vehPedidos.length + pendingPartsCount,
    },
    {
      id: 'carroceria',
      label: lang === 'en' ? 'Bodywork' : 'Carrocería',
      count: vehHojas.length,
    },
    {
      id: 'citas',
      label: lang === 'en' ? 'Appointments' : 'Citas',
      count: vehCitas.length,
    },
  ];

  const mergedHojaForModal = (h: HojaTrabajo): HojaTrabajo => ({
    ...h,
    ubicacion: canonicalizeZone(ubicacionInput) || h.ubicacion,
    llave: llaveInput.trim() || h.llave,
  });

  const activeZoneCanonical = canonicalizeZone(ubicacionInput);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 no-print">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          lang === 'en' ? `Vehicle dossier ${normPlate}` : `Ficha del vehículo ${normPlate}`
        }
        className="relative z-10 w-full max-w-2xl h-full bg-[var(--surface)] border-l border-[var(--line)] flex flex-col animate-panel-in"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--line)] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <Matricula valor={normPlate} tamano="lg" />
              <div className="min-w-0">
                <h2 className="text-[17px] font-semibold text-[var(--ink)] truncate">
                  {marca}
                </h2>
                <div className="text-[12.5px] text-[var(--muted)] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  {cliente !== '—' && <span>{cliente}</span>}
                  {seguro?.compania && (
                    <>
                      {cliente !== '—' && <span aria-hidden="true">·</span>}
                      <span className="font-medium text-[var(--ink-secondary)]">
                        {seguro.compania}
                        {seguro.numeroSiniestro ? ` · Sin. ${seguro.numeroSiniestro}` : ''}
                        {typeof seguro.franquicia === 'number' && seguro.franquicia > 0
                          ? ` · ${lang === 'en' ? 'Ded.' : 'Franq.'} ${formatEur(
                              seguro.franquicia
                            )}`
                          : ''}
                      </span>
                    </>
                  )}
                  {bastidor && (
                    <>
                      {(cliente !== '—' || seguro?.compania) && <span aria-hidden="true">·</span>}
                      <span className="font-data text-[11.5px]">VIN {bastidor}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] shrink-0 transition-colors"
            aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Client, Location & Key Quick Editor */}
          <form
            onSubmit={handleLocSubmit}
            className="p-4 rounded-[12px] bg-[var(--surface)] border border-[var(--line)] space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                <MapPin className="w-3.5 h-3.5 text-[var(--accent)]" />
                <span>
                  {lang === 'en'
                    ? 'Client, workshop bay & key'
                    : 'Cliente, ubicación y llave'}
                </span>
              </div>
              {savedUbicacion?.updatedAt && (
                <span className="text-[11px] text-[var(--faint)] font-data tabular">
                  {formatShortDate(savedUbicacion.updatedAt, lang)}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <label className="sm:col-span-7 text-[12px] font-medium text-[var(--ink-secondary)]">
                {lang === 'en' ? 'Client name' : 'Nombre del cliente'}
                <input
                  type="text"
                  value={clienteInput}
                  onChange={(e) => setClienteInput(e.target.value)}
                  placeholder={lang === 'en' ? 'e.g. Alejandro Ruiz' : 'Ej. Alejandro Ruiz'}
                  className="mt-1 w-full h-8 px-2.5 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] placeholder:text-[var(--faint)]"
                />
              </label>

              <label className="sm:col-span-5 text-[12px] font-medium text-[var(--ink-secondary)]">
                {lang === 'en' ? 'Client phone' : 'Teléfono cliente'}
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="+34 600..."
                  className="mt-1 w-full h-8 px-2.5 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[13px] font-data text-[var(--ink)] placeholder:text-[var(--faint)]"
                />
              </label>

              <label className="sm:col-span-7 text-[12px] font-medium text-[var(--ink-secondary)]">
                {lang === 'en' ? 'Zone / Bay' : 'Ubicación'}
                <input
                  type="text"
                  list="veh-sheet-zones"
                  value={ubicacionInput}
                  onChange={(e) => setUbicacionInput(e.target.value)}
                  placeholder={lang === 'en' ? 'e.g. Lift 1, Prep bay…' : 'Ej. Elevador 1, Preparación…'}
                  className="mt-1 w-full h-8 px-2.5 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] placeholder:text-[var(--faint)]"
                />
                <datalist id="veh-sheet-zones">
                  {WORKSHOP_ZONES.map((z) => (
                    <option key={z.id} value={z[lang]} />
                  ))}
                </datalist>
              </label>

              <label className="sm:col-span-3 text-[12px] font-medium text-[var(--ink-secondary)]">
                <span className="inline-flex items-center gap-1">
                  <KeyRound className="w-3 h-3 text-[var(--muted)]" />
                  <span>{lang === 'en' ? 'Key #' : 'Llave #'}</span>
                </span>
                <input
                  type="text"
                  value={llaveInput}
                  onChange={(e) => setLlaveInput(e.target.value)}
                  placeholder="#04"
                  className="mt-1 w-full h-8 px-2.5 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[13px] font-data text-[var(--ink)] placeholder:text-[var(--faint)]"
                />
              </label>

              <div className="sm:col-span-2 flex items-end">
                <button
                  type="submit"
                  disabled={!isLocDirty}
                  className={`w-full h-8 px-3 rounded-full text-[12px] font-semibold transition-colors ${
                    isLocDirty
                      ? 'bg-[var(--brand)] text-[var(--on-brand)] hover:bg-[var(--brand-hover)] cursor-pointer'
                      : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--faint)] cursor-default'
                  }`}
                >
                  {lang === 'en' ? 'Save' : 'Guardar'}
                </button>
              </div>
            </div>

            {/* 1-Row Quick Zone Preset Pills */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {WORKSHOP_ZONES.map((z) => {
                const isSelected = activeZoneCanonical.toLowerCase() === z.es.toLowerCase();
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => {
                      setUbicacionInput(z[lang]);
                      commitUbicacion(z.es);
                      onToast(
                        lang === 'en'
                          ? `${normPlate} moved to ${z.en}.`
                          : `${normPlate} → ${z.es}.`
                      );
                    }}
                    className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium border transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)] font-semibold'
                        : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                    }`}
                  >
                    {z[lang]}
                  </button>
                );
              })}
            </div>
          </form>

          {/* Companion Action Strip: Client WhatsApp / SMS + Billing/ERP Handoff */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setWaOpen((v) => !v)}
              aria-expanded={waOpen}
              className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-[12.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                waOpen
                  ? 'bg-[var(--brand)] text-[var(--on-brand)]'
                  : 'border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[var(--ink)]'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#15803d]" />
              <span>{lang === 'en' ? 'WhatsApp / SMS' : 'Avisar cliente (WA / SMS)'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportErpCsv}
              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12.5px] font-semibold text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>
                {lang === 'en'
                  ? 'Export for billing (CSV)'
                  : 'Exportar para facturar (CSV)'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCopyErpSummary}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12.5px] font-medium text-[var(--ink-secondary)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Copy ERP summary' : 'Copiar resumen ERP'}</span>
            </button>
          </div>

          {/* Collapsible Client WhatsApp & SMS Templates Composer */}
          {waOpen && (
            <div className="p-4 rounded-[12px] bg-[var(--surface)] border border-[var(--line)] space-y-3 animate-fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12.5px] font-semibold text-[var(--ink)]">
                  {lang === 'en'
                    ? '1-click client notifications (WhatsApp or SMS)'
                    : 'Avisos rápidos al cliente (WhatsApp o SMS)'}
                </span>
                <span className="inline-flex items-center gap-1 text-[12px] font-data text-[var(--muted)]">
                  <Phone className="w-3 h-3" />
                  <span>
                    {phoneInput.trim()
                      ? phoneInput.trim()
                      : lang === 'en'
                      ? 'No phone saved (select contact)'
                      : 'Sin teléfono guardado (elegir contacto)'}
                  </span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {waTemplates.map((tpl) => {
                  const active = waTemplate === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setWaTemplate(tpl.id)}
                      className={`px-2.5 py-1 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                          : 'border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--ink)]'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  );
                })}
              </div>

              <textarea
                rows={3}
                value={waDraft}
                onChange={(e) => setWaDraft(e.target.value)}
                className="w-full p-3 rounded-[8px] border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)] leading-relaxed"
              />

              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(waDraft);
                    onToast(
                      lang === 'en' ? 'Message copied to clipboard.' : 'Mensaje copiado.'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12px] font-semibold text-[var(--ink)] transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Copy text' : 'Copiar mensaje'}</span>
                </button>
                <a
                  href={buildSmsUrl(phoneInput, waDraft)}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12px] font-semibold text-[var(--ink)] transition-colors"
                >
                  <Smartphone className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>{lang === 'en' ? 'Send SMS' : 'Enviar SMS'}</span>
                </a>
                <a
                  href={buildWhatsAppUrl(phoneInput, waDraft)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[12px] font-semibold transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Open WhatsApp' : 'Abrir WhatsApp'}</span>
                </a>
              </div>
            </div>
          )}

          {/* 3-Stat Summary Row */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-[12px] bg-[var(--surface)] border border-[var(--line)]">
              <div className="text-[11.5px] text-[var(--muted)]">
                {lang === 'en' ? 'Ordered parts' : 'Total recambios'}
              </div>
              <div className="mt-1 font-data text-[17px] font-semibold text-[var(--ink)] tabular">
                {formatEur(orderedStats.vat)}
              </div>
              <div className="text-[11px] font-data text-[var(--muted)] tabular">
                {formatEur(orderedStats.net)} {lang === 'en' ? 'net' : 'sin IVA'} ·{' '}
                {vehPedidos.length}{' '}
                {lang === 'en'
                  ? vehPedidos.length === 1
                    ? 'order'
                    : 'orders'
                  : vehPedidos.length === 1
                  ? 'pedido'
                  : 'pedidos'}
              </div>
            </div>

            <div className="p-3 rounded-[12px] bg-[var(--surface)] border border-[var(--line)]">
              <div className="text-[11.5px] text-[var(--muted)]">
                {lang === 'en' ? 'Bodywork' : 'Carrocería'}
              </div>
              <div className="mt-1 font-data text-[17px] font-semibold text-[var(--ink)] tabular">
                {formatPanelCount(totalBodyworkPanels, lang)}{' '}
                <span className="text-[13px] font-normal text-[var(--muted)]">
                  {panelUnitLabel(totalBodyworkPanels, lang)}
                </span>
              </div>
              <div className="text-[11px] text-[var(--muted)]">
                {vehHojas.length}{' '}
                {lang === 'en'
                  ? vehHojas.length === 1
                    ? 'work order'
                    : 'work orders'
                  : vehHojas.length === 1
                  ? 'hoja'
                  : 'hojas'}
              </div>
            </div>

            <div className="p-3 rounded-[12px] bg-[var(--surface)] border border-[var(--line)]">
              <div className="text-[11.5px] text-[var(--muted)]">
                {lang === 'en' ? 'Vehicle records' : 'Actividad ficha'}
              </div>
              <div className="mt-1 font-data text-[17px] font-semibold text-[var(--ink)] tabular">
                {totalRecordsCount}
              </div>
              <div className="text-[11px] text-[var(--muted)]">
                {pendingPartsCount > 0
                  ? `${pendingPartsCount} ${
                      lang === 'en' ? 'parts pending' : 'piezas por pedir'
                    }`
                  : orderedStats.pendingInTransit > 0
                  ? `${orderedStats.pendingInTransit} ${
                      lang === 'en' ? 'in transit' : 'en camino'
                    }`
                  : lang === 'en'
                  ? 'All tracked'
                  : 'Todo controlado'}
              </div>
            </div>
          </div>

          {/* Intake Damage Photos Gallery */}
          {(() => {
            const primaryInsp = vehInspecciones[0];
            const allPhotos = vehInspecciones.flatMap((insp) =>
              (insp.fotos || []).map((f) => ({ inspId: insp.id, foto: f }))
            );
            if (!primaryInsp && allPhotos.length === 0) return null;
            return (
              <div className="p-4 rounded-[12px] bg-[var(--surface)] border border-[var(--line)] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--muted)]">
                    <Camera className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>
                      {lang === 'en'
                        ? `Intake damage photos (${allPhotos.length})`
                        : `Fotos de daños al recibir (${allPhotos.length})`}
                    </span>
                  </div>
                  {primaryInsp && onUpdateInspPhotos && (
                    <label className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent-ink)] hover:underline cursor-pointer">
                      <Plus className="w-3.5 h-3.5" />
                      <span>{lang === 'en' ? 'Add photo' : 'Añadir foto'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        capture="environment"
                        onChange={async (e) => {
                          const files = Array.from(e.target.files || []);
                          if (files.length === 0) return;
                          try {
                            const added: FotoVehiculo[] = [];
                            for (const file of files.slice(0, 8)) {
                              const dataUrl = await compressIntakePhoto(file);
                              added.push({
                                id: `ph_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                                dataUrl,
                                nota:
                                  file.name.replace(/\.[^.]+$/, '').slice(0, 40) || undefined,
                                fecha: isoDaysAgo(0),
                              });
                            }
                            onUpdateInspPhotos(primaryInsp.id, [
                              ...(primaryInsp.fotos || []),
                              ...added,
                            ]);
                          } finally {
                            e.target.value = '';
                          }
                        }}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>

                {allPhotos.length === 0 ? (
                  <p className="text-[12px] text-[var(--muted)]">
                    {lang === 'en'
                      ? 'No intake photos yet. Add damage photos when receiving the vehicle to avoid disputes.'
                      : 'Aún no hay fotos de recepción. Añade fotos de daños al entrar el coche para evitar malentendidos.'}
                  </p>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {allPhotos.map(({ inspId, foto }) => (
                      <div
                        key={foto.id}
                        className="relative group aspect-4/3 rounded-[8px] overflow-hidden border border-[var(--line)] bg-[var(--surface)]"
                      >
                        <button
                          type="button"
                          onClick={() => setLightboxPhoto(foto)}
                          className="w-full h-full block cursor-zoom-in"
                        >
                          <img
                            src={foto.dataUrl}
                            alt={foto.nota || normPlate}
                            className="w-full h-full object-cover"
                          />
                        </button>
                        {onUpdateInspPhotos && (
                          <button
                            type="button"
                            onClick={() => {
                              const target = vehInspecciones.find((i) => i.id === inspId);
                              if (!target) return;
                              onUpdateInspPhotos(
                                inspId,
                                (target.fotos || []).filter((item) => item.id !== foto.id)
                              );
                            }}
                            aria-label={lang === 'en' ? 'Remove photo' : 'Eliminar foto'}
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Segmented Dossier Tabs */}
          <div className="space-y-3">
            <div
              className="inline-flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)] overflow-x-auto max-w-full"
              role="tablist"
            >
              {tabs.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(item.id)}
                    className={`px-3 py-1.5 rounded-full text-[12.5px] transition-colors whitespace-nowrap shrink-0 flex items-baseline gap-1.5 ${
                      active
                        ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                        : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                    }`}
                  >
                    <span>{item.label}</span>
                    {typeof item.count === 'number' && (
                      <span className="font-data text-[12px] opacity-60 tabular">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tab 1: Unified Timeline */}
            {tab === 'historial' && (
              <div className="rounded-[8px] border border-[var(--line)] divide-y divide-[var(--line-soft)] overflow-hidden">
                {timeline.length === 0 ? (
                  <div className="px-4 py-8 text-center text-[13px] text-[var(--muted)]">
                    {lang === 'en'
                      ? 'No activity logged for this plate yet.'
                      : 'Todavía no hay historial registrado para esta matrícula.'}
                  </div>
                ) : (
                  timeline.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={ev.onOpen}
                      className="w-full px-4 py-3 text-left hover:bg-[var(--surface-hover)] transition-colors flex items-start justify-between gap-3 group"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          className={`mt-0.5 w-6 h-6 rounded-full grid place-items-center shrink-0 ${toneBadgeClass(
                            ev.tone
                          )}`}
                        >
                          {renderTimelineIcon(ev.kind)}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[var(--ink)] leading-snug">
                            {ev.title}
                          </div>
                          <div className="text-[12px] text-[var(--muted)] mt-0.5 truncate">
                            {ev.detail}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 text-right">
                        <div>
                          <div className="font-data text-[11.5px] text-[var(--muted)] tabular">
                            {formatShortDate(ev.date, lang)}
                          </div>
                          {ev.badge && (
                            <span
                              className={`mt-0.5 inline-block px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${toneBadgeClass(
                                ev.tone
                              )}`}
                            >
                              {ev.badge}
                            </span>
                          )}
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[var(--faint)] group-hover:text-[var(--ink)] shrink-0" />
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}

            {/* Tab 2: Parts & Orders */}
            {tab === 'piezas' && (
              <div className="space-y-4">
                {/* Ordered parts */}
                <div className="rounded-[8px] border border-[var(--line)] overflow-hidden">
                  <div className="px-4 py-2.5 bg-[var(--surface-subtle)]/60 border-b border-[var(--line)] flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-[var(--ink)] flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>
                        {lang === 'en' ? 'Ordered parts' : 'Recambios pedidos'} ({vehPedidos.length})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('pedidos', normPlate);
                        onClose();
                      }}
                      className="text-[11.5px] font-semibold text-[var(--accent-ink)] hover:underline"
                    >
                      {lang === 'en' ? 'Open in Parts Orders' : 'Ver en Pedidos'}
                    </button>
                  </div>
                  {vehPedidos.length === 0 ? (
                    <div className="px-4 py-6 text-center text-[13px] text-[var(--muted)]">
                      {lang === 'en' ? 'No ordered parts.' : 'Sin recambios pedidos todavía.'}
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--line-soft)]">
                      {vehPedidos.map((p) => {
                        const net = netPrice(p.precio, p.descuento);
                        const vat = withVat(net);
                        const days = daysSince(p.fechaPedido);
                        const isLate = p.estado === 'pedido' && days >= 5;
                        return (
                          <div
                            key={p.id}
                            className="px-4 py-3 flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-medium text-[var(--ink)] truncate">
                                {p.pieza}
                              </div>
                              <div className="text-[12px] text-[var(--muted)] mt-0.5 flex flex-wrap items-center gap-1.5">
                                <span>{p.proveedor}</span>
                                {p.referencia && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-data text-[11px]">{p.referencia}</span>
                                  </>
                                )}
                                <span aria-hidden="true">·</span>
                                <span
                                  className={`font-semibold ${
                                    p.estado === 'recibido'
                                      ? 'text-[var(--st-ok)]'
                                      : isLate
                                      ? 'text-[var(--st-late)]'
                                      : 'text-[var(--accent-ink)]'
                                  }`}
                                >
                                  {p.estado === 'recibido'
                                    ? lang === 'en'
                                      ? `Received ${formatShortDate(p.fechaRecibido, lang)}`
                                      : `Recibido (${formatShortDate(p.fechaRecibido, lang)})`
                                    : isLate
                                    ? lang === 'en'
                                      ? `Overdue · ${days}d`
                                      : `Retraso · ${days}d`
                                    : lang === 'en'
                                    ? `In transit · ${days}d`
                                    : `En camino · ${days}d`}
                                </span>
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <div className="font-data text-[13px] font-semibold text-[var(--ink)] tabular">
                                {formatEur(vat)}
                              </div>
                              <div className="font-data text-[11px] text-[var(--muted)] tabular">
                                {formatEur(net)} {lang === 'en' ? 'net' : 'base'}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Pending Inspection Parts */}
                {vehInspecciones.some((i) => i.piezas.some((p) => p.estado !== 'pedido')) && (
                  <div className="rounded-[8px] border border-[var(--line)] overflow-hidden">
                    <div className="px-4 py-2.5 bg-[var(--surface-subtle)]/60 border-b border-[var(--line)] flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-[var(--ink)] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[var(--st-warn)]" />
                        <span>
                          {lang === 'en'
                            ? 'Pending inspection parts'
                            : 'Piezas pendientes de pedir'}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onNavigate('inspecciones', normPlate);
                          onClose();
                        }}
                        className="text-[11.5px] font-semibold text-[var(--accent-ink)] hover:underline"
                      >
                        {lang === 'en' ? 'Open in Inspections' : 'Ver en Inspecciones'}
                      </button>
                    </div>
                    <div className="divide-y divide-[var(--line-soft)]">
                      {vehInspecciones.flatMap((insp) =>
                        insp.piezas
                          .filter((pz) => pz.estado !== 'pedido')
                          .map((pz) => {
                            const best = [...pz.precios].sort(
                              (a, b) =>
                                netPrice(a.precio, a.descuento) - netPrice(b.precio, b.descuento)
                            )[0];
                            const bestVat = best
                              ? withVat(netPrice(best.precio, best.descuento))
                              : 0;
                            return (
                              <div
                                key={pz.id}
                                className="px-4 py-3 flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <div className="text-[13.5px] font-medium text-[var(--ink)] truncate">
                                    {pz.nombre}
                                  </div>
                                  <div className="text-[12px] text-[var(--muted)] mt-0.5 flex flex-wrap items-center gap-1.5">
                                    {pz.referencia && (
                                      <span className="font-data text-[11px]">
                                        Ref. {pz.referencia}
                                      </span>
                                    )}
                                    {best ? (
                                      <span>
                                        {pz.referencia ? '· ' : ''}
                                        {best.proveedor}
                                      </span>
                                    ) : (
                                      <span className="text-[var(--st-warn)] font-medium">
                                        {pz.referencia ? '· ' : ''}
                                        {lang === 'en' ? 'No quote yet' : 'Sin precio'}
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  {best ? (
                                    <>
                                      <div className="font-data text-[13px] font-semibold text-[var(--ink)] tabular">
                                        {formatEur(bestVat)}
                                      </div>
                                      <div className="text-[11px] text-[var(--muted)]">
                                        {lang === 'en' ? 'best quote' : 'mejor precio'}
                                      </div>
                                    </>
                                  ) : (
                                    <span className="text-[12px] text-[var(--faint)]">—</span>
                                  )}
                                </div>
                              </div>
                            );
                          })
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tab 3: Bodywork Work Orders */}
            {tab === 'carroceria' && (
              <div className="space-y-3">
                {vehHojas.length === 0 ? (
                  <div className="rounded-[8px] border border-[var(--line)] px-4 py-8 text-center text-[13px] text-[var(--muted)]">
                    {lang === 'en'
                      ? 'No bodywork sheets for this vehicle yet.'
                      : 'No hay hojas de carrocería para este vehículo todavía.'}
                  </div>
                ) : (
                  vehHojas.map((h) => {
                    const panels = sumPanels(h.piezas);
                    return (
                      <div
                        key={h.id}
                        className="rounded-[8px] border border-[var(--line)] overflow-hidden"
                      >
                        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line-soft)]">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[14px] font-semibold text-[var(--ink)]">
                                {h.trabajador}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                  h.estado === 'terminada'
                                    ? 'bg-[var(--st-ok-bg)] text-[var(--st-ok)]'
                                    : 'bg-[var(--accent-soft)] text-[var(--accent-ink)]'
                                }`}
                              >
                                {h.estado === 'terminada'
                                  ? lang === 'en'
                                    ? 'Completed'
                                    : 'Terminada'
                                  : lang === 'en'
                                  ? 'Open'
                                  : 'Abierta'}
                              </span>
                            </div>
                            <div className="text-[12px] text-[var(--muted)] mt-0.5">
                              {lang === 'en' ? 'Delivery' : 'Entrega'}{' '}
                              {formatShortDate(h.fechaEntrega, lang)} ·{' '}
                              <span className="font-data tabular">
                                {formatPanelCount(panels, lang)} {panelUnitLabel(panels, lang)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewHoja(mergedHojaForModal(h))}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--ink)]"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>{lang === 'en' ? 'View A4 sheet' : 'Ver hoja A4'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onEditHoja(h);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)]"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>{lang === 'en' ? 'Edit' : 'Editar'}</span>
                            </button>
                          </div>
                        </div>

                        <div className="px-4 py-3 space-y-1.5">
                          <div className="text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">
                            {h.piezas.map((pz, idx) => (
                              <span key={pz.id}>
                                {idx > 0 && <span className="text-[var(--faint)]"> · </span>}
                                <span>{pz.nombre}</span>{' '}
                                <span className="font-data text-[11px] text-[var(--accent-ink)] font-semibold">
                                  ({pz.acciones.map((a) => actionShort(a, lang)).join('/')}
                                  {isBlendOnly(pz) ? ` · ${formatPanelCount(0.5, lang)}` : ''})
                                </span>
                              </span>
                            ))}
                          </div>
                          {h.notas && (
                            <p className="text-[12px] text-[var(--muted)] italic">
                              “{h.notas}”
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* Tab 4: Appointments */}
            {tab === 'citas' && (
              <div className="rounded-[8px] border border-[var(--line)] divide-y divide-[var(--line-soft)] overflow-hidden">
                {vehCitas.length === 0 ? (
                  <div className="px-4 py-8 text-center text-[13px] text-[var(--muted)]">
                    {lang === 'en'
                      ? 'No appointments for this plate yet.'
                      : 'Sin citas registradas para esta matrícula.'}
                  </div>
                ) : (
                  vehCitas.map((c) => (
                    <div
                      key={c.id}
                      className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-data text-[13px] font-semibold text-[var(--ink)] tabular">
                            {formatShortDate(c.fecha, lang)} · {c.hora}
                          </span>
                        </div>
                        <div className="text-[13px] text-[var(--ink-secondary)] mt-0.5">
                          {c.motivo}
                        </div>
                        {c.notas && (
                          <div className="text-[12px] text-[var(--muted)] italic mt-0.5">
                            “{c.notas}”
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <a
                          href={buildWhatsAppUrl(
                            c.telefono || phoneInput,
                            buildAppointmentWaMessage(c, workshopName, lang)
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--ink)]"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-[#15803d]" />
                          <span>WhatsApp</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => onEditCita(c)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--line)] hover:bg-[var(--surface-subtle)] text-[12px] font-medium text-[var(--ink-secondary)]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>{lang === 'en' ? 'Edit' : 'Editar'}</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer Quick-Create Bar */}
        <div className="px-6 py-3.5 border-t border-[var(--line)] bg-[var(--surface)] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="text-[12px] text-[var(--muted)] hidden sm:inline">
            {lang === 'en' ? 'Quick actions:' : 'Acciones rápidas:'}
          </span>
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => {
                onClose();
                onCreateInspection({
                  matricula: normPlate,
                  marca,
                  cliente: cliente !== '—' ? cliente : '',
                });
              }}
              className="inline-flex items-center gap-1 h-8 px-3 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--ink)] transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Inspection' : 'Inspección'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onCreateWorkOrder({
                  matricula: normPlate,
                  marca,
                  ubicacion: canonicalizeZone(ubicacionInput) || undefined,
                  llave: llaveInput.trim() || undefined,
                });
              }}
              className="inline-flex items-center gap-1 h-8 px-3 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--ink)] transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Work order' : 'Hoja de trabajo'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onCreateAppointment({
                  matricula: normPlate,
                  marca,
                  cliente: cliente !== '—' ? cliente : '',
                  telefono: phoneInput.trim() || undefined,
                });
              }}
              className="inline-flex items-center gap-1 h-8 px-3 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[12px] font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{lang === 'en' ? 'Appointment' : 'Cita'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Inline A4 Sheet Preview from Bodywork Tab or Timeline */}
      {previewHoja && (
        <HojaTrabajoModal
          hoja={previewHoja}
          lang={lang}
          onClose={() => setPreviewHoja(null)}
        />
      )}

      {/* Intake Photo Lightbox */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 flex items-center justify-center p-4 no-print"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-[var(--surface)] rounded-[16px] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[var(--line)] flex items-center justify-between gap-2">
              <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
                {lightboxPhoto.nota ||
                  (lang === 'en' ? 'Intake damage photo' : 'Foto de daño en recepción')}
                {lightboxPhoto.fecha ? (
                  <span className="ml-2 text-[12px] font-normal text-[var(--muted)]">
                    · {formatShortDate(lightboxPhoto.fecha, lang)}
                  </span>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-black/95 flex items-center justify-center max-h-[75vh] overflow-hidden">
              <img
                src={lightboxPhoto.dataUrl}
                alt={lightboxPhoto.nota || normPlate}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
