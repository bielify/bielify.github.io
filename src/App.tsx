import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, MessageCircle, RotateCcw, Send, X } from 'lucide-react';
import { AjustesView } from './components/AjustesView';
import { AnalisisView, buildAnalyticsCsv } from './components/AnalisisView';
import { CabeceraBackProvider } from './components/CabeceraPagina';
import { CalendarioView } from './components/CalendarioView';
import { InicioView } from './components/InicioView';
import { InspeccionesView } from './components/InspeccionesView';
import { LandingPage } from './components/LandingPage';
import { LegalPage } from './components/LegalPage';
import { Matricula } from './components/Matricula';
import { PaymentScreen } from './components/PaymentScreen';
import {
  getLegalHref,
  getSiteBasePath,
  LegalSlug,
  parseLegalSlugFromLocation,
} from './data/legal';
import { PedidosView } from './components/PedidosView';
import {
  PeritacionImportConfirmPayload,
  PeritacionImportSheet,
} from './components/PeritacionImportSheet';
import { TipKitHandle, TipKitProvider, TipLiveContext } from './tipkit';
import { InteractiveTour } from './components/InteractiveTour';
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
import {
  createDemoWorkshopData,
  daysSince,
  INITIAL_PROVEEDORES,
  isoDaysAgo,
} from './data/seedData';
import {
  clearPayrollConfig,
  ConfigNomina,
  DEFAULT_PAYROLL_RATES,
  hasPayrollConfigData,
  isDefaultPayrollConfig,
  loadPayrollConfig,
  sanitizePayrollConfig,
  savePayrollConfig,
} from './data/payroll';
import {
  addTechnicianToState,
  clearWorkshopTechniciansState,
  getActiveWorkshopTechnicians,
  loadWorkshopTechniciansState,
  removeTechnicianFromState,
  sanitizeTechniciansState,
  saveWorkshopTechniciansState,
  WorkshopTechniciansState,
} from './utils/techniciansStore';
import {
  buildShopPreset,
  loadWorkshopConfig,
  saveWorkshopConfig,
} from './utils/workshopConfig';
import { getHojaRoleEntries } from './utils/workOrderRoles';
import { todayMadridIso } from './utils/madridDate';
import {
  canSyncCloud,
  createBackupCloud,
  deleteCitaCloud,
  deleteHojaCloud,
  deleteInspeccionCloud,
  deletePedidoCloud,
  getCurrentWorkshop,
  getStoredSession,
  hasValidSession,
  isSupabaseConfigured,
  loadAllWorkshopData,
  loadStoredSession,
  redeemPromoCodeCloud,
  refreshSupabaseSession,
  restoreBackupCloud,
  saveCitaCloud,
  saveHojaCloud,
  saveInspeccionCloud,
  savePedidoCloud,
  saveWorkshopSettingsCloud,
  setOnSessionExpired,
  signInSupabase,
  signOutSupabase,
  signUpSupabase,
  startWorkshopTrialCloud,
  updateInspeccionPhotosCloud,
} from './services/supabase';
import {
  AppSurface,
  BackupSnapshot,
  BillingCycle,
  CitaCalendario,
  ConfigTaller,
  CotizacionProveedor,
  DensityMode,
  HojaTrabajo,
  Inspeccion,
  Lang,
  NavSection,
  Pedido,
  PiezaInspeccion,
  PiezaTrabajo,
  PlanId,
  Proveedor,
  ThemeId,
  UbicacionVehiculo,
  WorkshopAccount,
} from './types/bielify';
import {
  buildClientWhatsAppTemplates,
  buildSupplierOrderWaMessage,
  buildWhatsAppUrl,
  downloadTextFile,
  normalizePhoneForWa,
  normalizePlate,
} from './utils/companion';
import {
  buildKnownVehicles,
  findUbicacionByPlate,
  mapInspectionPartsToWorkOrderParts,
  upsertUbicacionByPlate,
} from './utils/vehicles';
import {
  getPendingPartsForWorkOrder,
  pendingPartReasonLabel,
  PendingWorkOrderPart,
  resolveCustomerContactForPlate,
  resolveReviewPartsTarget,
} from './utils/workOrderFinish';

const STORAGE_KEY =
  import.meta.env.VITE_BIELIFY_DEMO === '1'
    ? 'bielify_demo_v2'
    : 'bielify_redesign_v2';
const TOUR_DONE_KEY = 'bielify_tour_done_v1';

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

const CURRENT_SEED_VERSION = 5;

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      const mergedAccount: WorkshopAccount = {
        ...DEFAULT_ACCOUNT,
        ...(parsed.account ?? {}),
      };
      // Never overwrite data belonging to a signed-in real account.
      const shouldSeedDemo =
        !mergedAccount.signedIn &&
        ((parsed.seedVersion ?? 0) < CURRENT_SEED_VERSION ||
          ((parsed.inspecciones?.length ?? 0) === 0 &&
            (parsed.pedidos?.length ?? 0) === 0 &&
            (parsed.hojas?.length ?? 0) === 0 &&
            (parsed.citas?.length ?? 0) === 0));

      if (shouldSeedDemo) {
        const demo = createDemoWorkshopData();
        return {
          seedVersion: CURRENT_SEED_VERSION,
          inspecciones: demo.inspecciones,
          pedidos: demo.pedidos,
          hojas: demo.hojas,
          citas: demo.citas,
          ubicaciones: demo.ubicaciones,
          theme: 'stone',
          density: 'comfortable',
          lang: parsed.lang ?? 'es',
          operatorName: parsed.operatorName ?? 'Javi',
          plan: 'pro',
          billingCycle: 'monthly',
          account: mergedAccount,
        };
      }

      return {
        seedVersion: CURRENT_SEED_VERSION,
        inspecciones: parsed.inspecciones ?? [],
        pedidos: parsed.pedidos ?? [],
        hojas: parsed.hojas ?? [],
        citas: parsed.citas ?? [],
        ubicaciones: parsed.ubicaciones ?? {},
        theme: 'stone',
        density: 'comfortable',
        lang: parsed.lang ?? 'es',
        operatorName: parsed.operatorName ?? 'Javi',
        plan: 'pro',
        billingCycle: 'monthly',
        account: mergedAccount,
      };
    }
  } catch {
    // Fallback to fresh 7-car demo state
  }
  const demo = createDemoWorkshopData();
  return {
    seedVersion: CURRENT_SEED_VERSION,
    inspecciones: demo.inspecciones,
    pedidos: demo.pedidos,
    hojas: demo.hojas,
    citas: demo.citas,
    ubicaciones: demo.ubicaciones,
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
  const [legalSlug, setLegalSlug] = useState<LegalSlug | null>(() =>
    parseLegalSlugFromLocation()
  );

  useEffect(() => {
    const syncLegalFromUrl = () => {
      setLegalSlug(parseLegalSlugFromLocation());
    };
    window.addEventListener('popstate', syncLegalFromUrl);
    window.addEventListener('hashchange', syncLegalFromUrl);
    return () => {
      window.removeEventListener('popstate', syncLegalFromUrl);
      window.removeEventListener('hashchange', syncLegalFromUrl);
    };
  }, []);

  const openLegalPage = (slug: LegalSlug) => {
    setLegalSlug(slug);
    try {
      const targetHref = getLegalHref(slug);
      if (window.location.protocol === 'file:') {
        window.location.hash = targetHref;
      } else {
        window.history.pushState({ legalSlug: slug }, '', targetHref);
      }
    } catch {
      // Ignore history API restrictions in sandboxed iframes
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const closeLegalPage = () => {
    setLegalSlug(null);
    try {
      if (window.location.protocol === 'file:') {
        window.location.hash = '';
      } else {
        const base = getSiteBasePath();
        window.history.pushState({}, '', base ? `${base}/` : '/');
      }
    } catch {
      // Ignore history API restrictions in sandboxed iframes
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const [active, setActive] = useState<NavSection>('inicio');
  const [searchQuery, setSearchQuery] = useState('');
  const [focusedPlate, setFocusedPlate] = useState<string | undefined>(undefined);
  const [dossierPlate, setDossierPlate] = useState<string | null>(null);
  const [calendarFocusDate, setCalendarFocusDate] = useState<string | undefined>(undefined);
  const [pedidosInitialFilter, setPedidosInitialFilter] = useState<
    'por-enviar' | 'pendientes' | undefined
  >(undefined);
  const [pedidosFilterSeq, setPedidosFilterSeq] = useState<number>(0);
  const [pendingSentConfirm, setPendingSentConfirm] = useState<Pedido[] | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);

  const [inspecciones, setInspecciones] = useState<Inspeccion[]>(initial.inspecciones);
  const [pedidos, setPedidos] = useState<Pedido[]>(initial.pedidos);
  const [hojas, setHojas] = useState<HojaTrabajo[]>(initial.hojas);
  const [citas, setCitas] = useState<CitaCalendario[]>(initial.citas);
  const [ubicaciones, setUbicaciones] = useState<Record<string, UbicacionVehiculo>>(
    initial.ubicaciones ?? {}
  );
  const [proveedores, setProveedores] = useState<Proveedor[]>(INITIAL_PROVEEDORES);
  const [backups, setBackups] = useState<BackupSnapshot[]>([]);

  // Live merged list of every supplier in the workshop DB (catalog + pedidos + inspection quotes)
  const allProveedores = useMemo<Proveedor[]>(() => {
    const fold = (s: string) =>
      s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();

    const byKey = new Map<string, { item: Proveedor; count: number }>();

    const touch = (nombre: string, bump: number, meta?: Partial<Proveedor>) => {
      const clean = (nombre || '').trim();
      if (!clean) return;
      const key = fold(clean);
      const existing = byKey.get(key);
      if (existing) {
        existing.count += bump;
        if (!existing.item.telefono && meta?.telefono) existing.item.telefono = meta.telefono;
      } else {
        byKey.set(key, {
          item: {
            nombre: clean,
            telefono: meta?.telefono || '',
          },
          count: bump,
        });
      }
    };

    for (const p of pedidos) touch(p.proveedor, 2);
    for (const insp of inspecciones) {
      for (const pz of insp.piezas) {
        for (const qt of pz.precios) touch(qt.proveedor, 1);
      }
    }
    for (const pr of proveedores) touch(pr.nombre, 0, pr);

    return Array.from(byKey.values())
      .sort((a, b) => b.count - a.count || a.item.nombre.localeCompare(b.item.nombre, 'es'))
      .map((entry) => entry.item);
  }, [proveedores, pedidos, inspecciones]);

  const [techStoreState, setTechStoreState] = useState<WorkshopTechniciansState>(() =>
    loadWorkshopTechniciansState()
  );
  const activeTechnicians = useMemo(
    () => getActiveWorkshopTechnicians(hojas, techStoreState),
    [hojas, techStoreState]
  );

  const [workshopConfig, setWorkshopConfig] = useState<ConfigTaller>(() =>
    loadWorkshopConfig()
  );
  const handleChangeWorkshopConfig = (next: ConfigTaller) => {
    setWorkshopConfig(next);
    saveWorkshopConfig(next, getCurrentWorkshop()?.id);
  };

  const [payrollConfig, setPayrollConfig] = useState<ConfigNomina>(() =>
    loadPayrollConfig()
  );
  const [settingsCloudSynced, setSettingsCloudSynced] = useState(false);
  const [payrollSyncing, setPayrollSyncing] = useState(false);
  const payrollSaveTimerRef = useRef<number | null>(null);
  const pendingCloudWritesRef = useRef<number>(0);
  const cloudWriteEpochRef = useRef<number>(0);
  const resyncAfterWriteRef = useRef<boolean>(false);
  const autoBackupInFlightRef = useRef<string | null>(null);

  const [theme] = useState<ThemeId>('stone');
  const [density] = useState<DensityMode>('comfortable');
  const setTheme = (_next: ThemeId) => {};
  const setDensity = (_next: DensityMode) => {};
  const [lang, setLang] = useState<Lang>(initial.lang);
  const [showHints, setShowHints] = useState<boolean>(() => {
    try {
      return localStorage.getItem('bielify_show_hints_v1') !== '0';
    } catch {
      return true;
    }
  });
  const handleSetShowHints = (next: boolean) => {
    setShowHints(next);
    try {
      localStorage.setItem('bielify_show_hints_v1', next ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
    showToast(
      next
        ? lang === 'en'
          ? 'Help & learning tips enabled.'
          : 'Consejos de ayuda activados.'
        : lang === 'en'
        ? 'Help & learning tips hidden. You can re-enable them anytime in Settings.'
        : 'Consejos de ayuda ocultos. Puedes volver a activarlos cuando quieras en Ajustes.'
    );
  };
  const [showUrgentAlerts, setShowUrgentAlerts] = useState<boolean>(() => {
    try {
      return localStorage.getItem('bielify_show_urgent_alerts_v1') !== '0';
    } catch {
      return true;
    }
  });
  const handleSetShowUrgentAlerts = (next: boolean) => {
    setShowUrgentAlerts(next);
    try {
      localStorage.setItem('bielify_show_urgent_alerts_v1', next ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
    showToast(
      next
        ? lang === 'en'
          ? 'Urgent delay & quote alerts enabled.'
          : 'Avisos urgentes activados.'
        : lang === 'en'
        ? 'Urgent delay & quote alerts hidden. You can re-enable them anytime in Settings.'
        : 'Avisos urgentes ocultos. Puedes volver a activarlos cuando quieras en Ajustes.'
    );
  };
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
  const handleCloseTour = () => {
    setTourOpen(false);
    try {
      localStorage.setItem(TOUR_DONE_KEY, '1');
    } catch {
      // Ignore storage write errors
    }
  };

  const handleResetDemo = () => {
    const sample = createDemoWorkshopData();
    setInspecciones(sample.inspecciones);
    setPedidos(sample.pedidos);
    setHojas(sample.hojas);
    setCitas(sample.citas);
    setUbicaciones(sample.ubicaciones);
    setSearchQuery('');
    setFocusedPlate(undefined);
    setDossierPlate(null);
    setCalendarFocusDate(undefined);
    setSheet(null);
    showToast(
      lang === 'en'
        ? 'Demo reset with 7 example cars.'
        : 'Demo reiniciada con 7 coches de ejemplo.'
    );
  };

  const handleLoadExampleCar = () => {
    handleResetDemo();
  };

  const handleClearDemo = () => {
    setInspecciones([]);
    setPedidos([]);
    setHojas([]);
    setCitas([]);
    setUbicaciones({});
    showToast(
      lang === 'en'
        ? 'Workspace cleared — ready for your own cars.'
        : 'Taller vaciado — listo para tus propios coches.'
    );
  };

  // Active slide-over sheet state
  const [sheet, setSheet] = useState<
    | null
    | {
        type: 'insp';
        editing?: Inspeccion | null;
        prefill?: {
          matricula?: string;
          marca?: string;
          cliente?: string;
          telefono?: string;
        };
      }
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
          piezas?: PiezaTrabajo[];
          departamento?: 'carroceria' | 'mecanica';
        };
      }
    | {
        type: 'cita';
        defaultDate?: string;
        defaultHora?: string;
        defaultTipo?: CitaCalendario['tipo'];
        editing?: CitaCalendario | null;
        prefill?: {
          matricula?: string;
          marca?: string;
          cliente?: string;
          telefono?: string;
        };
      }
  >(null);

  const knownVehicles = useMemo(
    () => buildKnownVehicles(inspecciones, pedidos, hojas, citas, ubicaciones),
    [inspecciones, pedidos, hojas, citas, ubicaciones]
  );

  const [toast, setToast] = useState<string | null>(null);

  // Acciones opcionales del aviso (p. ej. «Deshacer» y «Avisar al cliente»)
  type ToastAction = { label: string; fn: () => void };
  const [toastAcciones, setToastAcciones] = useState<ToastAction[]>([]);
  const showToast = (msg: string, accion?: ToastAction | ToastAction[]) => {
    setToast(msg);
    if (!accion) {
      setToastAcciones([]);
    } else if (Array.isArray(accion)) {
      setToastAcciones(accion);
    } else {
      setToastAcciones([accion]);
    }
  };

  const [finishBlockedModal, setFinishBlockedModal] = useState<{
    hoja: HojaTrabajo;
    pendingParts: PendingWorkOrderPart[];
  } | null>(null);
  const [notifyCustomerModal, setNotifyCustomerModal] = useState<{
    matricula: string;
    marca: string;
    cliente: string;
    message: string;
  } | null>(null);
  const [notifyPhoneInput, setNotifyPhoneInput] = useState('');

  const handleChangePayrollConfig = (next: ConfigNomina) => {
    setPayrollConfig(next);
    savePayrollConfig(next);
    if (!canSyncCloud()) return;
    if (payrollSaveTimerRef.current) {
      window.clearTimeout(payrollSaveTimerRef.current);
    }
    setPayrollSyncing(true);
    payrollSaveTimerRef.current = window.setTimeout(() => {
      payrollSaveTimerRef.current = null;
      saveWorkshopSettingsCloud({ payrollConfig: next })
        .then((ok) => {
          setSettingsCloudSynced(ok);
        })
        .catch((err) => {
          console.error('[Bielify] Payroll rates cloud sync failed:', err);
          showToast(
            lang === 'en'
              ? 'Rates saved locally, but cloud sync failed.'
              : 'Tarifas guardadas en local; no se pudieron sincronizar en la nube.'
          );
        })
        .finally(() => setPayrollSyncing(false));
    }, 450);
  };

  const handleAddTechnician = (rawName: string) => {
    const clean = rawName.trim();
    if (!clean) return;
    const next = addTechnicianToState(techStoreState, clean);
    setTechStoreState(next);
    if (canSyncCloud()) {
      void saveWorkshopSettingsCloud({ techniciansState: next }).catch((err) =>
        console.error('[Bielify] Tech roster cloud sync failed:', err)
      );
    }
    showToast(
      lang === 'en'
        ? `Worker added: ${clean}`
        : `Trabajador añadido: ${clean}`
    );
  };

  const handleRemoveTechnician = (rawName: string) => {
    const clean = rawName.trim();
    if (!clean) return;
    const next = removeTechnicianFromState(techStoreState, clean);
    setTechStoreState(next);
    if (canSyncCloud()) {
      void saveWorkshopSettingsCloud({ techniciansState: next }).catch((err) =>
        console.error('[Bielify] Tech roster cloud sync failed:', err)
      );
    }
    showToast(
      lang === 'en'
        ? `Worker removed from team: ${clean}`
        : `Trabajador eliminado del equipo: ${clean}`
    );
  };

  const syncTechsFromHoja = (hoja: HojaTrabajo) => {
    const names = getHojaRoleEntries(hoja)
      .map((e) => (e.name || '').trim())
      .filter(Boolean);
    if (names.length === 0) return;
    let next = techStoreState;
    let changed = false;
    for (const n of names) {
      const alreadyActive = activeTechnicians.some(
        (t) => t.toLowerCase() === n.toLowerCase()
      );
      if (!alreadyActive) {
        next = addTechnicianToState(next, n);
        changed = true;
      }
    }
    if (changed) {
      setTechStoreState(next);
      if (canSyncCloud()) {
        void saveWorkshopSettingsCloud({ techniciansState: next }).catch(() => {});
      }
    }
  };

  const clearLocalWorkshopData = () => {
    if (payrollSaveTimerRef.current) {
      window.clearTimeout(payrollSaveTimerRef.current);
      payrollSaveTimerRef.current = null;
    }
    setPedidos([]);
    setInspecciones([]);
    setHojas([]);
    setCitas([]);
    setUbicaciones({});
    setBackups([]);
    setProveedores(INITIAL_PROVEEDORES);
    setPayrollConfig({ defaultRates: { ...DEFAULT_PAYROLL_RATES }, byWorker: {} });
    setTechStoreState({ added: [], removed: [] });
    setWorkshopConfig(buildShopPreset('carroceria'));
    setSettingsCloudSynced(false);
    setPayrollSyncing(false);
    clearPayrollConfig();
    clearWorkshopTechniciansState();
  };

  useEffect(() => {
    if (!toast) return;
    // Con acciones («Deshacer», «Avisar al cliente») el aviso dura más para dar tiempo a pulsarlas
    const duration =
      toastAcciones.length > 1 ? 12000 : toastAcciones.length === 1 ? 9000 : 2800;
    const timer = setTimeout(() => {
      setToast(null);
      setToastAcciones([]);
    }, duration);
    return () => clearTimeout(timer);
  }, [toast, toastAcciones]);

  // Sync theme to document root (Warm Stone on public surfaces, user theme inside app) & persist state
  useEffect(() => {
    document.documentElement.setAttribute(
      'data-theme',
      surface === 'app' ? theme : 'stone'
    );
    document.documentElement.lang = lang;
    const cloudActive = canSyncCloud();
    const slimInspecciones = inspecciones.map((i) => ({ ...i, fotos: undefined }));
    const payload: PersistedState = {
      seedVersion: CURRENT_SEED_VERSION,
      // When signed into Supabase, Supabase is the source of truth for photos:
      // avoid bloating Safari's ~2.5M UTF-16 char localStorage or flashing stale cached photos on reload.
      inspecciones: cloudActive ? slimInspecciones : inspecciones,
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
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Browser localStorage quota reached in offline/demo mode:
      // remove old entry first so Safari WebKit releases quota, then save slim state.
      try {
        localStorage.removeItem(STORAGE_KEY);
        const slimPayload: PersistedState = {
          ...payload,
          inspecciones: slimInspecciones,
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(slimPayload));
      } catch {
        // Ignore if storage is disabled completely
      }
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

  const syncFromCloud = async (silent = false, workshopNameHint?: string) => {
    if (!canSyncCloud()) return;
    const startEpoch = cloudWriteEpochRef.current;
    try {
      const remote = await loadAllWorkshopData(workshopNameHint || account.workshopName);
      // If the user performed a local edit/delete while loadAllWorkshopData was in flight,
      // never clobber the newer local state with stale pre-edit data; re-sync after the write finishes.
      if (
        cloudWriteEpochRef.current !== startEpoch ||
        pendingCloudWritesRef.current > 0
      ) {
        resyncAfterWriteRef.current = true;
        return;
      }
      if (remote.workshop) {
        if (remote.workshop.id) {
          setWorkshopConfig(loadWorkshopConfig(remote.workshop.id));
        }
        if (remote.workshop.name) {
          setAccount((prev) => ({
            ...prev,
            workshopName: remote.workshop!.name || prev.workshopName,
          }));
        }
        if (remote.workshop.billingCycle) {
          setBillingCycle(remote.workshop.billingCycle);
        }
        if (remote.workshop.subscriptionStatus === 'founder' || remote.workshop.subscriptionStatus === 'active') {
          setPlan(remote.workshop.plan || 'pro');
        } else if (remote.workshop.subscriptionStatus === 'expired') {
          setPlan('starter');
        } else if (remote.workshop.subscriptionStatus === 'trialing') {
          const endsMs = remote.workshop.trialEndsAt
            ? Date.parse(remote.workshop.trialEndsAt)
            : NaN;
          const trialActive = !Number.isFinite(endsMs) || endsMs > Date.now();
          setPlan(trialActive ? remote.workshop.plan || 'pro' : 'starter');
        }
      }
      setPedidos(remote.pedidos);
      setInspecciones(remote.inspecciones);
      setHojas(remote.hojas);

      const mergedUbi: Record<string, UbicacionVehiculo> = {
        ...(remote.settings?.ubicaciones || {}),
      };
      remote.hojas.forEach((h) => {
        if (!h.ubicacion && !h.llave) return;
        const k = normalizePlate(h.matricula);
        if (!mergedUbi[k]) {
          mergedUbi[k] = {
            matricula: k,
            ubicacion: h.ubicacion || '',
            llave: h.llave || '',
            updatedAt: h.fechaRecepcion || isoDaysAgo(0),
          };
        }
      });
      setUbicaciones(mergedUbi);

      if (remote.proveedores !== null) {
        setProveedores(
          remote.proveedores.length > 0 ? remote.proveedores : INITIAL_PROVEEDORES
        );
      }
      if (remote.citas !== null) {
        setCitas(remote.citas);
      }
      if (remote.backups !== null) {
        setBackups(remote.backups);
      }

      setSettingsCloudSynced(remote.settingsAvailable);
      if (remote.settings?.payrollConfig) {
        setPayrollConfig(remote.settings.payrollConfig);
        savePayrollConfig(remote.settings.payrollConfig);
      } else if (remote.settingsAvailable) {
        const localPayroll = loadPayrollConfig();
        if (!isDefaultPayrollConfig(localPayroll)) {
          // First sync after migration: seed cloud with existing device rates
          void saveWorkshopSettingsCloud({ payrollConfig: localPayroll }).catch(() => {});
        } else {
          setPayrollConfig({ defaultRates: { ...DEFAULT_PAYROLL_RATES }, byWorker: {} });
        }
      }

      if (remote.settings?.techniciansState) {
        setTechStoreState(remote.settings.techniciansState);
        saveWorkshopTechniciansState(remote.settings.techniciansState);
      } else if (remote.settingsAvailable) {
        const localTechs = loadWorkshopTechniciansState();
        if (localTechs.added.length > 0 || localTechs.removed.length > 0) {
          void saveWorkshopSettingsCloud({ techniciansState: localTechs }).catch(() => {});
        } else {
          setTechStoreState({ added: [], removed: [] });
        }
      }

      setCloudSynced(true);

      // Silent automatic daily per-workshop snapshot (at most 1 per workshop per day, keeping last 30)
      const wsScope = remote.workshop?.id || 'default';
      const todayIso = isoDaysAgo(0);
      const autoKey = `bielify_auto_bk_day_v1:${wsScope}`;
      const inFlightKey = `${wsScope}:${todayIso}`;
      const remoteCitasList = remote.citas ?? [];
      const hasWorkshopData =
        remote.pedidos.length > 0 ||
        remote.inspecciones.length > 0 ||
        remote.hojas.length > 0 ||
        remoteCitasList.length > 0;
      if (hasWorkshopData && remote.backups !== null && autoBackupInFlightRef.current !== inFlightKey) {
        let localAlreadyDone = false;
        try {
          localAlreadyDone = localStorage.getItem(autoKey) === todayIso;
        } catch {
          // Ignore storage read errors
        }
        const cloudAlreadyDone = remote.backups.some(
          (b) =>
            b.createdAtIso?.slice(0, 10) === todayIso ||
            b.etiqueta.includes(todayIso)
        );
        if (!localAlreadyDone && !cloudAlreadyDone) {
          autoBackupInFlightRef.current = inFlightKey;
          const autoLabel = `Auto · ${todayIso}`;
          void createBackupCloud(
            autoLabel,
            {
              pedidos: remote.pedidos,
              inspecciones: remote.inspecciones,
              hojas: remote.hojas,
              citas: remoteCitasList,
            },
            { omitPhotos: true }
          )
            .then(() => {
              try {
                localStorage.setItem(autoKey, todayIso);
              } catch {
                // Ignore
              }
              const nowStr = new Date().toLocaleString('es-ES', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });
              setBackups((prev) => {
                if (prev.some((b) => b.etiqueta === autoLabel)) return prev;
                const autoSnap: BackupSnapshot = {
                  id: `auto_${Date.now()}`,
                  createdAt: nowStr,
                  createdAtIso: new Date().toISOString(),
                  etiqueta: autoLabel,
                  pedidosCount: remote.pedidos.length,
                  inspeccionesCount: remote.inspecciones.length,
                  hojasCount: remote.hojas.length,
                  citasCount: remoteCitasList.length,
                  citasIncluded: true,
                  payload: {
                    pedidos: remote.pedidos,
                    inspecciones: remote.inspecciones,
                    hojas: remote.hojas,
                    citas: remoteCitasList,
                  },
                };
                return [autoSnap, ...prev].slice(0, 30);
              });
            })
            .catch(() => {
              // Silent best-effort daily snapshot
            })
            .finally(() => {
              if (autoBackupInFlightRef.current === inFlightKey) {
                autoBackupInFlightRef.current = null;
              }
            });
        } else if (cloudAlreadyDone && !localAlreadyDone) {
          try {
            localStorage.setItem(autoKey, todayIso);
          } catch {
            // Ignore
          }
        }
      }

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
      clearLocalWorkshopData();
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
      if (
        document.visibilityState === 'visible' &&
        canSyncCloud() &&
        !sheet &&
        !pendingSentConfirm &&
        pendingCloudWritesRef.current === 0
      ) {
        void syncFromCloud(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheet, pendingSentConfirm]);

  const handleSignOut = async () => {
    await signOutSupabase();
    setCloudSynced(false);
    clearLocalWorkshopData();
    setAccount((prev) => ({ ...prev, signedIn: false }));
    setSurface('landing');
    window.scrollTo({ top: 0, behavior: 'auto' });
    showToast(lang === 'en' ? 'Signed out.' : 'Sesión cerrada.');
  };

  const runCloud = (task: Promise<void>) => {
    if (!canSyncCloud()) return;
    cloudWriteEpochRef.current += 1;
    pendingCloudWritesRef.current += 1;
    task
      .catch((err) => {
        console.error('[Bielify] Supabase sync failed:', err);
        showToast(
          lang === 'en'
            ? 'Saved locally, but cloud sync failed.'
            : 'Guardado en local; no se pudo sincronizar con Supabase.'
        );
      })
      .finally(() => {
        pendingCloudWritesRef.current = Math.max(0, pendingCloudWritesRef.current - 1);
        if (pendingCloudWritesRef.current === 0 && resyncAfterWriteRef.current) {
          resyncAfterWriteRef.current = false;
          void syncFromCloud(true);
        }
      });
  };

  const counts = useMemo(() => {
    const activeInsp = inspecciones.filter(
      (i) => i.piezas.length > 0 && !i.piezas.every((p) => p.estado === 'pedido')
    ).length;
    const activePed = pedidos.filter((p) => p.estado !== 'recibido');
    const latePed = pedidos.filter(
      (p) => p.estado === 'pedido' && daysSince(p.fechaPedido) >= 5
    ).length;
    const openTrab = hojas.filter((h) => h.estado === 'abierta').length;
    const todayIso = todayMadridIso();
    const citasHoy = citas.filter(
      (c) => c.fecha === todayIso && c.tipo !== 'nota'
    ).length;
    return {
      inspecciones: activeInsp,
      pedidosPendientes: activePed.length,
      pedidosRetraso: latePed,
      trabajosAbiertos: openTrab,
      citasHoy,
    };
  }, [inspecciones, pedidos, hojas, citas]);

  const vinByPlate = useMemo(() => {
    const map: Record<string, string> = {};
    inspecciones.forEach((insp) => {
      const vin = (insp.bastidor || '').trim().toUpperCase();
      if (!vin) return;
      const key = normalizePlate(insp.matricula);
      if (!map[key]) map[key] = vin;
    });
    return map;
  }, [inspecciones]);

  const tipKitRef = useRef<TipKitHandle | null>(null);

  const openVehicleDossier = (plate: string) => {
    tipKitRef.current?.invalidateTip('inicio.dossier', 'actionPerformed');
    setDossierPlate(normalizePlate(plate));
  };

  const tipLiveContext = useMemo<TipLiveContext>(() => {
    const activePlates = new Set<string>();
    inspecciones.forEach((i) => activePlates.add(normalizePlate(i.matricula)));
    pedidos.forEach((p) => {
      if (p.estado !== 'recibido') activePlates.add(normalizePlate(p.matricula));
    });
    hojas.forEach((h) => {
      if (h.estado === 'abierta') activePlates.add(normalizePlate(h.matricula));
    });
    const unquotedCount = inspecciones.reduce(
      (sum, i) =>
        sum + i.piezas.filter((p) => p.estado === 'pendiente' && p.precios.length === 0).length,
      0
    );
    const toSendCount = pedidos.filter((p) => p.estado === 'pendiente_enviar').length;
    return {
      activeVehiclesCount: activePlates.size,
      attentionCount: unquotedCount + toSendCount + counts.pedidosRetraso + counts.inspecciones,
      inspectionsCount: inspecciones.length,
      pendingOrdersCount: counts.pedidosPendientes,
      workOrdersCount: hojas.length,
    };
  }, [inspecciones, pedidos, hojas, counts]);

  const cycleTheme = () => {
    const next: ThemeId = theme === 'stone' ? 'carbon' : 'stone';
    setTheme(next);
    const label = next === 'stone' ? 'Warm Stone' : 'Garage Carbon';
    showToast(lang === 'en' ? `Palette: ${label}` : `Paleta activa: ${label}`);
  };

  const irA = (
    section: NavSection,
    plate?: string,
    pedidosTab?: 'por-enviar' | 'pendientes'
  ) => {
    setActive(section);
    setFocusedPlate(plate);
    setSearchQuery(plate || '');
    if (section === 'pedidos' && pedidosTab) {
      setPedidosInitialFilter(pedidosTab);
      setPedidosFilterSeq((n) => n + 1);
    }
  };
  const handleNavigate = (
    section: NavSection,
    plate?: string,
    pedidosTab?: 'por-enviar' | 'pendientes'
  ) => {
    irA(section, plate, pedidosTab);
  };
  // Cambio de sección desde una acción (guardar un formulario…) sin tocar la búsqueda ni la matrícula enfocada.
  const cambiarSeccion = (section: NavSection) => {
    if (section === active) return;
    setActive(section);
  };
  // «Atrás» vuelve siempre directamente a la pantalla de Inicio.
  const goBack = () => {
    irA('inicio');
  };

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
    data: { ubicacion: string; llave: string; cliente?: string; telefonoCliente?: string }
  ) => {
    const normPlate = normalizePlate(plate);
    const prevUbi = findUbicacionByPlate(ubicaciones, normPlate);
    const nextUbi = upsertUbicacionByPlate(ubicaciones, normPlate, {
      ...prevUbi,
      matricula: normPlate,
      ubicacion: data.ubicacion,
      llave: data.llave,
      cliente: data.cliente,
      telefonoCliente: data.telefonoCliente,
      updatedAt: isoDaysAgo(0),
    });
    setUbicaciones(nextUbi);
    if (canSyncCloud()) {
      void saveWorkshopSettingsCloud({ ubicaciones: nextUbi }).catch(() => {});
    }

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

    if (data.cliente !== undefined) {
      const nextClient = data.cliente.trim() || '—';
      const touchedInsps = inspecciones
        .filter((i) => normalizePlate(i.matricula) === normPlate && i.cliente !== nextClient)
        .map((i) => ({ ...i, cliente: nextClient }));
      if (touchedInsps.length > 0) {
        const byId = new Map(touchedInsps.map((i) => [i.id, i]));
        setInspecciones((prev) => prev.map((i) => byId.get(i.id) || i));
        touchedInsps.forEach((i) => runCloud(saveInspeccionCloud(i)));
      }

      const touchedCitas = citas
        .filter((c) => normalizePlate(c.matricula) === normPlate && c.cliente !== nextClient)
        .map((c) => ({
          ...c,
          cliente: nextClient,
          telefono: data.telefonoCliente || c.telefono,
        }));
      if (touchedCitas.length > 0) {
        const byId = new Map(touchedCitas.map((c) => [c.id, c]));
        setCitas((prev) => prev.map((c) => byId.get(c.id) || c));
        touchedCitas.forEach((c) => runCloud(saveCitaCloud(c)));
      }
    }
  };

  const handleNotifyCustomerReady = (plate: string, marca?: string) => {
    const normPlate = normalizePlate(plate);
    const contact = resolveCustomerContactForPlate(
      normPlate,
      inspecciones,
      citas,
      ubicaciones
    );
    const resolvedMarca =
      (marca || '').trim() ||
      hojas.find((h) => normalizePlate(h.matricula) === normPlate)?.marca ||
      inspecciones.find((i) => normalizePlate(i.matricula) === normPlate)?.marca ||
      '';
    const templates = buildClientWhatsAppTemplates({
      matricula: normPlate,
      marca: resolvedMarca,
      cliente: contact.cliente,
      workshopName: account.workshopName,
      lang,
    });
    const readyMessage = templates.find((tpl) => tpl.id === 'listo')?.message || '';

    if (normalizePhoneForWa(contact.telefono)) {
      window.open(
        buildWhatsAppUrl(contact.telefono, readyMessage),
        '_blank',
        'noopener,noreferrer'
      );
      return;
    }

    setNotifyPhoneInput('');
    setNotifyCustomerModal({
      matricula: normPlate,
      marca: resolvedMarca,
      cliente: contact.cliente,
      message: readyMessage,
    });
  };

  const handleSubmitNotifyPhone = () => {
    if (!notifyCustomerModal) return;
    const rawPhone = notifyPhoneInput.trim();
    if (!normalizePhoneForWa(rawPhone)) return;
    const normPlate = normalizePlate(notifyCustomerModal.matricula);
    const prevUbi = ubicaciones[normPlate];
    const nextUbi: Record<string, UbicacionVehiculo> = {
      ...ubicaciones,
      [normPlate]: {
        ...prevUbi,
        matricula: normPlate,
        ubicacion: prevUbi?.ubicacion || '',
        llave: prevUbi?.llave || '',
        cliente: prevUbi?.cliente || notifyCustomerModal.cliente || undefined,
        telefonoCliente: rawPhone,
        updatedAt: isoDaysAgo(0),
      },
    };
    setUbicaciones(nextUbi);
    if (canSyncCloud()) {
      void saveWorkshopSettingsCloud({ ubicaciones: nextUbi }).catch(() => {});
    }
    const url = buildWhatsAppUrl(rawPhone, notifyCustomerModal.message);
    setNotifyCustomerModal(null);
    setNotifyPhoneInput('');
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const completeWorkOrder = (target: HojaTrabajo) => {
    const today = isoDaysAgo(0);
    const normPlate = normalizePlate(target.matricula);
    const prevHoja: HojaTrabajo = { ...target };
    const prevUbiSnapshot: UbicacionVehiculo | undefined = ubicaciones[normPlate]
      ? { ...ubicaciones[normPlate] }
      : undefined;

    const updated: HojaTrabajo = {
      ...target,
      estado: 'terminada',
      fechaTerminada: today,
      ubicacion: 'Listo entrega',
    };
    setHojas((prev) => prev.map((h) => (h.id === target.id ? updated : h)));
    runCloud(saveHojaCloud(updated));

    const contact = resolveCustomerContactForPlate(
      normPlate,
      inspecciones,
      citas,
      ubicaciones
    );
    const nextUbi: Record<string, UbicacionVehiculo> = {
      ...ubicaciones,
      [normPlate]: {
        ...prevUbiSnapshot,
        matricula: normPlate,
        ubicacion: 'Listo entrega',
        llave: prevUbiSnapshot?.llave || target.llave || '',
        cliente: prevUbiSnapshot?.cliente || contact.cliente || undefined,
        telefonoCliente: prevUbiSnapshot?.telefonoCliente || contact.telefono || undefined,
        listoEntregaDesde: today,
        entregadoEn: undefined,
        updatedAt: today,
      },
    };
    setUbicaciones(nextUbi);
    if (canSyncCloud()) {
      void saveWorkshopSettingsCloud({ ubicaciones: nextUbi }).catch(() => {});
    }

    showToast(
      lang === 'en' ? `${normPlate} finished` : `${normPlate} terminado`,
      [
        {
          label: lang === 'en' ? 'Undo' : 'Deshacer',
          fn: () => {
            setHojas((prev) => prev.map((h) => (h.id === prevHoja.id ? prevHoja : h)));
            runCloud(saveHojaCloud(prevHoja));
            setUbicaciones((curr) => {
              const restored = { ...curr };
              if (prevUbiSnapshot) {
                restored[normPlate] = prevUbiSnapshot;
              } else {
                delete restored[normPlate];
              }
              if (canSyncCloud()) {
                void saveWorkshopSettingsCloud({ ubicaciones: restored }).catch(() => {});
              }
              return restored;
            });
            showToast(
              lang === 'en'
                ? `${normPlate} restored to Open.`
                : `${normPlate} devuelto a Abiertas.`
            );
          },
        },
        {
          label: lang === 'en' ? 'Notify customer' : 'Avisar al cliente',
          fn: () => handleNotifyCustomerReady(normPlate, target.marca),
        },
      ]
    );
  };

  const handleToggleHojaComplete = (id: string) => {
    const target = hojas.find((h) => h.id === id);
    if (!target) return;

    if (target.estado === 'abierta') {
      const pendingParts = getPendingPartsForWorkOrder(
        target.matricula,
        inspecciones,
        pedidos
      );
      if (pendingParts.length > 0) {
        setFinishBlockedModal({ hoja: target, pendingParts });
        return;
      }
      completeWorkOrder(target);
      return;
    }

    // Reopening a completed work order
    const normPlate = normalizePlate(target.matricula);
    const updated: HojaTrabajo = {
      ...target,
      estado: 'abierta',
      fechaTerminada: undefined,
      ubicacion: target.ubicacion === 'Listo entrega' ? undefined : target.ubicacion,
    };
    setHojas((prev) => prev.map((h) => (h.id === id ? updated : h)));
    runCloud(saveHojaCloud(updated));

    const prevUbi = ubicaciones[normPlate];
    if (prevUbi && (prevUbi.listoEntregaDesde || prevUbi.entregadoEn || prevUbi.ubicacion === 'Listo entrega')) {
      const nextUbi: Record<string, UbicacionVehiculo> = {
        ...ubicaciones,
        [normPlate]: {
          ...prevUbi,
          ubicacion: prevUbi.ubicacion === 'Listo entrega' ? '' : prevUbi.ubicacion,
          listoEntregaDesde: undefined,
          entregadoEn: undefined,
          updatedAt: isoDaysAgo(0),
        },
      };
      setUbicaciones(nextUbi);
      if (canSyncCloud()) {
        void saveWorkshopSettingsCloud({ ubicaciones: nextUbi }).catch(() => {});
      }
    }

    showToast(
      lang === 'en' ? 'Work order reopened.' : 'Hoja reabierta.'
    );
  };

  const handleMarkDelivered = (plate: string) => {
    const normPlate = normalizePlate(plate);
    const today = isoDaysAgo(0);
    const prevUbiSnapshot: UbicacionVehiculo | undefined = ubicaciones[normPlate]
      ? { ...ubicaciones[normPlate] }
      : undefined;

    const nextUbi: Record<string, UbicacionVehiculo> = {
      ...ubicaciones,
      [normPlate]: {
        ...prevUbiSnapshot,
        matricula: normPlate,
        ubicacion:
          prevUbiSnapshot?.ubicacion === 'Listo entrega'
            ? ''
            : prevUbiSnapshot?.ubicacion || '',
        llave: prevUbiSnapshot?.llave || '',
        listoEntregaDesde: undefined,
        entregadoEn: today,
        updatedAt: today,
      },
    };
    setUbicaciones(nextUbi);
    if (canSyncCloud()) {
      void saveWorkshopSettingsCloud({ ubicaciones: nextUbi }).catch(() => {});
    }

    showToast(
      lang === 'en'
        ? `${normPlate} marked as delivered.`
        : `${normPlate} marcado como entregado.`,
      {
        label: lang === 'en' ? 'Undo' : 'Deshacer',
        fn: () => {
          setUbicaciones((curr) => {
            const restored = { ...curr };
            if (prevUbiSnapshot) {
              restored[normPlate] = prevUbiSnapshot;
            } else {
              delete restored[normPlate];
            }
            if (canSyncCloud()) {
              void saveWorkshopSettingsCloud({ ubicaciones: restored }).catch(() => {});
            }
            return restored;
          });
          showToast(lang === 'en' ? 'Restored.' : 'Recuperado.');
        },
      }
    );
  };

  const handleUpdateInspPhotos = (inspId: string, fotos: Inspeccion['fotos']) => {
    const target = inspecciones.find((i) => i.id === inspId);
    if (!target) return;
    const prevCount = target.fotos?.length ?? 0;
    const nextFotos = fotos && fotos.length > 0 ? fotos : undefined;
    const nextCount = nextFotos?.length ?? 0;
    const updated: Inspeccion = { ...target, fotos: nextFotos };
    setInspecciones((prev) => prev.map((i) => (i.id === inspId ? updated : i)));
    runCloud(updateInspeccionPhotosCloud(updated));
    showToast(
      nextCount < prevCount
        ? lang === 'en'
          ? 'Photo removed.'
          : 'Foto eliminada.'
        : lang === 'en'
        ? 'Intake photos updated.'
        : 'Fotos de recepción actualizadas.'
    );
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
      citasCount: citas.length,
      citasIncluded: true,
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
      createBackupCloud(etiqueta, { pedidos, inspecciones, hojas, citas })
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

  const handleExportBackupJson = () => {
    const todayIso = isoDaysAgo(0);
    const workshopSlug =
      (account.workshopName || 'taller')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'taller';
    const exportObj = {
      app: 'bielify',
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
      workshopName: account.workshopName || 'Taller',
      payload: {
        pedidos,
        inspecciones,
        hojas,
        citas,
        ubicaciones,
      },
      settings: {
        payrollConfig,
        techniciansState: techStoreState,
        workshopConfig,
      },
    };
    downloadTextFile(
      `bielify-backup-${workshopSlug}-${todayIso}.json`,
      JSON.stringify(exportObj, null, 2),
      'application/json;charset=utf-8'
    );
    showToast(
      lang === 'en'
        ? 'Workshop JSON backup downloaded.'
        : 'Copia de seguridad JSON descargada.'
    );
  };

  const handleImportBackupJson = (rawJson: string, fileName: string) => {
    let parsed: any;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      showToast(
        lang === 'en'
          ? 'Could not parse JSON backup file.'
          : 'No se pudo leer el archivo JSON de copia.'
      );
      return;
    }
    const src = parsed?.payload && typeof parsed.payload === 'object' ? parsed.payload : parsed;
    const nextPedidos: Pedido[] = Array.isArray(src?.pedidos) ? src.pedidos : [];
    const nextInspecciones: Inspeccion[] = Array.isArray(src?.inspecciones)
      ? src.inspecciones
      : [];
    const nextHojas: HojaTrabajo[] = Array.isArray(src?.hojas) ? src.hojas : [];
    const hasCitasInFile = Array.isArray(src?.citas);
    const nextCitas: CitaCalendario[] = hasCitasInFile ? src.citas : [];
    const nextUbicaciones: Record<string, UbicacionVehiculo> | undefined =
      src?.ubicaciones && typeof src.ubicaciones === 'object'
        ? (src.ubicaciones as Record<string, UbicacionVehiculo>)
        : undefined;

    const vacia =
      nextPedidos.length === 0 &&
      nextInspecciones.length === 0 &&
      nextHojas.length === 0 &&
      nextCitas.length === 0;
    const hayDatos =
      pedidos.length > 0 ||
      inspecciones.length > 0 ||
      hojas.length > 0 ||
      citas.length > 0;
    if (vacia && hayDatos) {
      showToast(
        lang === 'en'
          ? 'This JSON backup is empty. Restore cancelled so your current data stays intact.'
          : 'El archivo JSON está vacío. No se ha restaurado para no borrar los datos actuales.'
      );
      return;
    }

    const importedSnap: BackupSnapshot = {
      id: `imp_${Date.now()}`,
      createdAt: new Date().toLocaleTimeString(lang === 'en' ? 'en-GB' : 'es-ES', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      createdAtIso: new Date().toISOString(),
      etiqueta: `JSON · ${fileName.slice(0, 48)}`,
      pedidosCount: nextPedidos.length,
      inspeccionesCount: nextInspecciones.length,
      hojasCount: nextHojas.length,
      citasCount: nextCitas.length,
      citasIncluded: hasCitasInFile,
      payload: {
        pedidos: nextPedidos,
        inspecciones: nextInspecciones,
        hojas: nextHojas,
        citas: nextCitas,
        ubicaciones: nextUbicaciones,
      },
    };

    const applyImportedSettings = () => {
      const st = parsed?.settings;
      if (!st || typeof st !== 'object') return;
      if (st.workshopConfig && typeof st.workshopConfig === 'object') {
        const cfg = st.workshopConfig as ConfigTaller;
        if (
          (cfg.tipoTaller === 'carroceria' ||
            cfg.tipoTaller === 'mecanica' ||
            cfg.tipoTaller === 'mixto') &&
          Array.isArray(cfg.roles) &&
          cfg.roles.length > 0 &&
          Array.isArray(cfg.tiposTrabajo) &&
          cfg.tiposTrabajo.length > 0
        ) {
          handleChangeWorkshopConfig(cfg);
        }
      }
      const cloudSettingsPatch: {
        ubicaciones?: Record<string, UbicacionVehiculo>;
        payrollConfig?: ConfigNomina;
        techniciansState?: WorkshopTechniciansState;
      } = {};
      if (nextUbicaciones) {
        setUbicaciones(nextUbicaciones);
        cloudSettingsPatch.ubicaciones = nextUbicaciones;
      }
      if (hasPayrollConfigData(st.payrollConfig)) {
        const cleanPayroll = sanitizePayrollConfig(st.payrollConfig);
        setPayrollConfig(cleanPayroll);
        savePayrollConfig(cleanPayroll);
        cloudSettingsPatch.payrollConfig = cleanPayroll;
      }
      if (st.techniciansState && typeof st.techniciansState === 'object') {
        const cleanTech = sanitizeTechniciansState(st.techniciansState);
        setTechStoreState(cleanTech);
        saveWorkshopTechniciansState(cleanTech);
        cloudSettingsPatch.techniciansState = cleanTech;
      }
      if (canSyncCloud() && Object.keys(cloudSettingsPatch).length > 0) {
        void saveWorkshopSettingsCloud(cloudSettingsPatch).catch(() => {});
      }
    };

    if (canSyncCloud()) {
      if (!cloudSynced) {
        showToast(
          lang === 'en'
            ? 'Not restored: workshop data hasn’t loaded yet. Sync first.'
            : 'No se ha restaurado: los datos del taller aún no se han cargado. Sincroniza primero.'
        );
        return;
      }
      showToast(
        lang === 'en' ? 'Restoring JSON backup…' : 'Restaurando copia JSON…'
      );
      restoreBackupCloud(importedSnap, { pedidos, inspecciones, hojas, citas })
        .then(() => {
          applyImportedSettings();
          return syncFromCloud(true);
        })
        .then(() =>
          showToast(
            lang === 'en'
              ? 'Workshop restored from JSON file.'
              : 'Taller restaurado desde el archivo JSON.'
          )
        )
        .catch(() => {
          showToast(
            lang === 'en'
              ? 'Could not restore JSON file. Your previous data is safe in the “before restoring” backup.'
              : 'No se pudo restaurar el JSON. Tus datos anteriores están a salvo en la copia «antes de restaurar».'
          );
          void syncFromCloud(true);
        });
      return;
    }

    if (hayDatos) {
      const safetySnap: BackupSnapshot = {
        id: `bk_pre_${Date.now()}`,
        createdAt: new Date().toLocaleTimeString(lang === 'en' ? 'en-GB' : 'es-ES', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        createdAtIso: new Date().toISOString(),
        etiqueta: lang === 'en' ? 'Before restoring' : 'antes de restaurar',
        pedidosCount: pedidos.length,
        inspeccionesCount: inspecciones.length,
        hojasCount: hojas.length,
        citasCount: citas.length,
        citasIncluded: true,
        payload: { pedidos, inspecciones, hojas, citas, ubicaciones },
      };
      setBackups((prev) => [safetySnap, ...prev]);
    }
    setPedidos(nextPedidos);
    setInspecciones(nextInspecciones);
    setHojas(nextHojas);
    if (hasCitasInFile) setCitas(nextCitas);
    if (nextUbicaciones) setUbicaciones(nextUbicaciones);
    applyImportedSettings();
    showToast(
      lang === 'en'
        ? 'Workshop restored from JSON file.'
        : 'Taller restaurado desde el archivo JSON.'
    );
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
    tipKitRef.current?.invalidateTip('inspecciones.pdf_import', 'actionPerformed');
    setSheet({ type: 'import-pdf' });
  };

  // Análisis → CSV del resumen (incluido en el plan único de 20 €/mes)
  const exportarAnalisis = () => {
    tipKitRef.current?.invalidateTip('analisis.erp_export', 'actionPerformed');
    const csv = buildAnalyticsCsv(pedidos, hojas, lang);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bielify-analisis-${isoDaysAgo(0)}.csv`;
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

  const handleMarkOrdersSent = (ids: string[]) => {
    const idSet = new Set(ids);
    const today = isoDaysAgo(0);
    const targets = pedidos.filter(
      (p) => idSet.has(p.id) && p.estado === 'pendiente_enviar'
    );
    if (targets.length === 0) return;
    const updatedMap = new Map<string, Pedido>();
    targets.forEach((p) => {
      updatedMap.set(p.id, {
        ...p,
        estado: 'pedido',
        fechaPedido: today,
      });
    });
    setPedidos((prev) => prev.map((p) => updatedMap.get(p.id) || p));
    updatedMap.forEach((updated) => runCloud(savePedidoCloud(updated)));
    showToast(
      targets.length === 1
        ? lang === 'en'
          ? 'Order marked as sent · In transit.'
          : 'Pedido marcado como enviado · En camino.'
        : lang === 'en'
        ? `${targets.length} orders marked as sent · In transit.`
        : `${targets.length} pedidos marcados como enviados · En camino.`
    );
  };

  const openWhatsAppForOrder = (order: Pedido, vin?: string) => {
    const phone =
      allProveedores.find(
        (pr) => pr.nombre.toLowerCase() === order.proveedor.toLowerCase()
      )?.telefono || '';
    const msg = buildSupplierOrderWaMessage(order, lang, vin);
    window.open(buildWhatsAppUrl(phone, msg), '_blank', 'noopener,noreferrer');
    setPendingSentConfirm([order]);
  };

  const handleOrderPart = (
    insp: Inspeccion,
    pieza: PiezaInspeccion,
    quote: CotizacionProveedor
  ) => {
    tipKitRef.current?.invalidateTip('inspecciones.compare_quotes', 'actionPerformed');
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
      estado: 'pendiente_enviar',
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
        ? `Added to Orders. Still needs to be sent to ${quote.proveedor}`
        : `Añadido a Pedidos. Falta enviarlo a ${quote.proveedor}`,
      {
        label: lang === 'en' ? 'Send via WhatsApp' : 'Enviar por WhatsApp',
        fn: () => openWhatsAppForOrder(newOrder, insp.bastidor),
      }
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

  const handleUpdatePart = (inspId: string, updatedPart: PiezaInspeccion) => {
    const target = inspecciones.find((i) => i.id === inspId);
    if (!target) return;
    const updatedInsp: Inspeccion = {
      ...target,
      piezas: target.piezas.map((pz) => (pz.id === updatedPart.id ? updatedPart : pz)),
    };
    setInspecciones((prev) =>
      prev.map((i) => (i.id === inspId ? updatedInsp : i))
    );
    runCloud(saveInspeccionCloud(updatedInsp));
    showToast(lang === 'en' ? 'Part updated.' : 'Pieza actualizada.');
  };

  const handleDeletePart = (inspId: string, piezaId: string) => {
    const target = inspecciones.find((i) => i.id === inspId);
    if (!target) return;
    const updatedInsp: Inspeccion = {
      ...target,
      piezas: target.piezas.filter((pz) => pz.id !== piezaId),
    };
    setInspecciones((prev) =>
      prev.map((i) => (i.id === inspId ? updatedInsp : i))
    );
    runCloud(saveInspeccionCloud(updatedInsp));
    showToast(lang === 'en' ? 'Part removed.' : 'Pieza eliminada.');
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
      syncTechsFromHoja(payload.hojaTrabajo);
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

  if (legalSlug) {
    return (
      <LegalPage
        slug={legalSlug}
        lang={lang}
        onChangeLang={setLang}
        onNavigateLegal={openLegalPage}
        onBack={closeLegalPage}
      />
    );
  }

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
            if (
              !canSyncCloud() &&
              !account.signedIn &&
              inspecciones.length === 0 &&
              pedidos.length === 0 &&
              hojas.length === 0 &&
              citas.length === 0
            ) {
              const demo = createDemoWorkshopData();
              setInspecciones(demo.inspecciones);
              setPedidos(demo.pedidos);
              setHojas(demo.hojas);
              setCitas(demo.citas);
              setUbicaciones(demo.ubicaciones);
            }
            setSurface('app');
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onOpenPayment={(targetPlan, cycle) =>
            openPaymentScreen(targetPlan, cycle, 'landing')
          }
          onOpenLegal={openLegalPage}
          onAuthComplete={async ({
            mode,
            email,
            password,
            workshopName,
            operatorName: opName,
            plan: chosenPlan,
            goToPayment,
            termsAcceptedAt,
            termsVersion,
          }) => {
            if (isSupabaseConfigured()) {
              if (mode === 'signin') {
                await signInSupabase(email, password);
                clearLocalWorkshopData();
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
                  {
                    workshopName,
                    operatorName: opName,
                    termsAcceptedAt,
                    termsVersion,
                  }
                );
                setPlan(chosenPlan);
                setOperatorName(opName);
                setAccount({
                  signedIn: Boolean(session),
                  email,
                  workshopName,
                  termsAcceptedAt,
                  termsVersion,
                });
                if (needsConfirmation) {
                  showToast(
                    lang === 'en'
                      ? 'Account created — check your email to confirm before signing in.'
                      : 'Cuenta creada — revisa tu correo para confirmarla antes de entrar.'
                  );
                  return;
                }
                clearLocalWorkshopData();
                if (goToPayment) {
                  openPaymentScreen(chosenPlan, billingCycle, 'landing');
                  return;
                }
                setSurface('app');
                window.scrollTo({ top: 0, behavior: 'auto' });
                await syncFromCloud(true, workshopName);
                showToast(
                  lang === 'en'
                    ? `Welcome to ${workshopName}.`
                    : `Bienvenido a ${workshopName}.`
                );
                return;
              }
            }

            // Local demo fallback when Supabase is disabled (e.g. offline preview)
            if (mode === 'signup') {
              setPlan('pro');
              setOperatorName(opName);
              setAccount({
                signedIn: true,
                email,
                workshopName,
                termsAcceptedAt,
                termsVersion,
              });
              if (goToPayment) {
                openPaymentScreen('pro', billingCycle, 'landing');
                return;
              }
              setSurface('app');
              window.scrollTo({ top: 0, behavior: 'auto' });
              showToast(
                lang === 'en'
                  ? `Welcome to ${workshopName}.`
                  : `Bienvenido a ${workshopName}.`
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
          onRedeemPromo={async (code) => {
            const res = await redeemPromoCodeCloud(code);
            if (res.ok) {
              setPlan(res.plan || 'pro');
              showToast(
                res.unlimited
                  ? lang === 'en'
                    ? 'Full Pro access activated on your workshop.'
                    : 'Acceso completo en Pro activado en tu taller.'
                  : lang === 'en'
                  ? `${res.grantsDays ?? 30}-day free Pro trial activated.`
                  : `${res.grantsDays ?? 30} días gratis en Pro activados.`
              );
            }
            return res;
          }}
          onActivatePlan={(nextPlan, nextCycle) => {
            setPlan('pro');
            setBillingCycle(nextCycle);
            if (canSyncCloud()) {
              void startWorkshopTrialCloud(nextPlan, nextCycle);
            }
            showToast(
              lang === 'en'
                ? '30-day free Pro trial activated.'
                : 'Mes gratis en Pro activado.'
            );
          }}
          onBack={() => {
            setSurface(paymentContext.returnTarget);
            window.scrollTo({ top: 0, behavior: 'auto' });
          }}
          onEnterApp={() => {
            setSurface('app');
            window.scrollTo({ top: 0, behavior: 'auto' });
            if (canSyncCloud()) {
              void syncFromCloud(true);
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

  const isDemoMode = !cloudSynced && !account.signedIn;

  return (
    <TipKitProvider
      enabled={showHints}
      alertsEnabled={showUrgentAlerts}
      lang={lang}
      liveContext={tipLiveContext}
      activeSection={active}
      apiRef={tipKitRef}
    >
      <div className="min-h-screen flex flex-col bg-[var(--surface)] text-[var(--ink)]">
        {isDemoMode && (
          <div
            role="region"
            aria-label={lang === 'en' ? 'Demo mode banner' : 'Barra de modo demo'}
            className="w-full bg-[var(--surface-subtle)] border-b border-[var(--line)] no-print"
          >
            <div className="w-full px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-3 text-[13px] font-medium text-[var(--ink)]">
                <button
                  type="button"
                  onClick={() => {
                    setSurface('landing');
                    window.scrollTo({ top: 0, behavior: 'auto' });
                  }}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12.5px] font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === 'en' ? 'Back to home' : 'Volver a portada'}</span>
                </button>
                <span className="inline-flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full bg-[var(--sig-act)] shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    {lang === 'en' ? "You're in the demo" : 'Estás en la demo'}
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)] text-[12.5px] font-medium text-[var(--ink)] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                  <span>{lang === 'en' ? 'Reset demo' : 'Reiniciar demo'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => openPaymentScreen('pro', billingCycle, 'app')}
                  className="btn-brand inline-flex items-center gap-1.5 h-8 px-4 rounded-full text-[12.5px] font-semibold transition-all whitespace-nowrap cursor-pointer"
                >
                  <span>{lang === 'en' ? 'Start free' : 'Empieza gratis'}</span>
                </button>
              </div>
            </div>
          </div>
        )}
      <div className="flex-1 flex min-w-0">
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
        onOpenPayment={(targetPlan) =>
          openPaymentScreen(targetPlan ?? plan, billingCycle, 'app')
        }
        onSignOut={handleSignOut}
        onExitDemo={() => {
          setSurface('landing');
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col bg-[var(--surface)]">
        <TopBar
          active={active}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onOpenTour={() => setTourOpen(true)}
          lang={lang}
        />

        {/* Sticky top-left rounded frame seam so the workspace keeps a crisp 16px curve even while scrolling */}
        <div
          aria-hidden="true"
          className="sticky top-16 z-30 h-0 overflow-visible pointer-events-none no-print"
        >
          <div className="relative w-full">
            <svg
              width="17"
              height="17"
              viewBox="0 0 17 17"
              className="hidden lg:block absolute top-0 left-0"
            >
              <path
                d="M0 0 H17 V0.5 A16 16 0 0 0 0.5 17 H0 Z"
                fill="var(--surface)"
              />
              <path
                d="M17 0.5 A16 16 0 0 0 0.5 17"
                fill="none"
                stroke="var(--line)"
                strokeWidth="1"
              />
            </svg>
            <div className="absolute top-0 left-0 lg:left-[17px] right-0 h-px bg-[var(--line)]" />
          </div>
        </div>

        <div className="flex-1 flex flex-col bg-[var(--bg)] lg:border-l border-[var(--line)] lg:rounded-tl-[16px]">
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <CabeceraBackProvider
            onBack={active !== 'inicio' ? goBack : undefined}
            backLabel={lang === 'en' ? 'Back to Home' : 'Volver a Inicio'}
          >
          {active === 'inicio' && (
            <InicioView
              onNewInspection={() => setSheet({ type: 'insp' })}
              onNewWorkOrder={() => setSheet({ type: 'hoja', editing: null })}
              inspecciones={inspecciones}
              pedidos={pedidos}
              hojas={hojas}
              citas={citas}
              ubicaciones={ubicaciones}
              searchQuery={searchQuery}
              density={density}
              lang={lang}
              onNavigate={handleNavigate}
              onOpenVehicle={openVehicleDossier}
              onEditCita={(cita) => setSheet({ type: 'cita', editing: cita })}
              onMarkDelivered={handleMarkDelivered}
              onNotifyCustomerReady={handleNotifyCustomerReady}
              onLoadExampleCar={canSyncCloud() ? undefined : handleLoadExampleCar}
              onClearDemo={canSyncCloud() ? undefined : handleClearDemo}
              onOpenTour={() => setTourOpen(true)}
              cloudSynced={cloudSynced}
            />
          )}

          {active === 'inspecciones' && (
            <InspeccionesView
              inspecciones={inspecciones}
              proveedores={allProveedores}
              ubicaciones={ubicaciones}
              workshopName={account.workshopName}
              searchQuery={searchQuery}
              focusedPlate={focusedPlate}
              onClearFocusedPlate={() => setFocusedPlate(undefined)}
              density={density}
              lang={lang}
              onAddQuote={handleAddQuote}
              onOrderPart={handleOrderPart}
              onAddPartToInsp={handleAddPartToInsp}
              onEditInsp={(insp) => setSheet({ type: 'insp', editing: insp })}
              onCreateWorkOrder={(insp) => {
                const normPlate = normalizePlate(insp.matricula);
                const savedLoc = findUbicacionByPlate(ubicaciones, normPlate);
                const isMechDefault = workshopConfig.tipoTaller === 'mecanica';
                const mappedParts = mapInspectionPartsToWorkOrderParts(
                  insp.piezas,
                  lang,
                  isMechDefault
                );
                const allCustomMech =
                  workshopConfig.tipoTaller === 'mixto' &&
                  mappedParts.length > 0 &&
                  mappedParts.every((p) => p.esPersonalizada);
                const finalParts = allCustomMech
                  ? mapInspectionPartsToWorkOrderParts(insp.piezas, lang, true)
                  : mappedParts;
                setSheet({
                  type: 'hoja',
                  editing: null,
                  prefill: {
                    matricula: normPlate,
                    marca: insp.marca,
                    ubicacion: savedLoc?.ubicacion,
                    llave: savedLoc?.llave,
                    piezas: finalParts,
                    departamento:
                      isMechDefault || allCustomMech ? 'mecanica' : 'carroceria',
                  },
                });
              }}
              onUpdateInspPhotos={handleUpdateInspPhotos}
              onUpdatePart={handleUpdatePart}
              onDeletePart={handleDeletePart}
              onDeleteInsp={(id) =>
                eliminarConDeshacer(inspecciones, id, setInspecciones, deleteInspeccionCloud, saveInspeccionCloud,
                  lang === 'en' ? 'Inspection removed.' : 'Inspección eliminada.')
              }
              onOpenNewInsp={() => setSheet({ type: 'insp', editing: null })}
              onOpenImportPdf={handleRequestPdfImport}
              onOpenVehicle={openVehicleDossier}
            />
          )}

          {active === 'pedidos' && (
            <PedidosView
              pedidos={pedidos}
              proveedores={allProveedores}
              ubicaciones={ubicaciones}
              vinByPlate={vinByPlate}
              searchQuery={searchQuery}
              initialFilter={pedidosInitialFilter}
              initialFilterSeq={pedidosFilterSeq}
              density={density}
              lang={lang}
              onMarkSent={handleMarkOrdersSent}
              onPromptConfirmSent={(orders) => setPendingSentConfirm(orders)}
              onMarkReceived={(id) => {
                tipKitRef.current?.invalidateTip('pedidos.receive_and_claim', 'actionPerformed');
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
              onOpenVehicle={openVehicleDossier}
              onToast={showToast}
            />
          )}

          {active === 'trabajos' && (
            <TrabajosView
              hojas={hojas}
              ubicaciones={ubicaciones}
              workshopConfig={workshopConfig}
              searchQuery={searchQuery}
              lang={lang}
              onOpenNewHoja={() => setSheet({ type: 'hoja', editing: null })}
              onEditHoja={(h) => setSheet({ type: 'hoja', editing: h })}
              onOpenVehicle={openVehicleDossier}
              onToggleComplete={handleToggleHojaComplete}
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
              onOpenNewCita={(defaultDate, defaultHora, defaultTipo) =>
                setSheet({
                  type: 'cita',
                  defaultDate,
                  defaultHora,
                  defaultTipo,
                  editing: null,
                })
              }
              onEditCita={(cita) => setSheet({ type: 'cita', editing: cita })}
              onCreateInspectionFromCita={(cita) => {
                tipKitRef.current?.invalidateTip('calendario.to_inspection', 'actionPerformed');
                setSheet({
                  type: 'insp',
                  prefill: {
                    matricula: cita.matricula,
                    marca: cita.marca,
                    cliente: cita.cliente !== '—' ? cita.cliente : '',
                  },
                });
              }}
              onOpenVehicle={openVehicleDossier}
              onDeleteCita={(id) =>
                eliminarConDeshacer(citas, id, setCitas, deleteCitaCloud, saveCitaCloud,
                  lang === 'en' ? 'Appointment removed.' : 'Cita eliminada.')
              }
            />
          )}

          {active === 'analisis' && (
            <AnalisisView
              onExport={exportarAnalisis}
              pedidos={pedidos}
              inspecciones={inspecciones}
              hojas={hojas}
              plan={plan}
              searchQuery={searchQuery}
              density={density}
              lang={lang}
              payrollConfig={payrollConfig}
              onChangePayrollConfig={handleChangePayrollConfig}
              payrollCloudSynced={settingsCloudSynced}
              payrollSyncing={payrollSyncing}
            />
          )}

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
              technicians={activeTechnicians}
              onAddTechnician={handleAddTechnician}
              onRemoveTechnician={handleRemoveTechnician}
              workshopConfig={workshopConfig}
              onChangeWorkshopConfig={(next) => {
                handleChangeWorkshopConfig(next);
                showToast(
                  lang === 'en'
                    ? 'Workshop roles & work types updated.'
                    : 'Roles y tipos de trabajo actualizados.'
                );
              }}
              backups={backups}
              onCreateBackup={handleCreateBackup}
              onExportBackupJson={handleExportBackupJson}
              onImportBackupJson={handleImportBackupJson}
              onRestoreBackup={(id) => {
                const snap = backups.find((b) => b.id === id);
                if (!snap) return;
                const currentSnapshot = { pedidos, inspecciones, hojas, citas };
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
                    snap.payload.hojas.length === 0 &&
                    snap.payload.citas.length === 0;
                  const hayDatos =
                    pedidos.length > 0 ||
                    inspecciones.length > 0 ||
                    hojas.length > 0 ||
                    citas.length > 0;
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
                const hayDatosLocal =
                  pedidos.length > 0 ||
                  inspecciones.length > 0 ||
                  hojas.length > 0 ||
                  citas.length > 0;
                if (hayDatosLocal && snap.etiqueta !== 'antes de restaurar') {
                  const safetySnap: BackupSnapshot = {
                    id: `bk_pre_${Date.now()}`,
                    createdAt: new Date().toLocaleTimeString(
                      lang === 'en' ? 'en-GB' : 'es-ES',
                      { hour: '2-digit', minute: '2-digit' }
                    ),
                    createdAtIso: new Date().toISOString(),
                    etiqueta: lang === 'en' ? 'Before restoring' : 'antes de restaurar',
                    pedidosCount: pedidos.length,
                    inspeccionesCount: inspecciones.length,
                    hojasCount: hojas.length,
                    citasCount: citas.length,
                    citasIncluded: true,
                    payload: { pedidos, inspecciones, hojas, citas, ubicaciones },
                  };
                  setBackups((prev) => [safetySnap, ...prev]);
                }
                setPedidos(snap.payload.pedidos);
                setInspecciones(snap.payload.inspecciones);
                setHojas(snap.payload.hojas);
                if (snap.citasIncluded || snap.payload.citas.length > 0) {
                  setCitas(snap.payload.citas);
                }
                if (snap.payload.ubicaciones) {
                  setUbicaciones(snap.payload.ubicaciones);
                }
                showToast(
                  lang === 'en' ? 'Backup restored.' : 'Copia de seguridad restaurada.'
                );
              }}
              onResetDemo={canSyncCloud() ? undefined : handleClearDemo}
              cloudSynced={cloudSynced}
              sesionIniciada={canSyncCloud()}
              signedInEmail={account.email}
              onSyncNow={() => void syncFromCloud(false)}
              onSignOut={handleSignOut}
              showHints={showHints}
              onChangeShowHints={handleSetShowHints}
              onResetTips={() =>
                showToast(
                  lang === 'en'
                    ? 'Help tips reset. They will appear as you visit each section.'
                    : 'Consejos de ayuda restablecidos. Volverán a mostrarse al visitar cada sección.'
                )
              }
              showUrgentAlerts={showUrgentAlerts}
              onChangeShowUrgentAlerts={handleSetShowUrgentAlerts}
              onClearSnoozes={() =>
                showToast(
                  lang === 'en'
                    ? 'Snoozed urgent alerts restored.'
                    : 'Avisos urgentes reactivados.'
                )
              }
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
              onOpenLegal={openLegalPage}
              onToast={showToast}
            />
          )}
          </CabeceraBackProvider>
        </main>
        </div>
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
          onUpdateInspPhotos={handleUpdateInspPhotos}
          onToast={showToast}
        />
      )}

      {/* Creation & Edit Slide-Over Sheets */}
      {sheet?.type === 'insp' && (
        <NewInspectionSheet
          key={sheet.editing?.id || `new_${sheet.prefill?.matricula || ''}`}
          lang={lang}
          operatorName={operatorName}
          proveedores={allProveedores}
          knownVehicles={knownVehicles}
          existingInspections={inspecciones}
          ubicaciones={ubicaciones}
          initialInsp={sheet.editing}
          prefill={sheet.prefill}
          onClose={() => setSheet(null)}
          onOpenImportPdf={() => {
            setSheet(null);
            handleRequestPdfImport();
          }}
          onOpenExistingInspection={(existingInsp) => {
            setSheet({ type: 'insp', editing: existingInsp });
          }}
          onSubmit={(insp, meta) => {
            const exists = inspecciones.some((i) => i.id === insp.id);
            setInspecciones((prev) =>
              exists ? prev.map((i) => (i.id === insp.id ? insp : i)) : [insp, ...prev]
            );
            runCloud(saveInspeccionCloud(insp));

            // Save optional client phone / name to ubicaciones (localStorage + Supabase JSONB)
            const normPlate = normalizePlate(insp.matricula);
            const enteredPhone = meta?.telefonoCliente?.trim();
            const cleanClient = insp.cliente && insp.cliente !== '—' ? insp.cliente.trim() : undefined;
            if (enteredPhone !== undefined || cleanClient) {
              const prevUbi = findUbicacionByPlate(ubicaciones, normPlate);
              if (enteredPhone || (prevUbi && cleanClient && prevUbi.cliente !== cleanClient)) {
                const nextUbi = upsertUbicacionByPlate(ubicaciones, normPlate, {
                  ...prevUbi,
                  matricula: normPlate,
                  ubicacion: prevUbi?.ubicacion || '',
                  llave: prevUbi?.llave || '',
                  cliente: cleanClient || prevUbi?.cliente,
                  telefonoCliente:
                    enteredPhone !== undefined ? enteredPhone : prevUbi?.telefonoCliente,
                  updatedAt: isoDaysAgo(0),
                });
                setUbicaciones(nextUbi);
                if (canSyncCloud()) {
                  void saveWorkshopSettingsCloud({ ubicaciones: nextUbi }).catch(() => {});
                }
              }
            }

            setDossierPlate(null);
            cambiarSeccion('inspecciones');
            setFocusedPlate(insp.matricula);
            showToast(
              exists
                ? lang === 'en'
                  ? `Inspection updated for ${insp.matricula}.`
                  : `Inspección actualizada para ${insp.matricula}.`
                : lang === 'en'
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
          knownTechnicians={activeTechnicians}
          onAddTechnician={handleAddTechnician}
          onRemoveTechnician={handleRemoveTechnician}
          onClose={() => setSheet(null)}
          onConfirm={handleConfirmPeritacion}
        />
      )}

      {sheet?.type === 'order' && (
        <NewOrderSheet
          lang={lang}
          operatorName={operatorName}
          proveedores={allProveedores}
          knownVehicles={knownVehicles}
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
          key={sheet.editing?.id || `new_hoja_${sheet.prefill?.matricula || ''}`}
          lang={lang}
          operatorName={operatorName}
          initialHoja={sheet.editing}
          knownTechnicians={activeTechnicians}
          knownVehicles={knownVehicles}
          inspecciones={inspecciones}
          workshopConfig={workshopConfig}
          onAddTechnician={handleAddTechnician}
          onRemoveTechnician={handleRemoveTechnician}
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
            syncTechsFromHoja(hoja);
            if (hoja.ubicacion || hoja.llave) {
              const normPlate = normalizePlate(hoja.matricula);
              const prevUbi = findUbicacionByPlate(ubicaciones, normPlate);
              const nextUbi = upsertUbicacionByPlate(ubicaciones, normPlate, {
                ...prevUbi,
                matricula: normPlate,
                ubicacion: hoja.ubicacion || prevUbi?.ubicacion || '',
                llave: hoja.llave || prevUbi?.llave || '',
                cliente: prevUbi?.cliente,
                telefonoCliente: prevUbi?.telefonoCliente,
                updatedAt: isoDaysAgo(0),
              });
              setUbicaciones(nextUbi);
              if (canSyncCloud()) {
                void saveWorkshopSettingsCloud({ ubicaciones: nextUbi }).catch(() => {});
              }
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
          defaultTipo={sheet.defaultTipo}
          initialCita={sheet.editing}
          knownVehicles={knownVehicles}
          prefill={sheet.prefill}
          onClose={() => setSheet(null)}
          onSubmit={(cita) => {
            tipKitRef.current?.invalidateTip('calendario.to_inspection', 'actionPerformed');
            const exists = citas.some((c) => c.id === cita.id);
            setCitas((prev) =>
              exists ? prev.map((c) => (c.id === cita.id ? cita : c)) : [...prev, cita]
            );
            runCloud(saveCitaCloud(cita));
            if (cita.matricula && cita.telefono) {
              const normPlate = normalizePlate(cita.matricula);
              const prevUbi = findUbicacionByPlate(ubicaciones, normPlate);
              if (!prevUbi?.telefonoCliente) {
                const nextUbi = upsertUbicacionByPlate(ubicaciones, normPlate, {
                  ...prevUbi,
                  matricula: normPlate,
                  ubicacion: prevUbi?.ubicacion || '',
                  llave: prevUbi?.llave || '',
                  cliente:
                    prevUbi?.cliente ||
                    (cita.cliente && cita.cliente !== '—' ? cita.cliente : undefined),
                  telefonoCliente: cita.telefono,
                  updatedAt: isoDaysAgo(0),
                });
                setUbicaciones(nextUbi);
                if (canSyncCloud()) {
                  void saveWorkshopSettingsCloud({ ubicaciones: nextUbi }).catch(() => {});
                }
              }
            }
            setCalendarFocusDate(cita.fecha);
            const isNote = cita.tipo === 'nota';
            showToast(
              isNote
                ? exists
                  ? lang === 'en'
                    ? 'Calendar note updated.'
                    : 'Nota del calendario actualizada.'
                  : lang === 'en'
                  ? 'Calendar note saved.'
                  : 'Nota guardada en el calendario.'
                : exists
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
            tipKitRef.current?.invalidateTip('calendario.to_inspection', 'actionPerformed');
            setDossierPlate(null);
            setSheet({
              type: 'insp',
              prefill: {
                matricula: cita.matricula,
                marca: cita.marca,
                cliente: cita.cliente !== '—' ? cita.cliente : '',
                telefono: cita.telefono,
              },
            });
          }}
        />
      )}

      {/* Pro Upgrade Modal for PDF Appraisal Import */}
      {/* 5-Step Interactive Spotlight Onboarding Tour */}
      <InteractiveTour
        open={tourOpen}
        lang={lang}
        onClose={handleCloseTour}
        onNavigate={handleNavigate}
        onNewInspection={() => setSheet({ type: 'insp' })}
        onLoadExampleCar={canSyncCloud() ? undefined : handleLoadExampleCar}
      />

      {/* Confirm Order Sent Modal (after opening WhatsApp) */}
      {pendingSentConfirm && pendingSentConfirm.length > 0 && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 no-print"
          onClick={() => setPendingSentConfirm(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-sent-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md tarjeta overflow-hidden animate-fade-in"
          >
            <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-3">
              <h3
                id="confirm-sent-title"
                className="text-[16px] font-semibold text-[var(--ink)]"
              >
                {lang === 'en' ? 'Did you send the order?' : '¿Has enviado el pedido?'}
              </h3>
              <button
                type="button"
                onClick={() => setPendingSentConfirm(null)}
                className="p-1 rounded-full text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed">
                {pendingSentConfirm.length === 1
                  ? lang === 'en'
                    ? `Confirm if you already sent "${pendingSentConfirm[0].pieza}" to ${pendingSentConfirm[0].proveedor}. Only then will it move to In transit and start the 5-day delay count from today.`
                    : `Confirma si ya has enviado «${pendingSentConfirm[0].pieza}» a ${pendingSentConfirm[0].proveedor}. Solo entonces pasará a En camino y el plazo de 5 días contará desde hoy.`
                  : lang === 'en'
                  ? `Confirm if you already sent these ${pendingSentConfirm.length} parts to ${pendingSentConfirm[0].proveedor}. Only then will they move to In transit and start the 5-day delay count from today.`
                  : `Confirma si ya has enviado estas ${pendingSentConfirm.length} piezas a ${pendingSentConfirm[0].proveedor}. Solo entonces pasarán a En camino y el plazo de 5 días contará desde hoy.`}
              </p>
              <div className="p-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--line-soft)] space-y-1 text-[12.5px] text-[var(--ink)] max-h-40 overflow-y-auto">
                {pendingSentConfirm.map((ord) => (
                  <div key={ord.id} className="flex items-center justify-between gap-2">
                    <span className="font-medium truncate">
                      {ord.matricula} · {ord.pieza}
                    </span>
                    <span className="text-[var(--muted)] shrink-0">{ord.proveedor}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingSentConfirm(null)}
                  className="px-4 py-2 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[13px] font-medium text-[var(--ink-secondary)] transition-colors cursor-pointer"
                >
                  {lang === 'en' ? 'Not yet' : 'Todavía no'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const ids = pendingSentConfirm.map((o) => o.id);
                    setPendingSentConfirm(null);
                    handleMarkOrdersSent(ids);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Yes, sent' : 'Sí, enviado'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Work Order Finish Check Modal (car still has unpriced, unordered, or unreceived parts) */}
      {finishBlockedModal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 no-print"
          onClick={() => setFinishBlockedModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="finish-check-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md tarjeta overflow-hidden animate-fade-in"
          >
            <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Matricula valor={finishBlockedModal.hoja.matricula} tamano="sm" />
                <h3
                  id="finish-check-title"
                  className="text-[15.5px] font-semibold text-[var(--ink)] truncate"
                >
                  {lang === 'en' ? 'Parts still pending' : 'Hay piezas pendientes'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setFinishBlockedModal(null)}
                className="p-1 rounded-full text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer shrink-0"
                aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed">
                {lang === 'en'
                  ? 'This vehicle still has parts without a price, not ordered, or not received yet:'
                  : 'Este coche todavía tiene piezas sin precio, sin pedir o sin recibir:'}
              </p>
              <div className="p-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--line-soft)] divide-y divide-[var(--line-soft)] max-h-52 overflow-y-auto">
                {finishBlockedModal.pendingParts.map((part) => (
                  <div
                    key={part.id}
                    className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-[13px]"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-[var(--ink)] truncate">
                        {part.nombre}
                      </div>
                      {(part.proveedor || part.referencia) && (
                        <div className="text-[12px] text-[var(--muted)] truncate">
                          {[part.proveedor, part.referencia ? `Ref. ${part.referencia}` : '']
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                      )}
                    </div>
                    <span className="status-led-pill shrink-0 !text-[12px]">
                      <span
                        className={`status-led-dot ${
                          part.reason === 'sin_precio' || part.reason === 'pendiente_enviar'
                            ? 'bg-[var(--sig-warn)]'
                            : 'bg-[var(--sig-act)]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{pendingPartReasonLabel(part.reason, lang)}</span>
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const plate = finishBlockedModal.hoja.matricula;
                    const target = resolveReviewPartsTarget(finishBlockedModal.pendingParts);
                    setFinishBlockedModal(null);
                    handleNavigate(target.section, plate, target.pedidosTab);
                  }}
                  className="px-4 py-2 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[13px] font-semibold text-[var(--ink)] transition-colors cursor-pointer"
                >
                  {lang === 'en' ? 'Review parts' : 'Revisar piezas'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const hojaToFinish = finishBlockedModal.hoja;
                    setFinishBlockedModal(null);
                    completeWorkOrder(hojaToFinish);
                  }}
                  className="px-4 py-2 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-[var(--on-brand)] text-[13px] font-semibold transition-colors cursor-pointer"
                >
                  {lang === 'en' ? 'Finish anyway' : 'Terminar igualmente'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Missing Customer Phone Modal (for "Avisar al cliente" via WhatsApp) */}
      {notifyCustomerModal && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 no-print"
          onClick={() => setNotifyCustomerModal(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="notify-phone-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md tarjeta overflow-hidden animate-fade-in"
          >
            <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Matricula valor={notifyCustomerModal.matricula} tamano="sm" />
                <h3
                  id="notify-phone-title"
                  className="text-[15.5px] font-semibold text-[var(--ink)] truncate"
                >
                  {lang === 'en' ? 'Notify customer' : 'Avisar al cliente'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setNotifyCustomerModal(null)}
                className="p-1 rounded-full text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer shrink-0"
                aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                handleSubmitNotifyPhone();
              }}
              className="p-5 space-y-4"
            >
              <p className="text-[13.5px] text-[var(--ink-secondary)] leading-relaxed">
                {lang === 'en'
                  ? 'No phone number is saved for this vehicle yet. Enter it below to save it and open WhatsApp.'
                  : 'Este coche no tiene teléfono guardado. Introdúcelo aquí para guardarlo y abrir WhatsApp.'}
              </p>
              <div>
                <label
                  htmlFor="notify-customer-phone"
                  className="block text-[12px] font-semibold text-[var(--ink-secondary)] mb-1.5"
                >
                  {lang === 'en' ? 'Customer phone' : 'Teléfono del cliente'}
                </label>
                <input
                  id="notify-customer-phone"
                  type="tel"
                  inputMode="tel"
                  autoFocus
                  value={notifyPhoneInput}
                  onChange={(e) => setNotifyPhoneInput(e.target.value)}
                  placeholder="+34 612 345 678"
                  className="w-full h-10 px-3.5 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[14px] text-[var(--ink)] placeholder:text-[var(--faint)]"
                />
              </div>
              <div className="p-3 rounded-lg bg-[var(--surface-subtle)] border border-[var(--line-soft)] text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">
                {notifyCustomerModal.message}
              </div>
              <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 pt-1">
                {!normalizePhoneForWa(notifyPhoneInput) && (
                  <span className="text-[12px] text-[var(--muted)] mr-auto">
                    {lang === 'en'
                      ? 'Missing: customer phone number'
                      : 'Falta: teléfono del cliente'}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setNotifyCustomerModal(null)}
                  className="px-4 py-2 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[13px] font-medium text-[var(--ink-secondary)] transition-colors cursor-pointer"
                >
                  {lang === 'en' ? 'Cancel' : 'Cancelar'}
                </button>
                <button
                  type="submit"
                  disabled={!normalizePhoneForWa(notifyPhoneInput)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--brand)] hover:bg-[var(--brand-hover)] disabled:opacity-40 text-[var(--on-brand)] text-[13px] font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Open WhatsApp' : 'Abrir WhatsApp'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 left-5 sm:left-auto z-50 flex flex-wrap items-center justify-between gap-2.5 px-5 py-2.5 rounded-2xl sm:rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-medium shadow-lg animate-fade-in no-print"
        >
          <span>{toast}</span>
          {toastAcciones.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {toastAcciones.map((act) => (
                <button
                  key={act.label}
                  type="button"
                  onClick={() => {
                    const fn = act.fn;
                    setToast(null);
                    setToastAcciones([]);
                    fn();
                  }}
                  className="shrink-0 -my-1 px-3 py-1 rounded-full font-semibold bg-white/15 hover:bg-white/25 text-[var(--on-brand)] transition-colors cursor-pointer"
                >
                  {act.label}
                </button>
              ))}
              {toastAcciones.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setToast(null);
                    setToastAcciones([]);
                  }}
                  className="p-1 rounded-full text-[var(--on-brand)]/75 hover:text-[var(--on-brand)] hover:bg-white/15 transition-colors cursor-pointer"
                  aria-label={lang === 'en' ? 'Dismiss' : 'Cerrar'}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      )}
      </div>
      </div>
    </TipKitProvider>
  );
}
