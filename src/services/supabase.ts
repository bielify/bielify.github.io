import {
  AccionCarroceria,
  BackupSnapshot,
  CitaCalendario,
  CotizacionProveedor,
  DatosSeguro,
  HojaTrabajo,
  Inspeccion,
  Pedido,
  PiezaInspeccion,
  PiezaTrabajo,
  Proveedor,
  UbicacionVehiculo,
} from '../types/bielify';
import {
  ConfigNomina,
  hasPayrollConfigData,
  sanitizePayrollConfig,
} from '../data/payroll';
import {
  sanitizeTechniciansState,
  WorkshopTechniciansState,
} from '../utils/techniciansStore';
import {
  encodeHojaTrabajadorForDb,
  getHojaDepartment,
  parseHojaRolesFromRow,
} from '../utils/workOrderRoles';

// ============================================================
//  Bielify — Supabase Auth & Multi-Tenant Cloud Persistence
//  Supports per-workshop RLS isolation (workshops, workshop_members,
//  workshop_settings) plus backward-compatible fallback before
//  running supabase-multi-tenant.sql.
// ============================================================

const DEFAULT_SUPABASE_URL = 'https://ukvxmhsvqgzalvqikvxv.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVrdnhtaHN2cWd6YWx2cWlrdnh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMxMDI2MjMsImV4cCI6MjA5ODY3ODYyM30.TVsYfUqGvJCFeOM663qukHdAIx8JatldGJjddxmAJAQ';

const PREVIEW_LOCAL_ONLY =
  typeof (window as any).__BIELIFY_LOCAL_PREVIEW__ !== 'undefined' &&
  Boolean((window as any).__BIELIFY_LOCAL_PREVIEW__);

// Demo pública: se compila con VITE_BIELIFY_DEMO=1. La condición se resuelve al
// compilar, así que la dirección y la clave del taller ni siquiera entran en el
// archivo de la demo (comprobarlo siempre con grep antes de publicarla).
export const SUPABASE_URL: string =
  import.meta.env.VITE_BIELIFY_DEMO === '1' || PREVIEW_LOCAL_ONLY
    ? ''
    : (import.meta.env.VITE_SUPABASE_URL ?? DEFAULT_SUPABASE_URL);

export const SUPABASE_ANON_KEY: string =
  import.meta.env.VITE_BIELIFY_DEMO === '1' || PREVIEW_LOCAL_ONLY
    ? ''
    : (import.meta.env.VITE_SUPABASE_ANON_KEY ?? DEFAULT_SUPABASE_ANON_KEY);

export const isSupabaseConfigured = (): boolean =>
  Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

const AUTH_KEY = 'carservice-session';
const T_PED = 'pedido_items';
const T_INS = 'inspeccion_items';
const T_HOJ = 'hojas_trabajo';
const T_BAK = 'backups';
const T_PROV = 'proveedores';
const T_CIT = 'citas';
const T_SETTINGS = 'workshop_settings';
const T_MEMBERS = 'workshop_members';
const T_WORKSHOPS = 'workshops';

export interface SupabaseSession {
  access_token: string;
  refresh_token?: string;
  expires_at: number;
  email?: string;
}

export interface WorkshopContext {
  id: string;
  name: string;
  plan?: 'starter' | 'pro';
  billingCycle?: 'monthly' | 'annual';
  subscriptionStatus?: 'trialing' | 'active' | 'founder' | 'expired';
  trialEndsAt?: string | null;
  promoCodeUsed?: string | null;
}

export interface RedeemPromoResult {
  ok: boolean;
  error?: 'not_authenticated' | 'invalid_code' | 'not_configured' | 'rpc_missing' | string;
  plan?: 'starter' | 'pro';
  subscriptionStatus?: 'trialing' | 'active' | 'founder' | 'expired';
  grantsDays?: number | null;
  unlimited?: boolean;
  trialEndsAt?: string | null;
  label?: string;
}

export interface WorkshopSettingsCloud {
  payrollConfig?: ConfigNomina | null;
  techniciansState?: WorkshopTechniciansState | null;
  ubicaciones?: Record<string, UbicacionVehiculo> | null;
}

let authSession: SupabaseSession | null = null;
let onSessionExpiredCallback: (() => void) | null = null;
let currentWorkshop: WorkshopContext | null = null;

export function getCurrentWorkshop(): WorkshopContext | null {
  return currentWorkshop;
}

export function setOnSessionExpired(cb: (() => void) | null) {
  onSessionExpiredCallback = cb;
}

export function loadStoredSession(): SupabaseSession | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    authSession = raw ? (JSON.parse(raw) as SupabaseSession) : null;
  } catch {
    authSession = null;
  }
  return authSession;
}

export function getStoredSession(): SupabaseSession | null {
  return authSession;
}

export function hasValidSession(): boolean {
  return Boolean(authSession && authSession.access_token);
}

function storeSession(j: any, emailFallback?: string): SupabaseSession {
  const expiresAt = j.expires_at
    ? j.expires_at * 1000
    : Date.now() + (j.expires_in || 3600) * 1000;
  authSession = {
    access_token: j.access_token,
    refresh_token: j.refresh_token,
    expires_at: expiresAt,
    email: j.user?.email || emailFallback || authSession?.email,
  };
  try {
    localStorage.setItem(AUTH_KEY, JSON.stringify(authSession));
  } catch {
    // Ignore storage quota errors
  }
  return authSession;
}

export function clearStoredSession() {
  authSession = null;
  currentWorkshop = null;
  tablaHojas = true;
  tablaProveedores = true;
  tablaCitas = true;
  tablaWorkshopSettings = true;
  missingColsByTable.clear();
  try {
    localStorage.removeItem(AUTH_KEY);
  } catch {
    // Ignore
  }
}

// Errores de acceso de Supabase en lenguaje claro y diciendo qué hacer
function mensajeAcceso(data: any, porDefecto: string): string {
  const codigo = String(data?.error_code || data?.code || '');
  const texto = String(data?.msg || data?.error_description || data?.message || '').toLowerCase();
  if (codigo === 'signup_disabled' || texto.includes('signups not allowed'))
    return 'El alta de talleres nuevos está cerrada por ahora. Si ya tienes cuenta, usa «Iniciar sesión».';
  if (codigo === 'invalid_credentials' || texto.includes('invalid login credentials'))
    return 'Correo o contraseña incorrectos. Revisa los dos y vuelve a probar.';
  if (codigo === 'email_not_confirmed' || texto.includes('email not confirmed'))
    return 'Aún no has confirmado tu correo. Abre el enlace que te enviamos y vuelve a entrar.';
  if (codigo === 'user_already_exists' || texto.includes('already registered'))
    return 'Ya hay una cuenta con ese correo. Usa «Iniciar sesión».';
  if (codigo === 'weak_password' || texto.includes('password should be'))
    return 'La contraseña es demasiado corta: usa al menos 6 caracteres.';
  if (codigo === 'email_address_invalid' || texto.includes('invalid format'))
    return 'Ese correo no parece válido. Revísalo.';
  if (codigo.includes('rate_limit') || texto.includes('rate limit'))
    return 'Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.';
  return porDefecto;
}

export async function signInSupabase(
  email: string,
  password: string
): Promise<SupabaseSession> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase no está configurado en este entorno.');
  }
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      mensajeAcceso(
        err,
        res.status === 400
          ? 'Correo o contraseña incorrectos. Revisa los dos y vuelve a probar.'
          : 'No se pudo iniciar sesión. Revisa tu conexión y vuelve a probar.'
      )
    );
  }
  const data = await res.json();
  return storeSession(data, email);
}

export async function signUpSupabase(
  email: string,
  password: string,
  metadata?: {
    workshopName?: string;
    operatorName?: string;
    termsAcceptedAt?: string;
    termsVersion?: string;
  }
): Promise<{ session: SupabaseSession | null; needsConfirmation: boolean }> {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase no está configurado en este entorno.');
  }
  const userData = metadata
    ? {
        workshopName: metadata.workshopName,
        operatorName: metadata.operatorName,
        ...(metadata.termsAcceptedAt
          ? { terms_accepted_at: metadata.termsAcceptedAt }
          : {}),
        ...(metadata.termsVersion
          ? { terms_version: metadata.termsVersion }
          : {}),
      }
    : undefined;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      password,
      data: userData,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      mensajeAcceso(data, 'No se pudo crear la cuenta. Revisa tu conexión y vuelve a probar.')
    );
  }
  if (data?.access_token) {
    return { session: storeSession(data, email), needsConfirmation: false };
  }
  return { session: null, needsConfirmation: true };
}

let refreshInFlight: Promise<boolean> | null = null;

export async function refreshSupabaseSession(): Promise<boolean> {
  if (!isSupabaseConfigured() || !authSession?.refresh_token) return false;
  if (refreshInFlight) return refreshInFlight;

  const tokenToUse = authSession.refresh_token;
  refreshInFlight = (async () => {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`,
        {
          method: 'POST',
          headers: {
            apikey: SUPABASE_ANON_KEY,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ refresh_token: tokenToUse }),
        }
      );
      if (!res.ok) return false;
      storeSession(await res.json());
      return true;
    } catch {
      return false;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function signOutSupabase(): Promise<void> {
  if (isSupabaseConfigured() && authSession?.access_token) {
    try {
      await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${authSession.access_token}`,
        },
      });
    } catch {
      // Ignore network errors on logout
    }
  }
  clearStoredSession();
}

/** Token de la sesión iniciada (o null). Lo usa el servidor de peritaciones para saber quién llama. */
export function getAccessToken(): string | null {
  return authSession?.access_token || null;
}

function authBearer(): string {
  return authSession?.access_token || SUPABASE_ANON_KEY;
}

async function sbFetch(url: string, options: RequestInit = {}): Promise<Response> {
  if (
    authSession?.refresh_token &&
    authSession.expires_at &&
    authSession.expires_at < Date.now() + 30000
  ) {
    await refreshSupabaseSession();
  }

  const method = (options.method || 'GET').toUpperCase();
  const useKeepalive =
    method !== 'GET' &&
    method !== 'HEAD' &&
    typeof options.body === 'string' &&
    options.body.length < 60000;

  const doFetch = () =>
    fetch(url, {
      ...(useKeepalive ? { keepalive: true } : {}),
      ...options,
      headers: {
        ...(options.headers || {}),
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${authBearer()}`,
      },
    });

  const usedToken = authSession?.access_token;
  let res = await doFetch();
  if (res.status === 401 && authSession) {
    const refreshed =
      (authSession.access_token && authSession.access_token !== usedToken) ||
      (await refreshSupabaseSession());
    if (refreshed) res = await doFetch();
    if (res.status === 401) {
      clearStoredSession();
      onSessionExpiredCallback?.();
      throw new Error('Sesión caducada');
    }
  }
  return res;
}

// Optional columns added over time — strip gracefully per table if DB hasn't run newer migrations yet
const OPTIONAL_COLS = [
  'workshop_id',
  'cliente',
  'anotado_por',
  'insp_id',
  'pieza_id',
  'referencia',
  'seguro',
  'fotos',
  'ubicacion',
  'llave',
  'fecha_matriculacion',
  'fecha_terminada',
  'chapista',
  'preparador',
  'pintor',
  'pulidor',
  'telefono',
  'tipo',
  'citas',
  'updated_at',
];

function withWorkshopId<T extends Record<string, any>>(row: T): T & { workshop_id?: string } {
  return currentWorkshop?.id ? { ...row, workshop_id: currentWorkshop.id } : row;
}
const missingColsByTable = new Map<string, Set<string>>();

function getMissingSet(table: string): Set<string> {
  let set = missingColsByTable.get(table);
  if (!set) {
    set = new Set<string>();
    missingColsByTable.set(table, set);
  }
  return set;
}

function stripMissingCols<T extends Record<string, any>>(
  table: string,
  row: T
): Record<string, any> {
  const missing = missingColsByTable.get(table);
  if (!missing || missing.size === 0) return row;
  const out: Record<string, any> = {};
  for (const k of Object.keys(row)) {
    if (!missing.has(k)) out[k] = row[k];
  }
  return out;
}

function detectMissingCol(table: string, err: unknown): string | null {
  const msg = String((err as any)?.message || err || '');
  const missing = getMissingSet(table);

  // Match PostgREST PGRST204 / Postgres 42703 undefined_column messages strictly
  const pgrstMatch = msg.match(/Could not find the '([a-zA-Z0-9_]+)' column/i);
  if (pgrstMatch?.[1] && !missing.has(pgrstMatch[1])) {
    return pgrstMatch[1];
  }
  const pgMatch = msg.match(
    /column\s+"([a-zA-Z0-9_]+)"\s+(?:of\s+relation\s+"[^"]+"\s+)?does\s+not\s+exist/i
  );
  if (pgMatch?.[1] && !missing.has(pgMatch[1])) {
    return pgMatch[1];
  }

  if (/PGRST204|42703|does not exist|schema cache/i.test(msg)) {
    return (
      OPTIONAL_COLS.find(
        (c) => !missing.has(c) && new RegExp(`\\b${c}\\b`).test(msg)
      ) || null
    );
  }
  return null;
}

async function withAvailableCols<T>(
  table: string,
  action: () => Promise<T>,
  retriesLeft = 10
): Promise<T> {
  try {
    return await action();
  } catch (e) {
    if (retriesLeft <= 0) throw e;
    const col = detectMissingCol(table, e);
    if (!col) throw e;
    getMissingSet(table).add(col);
    return withAvailableCols(table, action, retriesLeft - 1);
  }
}

function isMissingTableError(err: unknown): boolean {
  const msg = String((err as any)?.message || err || '');
  return /\b404\b/.test(msg) || /PGRST205|Could not find the table|does not exist/i.test(msg);
}

async function sbUpsertRow(
  table: string,
  rowObj: Record<string, any>,
  conflictCol = 'id'
): Promise<void> {
  const res = await sbFetch(
    `${SUPABASE_URL}/rest/v1/${table}?on_conflict=${conflictCol}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify(rowObj),
    }
  );
  if (!res.ok) {
    throw new Error(`${table} upsert ${res.status} ${await res.text().catch(() => '')}`);
  }
}

async function sbInsertMany(
  table: string,
  rowObjs: Record<string, any>[]
): Promise<void> {
  if (!rowObjs.length) return;
  const res = await sbFetch(`${SUPABASE_URL}/rest/v1/${table}?on_conflict=id`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify(rowObjs),
  });
  if (!res.ok) {
    throw new Error(
      `${table} insert-many ${res.status} ${await res.text().catch(() => '')}`
    );
  }
}

async function sbDeleteRow(table: string, id: string): Promise<void> {
  const res = await sbFetch(
    `${SUPABASE_URL}/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  );
  if (!res.ok) throw new Error(`${table} delete ${res.status}`);
}

// ============================================================
//  Row Mappers (camelCase <-> snake_case)
// ============================================================

function pedidoToRow(p: Pedido): Record<string, any> {
  return withWorkshopId({
    id: p.id,
    matricula: p.matricula,
    marca: p.marca || null,
    pieza: p.pieza,
    referencia: p.referencia || null,
    proveedor: p.proveedor,
    precio: Number.isFinite(p.precio) ? p.precio : null,
    descuento: Number.isFinite(p.descuento) ? p.descuento : 0,
    fecha_pedido: p.fechaPedido || null,
    estado: p.estado || 'pedido',
    fecha_recibido: p.fechaRecibido || null,
    insp_id: p.inspId || null,
    pieza_id: p.piezaId || null,
    anotado_por: p.anotadoPor || null,
    updated_at: new Date().toISOString(),
  });
}

function rowToPedido(r: any): Pedido {
  return {
    id: String(r.id),
    matricula: r.matricula || '',
    marca: r.marca || '',
    pieza: r.pieza || '',
    referencia: r.referencia || undefined,
    proveedor: r.proveedor || '',
    precio: r.precio != null ? Number(r.precio) : 0,
    descuento: r.descuento != null ? Number(r.descuento) : 0,
    fechaPedido: r.fecha_pedido || new Date().toISOString().slice(0, 10),
    estado:
      r.estado === 'recibido'
        ? 'recibido'
        : r.estado === 'pendiente_enviar'
        ? 'pendiente_enviar'
        : 'pedido',
    fechaRecibido: r.fecha_recibido || undefined,
    inspId: r.insp_id || undefined,
    piezaId: r.pieza_id || undefined,
    anotadoPor: r.anotado_por || undefined,
  };
}

function normalizePiezaInsp(raw: any, idx: number): PiezaInspeccion {
  const rawQuotes = Array.isArray(raw?.precios) ? raw.precios : [];
  const precios: CotizacionProveedor[] = rawQuotes
    .filter((q: any) => q && (q.proveedor || q.precio != null))
    .map((q: any, qIdx: number) => ({
      id: String(q.id || `q_${idx}_${qIdx}`),
      proveedor: String(q.proveedor || ''),
      precio: Number(q.precio) || 0,
      descuento: Number(q.descuento) || 0,
      plazo: q.plazo ? String(q.plazo) : undefined,
    }));

  const estado =
    raw?.estado === 'pedido' || raw?.estado === 'en-pedido'
      ? raw.estado
      : 'pendiente';

  return {
    id: String(raw?.id || `pz_${Date.now()}_${idx}`),
    nombre: String(raw?.nombre || raw?.pieza || ''),
    referencia: raw?.referencia ? String(raw.referencia) : undefined,
    estado,
    precios,
    precioPerito:
      raw?.precioPerito != null && Number(raw.precioPerito) > 0
        ? Number(raw.precioPerito)
        : undefined,
    precioCliente:
      raw?.precioCliente != null && Number(raw.precioCliente) > 0
        ? Number(raw.precioCliente)
        : undefined,
    nota: raw?.nota ? String(raw.nota) : undefined,
  };
}

const VALID_HOJA_ACTIONS = new Set<AccionCarroceria>([
  'reparar',
  'sustituir',
  'pintar',
  'difuminar',
  'pulir',
  'mantenimiento',
  'diagnostico',
  'reparacion_mecanica',
  'electricidad',
  'frenos_neumaticos',
]);

function inspToRow(insp: Inspeccion): Record<string, any> {
  const row: Record<string, any> = {
    id: insp.id,
    matricula: insp.matricula,
    marca: insp.marca || null,
    cliente: insp.cliente || null,
    anotado_por: insp.anotadoPor || null,
    bastidor: insp.bastidor || null,
    fecha_matriculacion: insp.fechaMatriculacion || null,
    creada: insp.creada || null,
    seguro: insp.seguro || null,
    fotos: insp.fotos && insp.fotos.length > 0 ? insp.fotos : null,
    piezas: insp.piezas || [],
    updated_at: new Date().toISOString(),
  };
  return withWorkshopId(row);
}

function rowToInsp(r: any): Inspeccion {
  let rawPiezas: any[] = [];
  try {
    rawPiezas = Array.isArray(r.piezas)
      ? r.piezas
      : r.piezas
      ? JSON.parse(r.piezas)
      : [];
  } catch {
    rawPiezas = [];
  }

  let seguro: DatosSeguro | undefined;
  try {
    const rawSeg =
      typeof r.seguro === 'string' ? JSON.parse(r.seguro) : r.seguro;
    if (
      rawSeg &&
      typeof rawSeg === 'object' &&
      (rawSeg.compania || rawSeg.numeroSiniestro || rawSeg.perito)
    ) {
      seguro = rawSeg as DatosSeguro;
    }
  } catch {
    seguro = undefined;
  }

  let fotos: Inspeccion['fotos'];
  try {
    const rawFotos =
      typeof r.fotos === 'string' ? JSON.parse(r.fotos) : r.fotos;
    if (Array.isArray(rawFotos) && rawFotos.length > 0) {
      const valid = rawFotos
        .filter(
          (f: any) => f && typeof f.dataUrl === 'string' && f.dataUrl.length > 0
        )
        .map((f: any, idx: number) => ({
          ...f,
          id: String(f.id || `ph_${r.id || 'insp'}_${idx}`),
        }));
      if (valid.length > 0) {
        fotos = valid;
      }
    }
  } catch {
    fotos = undefined;
  }

  return {
    id: String(r.id),
    matricula: r.matricula || '',
    marca: r.marca || '',
    cliente: r.cliente || '—',
    anotadoPor: r.anotado_por || undefined,
    bastidor: r.bastidor || '',
    fechaMatriculacion: r.fecha_matriculacion || undefined,
    creada: r.creada || new Date().toISOString().slice(0, 10),
    seguro,
    fotos,
    piezas: rawPiezas.map((p, idx) => normalizePiezaInsp(p, idx)),
  };
}

function hojaToRow(h: HojaTrabajo): Record<string, any> {
  const row: Record<string, any> = {
    id: h.id,
    matricula: h.matricula,
    marca: h.marca || null,
    trabajador: encodeHojaTrabajadorForDb(h),
    chapista: h.chapista?.trim() || null,
    preparador: h.preparador?.trim() || null,
    pintor: h.pintor?.trim() || null,
    pulidor: h.pulidor?.trim() || null,
    fecha_recepcion: h.fechaRecepcion || null,
    fecha_entrega: h.fechaEntrega || null,
    piezas: h.piezas || [],
    notas: h.notas || null,
    estado: h.estado || 'abierta',
    fecha_terminada: h.fechaTerminada || null,
    anotado_por: h.anotadoPor || null,
    ubicacion: h.ubicacion || null,
    llave: h.llave || null,
    updated_at: new Date().toISOString(),
  };
  return withWorkshopId(row);
}

function rowToHoja(r: any): HojaTrabajo {
  let rawPiezas: any[] = [];
  try {
    rawPiezas = Array.isArray(r.piezas)
      ? r.piezas
      : r.piezas
      ? JSON.parse(r.piezas)
      : [];
  } catch {
    rawPiezas = [];
  }

  const piezas: PiezaTrabajo[] = rawPiezas.map((p: any, idx: number) => ({
    id: String(p?.id || `panel_${idx}`),
    nombre: String(p?.nombre || p?.id || ''),
    acciones: (Array.isArray(p?.acciones) ? p.acciones : []).filter((a: any) =>
      VALID_HOJA_ACTIONS.has(a as AccionCarroceria)
    ) as AccionCarroceria[],
    nota: p?.nota ? String(p.nota) : undefined,
    esPersonalizada: p?.esPersonalizada === true ? true : undefined,
    contarPulido: typeof p?.contarPulido === 'boolean' ? p.contarPulido : undefined,
  }));

  const roles = parseHojaRolesFromRow(r);

  return {
    id: String(r.id),
    matricula: r.matricula || '',
    marca: r.marca || '',
    trabajador: roles.trabajador,
    chapista: roles.chapista,
    preparador: roles.preparador,
    pintor: roles.pintor,
    pulidor: roles.pulidor,
    rolesAsignados: roles.rolesAsignados,
    departamento: getHojaDepartment({
      piezas,
      chapista: roles.chapista,
      preparador: roles.preparador,
      pintor: roles.pintor,
      pulidor: roles.pulidor,
      rolesAsignados: roles.rolesAsignados,
    }),
    fechaRecepcion: r.fecha_recepcion || '',
    fechaEntrega: r.fecha_entrega || '',
    piezas,
    notas: r.notas || undefined,
    estado: r.estado === 'terminada' ? 'terminada' : 'abierta',
    fechaTerminada: r.fecha_terminada || undefined,
    anotadoPor: r.anotado_por || undefined,
    ubicacion: r.ubicacion || undefined,
    llave: r.llave || undefined,
  };
}

function citaToRow(c: CitaCalendario): Record<string, any> {
  return withWorkshopId({
    id: c.id,
    fecha: c.fecha,
    hora: c.hora ?? '',
    matricula: c.matricula ?? '',
    marca: c.marca || null,
    cliente: c.cliente || null,
    telefono: c.telefono || null,
    motivo: c.motivo || null,
    notas: c.notas || null,
    tipo: c.tipo || 'inspeccion',
    updated_at: new Date().toISOString(),
  });
}

function rowToCita(r: any): CitaCalendario {
  const tipo =
    r.tipo === 'entrega' ||
    r.tipo === 'carroceria' ||
    r.tipo === 'mantenimiento' ||
    r.tipo === 'nota'
      ? r.tipo
      : 'inspeccion';
  return {
    id: String(r.id),
    fecha: r.fecha || new Date().toISOString().slice(0, 10),
    hora: typeof r.hora === 'string' ? r.hora : tipo === 'nota' ? '' : '09:00',
    matricula: r.matricula || '',
    marca: r.marca || '',
    cliente: r.cliente || (tipo === 'nota' ? '' : '—'),
    telefono: r.telefono || undefined,
    motivo: r.motivo || '',
    notas: r.notas || undefined,
    tipo,
  };
}

// Table availability flags (graceful degradation if optional migrations aren't run yet)
let tablaHojas = true;
let tablaProveedores = true;
let tablaCitas = true;
let tablaWorkshopSettings = true;

export function isWorkshopSettingsAvailable(): boolean {
  return canSyncCloud() && tablaWorkshopSettings && Boolean(currentWorkshop?.id);
}

// ============================================================
//  Public CRUD Operations (only active when authenticated)
// ============================================================

export function canSyncCloud(): boolean {
  return isSupabaseConfigured() && hasValidSession();
}

export class CargaIncompletaError extends Error {
  constructor() {
    super('No se pudieron cargar todos los datos del taller.');
    this.name = 'CargaIncompletaError';
  }
}

/**
 * Ensures the signed-in user belongs to an isolated workshop in Supabase
 * (calls RPC `ensure_my_workshop` if `supabase-multi-tenant.sql` has been run).
 * Gracefully returns null if the multi-tenant SQL migration hasn't been applied yet.
 */
export async function ensureWorkshopContext(
  workshopNameHint?: string
): Promise<WorkshopContext | null> {
  if (!canSyncCloud()) return null;
  if (currentWorkshop?.id) return currentWorkshop;

  try {
    const rpcRes = await sbFetch(`${SUPABASE_URL}/rest/v1/rpc/ensure_my_workshop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        p_name: workshopNameHint?.trim() || null,
      }),
    });
    if (rpcRes.ok) {
      const raw = await rpcRes.json().catch(() => null);
      const row = Array.isArray(raw) ? raw[0] : raw;
      if (row?.workshop_id) {
        currentWorkshop = {
          id: String(row.workshop_id),
          name: String(row.workshop_name || workshopNameHint || 'Mi taller'),
        };
        return currentWorkshop;
      }
    }
  } catch {
    // Fall through to direct membership lookup / single-tenant fallback
  }

  try {
    const memRes = await sbFetch(
      `${SUPABASE_URL}/rest/v1/${T_MEMBERS}?select=workshop_id&limit=1`
    );
    if (memRes.ok) {
      const rows = await memRes.json().catch(() => []);
      if (Array.isArray(rows) && rows[0]?.workshop_id) {
        currentWorkshop = {
          id: String(rows[0].workshop_id),
          name: workshopNameHint?.trim() || 'Mi taller',
        };
        return currentWorkshop;
      }
    }
  } catch {
    // Ignore if workshop_members doesn't exist yet
  }

  return null;
}

export async function loadAllWorkshopData(workshopNameHint?: string): Promise<{
  workshop: WorkshopContext | null;
  pedidos: Pedido[];
  inspecciones: Inspeccion[];
  hojas: HojaTrabajo[];
  proveedores: Proveedor[] | null;
  citas: CitaCalendario[] | null;
  /** null = no se pudieron leer las copias; se conservan las que ya había en pantalla. */
  backups: BackupSnapshot[] | null;
  settings: WorkshopSettingsCloud | null;
  settingsAvailable: boolean;
}> {
  const workshop = await ensureWorkshopContext(workshopNameHint);
  const wsFilter = workshop?.id
    ? `id=eq.${encodeURIComponent(workshop.id)}&select=*&limit=1`
    : `select=*&order=created_at.asc&limit=1`;
  const setFilter = workshop?.id
    ? `workshop_id=eq.${encodeURIComponent(workshop.id)}&select=*&limit=1`
    : `select=*&limit=1`;

  const [pedRes, insRes, hojRes, provRes, citRes, bakRes, setRes, wsRes] = await Promise.all([
    sbFetch(`${SUPABASE_URL}/rest/v1/${T_PED}?select=*`).catch(() => null),
    sbFetch(`${SUPABASE_URL}/rest/v1/${T_INS}?select=*`).catch(() => null),
    sbFetch(`${SUPABASE_URL}/rest/v1/${T_HOJ}?select=*`).catch(() => null),
    sbFetch(`${SUPABASE_URL}/rest/v1/${T_PROV}?select=*`).catch(() => null),
    sbFetch(`${SUPABASE_URL}/rest/v1/${T_CIT}?select=*`).catch(() => null),
    sbFetch(
      `${SUPABASE_URL}/rest/v1/${T_BAK}?select=*&order=created_at.desc&limit=30`
    ).catch(() => null),
    sbFetch(`${SUPABASE_URL}/rest/v1/${T_SETTINGS}?${setFilter}`).catch(() => null),
    sbFetch(`${SUPABASE_URL}/rest/v1/${T_WORKSHOPS}?${wsFilter}`).catch(() => null),
  ]);

  if (wsRes && wsRes.ok) {
    const wsRows = await wsRes.json().catch(() => []);
    const wsRow = Array.isArray(wsRows) ? wsRows[0] : null;
    if (wsRow?.id) {
      const status =
        wsRow.subscription_status === 'founder' ||
        wsRow.subscription_status === 'active' ||
        wsRow.subscription_status === 'expired'
          ? wsRow.subscription_status
          : 'trialing';
      currentWorkshop = {
        id: String(workshop?.id || wsRow.id),
        name: String(wsRow.name || workshop?.name || workshopNameHint || 'Mi taller'),
        plan: wsRow.plan === 'starter' ? 'starter' : 'pro',
        billingCycle: wsRow.billing_cycle === 'annual' ? 'annual' : 'monthly',
        subscriptionStatus: status,
        trialEndsAt: wsRow.trial_ends_at ? String(wsRow.trial_ends_at) : null,
        promoCodeUsed: wsRow.promo_code_used ? String(wsRow.promo_code_used) : null,
      };
    }
  }

  // Si pedidos, inspecciones u hojas no llegan, NO se devuelve una lista
  // vacía: parecería que el taller no tiene datos y una copia o una
  // restauración hecha en ese estado podría borrar todo.
  if (!pedRes || !pedRes.ok || !insRes || !insRes.ok) {
    throw new CargaIncompletaError();
  }
  const pedidos: Pedido[] = (await pedRes.json()).map(rowToPedido);
  const inspecciones: Inspeccion[] = (await insRes.json()).map(rowToInsp);

  let hojas: HojaTrabajo[] = [];
  if (hojRes && hojRes.ok) {
    tablaHojas = true;
    hojas = (await hojRes.json()).map(rowToHoja);
  } else if (hojRes && (hojRes.status === 404 || hojRes.status === 400)) {
    tablaHojas = false;
  } else {
    throw new CargaIncompletaError();
  }

  let proveedores: Proveedor[] | null = null;
  if (provRes && provRes.ok) {
    tablaProveedores = true;
    proveedores = (await provRes.json())
      .filter((r: any) => r?.nombre)
      .map((r: any) => ({
        nombre: String(r.nombre),
        telefono: String(r.telefono || ''),
      }));
  } else if (provRes && (provRes.status === 404 || provRes.status === 400)) {
    tablaProveedores = false;
  }

  let citas: CitaCalendario[] | null = null;
  if (citRes && citRes.ok) {
    tablaCitas = true;
    citas = (await citRes.json()).map(rowToCita);
  } else if (citRes && (citRes.status === 404 || citRes.status === 400)) {
    tablaCitas = false;
  }

  let settings: WorkshopSettingsCloud | null = null;
  if (setRes && setRes.ok) {
    tablaWorkshopSettings = true;
    const rows = await setRes.json().catch(() => []);
    const row = Array.isArray(rows) ? rows[0] : null;
    if (row) {
      if (!currentWorkshop && row.workshop_id) {
        currentWorkshop = {
          id: String(row.workshop_id),
          name: workshopNameHint?.trim() || 'Mi taller',
        };
      }
      const rawTech = sanitizeTechniciansState(row.technicians_state);
      const hasTech = rawTech.added.length > 0 || rawTech.removed.length > 0;
      const rawUbi =
        row.ubicaciones && typeof row.ubicaciones === 'object'
          ? (row.ubicaciones as Record<string, UbicacionVehiculo>)
          : null;
      const hasUbi = Boolean(rawUbi && Object.keys(rawUbi).length > 0);
      settings = {
        payrollConfig: hasPayrollConfigData(row.payroll_config)
          ? sanitizePayrollConfig(row.payroll_config)
          : null,
        techniciansState: hasTech ? rawTech : null,
        ubicaciones: hasUbi ? rawUbi : null,
      };
    } else {
      settings = { payrollConfig: null, techniciansState: null, ubicaciones: null };
    }
  } else if (setRes && (setRes.status === 404 || setRes.status === 400)) {
    tablaWorkshopSettings = false;
  }

  const backups: BackupSnapshot[] | null =
    bakRes && bakRes.ok
      ? (await bakRes.json()).map((b: any) => {
          const bPed = Array.isArray(b.pedidos) ? b.pedidos : [];
          const bIns = Array.isArray(b.inspecciones) ? b.inspecciones : [];
          const bHoj = Array.isArray(b.hojas)
            ? b.hojas.map((h: any) =>
                h.fecha_recepcion !== undefined ? rowToHoja(h) : h
              )
            : [];
          const hasCitas = Array.isArray(b.citas);
          return {
            id: String(b.id),
            createdAt: b.created_at
              ? new Date(b.created_at).toLocaleString('es-ES', {
                  day: '2-digit',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '',
            createdAtIso: b.created_at ? String(b.created_at) : undefined,
            etiqueta: b.etiqueta || 'Copia automática',
            pedidosCount: bPed.length,
            inspeccionesCount: bIns.length,
            hojasCount: bHoj.length,
            citasCount: hasCitas ? b.citas.length : 0,
            citasIncluded: hasCitas,
            payload: {
              pedidos: bPed.map((p: any) =>
                p.fecha_pedido !== undefined ? rowToPedido(p) : p
              ),
              inspecciones: bIns.map((i: any) =>
                i.fecha_matriculacion !== undefined ? rowToInsp(i) : i
              ),
              hojas: bHoj,
              citas: hasCitas ? b.citas.map((c: any) => rowToCita(c)) : [],
            },
          };
        })
      : null;

  return {
    workshop: currentWorkshop || workshop,
    pedidos,
    inspecciones,
    hojas,
    proveedores,
    citas,
    backups,
    settings,
    settingsAvailable: tablaWorkshopSettings && Boolean(currentWorkshop?.id),
  };
}

export async function saveWorkshopSettingsCloud(
  partial: WorkshopSettingsCloud
): Promise<boolean> {
  if (!canSyncCloud() || !tablaWorkshopSettings) return false;
  const ws = currentWorkshop || (await ensureWorkshopContext());
  if (!ws?.id) return false;

  const payload: Record<string, any> = {
    workshop_id: ws.id,
    updated_at: new Date().toISOString(),
  };
  if (partial.payrollConfig !== undefined) {
    payload.payroll_config = partial.payrollConfig ?? {};
  }
  if (partial.techniciansState !== undefined) {
    payload.technicians_state = partial.techniciansState ?? { added: [], removed: [] };
  }
  if (partial.ubicaciones !== undefined) {
    payload.ubicaciones = partial.ubicaciones ?? {};
  }

  try {
    await sbUpsertRow(T_SETTINGS, payload, 'workshop_id');
    return true;
  } catch (err) {
    if (isMissingTableError(err)) {
      tablaWorkshopSettings = false;
      return false;
    }
    throw err;
  }
}

/**
 * Validates and redeems a private promo code strictly server-side via Supabase RPC.
 * Zero promo codes exist in the frontend bundle.
 */
export async function redeemPromoCodeCloud(code: string): Promise<RedeemPromoResult> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: 'not_configured' };
  }
  if (!hasValidSession()) {
    return { ok: false, error: 'not_authenticated' };
  }
  const clean = code.trim();
  if (clean.length < 4) {
    return { ok: false, error: 'invalid_code' };
  }

  try {
    const res = await sbFetch(`${SUPABASE_URL}/rest/v1/rpc/redeem_promo_code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_code: clean }),
    });
    if (res.status === 404) {
      return { ok: false, error: 'rpc_missing' };
    }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || data.ok !== true) {
      return {
        ok: false,
        error: String(data?.error || 'invalid_code'),
      };
    }

    const plan: 'starter' | 'pro' = data.plan === 'starter' ? 'starter' : 'pro';
    const subscriptionStatus =
      data.subscription_status === 'founder'
        ? 'founder'
        : data.subscription_status === 'active'
        ? 'active'
        : 'trialing';
    if (currentWorkshop) {
      currentWorkshop = {
        ...currentWorkshop,
        plan,
        subscriptionStatus,
        trialEndsAt: data.trial_ends_at ? String(data.trial_ends_at) : null,
        promoCodeUsed: clean.toUpperCase(),
      };
    }

    return {
      ok: true,
      plan,
      subscriptionStatus,
      grantsDays: typeof data.grants_days === 'number' ? data.grants_days : null,
      unlimited: Boolean(data.unlimited),
      trialEndsAt: data.trial_ends_at ? String(data.trial_ends_at) : null,
      label: data.label ? String(data.label) : undefined,
    };
  } catch {
    return { ok: false, error: 'network_error' };
  }
}

export async function startWorkshopTrialCloud(
  plan: 'starter' | 'pro',
  cycle: 'monthly' | 'annual'
): Promise<boolean> {
  if (!canSyncCloud()) return false;
  try {
    const res = await sbFetch(`${SUPABASE_URL}/rest/v1/rpc/start_workshop_trial`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_plan: plan, p_cycle: cycle }),
    });
    if (!res.ok) return false;
    const data = await res.json().catch(() => null);
    if (data?.ok && currentWorkshop) {
      currentWorkshop = {
        ...currentWorkshop,
        plan: 'pro',
        billingCycle: cycle,
        subscriptionStatus:
          currentWorkshop.subscriptionStatus === 'founder' ? 'founder' : 'trialing',
        trialEndsAt: data.trial_ends_at ? String(data.trial_ends_at) : currentWorkshop.trialEndsAt,
      };
    }
    return Boolean(data?.ok);
  } catch {
    return false;
  }
}

export async function savePedidoCloud(p: Pedido): Promise<void> {
  if (!canSyncCloud()) return;
  await withAvailableCols(T_PED, () =>
    sbUpsertRow(T_PED, stripMissingCols(T_PED, pedidoToRow(p)))
  );
}

export async function deletePedidoCloud(id: string): Promise<void> {
  if (!canSyncCloud()) return;
  await sbDeleteRow(T_PED, id);
}

export async function saveInspeccionCloud(insp: Inspeccion): Promise<void> {
  if (!canSyncCloud()) return;
  await withAvailableCols(T_INS, () =>
    sbUpsertRow(T_INS, stripMissingCols(T_INS, inspToRow(insp)))
  );
}

/**
 * Atomically updates (or clears to NULL) only the `fotos` column on an existing
 * inspection row via PATCH (with keepalive on deletes so immediate page refreshes
 * cannot cancel the write), falling back to full upsert if the row is not in DB yet.
 */
export async function updateInspeccionPhotosCloud(insp: Inspeccion): Promise<void> {
  if (!canSyncCloud()) return;
  const nextFotos = insp.fotos && insp.fotos.length > 0 ? insp.fotos : null;
  const updatedAt = new Date().toISOString();
  const patchUrl = `${SUPABASE_URL}/rest/v1/${T_INS}?id=eq.${encodeURIComponent(insp.id)}`;

  const doPatch = async (extra: Record<string, any> = {}) => {
    const bodyObj = stripMissingCols(T_INS, {
      fotos: nextFotos,
      updated_at: updatedAt,
      ...extra,
    });
    return sbFetch(patchUrl, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify(bodyObj),
    });
  };

  let res = await withAvailableCols(T_INS, async () => {
    const r = await doPatch();
    if (!r.ok && r.status !== 403) {
      throw new Error(`${T_INS} patch ${r.status} ${await r.text().catch(() => '')}`);
    }
    return r;
  });

  if (res.status === 403) {
    const ws = currentWorkshop || (await ensureWorkshopContext());
    if (ws?.id) {
      res = await withAvailableCols(T_INS, async () => {
        const r = await doPatch({ workshop_id: ws.id });
        if (!r.ok) {
          throw new Error(`${T_INS} patch ${r.status} ${await r.text().catch(() => '')}`);
        }
        return r;
      });
    } else {
      throw new Error(`${T_INS} patch 403`);
    }
  }

  const rows = await res.json().catch(() => null);
  if (Array.isArray(rows) && rows.length === 0) {
    await saveInspeccionCloud(insp);
  }
}

export async function deleteInspeccionCloud(id: string): Promise<void> {
  if (!canSyncCloud()) return;
  await sbDeleteRow(T_INS, id);
}

export async function saveHojaCloud(h: HojaTrabajo): Promise<void> {
  if (!canSyncCloud() || !tablaHojas) return;
  await withAvailableCols(T_HOJ, () =>
    sbUpsertRow(T_HOJ, stripMissingCols(T_HOJ, hojaToRow(h)))
  );
}

export async function deleteHojaCloud(id: string): Promise<void> {
  if (!canSyncCloud() || !tablaHojas) return;
  await sbDeleteRow(T_HOJ, id);
}

export async function saveCitaCloud(c: CitaCalendario): Promise<void> {
  if (!canSyncCloud() || !tablaCitas) return;
  try {
    await withAvailableCols(T_CIT, () =>
      sbUpsertRow(T_CIT, stripMissingCols(T_CIT, citaToRow(c)))
    );
  } catch (err) {
    if (isMissingTableError(err)) {
      tablaCitas = false;
      return;
    }
    throw err;
  }
}

export async function deleteCitaCloud(id: string): Promise<void> {
  if (!canSyncCloud() || !tablaCitas) return;
  try {
    await sbDeleteRow(T_CIT, id);
  } catch (err) {
    if (isMissingTableError(err)) {
      tablaCitas = false;
      return;
    }
    throw err;
  }
}

export async function saveProveedorCloud(
  nombre: string,
  telefono: string
): Promise<void> {
  if (!canSyncCloud() || !tablaProveedores) return;
  const row = withWorkshopId({
    nombre,
    telefono,
    updated_at: new Date().toISOString(),
  });
  const conflictTarget = currentWorkshop?.id ? 'workshop_id,nombre' : 'nombre';
  try {
    await withAvailableCols(T_PROV, () =>
      sbUpsertRow(T_PROV, stripMissingCols(T_PROV, row), conflictTarget)
    );
  } catch (err) {
    if (isMissingTableError(err)) {
      tablaProveedores = false;
      return;
    }
    // Fallback if composite PK hasn't been migrated yet
    if (conflictTarget !== 'nombre' && /on_conflict|constraint/i.test(String((err as any)?.message || err))) {
      await withAvailableCols(T_PROV, () =>
        sbUpsertRow(T_PROV, stripMissingCols(T_PROV, { nombre, telefono, updated_at: row.updated_at }), 'nombre')
      );
      return;
    }
    throw err;
  }
}

export async function createBackupCloud(
  etiqueta: string,
  data: {
    pedidos: Pedido[];
    inspecciones: Inspeccion[];
    hojas: HojaTrabajo[];
    citas?: CitaCalendario[];
  },
  options?: { omitPhotos?: boolean }
): Promise<void> {
  if (!canSyncCloud()) return;
  const storedInspecciones = options?.omitPhotos
    ? data.inspecciones.map((i) => ({
        ...i,
        fotos: undefined,
        ...(i.fotos && i.fotos.length > 0 ? { fotosOmitted: true } : {}),
      }))
    : data.inspecciones;
  const body = withWorkshopId<Record<string, any>>({
    etiqueta: etiqueta || 'manual',
    pedidos: data.pedidos,
    inspecciones: storedInspecciones,
    ...(tablaHojas ? { hojas: data.hojas.map(hojaToRow) } : {}),
    ...(tablaCitas && data.citas ? { citas: data.citas.map(citaToRow) } : {}),
  });
  await withAvailableCols(T_BAK, async () => {
    const guardada = await sbFetch(`${SUPABASE_URL}/rest/v1/${T_BAK}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(stripMissingCols(T_BAK, body)),
    });
    if (!guardada.ok) {
      throw new Error(`backup ${guardada.status} ${await guardada.text().catch(() => '')}`);
    }
  });
  // Prune old backups beyond 30
  try {
    const res = await sbFetch(
      `${SUPABASE_URL}/rest/v1/${T_BAK}?select=id&order=created_at.desc&offset=30`
    );
    if (res.ok) {
      const old = await res.json();
      for (const b of old) {
        await sbFetch(`${SUPABASE_URL}/rest/v1/${T_BAK}?id=eq.${b.id}`, {
          method: 'DELETE',
        });
      }
    }
  } catch {
    // Best-effort pruning
  }
}

async function borrarLasQueSobran(table: string, idsQueQuedan: string[]): Promise<void> {
  const res = await sbFetch(`${SUPABASE_URL}/rest/v1/${table}?select=id`);
  if (!res.ok) throw new Error(`${table} ids ${res.status}`);
  const quedan = new Set(idsQueQuedan.map(String));
  const sobran: string[] = (await res.json())
    .map((r: any) => String(r.id))
    .filter((id: string) => !quedan.has(id));
  for (let k = 0; k < sobran.length; k += 50) {
    const lote = sobran
      .slice(k, k + 50)
      .map((id) => `"${id.replace(/"/g, '\\"')}"`)
      .join(',');
    const del = await sbFetch(
      `${SUPABASE_URL}/rest/v1/${table}?id=in.(${encodeURIComponent(lote)})`,
      { method: 'DELETE' }
    );
    if (!del.ok) throw new Error(`${table} delete ${del.status}`);
  }
}

export async function restoreBackupCloud(
  snap: BackupSnapshot,
  currentData: {
    pedidos: Pedido[];
    inspecciones: Inspeccion[];
    hojas: HojaTrabajo[];
    citas?: CitaCalendario[];
  }
): Promise<void> {
  if (!canSyncCloud()) return;
  // 1) Copia de lo que hay ahora. Si no se puede guardar, no se sigue.
  await createBackupCloud('antes de restaurar', currentData);
  const currentPhotosById = new Map(
    currentData.inspecciones.map((i) => [i.id, i.fotos])
  );
  const restoredInspecciones = snap.payload.inspecciones.map((i) => {
    if (
      (i as any).fotosOmitted === true &&
      (!i.fotos || i.fotos.length === 0) &&
      currentPhotosById.get(i.id)?.length
    ) {
      return { ...i, fotos: currentPhotosById.get(i.id) };
    }
    return i;
  });
  // 2) Se escriben (o actualizan) las filas de la copia...
  await withAvailableCols(T_PED, () =>
    sbInsertMany(
      T_PED,
      snap.payload.pedidos.map((p) => stripMissingCols(T_PED, pedidoToRow(p)))
    )
  );
  await withAvailableCols(T_INS, () =>
    sbInsertMany(
      T_INS,
      restoredInspecciones.map((i) => stripMissingCols(T_INS, inspToRow(i)))
    )
  );
  const conHojas = tablaHojas && Array.isArray(snap.payload.hojas);
  if (conHojas) {
    await withAvailableCols(T_HOJ, () =>
      sbInsertMany(
        T_HOJ,
        snap.payload.hojas.map((h) => stripMissingCols(T_HOJ, hojaToRow(h)))
      )
    );
  }
  const conCitas =
    tablaCitas &&
    Array.isArray(snap.payload.citas) &&
    (snap.citasIncluded === true || snap.payload.citas.length > 0);
  if (conCitas) {
    await withAvailableCols(T_CIT, () =>
      sbInsertMany(
        T_CIT,
        snap.payload.citas.map((c) => stripMissingCols(T_CIT, citaToRow(c)))
      )
    );
  }
  // 3) ...y solo cuando todo eso ha ido bien se quitan las filas que no
  // estaban en la copia. Si algo falla antes, no se ha borrado nada.
  await borrarLasQueSobran(T_PED, snap.payload.pedidos.map((p) => p.id));
  await borrarLasQueSobran(T_INS, restoredInspecciones.map((i) => i.id));
  if (conHojas) {
    await borrarLasQueSobran(T_HOJ, snap.payload.hojas.map((h) => h.id));
  }
  if (conCitas) {
    await borrarLasQueSobran(T_CIT, snap.payload.citas.map((c) => c.id));
  }
}
