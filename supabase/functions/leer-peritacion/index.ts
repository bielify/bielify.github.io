// ============================================================
//  Bielify — Lectura de peritaciones con IA (Supabase Edge Function)
//
//  Recibe un PDF o una foto de una peritación, se lo pasa a Gemini y
//  devuelve vehículo, seguro, piezas y trabajos de chapa ya limpios.
//  Solo para personas con sesión iniciada en el taller.
//
//  Secretos (Supabase → Edge Functions → Secrets):
//    GEMINI_API_KEY   obligatorio
//    GEMINI_MODEL     opcional (por defecto gemini-3.8-flash)
//    ALLOWED_ORIGINS  opcional (por defecto https://bielify.github.io)
//    PERITACIONES_POR_HORA  opcional (por defecto 30 por persona)
// ============================================================

// Deno es el motor de Supabase; se lee de globalThis para no chocar con sus tipos
const D: any = (globalThis as any).Deno;
const env = (k: string): string => (D?.env?.get(k) ?? '').trim();

const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

// ---------- Quién puede usarla ----------
const usoPorUsuario = new Map<string, number[]>();
const tokensValidos = new Map<string, { userId: string; hasta: number }>();

async function usuarioDelToken(token: string, apikey: string): Promise<string | null> {
  const enCache = tokensValidos.get(token);
  if (enCache && enCache.hasta > Date.now()) return enCache.userId;
  const url = env('SUPABASE_URL').replace(/\/$/, '');
  if (!url) return null;
  try {
    const res = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey, Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const user = (await res.json().catch(() => null)) as { id?: string } | null;
    if (!user?.id) return null;
    tokensValidos.set(token, { userId: user.id, hasta: Date.now() + 60_000 });
    return user.id;
  } catch {
    return null;
  }
}

// Límite por persona y hora (orientativo: cada copia de la función lleva su cuenta)
function dentroDelLimite(userId: string): boolean {
  const limite = Number(env('PERITACIONES_POR_HORA')) || 30;
  const ahora = Date.now();
  const recientes = (usoPorUsuario.get(userId) || []).filter((t) => ahora - t < 3_600_000);
  if (recientes.length >= limite) {
    usoPorUsuario.set(userId, recientes);
    return false;
  }
  recientes.push(ahora);
  usoPorUsuario.set(userId, recientes);
  return true;
}

// ---------- Webs que pueden llamarla desde el navegador ----------
function cabecerasCors(origin: string | null): Record<string, string> {
  const permitidas = new Set(
    (
      env('ALLOWED_ORIGINS') ||
      'https://bielify.com,https://www.bielify.com,https://bielify.github.io'
    )
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean)
  );
  const local = !!origin && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  if (!origin || (!permitidas.has(origin) && !local)) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    Vary: 'Origin',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
  };
}

const VALID_PANEL_LABELS: Record<string, string> = {
  'paragolpes-del': 'Paragolpes delantero',
  capo: 'Capó',
  techo: 'Techo',
  porton: 'Portón / maletero',
  'paragolpes-tras': 'Paragolpes trasero',
  'aleta-del-izq': 'Aleta del. izquierda',
  'puerta-del-izq': 'Puerta del. izquierda',
  'puerta-tras-izq': 'Puerta tras. izquierda',
  'aleta-tras-izq': 'Aleta tras. izquierda',
  'estribo-izq': 'Estribo izquierdo',
  'aleta-del-der': 'Aleta del. derecha',
  'puerta-del-der': 'Puerta del. derecha',
  'puerta-tras-der': 'Puerta tras. derecha',
  'aleta-tras-der': 'Aleta tras. derecha',
  'estribo-der': 'Estribo derecho',
  'retrovisor-izq': 'Retrovisor izquierdo',
  'retrovisor-der': 'Retrovisor derecho',
  bajos: 'Bajos',
};

const VALID_ACTIONS = new Set(['reparar', 'sustituir', 'pintar']);

const SYSTEM_INSTRUCTION = `Eres un perito y jefe de taller especialista en automoción en España.
Tu tarea es leer valoraciones y peritaciones de compañías aseguradoras (Audatex / Solera, GT Motive, SilverDAT, Cesvimap, MAPFRE, Mutua Madrileña, Allianz, AXA, Línea Directa, Reale, Zurich, Pelayo, etc.) en PDF o imagen, y extraer los datos estructurados con máxima precisión para un software de gestión de taller.

Reglas estrictas de extracción:
1. VEHÍCULO:
   - matricula: en mayúsculas con formato limpio (ej. "4821 MKL"). Si no aparece, cadena vacía.
   - marca: marca, modelo y versión/motorización si aparecen (ej. "Seat León FR 1.5 TSI").
   - bastidor: número VIN de 17 caracteres en mayúsculas si figura en el documento.
   - fechaMatriculacion: fecha tal cual figure (ej. "14/05/2023") si aparece.
   - cliente: nombre del asegurado o propietario si aparece. Si no figura el nombre del asegurado, deja cadena vacía.
2. SEGURO:
   - compania: nombre de la aseguradora (ej. "Mapfre", "AXA", "Mutua Madrileña", "Allianz").
   - numeroSiniestro: número de siniestro, expediente o referencia de valoración.
   - perito: nombre del perito o gabinete pericial si figura.
   - fechaPeritacion: fecha en formato YYYY-MM-DD si aparece.
   - plataforma: sistema de valoración detectado si es reconocible ("Audatex", "GT Motive", "SilverDAT", "Cesvimap", etc.).
   - totalValoracion: importe total de la valoración si figura claramente (número positivo).
3. PIEZAS DE RECAMBIO (piezas):
   - Extrae TODAS las piezas / recambios a sustituir del apartado de recambios / repuestos / materiales a sustituir.
   - Normaliza abreviaturas crípticas de Audatex/GT Motive a nombres claros de taller en español (ej. "PARAG. DEL." -> "Paragolpes delantero", "FAR. DCH." -> "Faro delantero derecho", "ALETA DEL. IZQ." -> "Aleta delantera izquierda", "SOP. PARAG. DCH." -> "Soporte paragolpes derecho").
   - Incluye la referencia OEM exacta si viene en el documento (sin espacios innecesarios).
   - precioPerito: precio base unitario o de línea sin IVA que marca el perito en el documento (número positivo). Si no hay precio, omítelo o pon 0.
   - NO incluyas líneas que sean solo mano de obra, pequeño material genérico sin referencia, horas de pintura, gestión de residuos o subtotales.
   - Si una pieza tiene cantidad mayor que 1, indícalo en el nombre (ej. "Sensor aparcamiento delantero (x2)") o en nota.
4. TRABAJOS DE CHAPA Y PINTURA (trabajosCarroceria):
   - Identifica los paneles exteriores de carrocería que tengan operaciones de reparación de chapa ("reparar"), sustitución ("sustituir") o pintura/difuminado ("pintar").
   - Mapea cada panel OBLIGATORIAMENTE a uno de estos panelId exactos:
     paragolpes-del, capo, techo, porton, paragolpes-tras, aleta-del-izq, puerta-del-izq, puerta-tras-izq, aleta-tras-izq, estribo-izq, aleta-del-der, puerta-del-der, puerta-tras-der, aleta-tras-der, estribo-der, retrovisor-izq, retrovisor-der, bajos.
   - Si un panel tiene varias operaciones (por ejemplo sustituir y pintar, o reparar y pintar), agrúpalas en un solo elemento con ambas acciones en el array acciones.
   - Incluye en nota detalles útiles como difuminado o horas de chapa si aparecen.
5. NOTAS (resumenNotas):
   - Resume en 1-2 frases concisas cualquier dato útil para el taller: código/nombre de pintura, calibración ADAS, bancada, paralelo/alineación o avisos del perito.

Responde exclusivamente con el JSON que cumple el esquema definido. No inventes datos que no estén en el documento.`;

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    vehiculo: {
      type: 'OBJECT',
      properties: {
        matricula: { type: 'STRING' },
        marca: { type: 'STRING' },
        bastidor: { type: 'STRING' },
        fechaMatriculacion: { type: 'STRING' },
        cliente: { type: 'STRING' },
      },
      required: ['matricula', 'marca', 'bastidor', 'cliente'],
    },
    seguro: {
      type: 'OBJECT',
      properties: {
        compania: { type: 'STRING' },
        numeroSiniestro: { type: 'STRING' },
        perito: { type: 'STRING' },
        fechaPeritacion: { type: 'STRING' },
        plataforma: { type: 'STRING' },
        totalValoracion: { type: 'NUMBER' },
      },
      required: ['compania'],
    },
    piezas: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          nombre: { type: 'STRING' },
          referencia: { type: 'STRING' },
          precioPerito: { type: 'NUMBER' },
          nota: { type: 'STRING' },
        },
        required: ['nombre'],
      },
    },
    trabajosCarroceria: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          panelId: { type: 'STRING' },
          acciones: {
            type: 'ARRAY',
            items: { type: 'STRING' },
          },
          nota: { type: 'STRING' },
        },
        required: ['panelId', 'acciones'],
      },
    },
    resumenNotas: { type: 'STRING' },
  },
  required: ['vehiculo', 'seguro', 'piezas', 'trabajosCarroceria'],
};

function normalizePlate(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toUpperCase().replace(/\s+/g, ' ');
}

function cleanText(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim() : '';
}

function cleanPositiveNumber(raw: unknown): number | undefined {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || num <= 0) return undefined;
  return Math.round(num * 100) / 100;
}

function sanitizeParsedAppraisal(raw: any, fileName: string) {
  const veh = raw?.vehiculo ?? {};
  const seg = raw?.seguro ?? {};
  const rawParts = Array.isArray(raw?.piezas) ? raw.piezas : [];
  const rawBody = Array.isArray(raw?.trabajosCarroceria) ? raw.trabajosCarroceria : [];

  const piezas = rawParts
    .map((p: any) => {
      const nombre = cleanText(p?.nombre);
      if (!nombre) return null;
      const referencia = cleanText(p?.referencia) || undefined;
      const precioPerito = cleanPositiveNumber(p?.precioPerito);
      const nota = cleanText(p?.nota) || undefined;
      return { nombre, referencia, precioPerito, nota };
    })
    .filter(Boolean);

  // Merge duplicate panel IDs cleanly
  const bodyMap = new Map<
    string,
    { panelId: string; nombre: string; acciones: Set<string>; notas: string[] }
  >();

  for (const item of rawBody) {
    const panelId = cleanText(item?.panelId).toLowerCase();
    if (!VALID_PANEL_LABELS[panelId]) continue;
    const accionesRaw = Array.isArray(item?.acciones) ? item.acciones : [];
    const validActions = accionesRaw
      .map((a: unknown) => cleanText(a).toLowerCase())
      .filter((a: string) => VALID_ACTIONS.has(a));
    if (validActions.length === 0) continue;

    const existing = bodyMap.get(panelId);
    const nota = cleanText(item?.nota);
    if (existing) {
      validActions.forEach((a: string) => existing.acciones.add(a));
      if (nota && !existing.notas.includes(nota)) existing.notas.push(nota);
    } else {
      bodyMap.set(panelId, {
        panelId,
        nombre: VALID_PANEL_LABELS[panelId],
        acciones: new Set(validActions),
        notas: nota ? [nota] : [],
      });
    }
  }

  const trabajosCarroceria = Array.from(bodyMap.values()).map((entry) => ({
    panelId: entry.panelId,
    nombre: entry.nombre,
    acciones: Array.from(entry.acciones),
    nota: entry.notas.length > 0 ? entry.notas.join(' · ') : undefined,
  }));

  const fechaPeritacionRaw = cleanText(seg?.fechaPeritacion);
  const fechaPeritacion = /^\d{4}-\d{2}-\d{2}$/.test(fechaPeritacionRaw)
    ? fechaPeritacionRaw
    : undefined;

  return {
    vehiculo: {
      matricula: normalizePlate(veh?.matricula),
      marca: cleanText(veh?.marca),
      bastidor: cleanText(veh?.bastidor).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 17),
      fechaMatriculacion: cleanText(veh?.fechaMatriculacion) || undefined,
      cliente: cleanText(veh?.cliente),
    },
    seguro: {
      compania: cleanText(seg?.compania),
      numeroSiniestro: cleanText(seg?.numeroSiniestro) || undefined,
      perito: cleanText(seg?.perito) || undefined,
      fechaPeritacion,
      plataforma: cleanText(seg?.plataforma) || undefined,
      archivoNombre: fileName || undefined,
      totalValoracion: cleanPositiveNumber(seg?.totalValoracion),
    },
    piezas,
    trabajosCarroceria,
    resumenNotas: cleanText(raw?.resumenNotas) || undefined,
  };
}

// Llamada directa a la API de Gemini (sin librerías: arranca antes y no falla en Supabase)
async function llamarGemini(apiKey: string, mimeType: string, base64Data: string): Promise<string> {
  const modelo = env('GEMINI_MODEL') || 'gemini-3.8-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`;
  const cuerpo = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
    contents: [
      {
        role: 'user',
        parts: [
          { inlineData: { mimeType, data: base64Data } },
          {
            text: 'Analiza esta valoración/peritación de seguro de automóvil y extrae todos los datos del vehículo, ficha de seguro, listado completo de piezas de recambio con referencia y precio del perito, y operaciones de chapa y pintura en el formato JSON solicitado.',
          },
        ],
      },
    ],
    generationConfig: { responseMimeType: 'application/json', responseSchema: RESPONSE_SCHEMA },
  });

  for (let intento = 1; ; intento++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: cuerpo,
    });
    const datos: any = await res.json().catch(() => null);
    if (res.ok) {
      const partes = datos?.candidates?.[0]?.content?.parts ?? [];
      return partes.map((p: any) => (typeof p?.text === 'string' ? p.text : '')).join('').trim();
    }
    const reintentar = [429, 500, 503, 504].includes(res.status);
    if (!reintentar || intento >= 3) {
      throw Object.assign(new Error(String(datos?.error?.status || '') + ' ' + String(datos?.error?.message || '')), {
        status: res.status,
      });
    }
    await new Promise((r) => setTimeout(r, 600 * intento));
  }
}

// ---------- Petición ----------
export async function manejar(req: Request): Promise<Response> {
  const cors = cabecerasCors(req.headers.get('origin'));
  const json = (status: number, body: unknown) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' },
    });

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

  // La app pregunta si la lectura con IA está lista (hay clave de Gemini)
  if (req.method === 'GET') return json(200, { ok: Boolean(env('GEMINI_API_KEY')) });

  if (req.method !== 'POST') return json(405, { error: 'Método no permitido.' });

  // Sesión del taller, antes de leer un cuerpo de hasta ~20 MB
  const auth = req.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const apikey = env('SUPABASE_ANON_KEY') || req.headers.get('apikey') || '';
  const userId = token ? await usuarioDelToken(token, apikey) : null;
  if (!userId) {
    return json(401, { error: 'Inicia sesión en tu taller para leer peritaciones con IA.' });
  }
  if (!dentroDelLimite(userId)) {
    return json(429, {
      error: 'Has llegado al límite de peritaciones por hora. Inténtalo de nuevo más tarde.',
    });
  }

  try {
    const { data, mimeType, fileName } = ((await req.json().catch(() => null)) ?? {}) as any;

    if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType)) {
      return json(400, {
        error: 'Formato de archivo no compatible. Sube un documento PDF o una imagen (JPG, PNG o WebP).',
      });
    }
    if (typeof data !== 'string' || !data.trim()) {
      return json(400, { error: 'El archivo recibido está vacío.' });
    }
    const cleanBase64 = data.includes(',') ? data.split(',').pop()!.trim() : data.trim();
    const approxBytes = Math.floor((cleanBase64.length * 3) / 4);
    if (approxBytes <= 0 || approxBytes > MAX_FILE_BYTES) {
      return json(413, { error: 'El archivo supera el tamaño máximo permitido de 15 MB.' });
    }

    const apiKeyGemini = env('GEMINI_API_KEY');
    if (!apiKeyGemini) {
      return json(503, { error: 'Falta la clave de Gemini en Supabase (secreto GEMINI_API_KEY).' });
    }
    const text = await llamarGemini(apiKeyGemini, mimeType, cleanBase64);
    if (!text) {
      return json(502, {
        error: 'No se pudo extraer contenido estructurado del documento. Comprueba que el PDF sea legible.',
      });
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = JSON.parse(text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim());
    }
    const safeFileName = typeof fileName === 'string' ? fileName.trim().slice(0, 140) : '';
    return json(200, { data: sanitizeParsedAppraisal(parsed, safeFileName) });
  } catch (err: any) {
    const status = Number(err?.status || err?.statusCode) || 500;
    const msg = typeof err?.message === 'string' ? err.message : '';
    if (status === 403 || msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
      return json(403, {
        error: 'La clave de Gemini no es válida o no tiene permisos. Revísala en Supabase → Edge Functions → Secrets.',
      });
    }
    if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
      return json(429, {
        error: 'Se ha superado temporalmente el límite de peticiones de análisis. Espera unos segundos e inténtalo de nuevo.',
      });
    }
    console.error('Error al analizar la peritación:', msg);
    return json(status >= 400 && status < 600 ? status : 500, {
      error: 'No se ha podido analizar la peritación en este momento. Inténtalo de nuevo.',
    });
  }
}

if (typeof D?.serve === 'function') D.serve(manejar);
