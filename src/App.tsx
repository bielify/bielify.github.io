import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AjustesView } from './components/AjustesView';
import { AnalisisView, buildAnalyticsCsv } from './components/AnalisisView';
import { CalendarioView } from './components/CalendarioView';
import { InicioView } from './components/InicioView';
import { InspeccionesView } from './components/InspeccionesView';
import { LandingPage } from './components/LandingPage';
import { PaymentScreen } from './components/PaymentScreen';
import { PedidosView } from './components/PedidosView';
import {
  PeritacionImportConfirmPayload,
  PeritacionImportSheet,
} from './components/PeritacionImportSheet';
import { ProUpgradeGate } from './components/ProUpgradeGate';
import {
  AppointmentSheet,
  NewInspectionSheet,
  NewOrderSheet,
  WorkOrderSheet,
} from './components/Sheets';
import { Sidebar } from './components/Sidebar';
import { SoporteView } from './components/SoporteView';
import { TopBar } from './components/TopBar';
import { TrabajosView } from './components/TrabajosView';
import { VehiculoSheet } from './components/VehiculoSheet';
import { getPlanLabel } from './data/plans';
import {
  daysSince,
  HISTORICAL_PEDIDOS,
  INITIAL_CITAS,
  INITIAL_HOJAS,
  INITIAL_INSPECCIONES,
  INITIAL_PEDIDOS,
  INITIAL_PROVEEDORES,
  INITIAL_UBICACIONES,
  isoDaysAgo,
} from './data/seedData';
import {
  canSyncCloud,
  createBackupCloud,
  deleteCitaCloud,
  deleteHojaCloud,
  deleteInspeccionCloud,
  deletePedidoCloud,
  getStoredSession,
  hasValidSession,
  isSupabaseConfigured,
  loadAllWorkshopData,
  loadStoredSession,
  refreshSupabaseSession,
  restoreBackupCloud,
  saveCitaCloud,
  saveHojaCloud,
  saveInspeccionCloud,
  savePedidoCloud,
  setOnSessionExpired,
  signInSupabase,
  signOutSupabase,
  signUpSupabase,
} from './services/supabase';
import {
  AppSurface,
  BackupSnapshot,
  BillingCycle,
  CitaCalendario,
  CotizacionProveedor,
  DensityMode,
  HojaTrabajo,
  Inspeccion,
  Lang,
  NavSection,
  Pedido,
  PiezaInspeccion,
  PlanId,
  Proveedor,
  ThemeId,
  UbicacionVehiculo,
  WorkshopAccount,
} from './types/bielify';
import { normalizePlate } from './utils/companion';

const STORAGE_KEY =
  import.meta.env.VITE_BIELIFY_DEMO === '1'
    ? 'bielify_demo_v1'
    : 'bielify_redesign_v1';

interface PersistedState {
  seedVersion?: number;
  inspecciones: Inspeccion[];
  pedidos: Pedido[];
  hojas: HojaTrabajo[];
  citas: CitaCalendario[];
  ubicaciones?: Record<string, UbicacionVehiculo>;
  theme: ThemeId;
  density: DensityMode;
  lang: Lang;
  operatorName: string;
  plan: PlanId;
  billingCycle: BillingCycle;
  account: WorkshopAccount;
}

const DEFAULT_ACCOUNT: WorkshopAccount = {
  signedIn: false,
  workshopName: 'Talleres Bielify',
  email: 'admin@tallerbielify.es',
};

const CURRENT_SEED_VERSION = 3;

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      let loadedPedidos = parsed.pedidos ?? INITIAL_PEDIDOS;
      if ((parsed.seedVersion ?? 1) < CURRENT_SEED_VERSION) {
        const existingIds = new Set(loadedPedidos.map((p) => p.id));
        const missingHistory = HISTORICAL_PEDIDOS.filter((p) => !existingIds.has(p.id));
        if (missingHistory.length > 0) {
          loadedPedidos = [...loadedPedidos, ...missingHistory];
        }
      }
      const loadedPlan: PlanId = parsed.plan === 'starter' ? 'starter' : 'pro';
      const loadedCycle: BillingCycle =
        parsed.billingCycle === 'annual' ? 'annual' : 'monthly';
      return {
        seedVersion: CURRENT_SEED_VERSION,
        inspecciones: parsed.inspecciones ?? INITIAL_INSPECCIONES,
        pedidos: loadedPedidos,
        hojas: parsed.hojas ?? INITIAL_HOJAS,
        citas: parsed.citas ?? INITIAL_CITAS,
        ubicaciones: parsed.ubicaciones ?? INITIAL_UBICACIONES,
        // «Precision Slate» ya no existe: quien lo tuviera vuelve a Warm Stone.
        theme: parsed.theme === 'carbon' ? 'carbon' : 'stone',
        density: parsed.density ?? 'comfortable',
        lang: parsed.lang ?? 'es',
        operatorName: parsed.operatorName ?? 'Javi',
        plan: loadedPlan,
        billingCycle: loadedCycle,
        account: {
          ...DEFAULT_ACCOUNT,
          ...(parsed.account ?? {}),
        },
      };
    }
  } catch {
    // Fallback to initial seed state
  }
  return {
    seedVersion: CURRENT_SEED_VERSION,
    inspecciones: INITIAL_INSPECCIONES,
    pedidos: INITIAL_PEDIDOS,
    hojas: INITIAL_HOJAS,
    citas: INITIAL_CITAS,
    ubicaciones: INITIAL_UBICACIONES,
    theme: 'stone',
    density: 'comfortable',
    lang: 'es',
    operatorName: 'Javi',
    plan: 'pro',
    billingCycle: 'monthly',
    account: DEFAULT_ACCOUNT,
  };
}

export default function App() {
  const initial = useMemo(() => loadState(), []);
  // La demo pública abre directamente en la app (sin portada)
  const [surface, setSurface] = useState<AppSurface>(
    import.meta.env.VITE_BIELIFY_DEMO === '1' ? 'app' : 'landing'
  );
  const [active, setActive] = useState<NavSection>('inicio');
  const [searchQuery, setSearchQuery] = useState('');
  const [focusedPlate, setFocusedPlate] = useState<string | undefined>(undefined);
  const [dossierPlate, setDossierPlate] = useState<string | null>(null);
  const [calendarFocusDate, setCalendarFocusDate] = useState<string | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);

  const [inspecciones, setInspecciones] = useState<Inspeccion[]>(initial.inspecciones);
  const [pedidos, setPedidos] = useState<Pedido[]>(initial.pedidos);
  const [hojas, setHojas] = useState<HojaTrabajo[]>(initial.hojas);
  const [citas, setCitas] = useState<CitaCalendario[]>(initial.citas);
  const [ubicaciones, setUbicaciones] = useState<Record<string, UbicacionVehiculo>>(
    initial.ubicaciones ?? INITIAL_UBICACIONES
  );
  const [proveedores, setProveedores] = useState<Proveedor[]>(INITIAL_PROVEEDORES);
  const [backups, setBackups] = useState<BackupSnapshot[]>([]);

  const [theme] = useState<ThemeId>('stone');
  const [density] = useState<DensityMode>('comfortable');
  const setTheme = (_next: ThemeId) => {};
  const setDensity = (_next: DensityMode) => {};
  const [lang, setLang] = useState<Lang>(initial.lang);
  const [operatorName, setOperatorName] = useState<string>(initial.operatorName);
  const [plan, setPlan] = useState<PlanId>(initial.plan);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(initial.billingCycle);
  const [account, setAccount] = useState<WorkshopAccount>(initial.account);

  // Payment screen navigation context
  const [paymentContext, setPaymentContext] = useState<{
    plan: PlanId;
    cycle: BillingCycle;
    returnTarget: 'landing' | 'app';
    pendingAction?: 'analytics' | 'pdf-import';
  }>({
    plan: initial.plan,
    cycle: initial.billingCycle,
    returnTarget: 'landing',
  });
  const [pdfUpgradeModalOpen, setPdfUpgradeModalOpen] = useState(false);

  // Active slide-over sheet state
  const [sheet, setSheet] = useState<
    | null
    | { type: 'insp'; prefill?: { matricula?: string; marca?: string; cliente?: string } }
    | { type: 'import-pdf' }
    | { type: 'order' }
    | {
        type: 'hoja';
        editing?: HojaTrabajo | null;
        prefill?: {
          matricula?: string;
          marca?: string;
          ubicacion?: string;
          llave?: string;
        };
      }
    | {
        type: 'cita';
        defaultDate?: string;
        defaultHora?: string;
        editing?: CitaCalendario | null;
        prefill?: {
          matricula?: string;
          marca?: string;
          cliente?: string;
          telefono?: string;
        };
      }
  >(null);

  const [toast, setToast] = useState<string | null>(null);

  // Acción opcional del aviso (p. ej. «Deshacer» tras eliminar)
  const [toastAccion, setToastAccion] = useState<{ label: string; fn: () => void } | null>(null);
  const showToast = (msg: string, accion?: { label: string; fn: () => void }) => {
    setToast(msg);
    setToastAccion(accion ?? null);
  };

  useEffect(() => {
    if (!toast) return;
    // Con «Deshacer» el aviso dura más, para dar tiempo a pulsarlo
    const timer = setTimeout(() => {
      setToast(null);
      setToastAccion(null);
    }, toastAccion ? 7000 : 2800);
    return () => clearTimeout(timer);
  }, [toast, toastAccion]);

  // Sync theme to document root (Warm Stone on public surfaces, user theme inside app) & persist state
  useEffect(() => {
    document.documentElement.setAttribute(
      'data-theme',
      surface === 'app' ? theme : 'stone'
    );
    document.documentElement.lang = lang;
    try {
      const payload: PersistedState = {
        seedVersion: CURRENT_SEED_VERSION,
        inspecciones,
        pedidos,
        hojas,
        citas,
        ubicaciones,
        theme,
        density,
        lang,
        operatorName,
        plan,
        billingCycle,
        account,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues
    }
  }, [
    inspecciones,
    pedidos,
    hojas,
    citas,
    ubicaciones,
    theme,
    density,
    lang,
    operatorName,
    plan,
    billingCycle,
    account,
    surface,
  ]);

  const syncFromCloud = async (silent = false) => {
    if (!canSyncCloud()) return;
    try {
      const remote = await loadAllWorkshopData();
      setPedidos(remote.pedidos);
      setInspecciones(remote.inspecciones);
      setHojas(remote.hojas);
      setUbicaciones((prev) => {
        let changed = false;
        const next = { ...prev };
        remote.hojas.forEach((h) => {
          if (!h.ubicacion && !h.llave) return;
          const k = normalizePlate(h.matricula);
          if (!next[k]) {
            changed = true;
            next[k] = {
              matricula: k,
              ubicacion: h.ubicacion || '',
              llave: h.llave || '',
              updatedAt: h.fechaRecepcion || isoDaysAgo(0),
            };
          }
        });
        return changed ? next : prev;
      });
      if (remote.proveedores && remote.proveedores.length > 0) {
        setProveedores(remote.proveedores);
      }
      if (remote.citas !== null) {
        setCitas(remote.citas);
      }
      if (remote.backups !== null) {
        setBackups(remote.backups);
      }
      setCloudSynced(true);
      if (!silent) {
        showToast(
          lang === 'en'
            ? 'Workshop data synced from Supabase.'
            : 'Datos del taller sincronizados con Supabase.'
        );
      }
    } catch {
      // Sin datos completos no se marca como sincronizado: así no se puede
      // hacer una copia ni restaurar sobre una pantalla vacía o desfasada.
      setCloudSynced(false);
      if (!canSyncCloud()) return; // sesión caducada: ya hay otro aviso
      showToast(
        lang === 'en'
          ? 'Couldn’t load the workshop data. What you see may be out of date — check your connection and try again.'
          : 'No se pudieron cargar los datos del taller. Lo que ves puede no estar al día: revisa la conexión y vuelve a intentarlo.'
      );
    }
  };

  // Restore existing Supabase workshop session on load and refresh when returning to tab
  useEffect(() => {
    setOnSessionExpired(() => {
      setCloudSynced(false);
      setAccount((prev) => ({ ...prev, signedIn: false }));
      setSurface('landing');
      showToast(
        lang === 'en'
          ? 'Session expired. Please sign in again.'
          : 'Sesión caducada. Inicia sesión de nuevo.'
      );
    });

    if (!isSupabaseConfigured()) return;

    (async () => {
      const session = loadStoredSession();
      if (!session) return;
      if (session.expires_at && session.expires_at < Date.now() + 15000) {
        await refreshSupabaseSession();
      }
      if (hasValidSession()) {
        const current = getStoredSession();
        setAccount((prev) => ({
          ...prev,
          signedIn: true,
          email: current?.email || prev.email,
        }));
        setSurface('app');
        await syncFromCloud(true);
      }
    })();

    return () => setOnSessionExpired(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible' && canSyncCloud() && !sheet) {
        void syncFromCloud(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet]);

  const handleSignOut = async () => {
    await signOutSupabase();
    setCloudSynced(false);
    setAccount((prev) => ({ ...prev, signedIn: false }));
    setSurface('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
    showToast(lang === 'en' ? 'Signed out.' : 'Sesión cerrada.');
  };

  const runCloud = (task: Promise<void>) => {
    if (!canSyncCloud()) return;
    task.catch(() => {
      showToast(
        lang === 'en'
          ? 'Saved locally, but cloud sync failed.'
          : 'Guardado en local; no se pudo sincronizar con Supabase.'
      );
    });
  };

  const counts = useMemo(() => {
    const activeInsp = inspecciones.filter(
      (i) => !(i.piezas.length > 0 && i.piezas.every((p) => p.estado === 'pedido'))
    ).length;
    const pendingPed = pedidos.filter((p) => p.estado === 'pedido');
    const latePed = pendingPed.filter((p) => daysSince(p.fechaPedido) >= 5).length;
    const openTrab = hojas.filter((h) => h.estado === 'abierta').length;
    return {
      inspecciones: activeInsp,
      pedidosPendientes: pendingPed.length,
      pedidosRetraso: latePed,
      trabajosAbiertos: openTrab,
    };
  }, [inspecciones, pedidos, hojas]);

  const cycleTheme = () => {
    const next: ThemeId = theme === 'stone' ? 'carbon' : 'stone';
    setTheme(next);
    const label = next === 'stone' ? 'Warm Stone' : 'Garage Carbon';
    showToast(lang === 'en' ? `Palette: ${label}` : `Paleta activa: ${label}`);
  };

  // Cada cambio de sección se apunta en el historial del navegador (sin cambiar
  // la URL), así funcionan el botón «Atrás» de la barra y el atrás del móvil.
  const [pasosAtras, setPasosAtras] = useState(0);
  const irA = (section: NavSection, plate?: string) => {
    setActive(section);
    setFocusedPlate(plate);
    setSearchQuery(plate || '');
  };
  const handleNavigate = (section: NavSection, plate?: string) => {
    if (section === active && (plate || '') === (focusedPlate || '')) {
      irA(section, plate);
      return;
    }
    window.history.pushState(
      { bielify: true, section, plate: plate || '', paso: pasosAtras + 1 },
      '',
      window.location.href
    );
    setPasosAtras((n) => n + 1);
    irA(section, plate);
  };
  // Cambio de sección desde una acción (guardar un formulario…): se apunta
  // en el historial sin tocar la búsqueda ni la matrícula enfocada.
  const cambiarSeccion = (section: NavSection) => {
    if (section === active) return;
    window.history.pushState(
      { bielify: true, section, plate: '', paso: pasosAtras + 1 },
      '',
      window.location.href
    );
    setPasosAtras((n) => n + 1);
    setActive(section);
  };
  const goBack = () => {
    if (pasosAtras > 0) window.history.back();
    else irA('inicio');
  };
  useEffect(() => {
    const alVolver = (e: PopStateEvent) => {
      const st = e.state as { bielify?: boolean; section?: NavSection; plate?: string; paso?: number } | null;
      if (st?.bielify && st.section) {
        irA(st.section, st.plate || undefined);
        setPasosAtras(st.paso ?? 0);
      } else {
        irA('inicio');
        setPasosAtras(0);
      }
    };
    window.addEventListener('popstate', alVolver);
    return () => window.removeEventListener('popstate', alVolver);
  }, []);

  // Eliminar con «Deshacer»: se borra al momento y, si se deshace, se vuelve
  // a guardar igual (mismo id, misma posición en la lista).
  const eliminarConDeshacer = <T extends { id: string }>(
    lista: T[],
    id: string,
    setLista: React.Dispatch<React.SetStateAction<T[]>>,
    borrarNube: (id: string) => Promise<void>,
    guardarNube: (item: T) => Promise<void>,
    msg: string
  ) => {
    const posicion = lista.findIndex((x) => x.id === id);
    if (posicion < 0) return;
    const item = lista[posicion];
    setLista((prev) => prev.filter((x) => x.id !== id));
    const borrado = canSyncCloud() ? borrarNube(id) : Promise.resolve();
    runCloud(borrado);
    showToast(msg, {
      label: lang === 'en' ? 'Undo' : 'Deshacer',
      fn: () => {
        setLista((prev) => {
          if (prev.some((x) => x.id === id)) return prev;
          const copia = [...prev];
          copia.splice(Math.min(posicion, copia.length), 0, item);
          return copia;
        });
        runCloud(borrado.catch(() => undefined).then(() => guardarNube(item)));
        showToast(lang === 'en' ? 'Restored.' : 'Recuperado.');
      },
    });
  };

  const handleSaveUbicacion = (
    plate: string,
    data: { ubicacion: string; llave: string; telefonoCliente?: string }
  ) => {
    const normPlate = normalizePlate(plate);
    setUbicaciones((prev) => ({
      ...prev,
      [normPlate]: {
        matricula: normPlate,
        ubicacion: data.ubicacion,
        llave: data.llave,
        telefonoCliente: data.telefonoCliente,
        updatedAt: isoDaysAgo(0),
      },
    }));

    const touched = hojas
      .filter((h) => h.estado === 'abierta' && normalizePlate(h.matricula) === normPlate)
      .map((h) => ({
        ...h,
        ubicacion: data.ubicacion || undefined,
        llave: data.llave || undefined,
      }));
    if (touched.length > 0) {
      const updatedById = new Map(touched.map((h) => [h.id, h]));
      setHojas((prev) => prev.map((h) => updatedById.get(h.id) || h));
      touched.forEach((h) => runCloud(saveHojaCloud(h)));
    }
  };

  const handleCreateBackup = () => {
    const etiqueta =
      lang === 'en'
        ? `Manual backup (${operatorName || 'Workshop'})`
        : `Copia manual (${operatorName || 'Taller'})`;
    const snap: BackupSnapshot = {
      id: `bk_${Date.now()}`,
      createdAt: new Date().toLocaleTimeString(lang === 'en' ? 'en-GB' : 'es-ES', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      etiqueta,
      pedidosCount: pedidos.length,
      inspeccionesCount: inspecciones.length,
      hojasCount: hojas.length,
      payload: { pedidos, inspecciones, hojas, citas, ubicaciones },
    };
    if (canSyncCloud()) {
      if (!cloudSynced) {
        showToast(
          lang === 'en'
            ? 'Backup not made: the workshop data hasn’t loaded. Sync first in Settings.'
            : 'No se ha hecho la copia: los datos del taller no se han cargado. Sincroniza primero en Ajustes.'
        );
        return;
      }
      createBackupCloud(etiqueta, { pedidos, inspecciones, hojas })
        .then(() => syncFromCloud(true))
        .then(() =>
          showToast(lang === 'en' ? 'Backup snapshot saved.' : 'Copia de seguridad guardada.')
        )
        .catch(() =>
          showToast(
            lang === 'en'
              ? 'The backup couldn’t be saved in Supabase. Try again.'
              : 'No se pudo guardar la copia en Supabase. Inténtalo de nuevo.'
          )
        );
      return;
    }
    setBackups((prev) => [snap, ...prev]);
    showToast(lang === 'en' ? 'Backup snapshot saved.' : 'Copia de seguridad guardada.');
  };

  const openPaymentScreen = (
    targetPlan: PlanId,
    cycle: BillingCycle,
    returnTarget: 'landing' | 'app',
    pendingAction?: 'analytics' | 'pdf-import'
  ) => {
    setPaymentContext({
      plan: targetPlan,
      cycle,
      returnTarget,
      pendingAction,
    });
    setSurface('payment');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleRequestPdfImport = () => {
    if (plan === 'starter') {
      setPdfUpgradeModalOpen(true);
      return;
    }
    setSheet({ type: 'import-pdf' });
  };

  // Análisis → CSV del resumen (en el plan Starter abre la pantalla de planes)
  const exportarAnalisis = () => {
    if (plan === 'starter') {
      openPaymentScreen('pro', billingCycle, 'app', 'analytics');
      return;
    }
    const csv = buildAnalyticsCsv(pedidos, hojas, lang);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bielify-analisis-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      lang === 'en' ? 'Analytics summary CSV downloaded.' : 'Resumen de análisis descargado (CSV).'
    );
  };

  // Inspection mutations
  const handleAddQuote = (
    inspId: string,
    piezaId: string,
    quote: Omit<CotizacionProveedor, 'id'>
  ) => {
    const target = inspecciones.find((insp) => insp.id === inspId);
    if (!target) return;
    const updatedInsp: Inspeccion = {
      ...target,
      piezas: target.piezas.map((pz) =>
        pz.id !== piezaId
          ? pz
          : {
              ...pz,
              precios: [...pz.precios, { ...quote, id: `q_${Date.now()}` }],
            }
      ),
    };
    setInspecciones((prev) =>
      prev.map((insp) => (insp.id === inspId ? updatedInsp : insp))
    );
    runCloud(saveInspeccionCloud(updatedInsp));
    showToast(lang === 'en' ? 'Supplier quote saved.' : 'Precio de proveedor guardado.');
  };

  const handleOrderPart = (
    insp: Inspeccion,
    pieza: PiezaInspeccion,
    quote: CotizacionProveedor
  ) => {
    const newOrder: Pedido = {
      id: `ped_${Date.now()}`,
      matricula: insp.matricula,
      marca: insp.marca,
      pieza: pieza.nombre,
      referencia: pieza.referencia,
      proveedor: quote.proveedor,
      precio: quote.precio,
      descuento: quote.descuento,
      fechaPedido: isoDaysAgo(0),
      estado: 'pedido',
      inspId: insp.id,
      piezaId: pieza.id,
      anotadoPor: operatorName || 'Taller',
    };
    const updatedInsp: Inspeccion = {
      ...insp,
      piezas: insp.piezas.map((p) =>
        p.id === pieza.id ? { ...p, estado: 'pedido' } : p
      ),
    };
    setPedidos((prev) => [newOrder, ...prev]);
    setInspecciones((prev) =>
      prev.map((i) => (i.id !== insp.id ? i : updatedInsp))
    );
    runCloud(savePedidoCloud(newOrder));
    runCloud(saveInspeccionCloud(updatedInsp));
    showToast(
      lang === 'en'
        ? `Ordered "${pieza.nombre}" from ${quote.proveedor}.`
        : `Pedido enviado a ${quote.proveedor}: ${pieza.nombre}.`
    );
  };

  const handleAddPartToInsp = (
    inspId: string,
    nombre: string,
    referencia?: string,
    initialQuote?: Omit<CotizacionProveedor, 'id'>
  ) => {
    const target = inspecciones.find((i) => i.id === inspId);
    if (!target) return;
    const now = Date.now();
    const updatedInsp: Inspeccion = {
      ...target,
      piezas: [
        ...target.piezas,
        {
          id: `pz_${now}`,
          nombre,
          referencia,
          estado: 'pendiente',
          precios: initialQuote ? [{ ...initialQuote, id: `q_${now}` }] : [],
        },
      ],
    };
    setInspecciones((prev) =>
      prev.map((i) => (i.id === inspId ? updatedInsp : i))
    );
    runCloud(saveInspeccionCloud(updatedInsp));
    showToast(lang === 'en' ? 'Part added to inspection.' : 'Pieza añadida a la inspección.');
  };

  const handleConfirmPeritacion = (payload: PeritacionImportConfirmPayload) => {
    const now = Date.now();
    const newPiezas: PiezaInspeccion[] = payload.piezas.map((p, idx) => ({
      id: `pz_${now}_${idx}`,
      nombre: p.nombre,
      referencia: p.referencia,
      precioPerito: p.precioPerito,
      nota: p.nota,
      estado: 'pendiente',
      precios: [],
    }));

    if (payload.mode === 'merge' && payload.targetInspId) {
      const target = inspecciones.find((insp) => insp.id === payload.targetInspId);
      if (target) {
        const mergedInsp: Inspeccion = {
          ...target,
          marca: target.marca || payload.vehiculo.marca,
          bastidor: target.bastidor || payload.vehiculo.bastidor,
          fechaMatriculacion:
            target.fechaMatriculacion || payload.vehiculo.fechaMatriculacion,
          cliente:
            target.cliente && target.cliente !== '—'
              ? target.cliente
              : payload.vehiculo.cliente,
          seguro: payload.seguro
            ? {
                ...target.seguro,
                ...payload.seguro,
              }
            : target.seguro,
          piezas: [...target.piezas, ...newPiezas],
        };
        setInspecciones((prev) =>
          prev.map((insp) => (insp.id === target.id ? mergedInsp : insp))
        );
        runCloud(saveInspeccionCloud(mergedInsp));
      }
    } else {
      const created: Inspeccion = {
        id: `insp_${now}`,
        matricula: payload.vehiculo.matricula,
        marca: payload.vehiculo.marca,
        cliente: payload.vehiculo.cliente,
        bastidor: payload.vehiculo.bastidor,
        fechaMatriculacion: payload.vehiculo.fechaMatriculacion,
        creada: isoDaysAgo(0),
        anotadoPor: operatorName || 'Taller',
        seguro: payload.seguro,
        piezas: newPiezas,
      };
      setInspecciones((prev) => [created, ...prev]);
      runCloud(saveInspeccionCloud(created));
    }

    if (payload.hojaTrabajo) {
      setHojas((prev) => [payload.hojaTrabajo!, ...prev]);
      runCloud(saveHojaCloud(payload.hojaTrabajo));
    }

    cambiarSeccion('inspecciones');
    setSearchQuery('');
    setFocusedPlate(payload.vehiculo.matricula);

    const partsTxt =
      lang === 'en'
        ? `${newPiezas.length} ${newPiezas.length === 1 ? 'part' : 'parts'}`
        : `${newPiezas.length} ${newPiezas.length === 1 ? 'pieza' : 'piezas'}`;
    const hojaTxt = payload.hojaTrabajo
      ? lang === 'en'
        ? ' + Work order created'
        : ' + Hoja de trabajo creada'
      : '';

    showToast(
      payload.mode === 'merge'
        ? lang === 'en'
          ? `Added ${partsTxt} to ${payload.vehiculo.matricula}${hojaTxt}.`
          : `Añadidas ${partsTxt} a ${payload.vehiculo.matricula}${hojaTxt}.`
        : lang === 'en'
        ? `Appraisal imported for ${payload.vehiculo.matricula} (${partsTxt})${hojaTxt}.`
        : `Peritación importada para ${payload.vehiculo.matricula} (${partsTxt})${hojaTxt}.`
    );
  };

  if (surface === 'landing') {
    return (
      <>
        <LandingPage
          lang={lang}
          onChangeLang={setLang}
          currentPlan={plan}
          account={account}
          cloudEnabled={isSupabaseConfigured()}
          onEnterApp={() => {
            setSurface('app');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onOpenPayment={(targetPlan, cycle) =>
            openPaymentScreen(targetPlan, cycle, 'landing')
          }
          onAuthComplete={async ({
            mode,
            email,
            password,
            workshopName,
            operatorName: opName,
            plan: chosenPlan,
            goToPayment,
          }) => {
            if (isSupabaseConfigured()) {
              if (mode === 'signin') {
                await signInSupabase(email, password);
                setAccount((prev) => ({
                  ...prev,
                  signedIn: true,
                  email,
                }));
                setSurface('app');
                window.scrollTo({ top: 0, behavior: 'auto' });
                await syncFromCloud(true);
                showToast(
                  lang === 'en'
                    ? `Signed in to Supabase as ${email}.`
                    : `Sesión iniciada en Supabase como ${email}.`
                );
                return;
              } else {
                const { session, needsConfirmation } = await signUpSupabase(
                  email,
                  password,
                  { workshopName, operatorName: opName }
                );
                setPlan(chosenPlan);
                setOperatorName(opName);
                setAccount({
                  signedIn: Boolean(session),
                  email,
                  workshopName,
                });
                if (needsConfirmation) {
                  showToast(
                    lang === 'en'
                      ? 'Account created — check your email to confirm before signing in.'
                      : 'Cuenta creada — revisa tu correo para confirmarla antes de entrar.'
                  );
                  return;
                }
                if (goToPayment) {
                  openPaymentScreen(chosenPlan, billingCycle, 'landing');
                  return;
                }
                setSurface('app');
                window.scrollTo({ top: 0, behavior: 'auto' });
                await syncFromCloud(true);
                showToast(
                  lang === 'en'
                    ? `Welcome to ${workshopName} (${getPlanLabel(chosenPlan, lang)}).`
                    : `Bienvenido a ${workshopName} (${getPlanLabel(chosenPlan, lang)}).`
                );
                return;
              }
            }

            // Local demo fallback when Supabase is disabled (e.g. offline preview)
            if (mode === 'signup') {
              setPlan(chosenPlan);
              setOperatorName(opName);
              setAccount({
                signedIn: true,
                email,
                workshopName,
              });
              if (goToPayment) {
                openPaymentScreen(chosenPlan, billingCycle, 'landing');
                return;
              }
              setSurface('app');
              window.scrollTo({ top: 0, behavior: 'auto' });
              showToast(
                lang === 'en'
                  ? `Welcome to ${workshopName} (${getPlanLabel(chosenPlan, lang)}).`
                  : `Bienvenido a ${workshopName} (${getPlanLabel(chosenPlan, lang)}).`
              );
            } else {
              setAccount((prev) => ({
                ...prev,
                signedIn: true,
                email,
              }));
              setSurface('app');
              window.scrollTo({ top: 0, behavior: 'auto' });
              showToast(
                lang === 'en'
                  ? `Signed in as ${email}.`
                  : `Sesión iniciada como ${email}.`
              );
            }
          }}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 px-5 py-2.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-medium shadow-lg animate-fade-in no-print"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  if (surface === 'payment') {
    return (
      <>
        <PaymentScreen
          lang={lang}
          onChangeLang={setLang}
          initialPlan={paymentContext.plan}
          initialCycle={paymentContext.cycle}
          currentPlan={plan}
          account={account}
          returnTarget={paymentContext.returnTarget}
          onBack={() => {
            setSurface(paymentContext.returnTarget);
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
        />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 px-5 py-2.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-medium shadow-lg animate-fade-in no-print"
          >
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen flex bg-[var(--bg)] text-[var(--ink)]">
      <Sidebar
        active={active}
        onSelect={(s) => handleNavigate(s)}
        counts={counts}
        operatorName={operatorName}
        lang={lang}
        theme={theme}
        plan={plan}
        cloudSynced={cloudSynced}
        signedInEmail={account.email}
        onCycleTheme={cycleTheme}
        onOpenLanding={() => {
          setSurface('landing');
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        onOpenPayment={(targetPlan) =>
          openPaymentScreen(targetPlan ?? plan, billingCycle, 'app')
        }
        onSignOut={handleSignOut}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          active={active}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onHome={() => handleNavigate('inicio')}
          lang={lang}
        />

        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {/* Atrás: arriba a la izquierda del contenido, bajo el menú */}
          {(active !== 'inicio' || pasosAtras > 0) && (
            <button
              type="button"
              onClick={goBack}
              className="no-print -mt-2 sm:-mt-4 mb-2 -ml-2 flex w-fit items-center gap-1.5 h-7 pl-2 pr-2.5 rounded-full text-[13px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--surface-hover)] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={2.2} />
              {lang === 'en' ? 'Back' : 'Atrás'}
            </button>
          )}
          {active === 'inicio' && (
            <InicioView
              onNewInspection={() => setSheet({ type: 'insp' })}
              inspecciones={inspecciones}
              pedidos={pedidos}
              hojas={hojas}
              citas={citas}
              ubicaciones={ubicaciones}
              searchQuery={searchQuery}
              density={density}
              lang={lang}
              onNavigate={handleNavigate}
              onOpenVehicle={(p) => setDossierPlate(normalizePlate(p))}
              onEditCita={(cita) => setSheet({ type: 'cita', editing: cita })}
            />
          )}

          {active === 'inspecciones' && (
            <InspeccionesView
              inspecciones={inspecciones}
              proveedores={proveedores}
              ubicaciones={ubicaciones}
              searchQuery={searchQuery}
              focusedPlate={focusedPlate}
              density={density}
              lang={lang}
              plan={plan}
              onAddQuote={handleAddQuote}
              onOrderPart={handleOrderPart}
              onAddPartToInsp={handleAddPartToInsp}
              onDeleteInsp={(id) =>
                eliminarConDeshacer(inspecciones, id, setInspecciones, deleteInspeccionCloud, saveInspeccionCloud,
                  lang === 'en' ? 'Inspection removed.' : 'Inspección eliminada.')
              }
              onOpenNewInsp={() => setSheet({ type: 'insp' })}
              onOpenImportPdf={handleRequestPdfImport}
              onOpenVehicle={(p) => setDossierPlate(normalizePlate(p))}
            />
          )}

          {active === 'pedidos' && (
            <PedidosView
              pedidos={pedidos}
              proveedores={proveedores}
              ubicaciones={ubicaciones}
              searchQuery={searchQuery}
              density={density}
              lang={lang}
              onMarkReceived={(id) => {
                const target = pedidos.find((p) => p.id === id);
                if (!target) return;
                const updated: Pedido = {
                  ...target,
                  estado: 'recibido',
                  fechaRecibido: isoDaysAgo(0),
                };
                setPedidos((prev) => prev.map((p) => (p.id === id ? updated : p)));
                runCloud(savePedidoCloud(updated));
                showToast(
                  lang === 'en' ? 'Part marked as received.' : 'Pieza marcada como recibida.'
                );
              }}
              onReopenOrder={(id) => {
                const target = pedidos.find((p) => p.id === id);
                if (!target) return;
                const updated: Pedido = {
                  ...target,
                  estado: 'pedido',
                  fechaRecibido: undefined,
                };
                setPedidos((prev) => prev.map((p) => (p.id === id ? updated : p)));
                runCloud(savePedidoCloud(updated));
                showToast(
                  lang === 'en' ? 'Order reopened.' : 'Pedido devuelto a En camino.'
                );
              }}
              onDeleteOrder={(id) =>
                eliminarConDeshacer(pedidos, id, setPedidos, deletePedidoCloud, savePedidoCloud,
                  lang === 'en' ? 'Order deleted.' : 'Pedido eliminado.')
              }
              onOpenNewOrder={() => setSheet({ type: 'order' })}
              onOpenVehicle={(p) => setDossierPlate(normalizePlate(p))}
              onToast={showToast}
            />
          )}

          {active === 'trabajos' && (
            <TrabajosView
              hojas={hojas}
              ubicaciones={ubicaciones}
              searchQuery={searchQuery}
              lang={lang}
              onOpenNewHoja={() => setSheet({ type: 'hoja', editing: null })}
              onEditHoja={(h) => setSheet({ type: 'hoja', editing: h })}
              onOpenVehicle={(p) => setDossierPlate(normalizePlate(p))}
              onToggleComplete={(id) => {
                const target = hojas.find((h) => h.id === id);
                if (!target) return;
                const updated: HojaTrabajo = {
                  ...target,
                  estado: target.estado === 'abierta' ? 'terminada' : 'abierta',
                  fechaTerminada:
                    target.estado === 'abierta' ? isoDaysAgo(0) : undefined,
                };
                setHojas((prev) => prev.map((h) => (h.id === id ? updated : h)));
                runCloud(saveHojaCloud(updated));
                showToast(
                  lang === 'en' ? 'Work order updated.' : 'Estado de la hoja actualizado.'
                );
              }}
              onDeleteHoja={(id) =>
                eliminarConDeshacer(hojas, id, setHojas, deleteHojaCloud, saveHojaCloud,
                  lang === 'en' ? 'Work order removed.' : 'Hoja eliminada.')
              }
            />
          )}

          {active === 'calendario' && (
            <CalendarioView
              citas={citas}
              searchQuery={searchQuery}
              focusDate={calendarFocusDate}
              workshopName={account.workshopName}
              lang={lang}
              onOpenNewCita={(defaultDate, defaultHora) =>
                setSheet({ type: 'cita', defaultDate, defaultHora, editing: null })
              }
              onEditCita={(cita) => setSheet({ type: 'cita', editing: cita })}
              onCreateInspectionFromCita={(cita) =>
                setSheet({
                  type: 'insp',
                  prefill: {
                    matricula: cita.matricula,
                    marca: cita.marca,
                    cliente: cita.cliente !== '—' ? cita.cliente : '',
                  },
                })
              }
              onOpenVehicle={(p) => setDossierPlate(normalizePlate(p))}
              onDeleteCita={(id) =>
                eliminarConDeshacer(citas, id, setCitas, deleteCitaCloud, saveCitaCloud,
                  lang === 'en' ? 'Appointment removed.' : 'Cita eliminada.')
              }
            />
          )}

          {active === 'analisis' &&
            (plan === 'starter' ? (
              <ProUpgradeGate
                lang={lang}
                feature="analytics"
                onUpgrade={() =>
                  openPaymentScreen('pro', billingCycle, 'app', 'analytics')
                }
              />
            ) : (
              <AnalisisView
                onExport={exportarAnalisis}
                pedidos={pedidos}
                inspecciones={inspecciones}
                hojas={hojas}
                searchQuery={searchQuery}
                density={density}
                lang={lang}
              />
            ))}

          {active === 'ajustes' && (
            <AjustesView
              theme={theme}
              onChangeTheme={(next) => {
                setTheme(next);
                showToast(
                  lang === 'en' ? 'Color palette updated.' : 'Paleta de color actualizada.'
                );
              }}
              density={density}
              onChangeDensity={setDensity}
              lang={lang}
              onChangeLang={setLang}
              operatorName={operatorName}
              onChangeOperator={(name) => {
                setOperatorName(name);
                showToast(
                  lang === 'en'
                    ? `Active operator: ${name || 'Unset'}`
                    : `Operario guardado: ${name || 'Sin nombre'}`
                );
              }}
              backups={backups}
              onCreateBackup={handleCreateBackup}
              onRestoreBackup={(id) => {
                const snap = backups.find((b) => b.id === id);
                if (!snap) return;
                const currentSnapshot = { pedidos, inspecciones, hojas };
                if (canSyncCloud()) {
                  if (!cloudSynced) {
                    showToast(
                      lang === 'en'
                        ? 'Not restored: the workshop data hasn’t loaded. Sync first.'
                        : 'No se ha restaurado: los datos del taller no se han cargado. Sincroniza primero.'
                    );
                    return;
                  }
                  const vacia =
                    snap.payload.pedidos.length === 0 &&
                    snap.payload.inspecciones.length === 0 &&
                    snap.payload.hojas.length === 0;
                  const hayDatos =
                    pedidos.length > 0 || inspecciones.length > 0 || hojas.length > 0;
                  if (vacia && hayDatos) {
                    showToast(
                      lang === 'en'
                        ? 'This backup is empty. It hasn’t been restored, so your data stays as it is.'
                        : 'Esta copia está vacía. No se ha restaurado para no dejar el taller sin datos.'
                    );
                    return;
                  }
                  showToast(lang === 'en' ? 'Restoring backup…' : 'Restaurando copia…');
                  restoreBackupCloud(snap, currentSnapshot)
                    .then(() => syncFromCloud(true))
                    .then(() =>
                      showToast(
                        lang === 'en' ? 'Backup restored.' : 'Copia de seguridad restaurada.'
                      )
                    )
                    .catch(() => {
                      showToast(
                        lang === 'en'
                          ? 'The backup couldn’t be restored. If anything changed, you have the “before restoring” backup.'
                          : 'No se pudo restaurar la copia. Si algo cambió, tienes la copia «antes de restaurar».'
                      );
                      void syncFromCloud(true);
                    });
                  return;
                }
                setPedidos(snap.payload.pedidos);
                setInspecciones(snap.payload.inspecciones);
                setHojas(snap.payload.hojas);
                if (snap.payload.citas.length > 0) setCitas(snap.payload.citas);
                if (snap.payload.ubicaciones) {
                  setUbicaciones(snap.payload.ubicaciones);
                }
                showToast(
                  lang === 'en' ? 'Backup restored.' : 'Copia de seguridad restaurada.'
                );
              }}
              onResetDemo={
                canSyncCloud()
                  ? undefined
                  : () => {
                setInspecciones(INITIAL_INSPECCIONES);
                setPedidos(INITIAL_PEDIDOS);
                setHojas(INITIAL_HOJAS);
                setCitas(INITIAL_CITAS);
                setUbicaciones(INITIAL_UBICACIONES);
                showToast(
                  lang === 'en'
                    ? 'Sample workshop data restored.'
                    : 'Datos de demostración restaurados.'
                );
                    }
              }
              cloudSynced={cloudSynced}
              sesionIniciada={canSyncCloud()}
              signedInEmail={account.email}
              onSyncNow={() => void syncFromCloud(false)}
              onSignOut={handleSignOut}
            />
          )}

          {active === 'soporte' && (
            <SoporteView
              lang={lang}
              searchQuery={searchQuery}
              plan={plan}
              operatorName={operatorName}
              workshopName={account.workshopName}
              signedInEmail={account.email}
              cloudSynced={cloudSynced}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      {/* Unified Vehicle Dossier Slide-Over */}
      {dossierPlate && (
        <VehiculoSheet
          plate={dossierPlate}
          inspecciones={inspecciones}
          pedidos={pedidos}
          hojas={hojas}
          citas={citas}
          ubicaciones={ubicaciones}
          workshopName={account.workshopName}
          lang={lang}
          suspended={Boolean(sheet)}
          onClose={() => setDossierPlate(null)}
          onSaveUbicacion={handleSaveUbicacion}
          onNavigate={handleNavigate}
          onCreateInspection={(prefill) => {
            setDossierPlate(null);
            setSheet({ type: 'insp', prefill });
          }}
          onCreateWorkOrder={(prefill) => {
            setDossierPlate(null);
            setSheet({ type: 'hoja', editing: null, prefill });
          }}
          onCreateAppointment={(prefill) => {
            setDossierPlate(null);
            setSheet({ type: 'cita', editing: null, prefill });
          }}
          onEditHoja={(h) => setSheet({ type: 'hoja', editing: h })}
          onEditCita={(cita) => setSheet({ type: 'cita', editing: cita })}
          onToast={showToast}
        />
      )}

      {/* Creation & Edit Slide-Over Sheets */}
      {sheet?.type === 'insp' && (
        <NewInspectionSheet
          lang={lang}
          operatorName={operatorName}
          proveedores={proveedores}
          prefill={sheet.prefill}
          onClose={() => setSheet(null)}
          onOpenImportPdf={() => {
            setSheet(null);
            handleRequestPdfImport();
          }}
          onSubmit={(insp) => {
            setInspecciones((prev) => [insp, ...prev]);
            runCloud(saveInspeccionCloud(insp));
            setDossierPlate(null);
            cambiarSeccion('inspecciones');
            setFocusedPlate(insp.matricula);
            showToast(
              lang === 'en'
                ? `Inspection logged for ${insp.matricula}.`
                : `Inspección creada para ${insp.matricula}.`
            );
          }}
        />
      )}

      {sheet?.type === 'import-pdf' && (
        <PeritacionImportSheet
          lang={lang}
          operatorName={operatorName}
          existingInspections={inspecciones}
          onClose={() => setSheet(null)}
          onConfirm={handleConfirmPeritacion}
        />
      )}

      {sheet?.type === 'order' && (
        <NewOrderSheet
          lang={lang}
          operatorName={operatorName}
          proveedores={proveedores}
          onClose={() => setSheet(null)}
          onSubmit={(order) => {
            setPedidos((prev) => [order, ...prev]);
            runCloud(savePedidoCloud(order));
            setDossierPlate(null);
            cambiarSeccion('pedidos');
            showToast(
              lang === 'en'
                ? `Order logged for ${order.matricula}.`
                : `Pedido registrado para ${order.matricula}.`
            );
          }}
        />
      )}

      {sheet?.type === 'hoja' && (
        <WorkOrderSheet
          lang={lang}
          operatorName={operatorName}
          initialHoja={sheet.editing}
          prefill={sheet.prefill}
          ubicaciones={ubicaciones}
          onClose={() => setSheet(null)}
          onSubmit={(hoja) => {
            setHojas((prev) => {
              const exists = prev.some((h) => h.id === hoja.id);
              return exists
                ? prev.map((h) => (h.id === hoja.id ? hoja : h))
                : [hoja, ...prev];
            });
            if (hoja.ubicacion || hoja.llave) {
              const normPlate = normalizePlate(hoja.matricula);
              setUbicaciones((prev) => ({
                ...prev,
                [normPlate]: {
                  matricula: normPlate,
                  ubicacion: hoja.ubicacion || prev[normPlate]?.ubicacion || '',
                  llave: hoja.llave || prev[normPlate]?.llave || '',
                  telefonoCliente: prev[normPlate]?.telefonoCliente,
                  updatedAt: isoDaysAgo(0),
                },
              }));
            }
            runCloud(saveHojaCloud(hoja));
            setDossierPlate(null);
            cambiarSeccion('trabajos');
            showToast(
              lang === 'en'
                ? `Work order saved for ${hoja.matricula}.`
                : `Hoja de trabajo guardada (${hoja.matricula}).`
            );
          }}
        />
      )}

      {sheet?.type === 'cita' && (
        <AppointmentSheet
          lang={lang}
          defaultDate={sheet.defaultDate}
          defaultHora={sheet.defaultHora}
          initialCita={sheet.editing}
          prefill={sheet.prefill}
          onClose={() => setSheet(null)}
          onSubmit={(cita) => {
            const exists = citas.some((c) => c.id === cita.id);
            setCitas((prev) =>
              exists ? prev.map((c) => (c.id === cita.id ? cita : c)) : [...prev, cita]
            );
            runCloud(saveCitaCloud(cita));
            setCalendarFocusDate(cita.fecha);
            showToast(
              exists
                ? lang === 'en'
                  ? `Appointment updated for ${cita.matricula}.`
                  : `Cita actualizada (${cita.matricula} · ${cita.hora}).`
                : lang === 'en'
                ? `Appointment scheduled for ${cita.matricula}.`
                : `Cita programada (${cita.matricula} · ${cita.hora}).`
            );
          }}
          onDelete={(id) =>
            eliminarConDeshacer(citas, id, setCitas, deleteCitaCloud, saveCitaCloud,
              lang === 'en' ? 'Appointment removed.' : 'Cita eliminada.')
          }
          onCreateInspection={(cita) => {
            setDossierPlate(null);
            setSheet({
              type: 'insp',
              prefill: {
                matricula: cita.matricula,
                marca: cita.marca,
                cliente: cita.cliente !== '—' ? cita.cliente : '',
              },
            });
          }}
        />
      )}

      {/* Pro Upgrade Modal for PDF Appraisal Import */}
      {pdfUpgradeModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setPdfUpgradeModalOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-2xl">
            <ProUpgradeGate
              lang={lang}
              feature="pdf-import"
              onDismiss={() => setPdfUpgradeModalOpen(false)}
              onUpgrade={() => {
                setPdfUpgradeModalOpen(false);
                openPaymentScreen('pro', billingCycle, 'app', 'pdf-import');
              }}
            />
          </div>
        </div>
      )}

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 flex items-center justify-between gap-4 px-5 py-2.5 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-medium shadow-lg animate-fade-in no-print"
        >
          <span>{toast}</span>
          {toastAccion && (
            <button
              type="button"
              onClick={() => {
                const fn = toastAccion.fn;
                setToastAccion(null);
                fn();
              }}
              className="shrink-0 -my-1 px-2.5 py-1 rounded-full font-semibold text-[var(--accent)] hover:bg-white/10 underline-offset-2 hover:underline"
            >
              {toastAccion.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
