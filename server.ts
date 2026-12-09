import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolvePort(): number {
  const idx = process.argv.indexOf('--port');
  if (idx !== -1 && process.argv[idx + 1]) {
    const cliPort = Number(process.argv[idx + 1]);
    if (Number.isFinite(cliPort) && cliPort > 0) return cliPort;
  }
  return Number(process.env.PORT) || 3000;
}

const PORT = resolvePort();
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

// ---------- Quién puede usar la lectura con IA ----------
// Solo personas con sesión iniciada en el proyecto Supabase del taller.
// Así nadie de fuera puede gastar la clave de Gemini.
const SUPABASE_URL = (
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  'https://ukvxmhsvqgzalvqikvxv.supabase.co'
).replace(/\/$/, '');
const SUPABASE_ANON_KEY =
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InVrdnhtaHN2cWd6YWx2cWlrdnh2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODMxMDI2MjMsImV4cCI6MjA5ODY3ODYyM30.TVsYfUqGvJCFeOM663qukHdAIx8JatldGJjddxmAJAQ';

// Webs que pueden llamar a este servidor desde el navegador (separadas por comas).
const ALLOWED_ORIGINS = new Set(
  (process.env.ALLOWED_ORIGINS || 'https://bielify.github.io')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)
);

const LIMITE_POR_HORA = Number(process.env.PERITACIONES_POR_HORA) || 30;
const usoPorUsuario = new Map<string, number[]>();
const tokensValidos = new Map<string, { userId: string; hasta: number }>();

async function usuarioDelToken(token: string): Promise<string | null> {
  const enCache = tokensValidos.get(token);
  if (enCache && enCache.hasta > Date.now()) return enCache.userId;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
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

function dentroDelLimite(userId: string): boolean {
  const ahora = Date.now();
  const recientes = (usoPorUsuario.get(userId) || []).filter((t) => ahora - t < 3_600_000);
  if (recientes.length >= LIMITE_POR_HORA) {
    usoPorUsuario.set(userId, recientes);
    return false;
  }
  recientes.push(ahora);
  usoPorUsuario.set(userId, recientes);
  return true;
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
  type: Type.OBJECT,
  properties: {
    vehiculo: {
      type: Type.OBJECT,
      properties: {
        matricula: { type: Type.STRING },
        marca: { type: Type.STRING },
        bastidor: { type: Type.STRING },
        fechaMatriculacion: { type: Type.STRING },
        cliente: { type: Type.STRING },
      },
      required: ['matricula', 'marca', 'bastidor', 'cliente'],
    },
    seguro: {
      type: Type.OBJECT,
      properties: {
        compania: { type: Type.STRING },
        numeroSiniestro: { type: Type.STRING },
        perito: { type: Type.STRING },
        fechaPeritacion: { type: Type.STRING },
        plataforma: { type: Type.STRING },
        totalValoracion: { type: Type.NUMBER },
      },
      required: ['compania'],
    },
    piezas: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          nombre: { type: Type.STRING },
          referencia: { type: Type.STRING },
          precioPerito: { type: Type.NUMBER },
          nota: { type: Type.STRING },
        },
        required: ['nombre'],
      },
    },
    trabajosCarroceria: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          panelId: { type: Type.STRING },
          acciones: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          nota: { type: Type.STRING },
        },
        required: ['panelId', 'acciones'],
      },
    },
    resumenNotas: { type: Type.STRING },
  },
  required: ['vehiculo', 'seguro', 'piezas', 'trabajosCarroceria'],
};

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw Object.assign(
      new Error('GEMINI_API_KEY no está configurada en el servidor.'),
      { statusCode: 500 }
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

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

async function callGeminiWithRetry(
  ai: GoogleGenAI,
  mimeType: string,
  base64Data: string
) {
  const maxAttempts = 3;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: process.env.GEMINI_MODEL || 'gemini-3.8-flash',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            },
            {
              text: 'Analiza esta valoración/peritación de seguro de automóvil y extrae todos los datos del vehículo, ficha de seguro, listado completo de piezas de recambio con referencia y precio del perito, y operaciones de chapa y pintura en el formato JSON solicitado.',
            },
          ],
        },
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: RESPONSE_SCHEMA,
        },
      });
      return response;
    } catch (err: any) {
      lastError = err;
      const status = err?.status || err?.statusCode || 0;
      const isRetryable = status === 429 || status === 500 || status === 503 || status === 504;
      if (!isRetryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  // Permite llamadas desde la web publicada (p. ej. bielify.github.io) si el
  // servidor está en otro dominio.
  app.use('/api', (req: Request, res: Response, next) => {
    const origin = req.headers.origin;
    if (origin && ALLOWED_ORIGINS.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  // Comprueba la sesión ANTES de leer un cuerpo de hasta 22 MB.
  app.post('/api/peritaciones/parse', async (req: Request, res: Response, next) => {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    const userId = token ? await usuarioDelToken(token) : null;
    if (!userId) {
      res.status(401).json({ error: 'Inicia sesión en tu taller para leer peritaciones con IA.' });
      return;
    }
    if (!dentroDelLimite(userId)) {
      res.status(429).json({
        error: 'Has llegado al límite de peritaciones por hora. Inténtalo de nuevo más tarde.',
      });
      return;
    }
    next();
  });

  app.use(express.json({ limit: '22mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/peritaciones/parse', async (req: Request, res: Response) => {
    try {
      const { data, mimeType, fileName } = req.body ?? {};

      if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({
          error:
            'Formato de archivo no compatible. Sube un documento PDF o una imagen (JPG, PNG o WebP).',
        });
        return;
      }

      if (typeof data !== 'string' || !data.trim()) {
        res.status(400).json({
          error: 'El archivo recibido está vacío.',
        });
        return;
      }

      // Strip optional data URL prefix if sent
      const cleanBase64 = data.includes(',') ? data.split(',').pop()!.trim() : data.trim();
      const approxBytes = Math.floor((cleanBase64.length * 3) / 4);
      if (approxBytes <= 0 || approxBytes > MAX_FILE_BYTES) {
        res.status(413).json({
          error: 'El archivo supera el tamaño máximo permitido de 15 MB.',
        });
        return;
      }

      const ai = getAiClient();
      const response = await callGeminiWithRetry(ai, mimeType, cleanBase64);
      const text = (response.text ?? '').trim();

      if (!text) {
        res.status(502).json({
          error:
            'No se pudo extraer contenido estructurado del documento. Comprueba que el PDF sea legible.',
        });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        const cleaned = text.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
        parsed = JSON.parse(cleaned);
      }

      const safeFileName = typeof fileName === 'string' ? fileName.trim().slice(0, 140) : '';
      const result = sanitizeParsedAppraisal(parsed, safeFileName);

      res.json({ data: result });
    } catch (err: any) {
      const status = Number(err?.status || err?.statusCode) || 500;
      const rawMessage = typeof err?.message === 'string' ? err.message : '';

      if (status === 403 || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          error:
            'La clave de API de Gemini no es válida o no tiene permisos. Revísala en Settings > Secrets.',
        });
        return;
      }

      if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error:
            'Se ha superado temporalmente el límite de peticiones de análisis. Espera unos segundos e inténtalo de nuevo.',
        });
        return;
      }

      console.error('Error al analizar la peritación:', rawMessage);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: 'No se ha podido analizar la peritación en este momento. Inténtalo de nuevo.',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Bielify server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Bielify server:', err);
  process.exit(1);
});
