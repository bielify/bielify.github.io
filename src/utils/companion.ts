import {
  actionShort,
  formatEur,
  formatPanelCount,
  IVA_RATE,
  netPrice,
  panelWeight,
  sumPanels,
  withVat,
} from '../data/seedData';
import {
  CitaCalendario,
  DatosSeguro,
  HojaTrabajo,
  Inspeccion,
  Lang,
  Pedido,
  UbicacionVehiculo,
} from '../types/bielify';
import { todayMadridIso } from './madridDate';
import { formatCount } from './format';

/**
 * Official Spanish provincial plate prefixes (1900–2000).
 */
const SPANISH_PROVINCE_CODES = new Set([
  'A', 'AB', 'AL', 'AV', 'B', 'BA', 'BI', 'BU', 'C', 'CA', 'CC', 'CE', 'CO',
  'CR', 'CS', 'CU', 'GC', 'GE', 'GI', 'GR', 'GU', 'H', 'HU', 'IB', 'J', 'L',
  'LE', 'LO', 'LU', 'M', 'MA', 'ML', 'MU', 'NA', 'O', 'OR', 'OU', 'P', 'PM',
  'PO', 'S', 'SA', 'SE', 'SG', 'SO', 'SS', 'T', 'TE', 'TF', 'TO', 'V', 'VA',
  'VI', 'Z', 'ZA',
]);

export type PlateValidationKind = 'empty' | 'modern' | 'provincial' | 'unknown';

export interface PlateValidationResult {
  valid: boolean;
  kind: PlateValidationKind;
  formatted: string;
}

/**
 * Canonical comparison key for license plates: ignores spaces, hyphens, underscores, and case.
 * Example: "6612HVB", "6612 HVB", "6612-hvb" -> "6612HVB".
 */
export function plateKey(value: string): string {
  return (value || '').trim().toUpperCase().replace(/[\s\-_]+/g, '');
}

export function platesEqual(a: string, b: string): boolean {
  const ka = plateKey(a);
  return ka.length > 0 && ka === plateKey(b);
}

export function plateMatchesQuery(plate: string, query: string): boolean {
  const q = (query || '').trim();
  if (!q) return true;
  const qKey = plateKey(q);
  if (qKey && plateKey(plate).includes(qKey)) return true;
  return (plate || '').toLowerCase().includes(q.toLowerCase());
}

function matchProvincialCompact(
  compact: string
): { prov: string; digits: string; letters: string } | null {
  // Format 1971–2000: PROV (1-2 letters) + 4 digits + 1-2 letters (e.g. M1234AB, PM1234A)
  const alpha = compact.match(/^([A-Z]{1,2})(\d{4})([A-Z]{1,2})$/);
  if (alpha && SPANISH_PROVINCE_CODES.has(alpha[1])) {
    return { prov: alpha[1], digits: alpha[2], letters: alpha[3] };
  }
  // Format 1900–1971: PROV (1-2 letters) + 4-6 digits (e.g. M123456)
  const numeric = compact.match(/^([A-Z]{1,2})(\d{4,6})$/);
  if (numeric && SPANISH_PROVINCE_CODES.has(numeric[1])) {
    return { prov: numeric[1], digits: numeric[2], letters: '' };
  }
  return null;
}

export function normalizePlate(value: string): string {
  const compact = plateKey(value);
  if (!compact) return '';

  // Modern Spanish plate: 1234 ABC
  const modern = compact.match(/^(\d{4})([A-Z]{3})$/);
  if (modern) return `${modern[1]} ${modern[2]}`;

  // Old Spanish provincial plate: M 1234 AB / PM 1234 A / M 123456
  const prov = matchProvincialCompact(compact);
  if (prov) {
    return prov.letters
      ? `${prov.prov} ${prov.digits} ${prov.letters}`
      : `${prov.prov} ${prov.digits}`;
  }

  return (value || '').trim().toUpperCase().replace(/\s+/g, ' ');
}

/**
 * Automatically inserts spaces as the user types modern (1234 ABC) or old provincial
 * (M 1234 AB / PM 1234 AB) Spanish plates, without interfering with Backspace or foreign plates.
 */
export function formatPlateWhileTyping(value: string): string {
  const upper = (value || '').toUpperCase();
  const compact = plateKey(upper);
  if (!compact) return upper;

  // Modern Spanish plate as soon as letters start after 4 digits: 6612H -> 6612 H
  const modernPartial = compact.match(/^(\d{4})([A-Z]{1,3})$/);
  if (modernPartial) {
    return `${modernPartial[1]} ${modernPartial[2]}`;
  }

  // Old provincial plate as soon as digits/letters complete the pattern: M1234A -> M 1234 A
  const prov = matchProvincialCompact(compact);
  if (prov) {
    return prov.letters
      ? `${prov.prov} ${prov.digits} ${prov.letters}`
      : `${prov.prov} ${prov.digits}`;
  }

  return upper;
}

/**
 * Validates modern (1234 ABC) and old provincial (M 1234 AB) Spanish license plates.
 * Unknown formats (foreign, temporary, special) return `kind: 'unknown'` so the UI can show
 * a soft confirmation prompt while still allowing the user to save.
 */
export function validateSpanishPlate(value: string): PlateValidationResult {
  const compact = plateKey(value);
  if (!compact) {
    return { valid: false, kind: 'empty', formatted: '' };
  }
  const modern = compact.match(/^(\d{4})([A-Z]{3})$/);
  if (modern) {
    return { valid: true, kind: 'modern', formatted: `${modern[1]} ${modern[2]}` };
  }
  const prov = matchProvincialCompact(compact);
  if (prov) {
    const formatted = prov.letters
      ? `${prov.prov} ${prov.digits} ${prov.letters}`
      : `${prov.prov} ${prov.digits}`;
    return { valid: true, kind: 'provincial', formatted };
  }
  return { valid: false, kind: 'unknown', formatted: normalizePlate(value) };
}

export const WORKSHOP_ZONES: { id: string; es: string; en: string }[] = [
  { id: 'recepcion', es: 'Recepción', en: 'Reception' },
  { id: 'elevador-1', es: 'Elevador 1', en: 'Lift 1' },
  { id: 'elevador-2', es: 'Elevador 2', en: 'Lift 2' },
  { id: 'zona-chapa', es: 'Zona chapa', en: 'Body bay' },
  { id: 'preparacion', es: 'Preparación', en: 'Prep bay' },
  { id: 'cabina-pintura', es: 'Cabina pintura', en: 'Paint booth' },
  { id: 'campa-exterior', es: 'Campa exterior', en: 'Outdoor lot' },
  { id: 'listo-entrega', es: 'Listo entrega', en: 'Ready for pickup' },
];

export function formatZoneLabel(zone: string | undefined, lang: Lang): string {
  const raw = (zone || '').trim();
  if (!raw) return '';
  const low = raw.toLowerCase();
  const found = WORKSHOP_ZONES.find(
    (z) =>
      z.id === low ||
      z.es.toLowerCase() === low ||
      z.en.toLowerCase() === low
  );
  return found ? found[lang] : raw;
}

export function canonicalizeZone(zone: string): string {
  const raw = zone.trim();
  if (!raw) return '';
  const low = raw.toLowerCase();
  const found = WORKSHOP_ZONES.find(
    (z) =>
      z.id === low ||
      z.es.toLowerCase() === low ||
      z.en.toLowerCase() === low
  );
  return found ? found.es : raw;
}

export function normalizePhoneForWa(phone?: string): string {
  if (!phone) return '';
  let digits = phone.replace(/\D+/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.length === 9 && /^[6789]/.test(digits)) {
    digits = `34${digits}`;
  }
  return digits;
}

export function buildWhatsAppUrl(phone: string | undefined, message: string): string {
  const digits = normalizePhoneForWa(phone);
  const text = encodeURIComponent(message);
  return digits ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/?text=${text}`;
}

export function buildSupplierOrderWaMessage(
  order: Pedido,
  lang: Lang,
  vin?: string
): string {
  const sup = (order.proveedor || '').trim();
  const plate = normalizePlate(order.matricula);
  const carLabel = order.marca ? `${order.marca} (${plate})` : plate;
  const greet =
    lang === 'en'
      ? sup
        ? `Hello ${sup},`
        : 'Hello,'
      : sup
      ? `Hola ${sup},`
      : 'Hola,';
  const header =
    lang === 'en'
      ? `${greet} for this car ${carLabel} I need:`
      : `${greet} para este coche ${carLabel} necesito:`;
  const refTxt = order.referencia?.trim() ? ` · Ref. ${order.referencia.trim()}` : '';
  const partLine = `- ${plate} · ${order.marca || ''} · ${order.pieza.trim()}${refTxt} ×1`.replace(
    /\s+·\s+·/g,
    ' ·'
  );
  const lines = [header, partLine];
  const cleanVin = (vin || '').trim().toUpperCase();
  if (cleanVin) {
    lines.push(lang === 'en' ? `VIN: ${cleanVin}` : `Bastidor (VIN): ${cleanVin}`);
  }
  return lines.join('\n');
}

export type ClientWaTemplateId = 'listo' | 'cita' | 'presupuesto' | 'recambios';

export interface ClientWaContext {
  matricula: string;
  marca: string;
  cliente?: string;
  workshopName?: string;
  nextCita?: CitaCalendario | null;
  quotedVatTotal?: number;
  pendingPartsCount?: number;
  lang: Lang;
}

function cleanClientFirstName(cliente?: string): string {
  const raw = (cliente || '').trim();
  if (!raw || raw === '—' || raw === '-') return '';
  // Handle formats like "Mapfre · Laura Sanz"
  const parts = raw.split('·').map((s) => s.trim()).filter(Boolean);
  const candidate = parts.length > 1 ? parts[parts.length - 1] : parts[0];
  return candidate;
}

function formatDateReadable(iso: string, lang: Lang): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return iso;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return d.toLocaleDateString(lang === 'en' ? 'en-GB' : 'es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function buildClientWhatsAppTemplates(
  ctx: ClientWaContext
): { id: ClientWaTemplateId; label: string; message: string }[] {
  const plate = normalizePlate(ctx.matricula);
  const vehicle = ctx.marca && ctx.marca !== '—' ? `${ctx.marca} (${plate})` : plate;
  const name = cleanClientFirstName(ctx.cliente);
  const shop = (ctx.workshopName || '').trim() || 'Bielify';

  if (ctx.lang === 'en') {
    const hi = name ? `Hi ${name},` : 'Hi,';
    const citaTxt = ctx.nextCita
      ? `${formatDateReadable(ctx.nextCita.fecha, 'en')} at ${ctx.nextCita.hora}`
      : 'your scheduled time';
    const budgetTxt =
      ctx.quotedVatTotal && ctx.quotedVatTotal > 0
        ? ` Estimated parts total is ${formatEur(ctx.quotedVatTotal, 'en')} (incl. VAT).`
        : '';
    const waitingCount = ctx.pendingPartsCount || 0;

    return [
      {
        id: 'listo',
        label: 'Car ready',
        message: `${hi} good news from ${shop}: your ${vehicle} is finished and ready for pickup. Please let us know what time works best to stop by.`,
      },
      {
        id: 'cita',
        label: 'Appt reminder',
        message: `${hi} reminding you from ${shop} about your appointment for ${vehicle} on ${citaTxt}. Reply if you need to adjust the time.`,
      },
      {
        id: 'presupuesto',
        label: 'Quote ready',
        message: `${hi} from ${shop}: we have the parts quote ready for ${vehicle}.${budgetTxt} Let us know if we have your go-ahead to order and book the bay.`,
      },
      {
        id: 'recambios',
        label: 'Parts update',
        message: `${hi} quick update from ${shop} on your ${vehicle}: we are currently tracking ${
          waitingCount > 0 ? `${formatCount(waitingCount, 'pieza', 'en')} pending ` : 'parts '
        }in transit with the supplier and will confirm your exact handover date as soon as they arrive.`,
      },
    ];
  }

  const hi = name ? `Hola ${name},` : 'Hola,';
  const citaTxt = ctx.nextCita
    ? `el ${formatDateReadable(ctx.nextCita.fecha, 'es')} a las ${ctx.nextCita.hora}`
    : 'en la fecha acordada';
  const budgetTxt =
    ctx.quotedVatTotal && ctx.quotedVatTotal > 0
      ? ` El importe estimado en recambios es de ${formatEur(ctx.quotedVatTotal, 'es')} (IVA incluido).`
      : '';
  const waitingCount = ctx.pendingPartsCount || 0;

  return [
    {
      id: 'listo',
      label: 'Coche listo',
      message: `${hi} te escribimos de ${shop}: tu ${vehicle} ya está terminado y listo para recoger. Confírmanos a qué hora te viene bien pasar.`,
    },
    {
      id: 'cita',
      label: 'Recordatorio cita',
      message: `${hi} te recordamos desde ${shop} tu cita para el ${vehicle} ${citaTxt}. Avísanos por aquí si necesitas cambiar la hora.`,
    },
    {
      id: 'presupuesto',
      label: 'Presupuesto',
      message: `${hi} de ${shop}: ya tenemos preparado el presupuesto de tu ${vehicle}.${budgetTxt} ¿Nos confirmas si seguimos adelante para pedir las piezas?`,
    },
    {
      id: 'recambios',
      label: 'Estado piezas',
      message: `${hi} te informamos desde ${shop} sobre tu ${vehicle}: estamos pendientes de recibir ${
        waitingCount > 0 ? formatCount(waitingCount, 'pieza', 'es') : 'el recambio'
      } del proveedor. En cuanto entre en taller te confirmamos fecha de entrega.`,
    },
  ];
}

export function buildAppointmentWaMessage(
  cita: CitaCalendario,
  workshopName: string,
  lang: Lang
): string {
  const plate = normalizePlate(cita.matricula);
  const vehicle = cita.marca && cita.marca !== '—' ? `${cita.marca} (${plate})` : plate;
  const name = cleanClientFirstName(cita.cliente);
  const shop = (workshopName || '').trim() || 'Bielify';
  const day = formatDateReadable(cita.fecha, lang);

  if (lang === 'en') {
    const hi = name ? `Hi ${name},` : 'Hi,';
    return `${hi} reminder from ${shop}: we have you scheduled for ${vehicle} on ${day} at ${cita.hora} (${cita.motivo}). Please reply if you need to reschedule.`;
  }
  const hi = name ? `Hola ${name},` : 'Hola,';
  return `${hi} te recordamos tu cita en ${shop} para el ${vehicle} el ${day} a las ${cita.hora} (${cita.motivo}). Avísanos si necesitas cambiar la hora.`;
}

export interface VehicleErpData {
  matricula: string;
  marca: string;
  cliente: string;
  bastidor?: string;
  seguro?: DatosSeguro;
  ubicacion?: UbicacionVehiculo;
  inspecciones: Inspeccion[];
  pedidos: Pedido[];
  hojas: HojaTrabajo[];
  lang: Lang;
}

export function buildVehicleErpCsv(data: VehicleErpData): string {
  const { lang } = data;
  const sep = lang === 'es' ? ';' : ',';
  const q = (val: string | number | undefined) =>
    `"${String(val ?? '').replace(/"/g, '""')}"`;
  const row = (cols: (string | number | undefined)[]) => cols.map(q).join(sep);

  const lines: string[] = [];
  const plate = normalizePlate(data.matricula);
  const todayIso = todayMadridIso();

  // 1. Vehicle & Billing Header
  lines.push(
    row([
      lang === 'en' ? 'SECTION' : 'SECCION',
      lang === 'en' ? 'FIELD' : 'CAMPO',
      lang === 'en' ? 'VALUE' : 'VALOR',
    ])
  );
  lines.push(
    row([
      lang === 'en' ? 'Vehicle' : 'Vehículo',
      lang === 'en' ? 'License plate' : 'Matrícula',
      plate,
    ])
  );
  lines.push(
    row([
      lang === 'en' ? 'Vehicle' : 'Vehículo',
      lang === 'en' ? 'Make / Model' : 'Marca / modelo',
      data.marca || '—',
    ])
  );
  lines.push(
    row([
      lang === 'en' ? 'Vehicle' : 'Vehículo',
      lang === 'en' ? 'Client' : 'Cliente',
      data.cliente || '—',
    ])
  );
  if (data.ubicacion?.telefonoCliente) {
    lines.push(
      row([
        lang === 'en' ? 'Vehicle' : 'Vehículo',
        lang === 'en' ? 'Client phone' : 'Teléfono cliente',
        data.ubicacion.telefonoCliente,
      ])
    );
  }
  if (data.bastidor) {
    lines.push(
      row([
        lang === 'en' ? 'Vehicle' : 'Vehículo',
        'VIN / Bastidor',
        data.bastidor,
      ])
    );
  }
  if (data.seguro?.compania) {
    lines.push(
      row([
        lang === 'en' ? 'Insurance' : 'Seguro',
        lang === 'en' ? 'Insurer' : 'Compañía',
        data.seguro.compania,
      ])
    );
  }
  if (data.seguro?.numeroSiniestro) {
    lines.push(
      row([
        lang === 'en' ? 'Insurance' : 'Seguro',
        lang === 'en' ? 'Claim number' : 'Nº Siniestro',
        data.seguro.numeroSiniestro,
      ])
    );
  }
  if (typeof data.seguro?.franquicia === 'number' && data.seguro.franquicia > 0) {
    lines.push(
      row([
        lang === 'en' ? 'Insurance' : 'Seguro',
        lang === 'en' ? 'Deductible (EUR)' : 'Franquicia (EUR)',
        data.seguro.franquicia.toFixed(2),
      ])
    );
  }
  lines.push(
    row([
      lang === 'en' ? 'Export' : 'Exportación',
      lang === 'en' ? 'Export date' : 'Fecha exportación',
      todayIso,
    ])
  );
  lines.push('');

  // 2. Ordered Parts
  lines.push(
    row(
      lang === 'en'
        ? [
            'ORDERED PARTS',
            'OEM Ref',
            'Supplier',
            'Status',
            'Order Date',
            'Received Date',
            'List Price (EUR)',
            'Disc %',
            'Net Base (EUR)',
            'VAT 21% (EUR)',
            'Total incl. VAT (EUR)',
          ]
        : [
            'RECAMBIOS PEDIDOS',
            'Referencia',
            'Proveedor',
            'Estado',
            'Fecha pedido',
            'Fecha recibido',
            'PVP (EUR)',
            'Dto %',
            'Base neta (EUR)',
            'IVA 21% (EUR)',
            'Total con IVA (EUR)',
          ]
    )
  );
  let orderedNetSum = 0;
  data.pedidos.forEach((p) => {
    const net = netPrice(p.precio, p.descuento);
    const vat = net * IVA_RATE;
    const total = withVat(net);
    orderedNetSum += net;
    lines.push(
      row([
        p.pieza,
        p.referencia || '',
        p.proveedor,
        p.estado === 'recibido'
          ? lang === 'en'
            ? 'Received'
            : 'Recibido'
          : p.estado === 'pendiente_enviar'
          ? lang === 'en'
            ? 'Pending to send'
            : 'Pendiente de enviar'
          : lang === 'en'
          ? 'In transit'
          : 'En camino',
        p.fechaPedido,
        p.fechaRecibido || '',
        (Number(p.precio) || 0).toFixed(2),
        p.descuento || 0,
        net.toFixed(2),
        vat.toFixed(2),
        total.toFixed(2),
      ])
    );
  });
  if (data.pedidos.length === 0) {
    lines.push(row([lang === 'en' ? 'No ordered parts yet' : 'Sin recambios pedidos']));
  }
  lines.push('');

  // 3. Pending Quoted Inspection Parts (not yet ordered)
  const pendingInspectionParts = data.inspecciones.flatMap((insp) =>
    insp.piezas.filter((pz) => pz.estado !== 'pedido')
  );
  lines.push(
    row(
      lang === 'en'
        ? [
            'PENDING / QUOTED PARTS',
            'OEM Ref',
            'Best Supplier',
            'Est. Net (EUR)',
            'Est. Incl. VAT (EUR)',
            'Adjuster Ref (EUR)',
          ]
        : [
            'PIEZAS PENDIENTES / PRESUPUESTADAS',
            'Referencia',
            'Mejor proveedor',
            'Base est. (EUR)',
            'Total est. IVA (EUR)',
            'Ref. perito (EUR)',
          ]
    )
  );
  pendingInspectionParts.forEach((pz) => {
    const sorted = [...pz.precios].sort(
      (a, b) => netPrice(a.precio, a.descuento) - netPrice(b.precio, b.descuento)
    );
    const best = sorted[0];
    const bestNet = best ? netPrice(best.precio, best.descuento) : 0;
    const bestVat = best ? withVat(bestNet) : 0;
    lines.push(
      row([
        pz.nombre,
        pz.referencia || '',
        best ? best.proveedor : lang === 'en' ? 'No quote' : 'Sin precio',
        best ? bestNet.toFixed(2) : '',
        best ? bestVat.toFixed(2) : '',
        typeof pz.precioPerito === 'number' ? pz.precioPerito.toFixed(2) : '',
      ])
    );
  });
  if (pendingInspectionParts.length === 0) {
    lines.push(
      row([lang === 'en' ? 'No pending inspection parts' : 'Sin piezas pendientes en inspección'])
    );
  }
  lines.push('');

  // 4. Bodywork & Paint Work Orders
  lines.push(
    row(
      lang === 'en'
        ? [
            'BODYWORK & PAINT',
            'Technician',
            'Status',
            'Reception',
            'Delivery',
            'Panel',
            'Operations',
            'Panels Weight',
            'Notes',
          ]
        : [
            'CHAPA Y PINTURA',
            'Técnico',
            'Estado',
            'Recepción',
            'Entrega',
            'Pieza',
            'Operaciones',
            'Cómputo piezas',
            'Notas',
          ]
    )
  );
  let totalPanelsWeight = 0;
  data.hojas.forEach((h) => {
    totalPanelsWeight += sumPanels(h.piezas);
    h.piezas.forEach((pz) => {
      lines.push(
        row([
          h.id,
          h.trabajador,
          h.estado === 'terminada'
            ? lang === 'en'
              ? 'Completed'
              : 'Terminada'
            : lang === 'en'
            ? 'Open'
            : 'Abierta',
          h.fechaRecepcion,
          h.fechaEntrega,
          pz.nombre,
          pz.acciones.map((a) => actionShort(a, lang)).join(' / '),
          panelWeight(pz),
          pz.nota || h.notas || '',
        ])
      );
    });
  });
  if (data.hojas.length === 0) {
    lines.push(row([lang === 'en' ? 'No bodywork sheets' : 'Sin hojas de carrocería']));
  }
  lines.push('');

  // 5. Totals Summary
  const orderedVatOnly = orderedNetSum * IVA_RATE;
  const orderedTotalVat = withVat(orderedNetSum);
  lines.push(
    row([
      lang === 'en' ? 'BILLING SUMMARY' : 'RESUMEN PARA FACTURACIÓN',
      lang === 'en' ? 'Metric' : 'Concepto',
      lang === 'en' ? 'Amount / Total' : 'Importe / Total',
    ])
  );
  lines.push(
    row([
      lang === 'en' ? 'Summary' : 'Resumen',
      lang === 'en' ? 'Ordered parts net base (EUR)' : 'Recambios pedidos base neta (EUR)',
      orderedNetSum.toFixed(2),
    ])
  );
  lines.push(
    row([
      lang === 'en' ? 'Summary' : 'Resumen',
      lang === 'en' ? 'Ordered parts VAT 21% (EUR)' : 'Recambios pedidos IVA 21% (EUR)',
      orderedVatOnly.toFixed(2),
    ])
  );
  lines.push(
    row([
      lang === 'en' ? 'Summary' : 'Resumen',
      lang === 'en' ? 'Ordered parts total incl. VAT (EUR)' : 'Recambios pedidos total con IVA (EUR)',
      orderedTotalVat.toFixed(2),
    ])
  );
  lines.push(
    row([
      lang === 'en' ? 'Summary' : 'Resumen',
      lang === 'en' ? 'Total bodywork panels' : 'Total piezas chapa/pintura',
      formatPanelCount(totalPanelsWeight, lang),
    ])
  );

  return '\uFEFF' + lines.join('\r\n');
}

export function buildVehicleErpSummaryText(data: VehicleErpData): string {
  const { lang } = data;
  const plate = normalizePlate(data.matricula);
  const out: string[] = [];

  out.push(`=== BIELIFY · ${plate} · ${data.marca || 'Vehículo'} ===`);
  if (data.cliente && data.cliente !== '—') {
    out.push(`${lang === 'en' ? 'Client' : 'Cliente'}: ${data.cliente}`);
  }
  if (data.ubicacion?.telefonoCliente) {
    out.push(`${lang === 'en' ? 'Phone' : 'Teléfono'}: ${data.ubicacion.telefonoCliente}`);
  }
  if (data.bastidor) {
    out.push(`VIN: ${data.bastidor}`);
  }
  if (data.seguro?.compania) {
    const claim = data.seguro.numeroSiniestro ? ` · Sin. ${data.seguro.numeroSiniestro}` : '';
    const franq =
      typeof data.seguro.franquicia === 'number' && data.seguro.franquicia > 0
        ? ` · ${lang === 'en' ? 'Deductible' : 'Franquicia'}: ${formatEur(data.seguro.franquicia)}`
        : '';
    out.push(`${lang === 'en' ? 'Insurance' : 'Seguro'}: ${data.seguro.compania}${claim}${franq}`);
  }
  if (data.ubicacion?.ubicacion || data.ubicacion?.llave) {
    const bay = data.ubicacion.ubicacion ? formatZoneLabel(data.ubicacion.ubicacion, lang) : '—';
    const key = data.ubicacion.llave || '—';
    out.push(
      `${lang === 'en' ? 'Location' : 'Ubicación'}: ${bay} · ${
        lang === 'en' ? 'Key' : 'Llave'
      }: ${key}`
    );
  }

  out.push('');
  out.push(lang === 'en' ? '-- ORDERED PARTS --' : '-- RECAMBIOS PEDIDOS --');
  if (data.pedidos.length === 0) {
    out.push(lang === 'en' ? '(None)' : '(Ninguno)');
  } else {
    let netSum = 0;
    data.pedidos.forEach((p) => {
      const net = netPrice(p.precio, p.descuento);
      const vat = withVat(net);
      netSum += net;
      const ref = p.referencia ? ` [Ref. ${p.referencia}]` : '';
      const st =
        p.estado === 'recibido'
          ? lang === 'en'
            ? 'Received'
            : 'Recibido'
          : p.estado === 'pendiente_enviar'
          ? lang === 'en'
            ? 'Pending to send'
            : 'Pendiente de enviar'
          : lang === 'en'
          ? 'In transit'
          : 'En camino';
      out.push(
        `• ${p.pieza}${ref} — ${p.proveedor} (${st}): ${formatEur(vat)} ${
          lang === 'en' ? 'incl. VAT' : 'con IVA'
        } (${formatEur(net)} ${lang === 'en' ? 'net' : 'neto'})`
      );
    });
    out.push(
      `${lang === 'en' ? 'Parts subtotal' : 'Total recambios'}: ${formatEur(
        withVat(netSum)
      )} ${lang === 'en' ? 'incl. VAT' : 'con IVA'} (${formatEur(netSum)} ${
        lang === 'en' ? 'excl. VAT' : 'sin IVA'
      })`
    );
  }

  out.push('');
  out.push(lang === 'en' ? '-- BODYWORK & PAINT --' : '-- CHAPA Y PINTURA --');
  if (data.hojas.length === 0) {
    out.push(lang === 'en' ? '(None)' : '(Sin hojas)');
  } else {
    data.hojas.forEach((h) => {
      const panels = sumPanels(h.piezas);
      out.push(
        `• ${h.trabajador} (${formatPanelCount(panels, lang)} ${
          lang === 'en' ? 'panels' : 'piezas'
        }): ${h.piezas
          .map((pz) => {
            const ops = pz.acciones.map((a) => actionShort(a, lang)).join('/');
            return `${pz.nombre} (${ops}${panelWeight(pz) === 0.5 ? ' · 0,5' : ''})`;
          })
          .join(', ')}`
      );
      if (h.notas) {
        out.push(`  ${lang === 'en' ? 'Notes' : 'Notas'}: ${h.notas}`);
      }
    });
  }

  return out.join('\n');
}

export function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/** Build an SMS deep-link (`sms:+34...?body=...`) for 1-click customer notifications. */
export function buildSmsUrl(rawPhone: string | undefined, message: string): string {
  const digits = (rawPhone || '').replace(/[^\d+]/g, '');
  const normalized = digits.startsWith('+')
    ? digits
    : digits.length === 9
    ? `+34${digits}`
    : digits;
  const body = encodeURIComponent(message);
  return normalized ? `sms:${normalized}?&body=${body}` : `sms:?&body=${body}`;
}

/** Compress an uploaded intake damage photo to a lightweight JPEG data URL (~40-70 KB). */
export function compressIntakePhoto(file: File, maxDim = 960, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read photo file'));
    reader.onload = () => {
      const src = String(reader.result || '');
      const img = new Image();
      img.onerror = () => resolve(src);
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(src);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch {
          resolve(src);
        }
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

