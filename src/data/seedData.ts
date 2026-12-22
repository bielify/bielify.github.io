import {
  AccionCarroceria,
  CitaCalendario,
  HojaTrabajo,
  Inspeccion,
  Lang,
  Pedido,
  PeritacionExtraida,
  Proveedor,
  UbicacionVehiculo,
} from '../types/bielify';

import {
  isoDaysAgo,
  isoDaysAhead,
  daysSince,
  formatShortDate,
} from '../utils/madridDate';

export { isoDaysAgo, isoDaysAhead, daysSince, formatShortDate };

export const IVA_RATE = 0.21;

export function parseDecimalInput(raw: string | number | undefined | null): number {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/\s+/g, '')
    .replace(',', '.');
  if (!cleaned) return NaN;
  return parseFloat(cleaned);
}

export function parseDiscountPct(raw: string | number | undefined | null): number {
  const n = parseDecimalInput(raw);
  if (!Number.isFinite(n) || n <= 0) return 0;
  const clamped = Math.min(100, Math.max(0, n));
  return Math.round(clamped * 10000) / 10000;
}

export function formatPct(value: number, lang: Lang = 'es'): string {
  const n = Number(value) || 0;
  return (
    new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'es-ES', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(n) + '%'
  );
}

export function netPrice(price: number, discount: number): number {
  const p = Number(price) || 0;
  const d = Math.min(100, Math.max(0, Number(discount) || 0));
  return p * (1 - d / 100);
}

export function withVat(amount: number): number {
  return amount * (1 + IVA_RATE);
}

export function formatEur(amount: number): string {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export const EUROPEAN_TIME_SLOTS: string[] = (() => {
  const slots: string[] = [];
  for (let h = 8; h <= 20; h++) {
    for (let m = 0; m < 60; m += 15) {
      if (h === 20 && m > 0) break;
      slots.push(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    }
  }
  return slots;
})();

export function getEuropeanTimeSlots(current?: string): string[] {
  if (!current || EUROPEAN_TIME_SLOTS.includes(current)) {
    return EUROPEAN_TIME_SLOTS;
  }
  return [...EUROPEAN_TIME_SLOTS, current].sort();
}

export const BODY_PANELS: { id: string; labelEs: string; labelEn: string }[] = [
  { id: 'paragolpes-del', labelEs: 'Paragolpes delantero', labelEn: 'Front bumper' },
  { id: 'capo', labelEs: 'Capó', labelEn: 'Hood / Bonnet' },
  { id: 'techo', labelEs: 'Techo', labelEn: 'Roof' },
  { id: 'porton', labelEs: 'Portón / maletero', labelEn: 'Tailgate / Trunk' },
  { id: 'paragolpes-tras', labelEs: 'Paragolpes trasero', labelEn: 'Rear bumper' },
  { id: 'aleta-del-izq', labelEs: 'Aleta del. izquierda', labelEn: 'Front left fender' },
  { id: 'puerta-del-izq', labelEs: 'Puerta del. izquierda', labelEn: 'Front left door' },
  { id: 'puerta-tras-izq', labelEs: 'Puerta tras. izquierda', labelEn: 'Rear left door' },
  { id: 'aleta-tras-izq', labelEs: 'Aleta tras. izquierda', labelEn: 'Rear left quarter' },
  { id: 'estribo-izq', labelEs: 'Estribo izquierdo', labelEn: 'Left sill' },
  { id: 'aleta-del-der', labelEs: 'Aleta del. derecha', labelEn: 'Front right fender' },
  { id: 'puerta-del-der', labelEs: 'Puerta del. derecha', labelEn: 'Front right door' },
  { id: 'puerta-tras-der', labelEs: 'Puerta tras. derecha', labelEn: 'Rear right door' },
  { id: 'aleta-tras-der', labelEs: 'Aleta tras. derecha', labelEn: 'Rear right quarter' },
  { id: 'estribo-der', labelEs: 'Estribo derecho', labelEn: 'Right sill' },
  { id: 'retrovisor-izq', labelEs: 'Retrovisor izquierdo', labelEn: 'Left mirror' },
  { id: 'retrovisor-der', labelEs: 'Retrovisor derecho', labelEn: 'Right mirror' },
  { id: 'bajos', labelEs: 'Bajos', labelEn: 'Underbody' },
];

export const BODYWORK_ACTIONS: {
  id: AccionCarroceria;
  es: string;
  en: string;
  shortEs: string;
  shortEn: string;
}[] = [
  { id: 'reparar', es: 'Reparar', en: 'Repair', shortEs: 'REP', shortEn: 'REP' },
  { id: 'sustituir', es: 'Sustituir', en: 'Replace', shortEs: 'SUST', shortEn: 'REPL' },
  { id: 'pintar', es: 'Pintar', en: 'Paint', shortEs: 'PINT', shortEn: 'PAINT' },
  { id: 'difuminar', es: 'Difuminar', en: 'Blend', shortEs: 'DIFUM', shortEn: 'BLEND' },
  { id: 'pulir', es: 'Pulir', en: 'Polish', shortEs: 'PULIR', shortEn: 'POLISH' },
];

const MECHANICAL_ACTION_SHORTS: Partial<
  Record<AccionCarroceria, { es: string; en: string }>
> = {
  mantenimiento: { es: 'MANT.', en: 'MAINT.' },
  diagnostico: { es: 'DIAG.', en: 'DIAG.' },
  reparacion_mecanica: { es: 'MECÁN.', en: 'MECH.' },
  electricidad: { es: 'ELECTR.', en: 'ELEC.' },
  frenos_neumaticos: { es: 'FRENOS', en: 'BRAKES' },
};

export function actionShort(action: AccionCarroceria, lang: Lang): string {
  const found = BODYWORK_ACTIONS.find((a) => a.id === action);
  if (found) return lang === 'en' ? found.shortEn : found.shortEs;
  const mech = MECHANICAL_ACTION_SHORTS[action];
  if (mech) return lang === 'en' ? mech.en : mech.es;
  return String(action).toUpperCase();
}

const PAINT_FINISH_ACTIONS: AccionCarroceria[] = ['pintar', 'difuminar'];

export function toggleBodyworkAction(
  current: AccionCarroceria[],
  action: AccionCarroceria
): AccionCarroceria[] {
  const has = current.includes(action);
  if (has) {
    const next = current.filter((a) => a !== action);
    return next.length > 0 ? next : [action];
  }
  const base = PAINT_FINISH_ACTIONS.includes(action)
    ? current.filter((a) => !PAINT_FINISH_ACTIONS.includes(a))
    : current;
  return [...base, action];
}

export function isMirrorPanel(pz: { id?: string; nombre?: string }): boolean {
  if (pz.id === 'retrovisor-izq' || pz.id === 'retrovisor-der') return true;
  return /\bretrovisor|\bmirror/i.test(pz.nombre || '');
}

export function isBlendOnly(pz: { acciones: AccionCarroceria[] }): boolean {
  return pz.acciones.length === 1 && pz.acciones[0] === 'difuminar';
}

export function isPolishOnly(pz: { acciones: AccionCarroceria[] }): boolean {
  return pz.acciones.length === 1 && pz.acciones[0] === 'pulir';
}

export function isPolishCounted(pz: {
  acciones: AccionCarroceria[];
  contarPulido?: boolean;
}): boolean {
  return pz.acciones.includes('pulir') && pz.contarPulido !== false;
}

/**
 * Peso en piezas de carrocería/pintura:
 * - Solo pulir = 0 piezas de chapa/pintura (el pulido se cuenta aparte).
 * - Retrovisores = siempre 0,5 pieza.
 * - Solo difuminar = 0,5 pieza.
 * - Resto = 1 pieza.
 */
export function panelWeight(pz: {
  id?: string;
  nombre?: string;
  acciones: AccionCarroceria[];
}): number {
  if (isPolishOnly(pz)) return 0;
  if (isMirrorPanel(pz)) return 0.5;
  if (isBlendOnly(pz)) return 0.5;
  return 1;
}

export function sumPanels(
  piezas: { id?: string; nombre?: string; acciones: AccionCarroceria[] }[]
): number {
  const total = piezas.reduce((acc, pz) => acc + panelWeight(pz), 0);
  return Math.round(total * 2) / 2;
}

export function countCountedPolishes(
  piezas: { acciones: AccionCarroceria[]; contarPulido?: boolean }[]
): number {
  return piezas.reduce((acc, pz) => acc + (isPolishCounted(pz) ? 1 : 0), 0);
}

export function polishUnitLabel(n: number, lang: Lang): string {
  return n === 1
    ? lang === 'en'
      ? 'polish'
      : 'pulido'
    : lang === 'en'
    ? 'polishes'
    : 'pulidos';
}

export function formatPanelCount(n: number, lang: Lang): string {
  const rounded = Math.round(n * 2) / 2;
  if (Number.isInteger(rounded)) return String(rounded);
  return rounded.toLocaleString(lang === 'en' ? 'en-GB' : 'es-ES', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

export function panelUnitLabel(n: number, lang: Lang): string {
  const rounded = Math.round(n * 2) / 2;
  return rounded === 1
    ? lang === 'en'
      ? 'panel'
      : 'pieza'
    : lang === 'en'
    ? 'panels'
    : 'piezas';
}

export const INITIAL_PROVEEDORES: Proveedor[] = [
  { nombre: 'Recambios Levante', telefono: '+34 612 340 891' },
  { nombre: 'AutoParts Iberia', telefono: '+34 644 218 502' },
  { nombre: 'Grupo AD Centro', telefono: '+34 699 410 330' },
  { nombre: 'Recambios Oficial VAG', telefono: '+34 622 874 115' },
];

export const INITIAL_INSPECCIONES: Inspeccion[] = [
  {
    id: 'insp_1',
    matricula: '4821 MKL',
    marca: 'Seat León FR 1.5 TSI',
    cliente: 'Carlos Mendoza',
    bastidor: 'VSSZZZKLZPR048219',
    fechaMatriculacion: '14/05/23',
    creada: isoDaysAgo(2),
    anotadoPor: 'Javi',
    piezas: [
      {
        id: 'pz_101',
        nombre: 'Faro delantero derecho Full LED',
        referencia: '5FA941008B',
        estado: 'pedido',
        precios: [
          { id: 'q1', proveedor: 'Recambios Oficial VAG', precio: 485, descuento: 18, plazo: '24h' },
          { id: 'q2', proveedor: 'Recambios Levante', precio: 420, descuento: 15, plazo: '48h' },
        ],
        precioCliente: 560,
      },
      {
        id: 'pz_102',
        nombre: 'Rejilla paragolpes inferior',
        referencia: '5FA853667A',
        estado: 'pendiente',
        precios: [
          { id: 'q3', proveedor: 'Recambios Levante', precio: 96, descuento: 20, plazo: '24h' },
        ],
        precioCliente: 135,
      },
      {
        id: 'pz_103',
        nombre: 'Sensor aparcamiento delantero (x2)',
        referencia: '5WA919275B',
        estado: 'pendiente',
        precios: [],
      },
    ],
  },
  {
    id: 'insp_2',
    matricula: '7390 JTR',
    marca: 'Volkswagen Golf 8 2.0 TDI',
    cliente: 'Mapfre · Laura Sanz',
    bastidor: 'WVWZZZCDZNW173902',
    fechaMatriculacion: '22/09/21',
    creada: isoDaysAgo(1),
    anotadoPor: 'Elena',
    seguro: {
      compania: 'Mapfre',
      numeroSiniestro: '2026/410982',
      perito: 'A. Morales',
      fechaPeritacion: isoDaysAgo(1),
      plataforma: 'Audatex',
    },
    piezas: [
      {
        id: 'pz_201',
        nombre: 'Kit embrague + volante bimasa',
        referencia: 'LUK-600038800',
        estado: 'pendiente',
        precioPerito: 580,
        precios: [
          { id: 'q4', proveedor: 'Grupo AD Centro', precio: 640, descuento: 28, plazo: 'Mismo día' },
          { id: 'q5', proveedor: 'AutoParts Iberia', precio: 615, descuento: 22, plazo: '24h' },
        ],
        precioCliente: 710,
      },
      {
        id: 'pz_202',
        nombre: 'Retén cigüeñal trasero',
        referencia: '04L103171',
        estado: 'pendiente',
        precioPerito: 46,
        precios: [
          { id: 'q6', proveedor: 'Grupo AD Centro', precio: 54, descuento: 25, plazo: 'Mismo día' },
        ],
        precioCliente: 78,
      },
    ],
  },
  {
    id: 'insp_3',
    matricula: '2156 KLP',
    marca: 'Peugeot 3008 Allure',
    cliente: 'David Ortega',
    bastidor: 'VF3MCYHZJKS215684',
    fechaMatriculacion: '03/11/19',
    creada: isoDaysAgo(0),
    anotadoPor: 'Javi',
    piezas: [
      {
        id: 'pz_301',
        nombre: 'Discos de freno delanteros (juego)',
        referencia: 'BRM-09C89411',
        estado: 'pendiente',
        precios: [],
      },
      {
        id: 'pz_302',
        nombre: 'Pastillas freno delanteras',
        referencia: 'BRM-P61134',
        estado: 'pendiente',
        precios: [],
      },
    ],
  },
  {
    id: 'insp_4',
    matricula: '6612 HVB',
    marca: 'Cupra Formentor VZ',
    cliente: 'Mutua Madrileña · A. Ruiz',
    bastidor: 'VSSZZZKMZPR066127',
    fechaMatriculacion: '18/02/24',
    creada: isoDaysAgo(5),
    anotadoPor: 'Elena',
    seguro: {
      compania: 'Mutua Madrileña',
      numeroSiniestro: 'MM-26-77310',
      perito: 'Gabinete Pericial Levante',
      fechaPeritacion: isoDaysAgo(5),
      plataforma: 'GT Motive',
    },
    piezas: [
      {
        id: 'pz_401',
        nombre: 'Aleta delantera izquierda',
        referencia: '5FF821105',
        estado: 'pedido',
        precioPerito: 254,
        precios: [
          { id: 'q7', proveedor: 'Recambios Oficial VAG', precio: 268, descuento: 15, plazo: '48h' },
        ],
        precioCliente: 340,
      },
    ],
  },
];

export const SAMPLE_PERITACION: PeritacionExtraida = {
  vehiculo: {
    matricula: '1945 MNP',
    marca: 'Hyundai Tucson 1.6 TGDI N-Line',
    bastidor: 'TMAJC81BGNJ194582',
    fechaMatriculacion: '11/04/2023',
    cliente: 'Roberto Gil Fernández',
  },
  seguro: {
    compania: 'AXA Seguros',
    numeroSiniestro: 'AXA-2026-904518',
    perito: 'Carlos Navarro (Peritaciones Mediterráneo)',
    fechaPeritacion: isoDaysAgo(0),
    plataforma: 'Audatex',
    archivoNombre: 'Valoracion_Audatex_1945MNP_AXA.pdf',
    totalValoracion: 2486.4,
  },
  piezas: [
    {
      nombre: 'Paragolpes delantero imprimado (con sensores)',
      referencia: '86511N7510',
      precioPerito: 412.5,
    },
    {
      nombre: 'Faro delantero derecho Full LED',
      referencia: '92102N7110',
      precioPerito: 645.0,
    },
    {
      nombre: 'Aleta delantera derecha',
      referencia: '66321N7000',
      precioPerito: 218.8,
    },
    {
      nombre: 'Guía soporte paragolpes delantero derecho',
      referencia: '86514N7000',
      precioPerito: 34.2,
    },
    {
      nombre: 'Paso de rueda delantero derecho',
      referencia: '86812N7000',
      precioPerito: 62.4,
    },
    {
      nombre: 'Sensor radar aparcamiento delantero derecho',
      referencia: '99310N7000',
      precioPerito: 118.0,
      nota: 'Comprobar cableado al desmontar',
    },
  ],
  trabajosCarroceria: [
    {
      panelId: 'paragolpes-del',
      nombre: 'Paragolpes delantero',
      acciones: ['sustituir', 'pintar'],
      nota: 'Sustituir y pintar en color carrocería',
    },
    {
      panelId: 'aleta-del-der',
      nombre: 'Aleta del. derecha',
      acciones: ['sustituir', 'pintar'],
    },
    {
      panelId: 'puerta-del-der',
      nombre: 'Puerta del. derecha',
      acciones: ['pintar'],
      nota: 'Difuminado de color por proximidad',
    },
    {
      panelId: 'capo',
      nombre: 'Capó',
      acciones: ['reparar', 'pintar'],
      nota: 'Pequeña deformación esquina derecha (1,5 h chapa)',
    },
  ],
  resumenNotas:
    'Color Gris Amazon (A5G) bicapa. Incluida calibración cámara/sensor frontal tras montaje del paragolpes. Difuminar puerta delantera derecha.',
};

export const HISTORICAL_PEDIDOS: Pedido[] = [
  {
    id: 'ped_h1',
    matricula: '5502 KBG',
    marca: 'Renault Megane Zen',
    pieza: 'Bomba de agua auxiliar + refrigerante',
    referencia: '210105296R',
    proveedor: 'Grupo AD Centro',
    precio: 112,
    descuento: 25,
    fechaPedido: isoDaysAgo(11),
    estado: 'recibido',
    fechaRecibido: isoDaysAgo(8),
    anotadoPor: 'Elena',
  },
  {
    id: 'ped_h2',
    matricula: '1490 JKL',
    marca: 'Ford Focus ST-Line',
    pieza: 'Amortiguadores delanteros (pareja)',
    referencia: 'SACHS-318204',
    proveedor: 'AutoParts Iberia',
    precio: 248,
    descuento: 24,
    fechaPedido: isoDaysAgo(36),
    estado: 'recibido',
    fechaRecibido: isoDaysAgo(33),
    anotadoPor: 'Javi',
  },
  {
    id: 'ped_h3',
    matricula: '1490 JKL',
    marca: 'Ford Focus ST-Line',
    pieza: 'Copelas amortiguador delanteras (x2)',
    referencia: 'SKF-VKDA35424',
    proveedor: 'AutoParts Iberia',
    precio: 74,
    descuento: 20,
    fechaPedido: isoDaysAgo(36),
    estado: 'recibido',
    fechaRecibido: isoDaysAgo(33),
    anotadoPor: 'Javi',
  },
  {
    id: 'ped_h4',
    matricula: '3912 LPT',
    marca: 'Hyundai i30 N-Line',
    pieza: 'Piloto trasero izquierdo LED',
    referencia: '92401G4100',
    proveedor: 'Recambios Levante',
    precio: 289,
    descuento: 14,
    fechaPedido: isoDaysAgo(68),
    estado: 'recibido',
    fechaRecibido: isoDaysAgo(65),
    anotadoPor: 'Elena',
  },
  {
    id: 'ped_h5',
    matricula: '8024 HTR',
    marca: 'Audi Q3 35 TDI',
    pieza: 'Kit embrague completo',
    referencia: 'LUK-624355000',
    proveedor: 'Recambios Oficial VAG',
    precio: 590,
    descuento: 20,
    fechaPedido: '2025-11-12',
    estado: 'recibido',
    fechaRecibido: '2025-11-15',
    anotadoPor: 'Javi',
  },
  {
    id: 'ped_h6',
    matricula: '8024 HTR',
    marca: 'Audi Q3 35 TDI',
    pieza: 'Collarín hidráulico embrague',
    referencia: 'LUK-510017710',
    proveedor: 'Recambios Oficial VAG',
    precio: 118,
    descuento: 18,
    fechaPedido: '2025-11-12',
    estado: 'recibido',
    fechaRecibido: '2025-11-15',
    anotadoPor: 'Javi',
  },
  {
    id: 'ped_h7',
    matricula: '6190 GKM',
    marca: 'Mercedes Clase A 200d',
    pieza: 'Radiador intercooler',
    referencia: 'NISSENS-96412',
    proveedor: 'Grupo AD Centro',
    precio: 335,
    descuento: 26,
    fechaPedido: '2025-09-18',
    estado: 'recibido',
    fechaRecibido: '2025-09-21',
    anotadoPor: 'Elena',
  },
];

export const INITIAL_PEDIDOS: Pedido[] = [
  {
    id: 'ped_1',
    matricula: '9043 LMN',
    marca: 'BMW Serie 3 320d',
    pieza: 'Bomba de agua eléctrica',
    referencia: '11518516204',
    proveedor: 'AutoParts Iberia',
    precio: 342,
    descuento: 22,
    fechaPedido: isoDaysAgo(7),
    estado: 'pedido',
    anotadoPor: 'Elena',
  },
  {
    id: 'ped_2',
    matricula: '9043 LMN',
    marca: 'BMW Serie 3 320d',
    pieza: 'Termostato principal + junta',
    referencia: '11538507639',
    proveedor: 'AutoParts Iberia',
    precio: 89,
    descuento: 18,
    fechaPedido: isoDaysAgo(7),
    estado: 'pedido',
    anotadoPor: 'Elena',
  },
  {
    id: 'ped_3',
    matricula: '4821 MKL',
    marca: 'Seat León FR 1.5 TSI',
    pieza: 'Faro delantero derecho Full LED',
    referencia: '5FA941008B',
    proveedor: 'Recambios Levante',
    precio: 420,
    descuento: 15,
    fechaPedido: isoDaysAgo(2),
    estado: 'pedido',
    inspId: 'insp_1',
    piezaId: 'pz_101',
    anotadoPor: 'Javi',
  },
  {
    id: 'ped_4',
    matricula: '6612 HVB',
    marca: 'Cupra Formentor VZ',
    pieza: 'Aleta delantera izquierda',
    referencia: '5FF821105',
    proveedor: 'Recambios Oficial VAG',
    precio: 268,
    descuento: 15,
    fechaPedido: isoDaysAgo(5),
    estado: 'pedido',
    inspId: 'insp_4',
    piezaId: 'pz_401',
    anotadoPor: 'Elena',
  },
  {
    id: 'ped_5',
    matricula: '3318 LDK',
    marca: 'Audi A3 Sportback',
    pieza: 'Compresor aire acondicionado',
    referencia: '5Q0816803H',
    proveedor: 'Grupo AD Centro',
    precio: 410,
    descuento: 25,
    fechaPedido: isoDaysAgo(4),
    estado: 'recibido',
    fechaRecibido: isoDaysAgo(1),
    anotadoPor: 'Javi',
  },
  {
    id: 'ped_6',
    matricula: '5502 KBG',
    marca: 'Renault Megane Zen',
    pieza: 'Kit distribución + bomba agua',
    referencia: 'INA-530062930',
    proveedor: 'Grupo AD Centro',
    precio: 198,
    descuento: 30,
    fechaPedido: isoDaysAgo(10),
    estado: 'recibido',
    fechaRecibido: isoDaysAgo(8),
    anotadoPor: 'Elena',
  },
  {
    id: 'ped_7',
    matricula: '8124 JMX',
    marca: 'Toyota Corolla Hybrid',
    pieza: 'Paragolpes trasero imprimado',
    referencia: '5215902C40',
    proveedor: 'Recambios Levante',
    precio: 315,
    descuento: 12,
    fechaPedido: isoDaysAgo(14),
    estado: 'recibido',
    fechaRecibido: isoDaysAgo(11),
    anotadoPor: 'Javi',
  },
  ...HISTORICAL_PEDIDOS,
];

export const INITIAL_HOJAS: HojaTrabajo[] = [
  {
    id: 'hoj_1',
    matricula: '6612 HVB',
    marca: 'Cupra Formentor VZ',
    trabajador: 'Carlos · Raúl · Miguel Ángel',
    chapista: 'Carlos',
    preparador: 'Raúl',
    pintor: 'Miguel Ángel',
    fechaRecepcion: isoDaysAgo(0),
    fechaEntrega: isoDaysAhead(2),
    estado: 'abierta',
    anotadoPor: 'Elena',
    ubicacion: 'Preparación',
    llave: '#04',
    notas: 'Código pintura Gris Magnetic S7S7. Difuminar puerta delantera izquierda.',
    piezas: [
      {
        id: 'aleta-del-izq',
        nombre: 'Aleta del. izquierda',
        acciones: ['sustituir', 'pintar'],
        nota: 'Esperando pieza VAG',
      },
      {
        id: 'paragolpes-del',
        nombre: 'Paragolpes delantero',
        acciones: ['reparar', 'pintar'],
        nota: 'Roce esquina izq.',
      },
      {
        id: 'puerta-del-izq',
        nombre: 'Puerta del. izquierda',
        acciones: ['difuminar'],
        nota: 'Difuminado color',
      },
    ],
  },
  {
    id: 'hoj_2',
    matricula: '4821 MKL',
    marca: 'Seat León FR 1.5 TSI',
    trabajador: 'Carlos · Raúl · Miguel Ángel',
    chapista: 'Carlos',
    preparador: 'Raúl',
    pintor: 'Miguel Ángel',
    fechaRecepcion: isoDaysAgo(1),
    fechaEntrega: isoDaysAhead(3),
    estado: 'abierta',
    anotadoPor: 'Javi',
    ubicacion: 'Zona chapa',
    llave: '#07',
    notas: 'Comprobar descuadre en capó tras montar faro derecho.',
    piezas: [
      {
        id: 'paragolpes-del',
        nombre: 'Paragolpes delantero',
        acciones: ['reparar', 'pintar'],
      },
      {
        id: 'capo',
        nombre: 'Capó',
        acciones: ['reparar', 'pintar'],
        nota: 'Pequeño bollo borde der.',
      },
    ],
  },
  {
    id: 'hoj_3',
    matricula: '8124 JMX',
    marca: 'Toyota Corolla Hybrid',
    trabajador: 'Carlos · Raúl · Miguel Ángel',
    chapista: 'Carlos',
    preparador: 'Raúl',
    pintor: 'Miguel Ángel',
    fechaRecepcion: isoDaysAgo(12),
    fechaEntrega: isoDaysAgo(7),
    estado: 'terminada',
    fechaTerminada: isoDaysAgo(7),
    anotadoPor: 'Elena',
    notas: 'Blanco Perlado 070 tricapa.',
    piezas: [
      {
        id: 'paragolpes-tras',
        nombre: 'Paragolpes trasero',
        acciones: ['sustituir', 'pintar'],
      },
      {
        id: 'porton',
        nombre: 'Portón / maletero',
        acciones: ['reparar', 'pintar'],
      },
    ],
  },
];

export const INITIAL_UBICACIONES: Record<string, UbicacionVehiculo> = {
  '6612 HVB': {
    matricula: '6612 HVB',
    ubicacion: 'Preparación',
    llave: '#04',
    telefonoCliente: '+34 639 815 440',
    updatedAt: isoDaysAgo(0),
  },
  '4821 MKL': {
    matricula: '4821 MKL',
    ubicacion: 'Zona chapa',
    llave: '#07',
    telefonoCliente: '+34 628 411 902',
    updatedAt: isoDaysAgo(0),
  },
  '7390 JTR': {
    matricula: '7390 JTR',
    ubicacion: 'Elevador 1',
    llave: '#02',
    telefonoCliente: '+34 651 904 118',
    updatedAt: isoDaysAgo(1),
  },
  '9043 LMN': {
    matricula: '9043 LMN',
    ubicacion: 'Campa exterior',
    llave: '#11',
    telefonoCliente: '+34 677 203 845',
    updatedAt: isoDaysAgo(2),
  },
  '2156 KLP': {
    matricula: '2156 KLP',
    ubicacion: 'Recepción',
    llave: '#01',
    telefonoCliente: '+34 654 128 903',
    updatedAt: isoDaysAgo(0),
  },
  '3318 LDK': {
    matricula: '3318 LDK',
    ubicacion: 'Listo entrega',
    llave: '#09',
    telefonoCliente: '+34 611 490 227',
    updatedAt: isoDaysAgo(1),
  },
};

export const INITIAL_CITAS: CitaCalendario[] = [
  {
    id: 'cita_1',
    fecha: isoDaysAgo(0),
    hora: '09:30',
    matricula: '2156 KLP',
    marca: 'Peugeot 3008 Allure',
    cliente: 'David Ortega',
    telefono: '+34 654 128 903',
    motivo: 'Inspección frenos delanteros y presupuesto',
    notas: 'El cliente comenta vibración al frenar en autovía. Avisar antes de pedir discos.',
    tipo: 'inspeccion',
  },
  {
    id: 'cita_2',
    fecha: isoDaysAgo(0),
    hora: '12:00',
    matricula: '3318 LDK',
    marca: 'Audi A3 Sportback',
    cliente: 'Sofía Navas',
    telefono: '+34 611 490 227',
    motivo: 'Entrega tras montaje compresor A/C',
    notas: 'Factura lista en recepción. Confirmar carga de gas.',
    tipo: 'entrega',
  },
  {
    id: 'cita_3',
    fecha: isoDaysAhead(1),
    hora: '10:00',
    matricula: '1945 MNP',
    marca: 'Hyundai Tucson',
    cliente: 'AXA · Roberto Gil',
    telefono: '+34 678 302 145',
    motivo: 'Peritación golpe lateral derecho',
    notas: 'Viene perito de AXA a las 10:30. Trae parte amistoso.',
    tipo: 'carroceria',
  },
  {
    id: 'cita_4',
    fecha: isoDaysAhead(2),
    hora: '16:30',
    matricula: '6612 HVB',
    marca: 'Cupra Formentor VZ',
    cliente: 'Mutua Madrileña · A. Ruiz',
    telefono: '+34 639 815 440',
    motivo: 'Entrega prevista de chapa y pintura',
    notas: 'Revisar difuminado puerta delantera izquierda bajo luz natural.',
    tipo: 'entrega',
  },
  {
    id: 'cita_5',
    fecha: isoDaysAhead(4),
    hora: '09:00',
    matricula: '7740 KRT',
    marca: 'Kia Sportage',
    cliente: 'Patricia Blanco',
    telefono: '+34 692 741 008',
    motivo: 'Revisión 60.000 km + filtros',
    notas: 'Necesita coche listo antes de las 18:00.',
    tipo: 'mantenimiento',
  },
];

export const COPY = {
  es: {
    nav: {
      inicio: 'Inicio',
      inspecciones: 'Inspecciones',
      pedidos: 'Pedidos',
      trabajos: 'Área de trabajo',
      calendario: 'Calendario',
      analisis: 'Análisis',
      ajustes: 'Ajustes',
      soporte: 'Soporte',
    },
    groups: {
      taller: 'Operaciones',
      gestion: 'Gestión',
      sistema: 'Sistema',
    },
    searchPlaceholder: 'Buscar matrícula, modelo, cliente o pieza…',
    cta: {
      inicio: 'Nueva inspección',
      inspecciones: 'Nueva inspección',
      pedidos: 'Nuevo pedido',
      trabajos: 'Nueva hoja',
      calendario: 'Nueva cita',
      analisis: 'Exportar resumen',
      ajustes: 'Crear copia',
      soporte: 'Contactar soporte',
    },
    greeting: 'Tu tablero diario del taller',
    attention: 'Requiere atención hoy',
    carsInShop: 'Coches en el taller',
    recentActivity: 'Actividad reciente',
    emptySearch: 'Sin resultados para tu búsqueda.',
    withVat: 'con IVA',
    base: 'base',
    daysWaiting: 'días esperando',
    overdue: 'Con retraso',
    noQuote: 'Sin precio',
    readyToOrder: 'Listo para pedir',
    pendingToSend: 'Pendiente de enviar',
    inTransit: 'En camino',
    readyToFit: 'Listo para montar',
    justReceived: 'Recién recibido',
    inProgress: 'En curso',
    readyForDelivery: 'Listo para entrega',
  },
  en: {
    nav: {
      inicio: 'Home',
      inspecciones: 'Inspections',
      pedidos: 'Parts Orders',
      trabajos: 'Work area',
      calendario: 'Calendar',
      analisis: 'Analytics',
      ajustes: 'Settings',
      soporte: 'Support',
    },
    groups: {
      taller: 'Operations',
      gestion: 'Management',
      sistema: 'System',
    },
    searchPlaceholder: 'Search plate, model, client, or part…',
    cta: {
      inicio: 'New inspection',
      inspecciones: 'New inspection',
      pedidos: 'New order',
      trabajos: 'New work order',
      calendario: 'New appointment',
      analisis: 'Export summary',
      ajustes: 'Create backup',
      soporte: 'Contact support',
    },
    greeting: 'Your daily workshop board',
    attention: 'Needs attention today',
    carsInShop: 'Vehicles in workshop',
    recentActivity: 'Recent activity',
    emptySearch: 'No results matching your search.',
    withVat: 'incl. VAT',
    base: 'excl. VAT',
    daysWaiting: 'days waiting',
    overdue: 'Overdue',
    noQuote: 'Needs quote',
    readyToOrder: 'Ready to order',
    pendingToSend: 'Pending to send',
    inTransit: 'In transit',
    readyToFit: 'Ready to fit',
    justReceived: 'Just received',
    inProgress: 'In progress',
    readyForDelivery: 'Ready for delivery',
  },
} as const;

export interface DemoWorkshopData {
  inspecciones: Inspeccion[];
  pedidos: Pedido[];
  hojas: HojaTrabajo[];
  citas: CitaCalendario[];
  ubicaciones: Record<string, UbicacionVehiculo>;
}

/**
 * 7 demo cars covering the full workshop lifecycle with 100% consistent data
 * across Inspecciones, Pedidos, Área de trabajo, and Calendario, using dates
 * calculated dynamically from the current day in Europe/Madrid:
 *  1. 2156 KLP — Just received (Recién recibido)
 *  2. 5834 LVR — No prices yet (Sin precios)
 *  3. 7390 JTR — Ready to order (Listo para pedir)
 *  4. 4821 MKL — Parts on the way (Piezas en camino)
 *  5. 9043 LMN — Delayed > 5 days (Con retraso > 5 días)
 *  6. 6612 HVB — In progress (En curso — bumper & fender replaced, matching sheet & orders)
 *  7. 3318 LDK — Ready for delivery (Listo para entrega)
 */
export function createDemoWorkshopData(now: Date = new Date()): DemoWorkshopData {
  const ago = (d: number) => isoDaysAgo(d, now);
  const ahead = (d: number) => isoDaysAhead(d, now);

  const inspecciones: Inspeccion[] = [
    // 1. Just received (Recién recibido)
    {
      id: 'demo_insp_1',
      matricula: '2156 KLP',
      marca: 'Peugeot 3008 Allure',
      cliente: 'David Ortega',
      bastidor: 'VF3MCYHZJKS215684',
      fechaMatriculacion: '2021-11-03',
      creada: ago(0),
      anotadoPor: 'Javi',
      piezas: [],
    },
    // 2. No prices (Sin precios)
    {
      id: 'demo_insp_2',
      matricula: '5834 LVR',
      marca: 'Renault Captur Techno',
      cliente: 'Patricia Blanco',
      bastidor: 'VF1RJB00268583412',
      fechaMatriculacion: '2022-06-18',
      creada: ago(0),
      anotadoPor: 'Javi',
      piezas: [
        {
          id: 'demo_pz_2a',
          nombre: 'Discos de freno delanteros (juego)',
          referencia: 'BRM-09C89411',
          estado: 'pendiente',
          precios: [],
        },
        {
          id: 'demo_pz_2b',
          nombre: 'Pastillas freno delanteras',
          referencia: 'BRM-P61134',
          estado: 'pendiente',
          precios: [],
        },
      ],
    },
    // 3. Ready to order (Listo para pedir)
    {
      id: 'demo_insp_3',
      matricula: '7390 JTR',
      marca: 'Volkswagen Golf 8 2.0 TDI',
      cliente: 'Mapfre · Laura Sanz',
      bastidor: 'WVWZZZCDZNW173902',
      fechaMatriculacion: '2021-09-22',
      creada: ago(1),
      anotadoPor: 'Elena',
      seguro: {
        compania: 'Mapfre',
        numeroSiniestro: '2026/410982',
        perito: 'A. Morales',
        fechaPeritacion: ago(1),
        plataforma: 'Audatex',
      },
      piezas: [
        {
          id: 'demo_pz_3a',
          nombre: 'Kit embrague + volante bimasa',
          referencia: 'LUK-600038800',
          estado: 'pendiente',
          precioPerito: 580,
          precios: [
            { id: 'demo_qt_3a1', proveedor: 'Grupo AD Centro', precio: 640, descuento: 28, plazo: 'Mismo día' },
            { id: 'demo_qt_3a2', proveedor: 'AutoParts Iberia', precio: 615, descuento: 22, plazo: '24 h' },
          ],
          precioCliente: 710,
        },
        {
          id: 'demo_pz_3b',
          nombre: 'Retén cigüeñal trasero',
          referencia: '04L103171',
          estado: 'pendiente',
          precioPerito: 46,
          precios: [
            { id: 'demo_qt_3b1', proveedor: 'Grupo AD Centro', precio: 54, descuento: 25, plazo: 'Mismo día' },
            { id: 'demo_qt_3b2', proveedor: 'Recambios Oficial VAG', precio: 58, descuento: 15, plazo: '48 h' },
          ],
          precioCliente: 78,
        },
      ],
    },
    // 4. Parts on the way (Piezas en camino)
    {
      id: 'demo_insp_4',
      matricula: '4821 MKL',
      marca: 'Seat León FR 1.5 TSI',
      cliente: 'Carlos Mendoza',
      bastidor: 'VSSZZZKLZPR048219',
      fechaMatriculacion: '2023-05-14',
      creada: ago(2),
      anotadoPor: 'Javi',
      piezas: [
        {
          id: 'demo_pz_4a',
          nombre: 'Faro delantero derecho Full LED',
          referencia: '5FA941008B',
          estado: 'pedido',
          precios: [
            { id: 'demo_qt_4a1', proveedor: 'Recambios Levante', precio: 420, descuento: 15, plazo: '24 h' },
            { id: 'demo_qt_4a2', proveedor: 'Recambios Oficial VAG', precio: 485, descuento: 18, plazo: '48 h' },
          ],
          precioCliente: 560,
        },
        {
          id: 'demo_pz_4b',
          nombre: 'Rejilla paragolpes inferior',
          referencia: '5FA853667A',
          estado: 'pedido',
          precios: [
            { id: 'demo_qt_4b1', proveedor: 'Recambios Levante', precio: 96, descuento: 20, plazo: '24 h' },
            { id: 'demo_qt_4b2', proveedor: 'AutoParts Iberia', precio: 108, descuento: 10, plazo: '24 h' },
          ],
          precioCliente: 135,
        },
      ],
    },
    // 5. Delayed more than 5 days (Con retraso > 5 días)
    {
      id: 'demo_insp_5',
      matricula: '9043 LMN',
      marca: 'BMW Serie 3 320d',
      cliente: 'Javier Morales',
      bastidor: 'WBA5V51000FJ90431',
      fechaMatriculacion: '2020-07-19',
      creada: ago(8),
      anotadoPor: 'Elena',
      piezas: [
        {
          id: 'demo_pz_5a',
          nombre: 'Bomba de agua eléctrica',
          referencia: '11518516204',
          estado: 'pedido',
          precios: [
            { id: 'demo_qt_5a1', proveedor: 'AutoParts Iberia', precio: 342, descuento: 22, plazo: '48 h' },
            { id: 'demo_qt_5a2', proveedor: 'Grupo AD Centro', precio: 385, descuento: 15, plazo: '48 h' },
          ],
        },
        {
          id: 'demo_pz_5b',
          nombre: 'Termostato principal + junta',
          referencia: '11538507639',
          estado: 'pedido',
          precios: [
            { id: 'demo_qt_5b1', proveedor: 'AutoParts Iberia', precio: 89, descuento: 18, plazo: '48 h' },
            { id: 'demo_qt_5b2', proveedor: 'Grupo AD Centro', precio: 102, descuento: 12, plazo: '48 h' },
          ],
        },
      ],
    },
    // 6. In progress (En curso) — 6612 HVB: bumper & left fender replaced across all screens
    {
      id: 'demo_insp_6',
      matricula: '6612 HVB',
      marca: 'Cupra Formentor VZ',
      cliente: 'Mutua Madrileña · A. Ruiz',
      bastidor: 'VSSZZZKMZNR014820',
      fechaMatriculacion: '2023-05-12',
      creada: ago(4),
      anotadoPor: 'Javi',
      seguro: {
        compania: 'Mutua Madrileña',
        numeroSiniestro: 'MM-2026-44108',
        perito: 'C. Domínguez',
        fechaPeritacion: ago(4),
        plataforma: 'Audatex',
        totalValoracion: 1480,
      },
      piezas: [
        {
          id: 'demo_pz_6a',
          nombre: 'Paragolpes delantero',
          referencia: '5FF807217GRU',
          estado: 'pedido',
          precioPerito: 365,
          precios: [
            { id: 'demo_qt_6a1', proveedor: 'Recambios Levante', precio: 345, descuento: 20, plazo: '24 h' },
            { id: 'demo_qt_6a2', proveedor: 'AutoParts Iberia', precio: 350, descuento: 14, plazo: '24 h' },
            { id: 'demo_qt_6a3', proveedor: 'Recambios Oficial VAG', precio: 350, descuento: 10, plazo: '48 h' },
          ],
        },
        {
          id: 'demo_pz_6b',
          nombre: 'Aleta delantera izquierda',
          referencia: '5FF821105',
          estado: 'pedido',
          precioPerito: 254,
          precios: [
            { id: 'demo_qt_6b1', proveedor: 'Recambios Oficial VAG', precio: 268, descuento: 15, plazo: '48 h' },
            { id: 'demo_qt_6b2', proveedor: 'AutoParts Iberia', precio: 282, descuento: 10, plazo: '48 h' },
          ],
        },
      ],
    },
    // 7. Ready for delivery (Listo para entrega)
    {
      id: 'demo_insp_7',
      matricula: '3318 LDK',
      marca: 'Audi A3 Sportback',
      cliente: 'Sofía Navas',
      bastidor: 'WAUZZZGY8NA033184',
      fechaMatriculacion: '2022-03-08',
      creada: ago(6),
      anotadoPor: 'Elena',
      piezas: [
        {
          id: 'demo_pz_7a',
          nombre: 'Paragolpes trasero imprimado',
          referencia: '8Y4807067GRU',
          estado: 'pedido',
          precioPerito: 310,
          precios: [
            { id: 'demo_qt_7a1', proveedor: 'Recambios Levante', precio: 315, descuento: 18, plazo: '24 h' },
            { id: 'demo_qt_7a2', proveedor: 'Recambios Oficial VAG', precio: 345, descuento: 10, plazo: '48 h' },
          ],
        },
      ],
    },
  ];

  const pedidos: Pedido[] = [
    // Car 4: Parts on the way (2d ago)
    {
      id: 'demo_ped_4a',
      matricula: '4821 MKL',
      marca: 'Seat León FR 1.5 TSI',
      pieza: 'Faro delantero derecho Full LED',
      referencia: '5FA941008B',
      proveedor: 'Recambios Levante',
      precio: 420,
      descuento: 15,
      fechaPedido: ago(2),
      estado: 'pedido',
      inspId: 'demo_insp_4',
      piezaId: 'demo_pz_4a',
      anotadoPor: 'Javi',
    },
    {
      id: 'demo_ped_4b',
      matricula: '4821 MKL',
      marca: 'Seat León FR 1.5 TSI',
      pieza: 'Rejilla paragolpes inferior',
      referencia: '5FA853667A',
      proveedor: 'Recambios Levante',
      precio: 96,
      descuento: 20,
      fechaPedido: ago(2),
      estado: 'pedido',
      inspId: 'demo_insp_4',
      piezaId: 'demo_pz_4b',
      anotadoPor: 'Javi',
    },
    // Car 5: Delayed > 5 days (7d ago)
    {
      id: 'demo_ped_5a',
      matricula: '9043 LMN',
      marca: 'BMW Serie 3 320d',
      pieza: 'Bomba de agua eléctrica',
      referencia: '11518516204',
      proveedor: 'AutoParts Iberia',
      precio: 342,
      descuento: 22,
      fechaPedido: ago(7),
      estado: 'pedido',
      inspId: 'demo_insp_5',
      piezaId: 'demo_pz_5a',
      anotadoPor: 'Elena',
    },
    {
      id: 'demo_ped_5b',
      matricula: '9043 LMN',
      marca: 'BMW Serie 3 320d',
      pieza: 'Termostato principal + junta',
      referencia: '11538507639',
      proveedor: 'AutoParts Iberia',
      precio: 89,
      descuento: 18,
      fechaPedido: ago(7),
      estado: 'pedido',
      inspId: 'demo_insp_5',
      piezaId: 'demo_pz_5b',
      anotadoPor: 'Elena',
    },
    // Car 6 (6612 HVB): Both replacement parts received — car actively in bodywork/paint
    {
      id: 'demo_ped_6a',
      matricula: '6612 HVB',
      marca: 'Cupra Formentor VZ',
      pieza: 'Paragolpes delantero',
      referencia: '5FF807217GRU',
      proveedor: 'Recambios Levante',
      precio: 345,
      descuento: 20,
      fechaPedido: ago(4),
      estado: 'recibido',
      fechaRecibido: ago(1),
      inspId: 'demo_insp_6',
      piezaId: 'demo_pz_6a',
      anotadoPor: 'Javi',
    },
    {
      id: 'demo_ped_6b',
      matricula: '6612 HVB',
      marca: 'Cupra Formentor VZ',
      pieza: 'Aleta delantera izquierda',
      referencia: '5FF821105',
      proveedor: 'Recambios Oficial VAG',
      precio: 268,
      descuento: 15,
      fechaPedido: ago(4),
      estado: 'recibido',
      fechaRecibido: ago(1),
      inspId: 'demo_insp_6',
      piezaId: 'demo_pz_6b',
      anotadoPor: 'Javi',
    },
    // Car 7 (3318 LDK): Rear bumper received — work finished, ready for delivery
    {
      id: 'demo_ped_7a',
      matricula: '3318 LDK',
      marca: 'Audi A3 Sportback',
      pieza: 'Paragolpes trasero imprimado',
      referencia: '8Y4807067GRU',
      proveedor: 'Recambios Levante',
      precio: 315,
      descuento: 18,
      fechaPedido: ago(6),
      estado: 'recibido',
      fechaRecibido: ago(2),
      inspId: 'demo_insp_7',
      piezaId: 'demo_pz_7a',
      anotadoPor: 'Elena',
    },
  ];

  const hojas: HojaTrabajo[] = [
    // Car 6 (6612 HVB): In progress — bumper & fender BOTH replaced (matching inspection & orders)
    {
      id: 'demo_hoja_6',
      matricula: '6612 HVB',
      marca: 'Cupra Formentor VZ',
      departamento: 'carroceria',
      trabajador: 'Carlos · Raúl · Miguel Ángel',
      chapista: 'Carlos',
      preparador: 'Raúl',
      pintor: 'Miguel Ángel',
      fechaRecepcion: ago(1),
      fechaEntrega: ahead(2),
      estado: 'abierta',
      anotadoPor: 'Javi',
      ubicacion: 'Preparación',
      llave: '#04',
      notas: 'Código pintura Gris Magnetic S7S7. Sustituir paragolpes delantero y aleta izq. ya recibidos; difuminar puerta del. izq.',
      piezas: [
        {
          id: 'paragolpes-del',
          nombre: 'Paragolpes delantero',
          acciones: ['sustituir', 'pintar'],
        },
        {
          id: 'aleta-del-izq',
          nombre: 'Aleta del. izquierda',
          acciones: ['sustituir', 'pintar'],
        },
        {
          id: 'puerta-del-izq',
          nombre: 'Puerta del. izquierda',
          acciones: ['difuminar'],
        },
      ],
    },
    // Car 7 (3318 LDK): Finished — rear bumper replaced (matching inspection & order) + tailgate repaired
    {
      id: 'demo_hoja_7',
      matricula: '3318 LDK',
      marca: 'Audi A3 Sportback',
      departamento: 'carroceria',
      trabajador: 'Carlos · Raúl · Miguel Ángel',
      chapista: 'Carlos',
      preparador: 'Raúl',
      pintor: 'Miguel Ángel',
      fechaRecepcion: ago(2),
      fechaEntrega: ago(0),
      estado: 'terminada',
      fechaTerminada: ago(0),
      anotadoPor: 'Elena',
      ubicacion: 'Listo entrega',
      llave: '#09',
      notas: 'Control de calidad pasado. Listo para entregar hoy a las 17:30.',
      piezas: [
        {
          id: 'paragolpes-tras',
          nombre: 'Paragolpes trasero',
          acciones: ['sustituir', 'pintar'],
        },
        {
          id: 'porton',
          nombre: 'Portón / maletero',
          acciones: ['reparar', 'pintar'],
        },
      ],
    },
  ];

  const citas: CitaCalendario[] = [
    // Car 1: Reception today
    {
      id: 'demo_cita_1',
      fecha: ago(0),
      hora: '09:30',
      matricula: '2156 KLP',
      marca: 'Peugeot 3008 Allure',
      cliente: 'David Ortega',
      telefono: '+34 654 128 903',
      motivo: 'Recepción e inspección inicial',
      notas: 'Recién entrado al taller. Anotar piezas tras revisar golpe frontal leve.',
      tipo: 'inspeccion',
    },
    // Car 5: Follow up on overdue order today
    {
      id: 'demo_cita_5',
      fecha: ago(0),
      hora: '13:00',
      matricula: '9043 LMN',
      marca: 'BMW Serie 3 320d',
      cliente: 'Javier Morales',
      telefono: '+34 677 203 845',
      motivo: 'Reclamar pedido retrasado (7 días) a AutoParts Iberia',
      notas: 'Bomba de agua y termostato pendientes desde hace 7 días.',
      tipo: 'nota',
    },
    // Car 7: Handover today
    {
      id: 'demo_cita_7',
      fecha: ago(0),
      hora: '17:30',
      matricula: '3318 LDK',
      marca: 'Audi A3 Sportback',
      cliente: 'Sofía Navas',
      telefono: '+34 611 490 227',
      motivo: 'Entrega al cliente — vehículo terminado',
      notas: 'Paragolpes trasero sustituido y portón reparado. Factura preparada.',
      tipo: 'entrega',
    },
    // Car 2: Quote follow-up tomorrow
    {
      id: 'demo_cita_2',
      fecha: ahead(1),
      hora: '10:00',
      matricula: '5834 LVR',
      marca: 'Renault Captur Techno',
      cliente: 'Patricia Blanco',
      telefono: '+34 692 741 008',
      motivo: 'Confirmar presupuesto de frenos con cliente',
      notas: 'Pendiente recibir precios de discos y pastillas delanteras.',
      tipo: 'mantenimiento',
    },
    // Car 3: Bay slot in +2 days
    {
      id: 'demo_cita_3',
      fecha: ahead(2),
      hora: '11:00',
      matricula: '7390 JTR',
      marca: 'Volkswagen Golf 8 2.0 TDI',
      cliente: 'Mapfre · Laura Sanz',
      telefono: '+34 651 904 118',
      motivo: 'Entrada a elevador tras pedir kit de embrague',
      notas: 'Presupuestos comparados; listo para cursar pedido.',
      tipo: 'mantenimiento',
    },
    // Car 6 (6612 HVB): Planned handover in +2 days (matches hoja.fechaEntrega)
    {
      id: 'demo_cita_6',
      fecha: ahead(2),
      hora: '16:30',
      matricula: '6612 HVB',
      marca: 'Cupra Formentor VZ',
      cliente: 'Mutua Madrileña · A. Ruiz',
      telefono: '+34 639 815 440',
      motivo: 'Entrega prevista tras chapa y pintura',
      notas: 'Paragolpes delantero y aleta izq. sustituidos; revisar difuminado puerta izq. bajo luz natural.',
      tipo: 'entrega',
    },
    // Car 4: Fitting appointment in +3 days
    {
      id: 'demo_cita_4',
      fecha: ahead(3),
      hora: '12:00',
      matricula: '4821 MKL',
      marca: 'Seat León FR 1.5 TSI',
      cliente: 'Carlos Mendoza',
      telefono: '+34 628 411 902',
      motivo: 'Montaje de faro derecho y rejilla al recibir piezas',
      notas: 'Recambios en camino desde Recambios Levante.',
      tipo: 'carroceria',
    },
  ];

  const ubicaciones: Record<string, UbicacionVehiculo> = {
    '2156 KLP': {
      matricula: '2156 KLP',
      ubicacion: 'Recepción',
      llave: '#01',
      telefonoCliente: '+34 654 128 903',
      updatedAt: ago(0),
    },
    '5834 LVR': {
      matricula: '5834 LVR',
      ubicacion: 'Elevador 2',
      llave: '#02',
      telefonoCliente: '+34 692 741 008',
      updatedAt: ago(0),
    },
    '7390 JTR': {
      matricula: '7390 JTR',
      ubicacion: 'Elevador 1',
      llave: '#03',
      telefonoCliente: '+34 651 904 118',
      updatedAt: ago(1),
    },
    '4821 MKL': {
      matricula: '4821 MKL',
      ubicacion: 'Campa exterior',
      llave: '#05',
      telefonoCliente: '+34 628 411 902',
      updatedAt: ago(2),
    },
    '9043 LMN': {
      matricula: '9043 LMN',
      ubicacion: 'Campa exterior',
      llave: '#06',
      telefonoCliente: '+34 677 203 845',
      updatedAt: ago(2),
    },
    '6612 HVB': {
      matricula: '6612 HVB',
      ubicacion: 'Preparación',
      llave: '#04',
      telefonoCliente: '+34 639 815 440',
      updatedAt: ago(0),
    },
    '3318 LDK': {
      matricula: '3318 LDK',
      ubicacion: 'Listo entrega',
      llave: '#09',
      telefonoCliente: '+34 611 490 227',
      updatedAt: ago(0),
    },
  };

  return { inspecciones, pedidos, hojas, citas, ubicaciones };
}

/**
 * Legacy helper kept for compatibility — returns the full consistent 7-car demo dataset.
 */
export function createSingleExampleCar(now: Date = new Date()): DemoWorkshopData {
  return createDemoWorkshopData(now);
}


