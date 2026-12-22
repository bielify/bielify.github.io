export type NavSection =
  | 'inicio'
  | 'inspecciones'
  | 'pedidos'
  | 'trabajos'
  | 'calendario'
  | 'analisis'
  | 'ajustes'
  | 'soporte';

export type ThemeId = 'stone' | 'carbon';
export type DensityMode = 'comfortable' | 'compact';
export type Lang = 'es' | 'en';
export type PlanId = 'starter' | 'pro';
export type BillingCycle = 'monthly' | 'annual';
export type AppSurface = 'landing' | 'payment' | 'app';

export interface WorkshopAccount {
  workshopName: string;
  email: string;
  signedIn: boolean;
  termsAcceptedAt?: string;
  termsVersion?: string;
}

export type EstadoPedido = 'pendiente_enviar' | 'pedido' | 'recibido';

export interface Pedido {
  id: string;
  matricula: string;
  marca: string;
  pieza: string;
  referencia?: string;
  proveedor: string;
  precio: number;
  descuento: number;
  fechaPedido: string; // YYYY-MM-DD
  estado: EstadoPedido;
  fechaRecibido?: string;
  inspId?: string;
  piezaId?: string;
  anotadoPor?: string;
}

export interface CotizacionProveedor {
  id: string;
  proveedor: string;
  precio: number;
  descuento: number;
  plazo?: string;
}

export type EstadoPiezaInsp = 'pendiente' | 'en-pedido' | 'pedido';

export interface DatosSeguro {
  compania: string;
  numeroSiniestro?: string;
  perito?: string;
  fechaPeritacion?: string; // YYYY-MM-DD
  plataforma?: string; // Audatex, GT Motive, SilverDAT, etc.
  archivoNombre?: string;
  totalValoracion?: number;
  franquicia?: number;
}

export interface UbicacionVehiculo {
  matricula: string;
  ubicacion: string;
  llave: string;
  cliente?: string;
  telefonoCliente?: string;
  listoEntregaDesde?: string; // YYYY-MM-DD
  entregadoEn?: string; // YYYY-MM-DD
  updatedAt: string; // YYYY-MM-DD
}

export interface PiezaInspeccion {
  id: string;
  nombre: string;
  referencia?: string;
  estado: EstadoPiezaInsp;
  precios: CotizacionProveedor[];
  precioPerito?: number; // Referencia orientativa del perito (base sin IVA), nunca mezclada con proveedores
  precioCliente?: number;
  nota?: string;
}

export interface FotoVehiculo {
  id: string;
  dataUrl: string;
  nota?: string;
  fecha: string; // YYYY-MM-DD
}

export interface Inspeccion {
  id: string;
  matricula: string;
  marca: string;
  cliente: string;
  bastidor: string;
  fechaMatriculacion?: string;
  creada: string; // YYYY-MM-DD
  anotadoPor?: string;
  seguro?: DatosSeguro;
  piezas: PiezaInspeccion[];
  fotos?: FotoVehiculo[];
}

export interface PeritacionPiezaExtraida {
  nombre: string;
  referencia?: string;
  precioPerito?: number;
  nota?: string;
}

export interface PeritacionTrabajoExtraido {
  panelId: string;
  nombre: string;
  acciones: AccionCarroceria[];
  nota?: string;
}

export interface PeritacionExtraida {
  vehiculo: {
    matricula: string;
    marca: string;
    bastidor: string;
    fechaMatriculacion?: string;
    cliente: string;
  };
  seguro: DatosSeguro;
  piezas: PeritacionPiezaExtraida[];
  trabajosCarroceria: PeritacionTrabajoExtraido[];
  resumenNotas?: string;
}

export type AccionCarroceria =
  | 'reparar'
  | 'sustituir'
  | 'pintar'
  | 'difuminar'
  | 'pulir'
  | 'mantenimiento'
  | 'diagnostico'
  | 'reparacion_mecanica'
  | 'electricidad'
  | 'frenos_neumaticos';

export interface PiezaTrabajo {
  id: string;
  nombre: string;
  acciones: AccionCarroceria[];
  nota?: string;
  esPersonalizada?: boolean;
  /** En piezas con acción 'pulir': false indica que el pulido NO se cuenta en analítica ni nómina. */
  contarPulido?: boolean;
}

export type RolTecnicoBuiltin =
  | 'chapista'
  | 'preparador'
  | 'pintor'
  | 'pulidor'
  | 'mecanico'
  | 'electricista'
  | 'diagnosis';

export type RolTecnico = RolTecnicoBuiltin | (string & {});

export type TipoTaller = 'carroceria' | 'mecanica' | 'mixto';

export interface RolConfigurado {
  id: string;
  labelEs: string;
  labelEn: string;
  shortEs: string;
  shortEn: string;
  builtin?: boolean;
}

export interface ConfigTaller {
  tipoTaller: TipoTaller;
  roles: RolConfigurado[];
  tiposTrabajo: AccionCarroceria[];
}

export interface HojaTrabajo {
  id: string;
  matricula: string;
  marca: string;
  /** Departamento de la orden: permite separar órdenes de Chapa y pintura vs Mecánica para el mismo coche. */
  departamento?: 'carroceria' | 'mecanica';
  trabajador: string;
  chapista?: string;
  preparador?: string;
  pintor?: string;
  pulidor?: string;
  /** Asignaciones por rol configurable (incluye roles mecánicos y personalizados). */
  rolesAsignados?: Record<string, string>;
  fechaRecepcion: string;
  fechaEntrega: string;
  piezas: PiezaTrabajo[];
  notas?: string;
  estado: 'abierta' | 'terminada';
  fechaTerminada?: string;
  anotadoPor?: string;
  ubicacion?: string;
  llave?: string;
}

export interface CitaCalendario {
  id: string;
  fecha: string; // YYYY-MM-DD
  hora: string; // HH:mm (24h European)
  matricula: string;
  marca: string;
  cliente: string;
  telefono?: string;
  motivo: string;
  notas?: string;
  tipo: 'inspeccion' | 'entrega' | 'carroceria' | 'mantenimiento' | 'nota';
}

export interface Proveedor {
  nombre: string;
  telefono: string;
}

export interface BackupSnapshot {
  id: string;
  createdAt: string;
  createdAtIso?: string;
  etiqueta: string;
  pedidosCount: number;
  inspeccionesCount: number;
  hojasCount: number;
  citasCount?: number;
  citasIncluded?: boolean;
  payload: {
    pedidos: Pedido[];
    inspecciones: Inspeccion[];
    hojas: HojaTrabajo[];
    citas: CitaCalendario[];
    ubicaciones?: Record<string, UbicacionVehiculo>;
  };
}
