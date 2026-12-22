import { Lang } from '../types/bielify';

export type LegalSlug = 'aviso-legal' | 'privacidad' | 'cookies' | 'condiciones';

export const LEGAL_SLUGS: readonly LegalSlug[] = [
  'aviso-legal',
  'privacidad',
  'cookies',
  'condiciones',
] as const;

/**
 * Version identifier stored alongside the acceptance timestamp whenever a user
 * creates an account and ticks the legal acceptance checkbox.
 * Bump this value when publishing updated legal terms.
 */
export const TERMS_VERSION = '1.0';

export interface LegalSectionPlaceholder {
  headingEs: string;
  headingEn: string;
  markerEs: string;
  markerEn: string;
}

export interface LegalPageConfig {
  slug: LegalSlug;
  titleEs: string;
  titleEn: string;
  shortLabelEs: string;
  shortLabelEn: string;
  sections: LegalSectionPlaceholder[];
}

export const LEGAL_PAGES: Record<LegalSlug, LegalPageConfig> = {
  'aviso-legal': {
    slug: 'aviso-legal',
    titleEs: 'Aviso legal',
    titleEn: 'Legal notice',
    shortLabelEs: 'Aviso legal',
    shortLabelEn: 'Legal notice',
    sections: [
      {
        headingEs: '1. Datos identificativos del titular',
        headingEn: '1. Owner identification details',
        markerEs: '[PENDIENTE] Pegar aquí el texto revisado de datos identificativos del titular.',
        markerEn: '[PENDIENTE] Paste the reviewed owner identification text here.',
      },
      {
        headingEs: '2. Objeto y ámbito de aplicación',
        headingEn: '2. Purpose and scope',
        markerEs: '[PENDIENTE] Pegar aquí el texto revisado sobre objeto y condiciones de acceso.',
        markerEn: '[PENDIENTE] Paste the reviewed purpose and access terms text here.',
      },
      {
        headingEs: '3. Propiedad intelectual y responsabilidad',
        headingEn: '3. Intellectual property and liability',
        markerEs: '[PENDIENTE] Pegar aquí el texto revisado de propiedad intelectual, responsabilidad y jurisdicción.',
        markerEn: '[PENDIENTE] Paste the reviewed intellectual property, liability, and jurisdiction text here.',
      },
    ],
  },
  privacidad: {
    slug: 'privacidad',
    titleEs: 'Política de privacidad',
    titleEn: 'Privacy policy',
    shortLabelEs: 'Privacidad',
    shortLabelEn: 'Privacy',
    sections: [
      {
        headingEs: '1. Responsable del tratamiento',
        headingEn: '1. Data controller',
        markerEs: '[PENDIENTE] Pegar aquí el texto revisado con los datos del responsable del tratamiento.',
        markerEn: '[PENDIENTE] Paste the reviewed data controller details here.',
      },
      {
        headingEs: '2. Finalidades, base jurídica y conservación',
        headingEn: '2. Purposes, legal basis, and retention',
        markerEs: '[PENDIENTE] Pegar aquí el texto revisado sobre datos tratados, finalidades, legitimación y plazos de conservación.',
        markerEn: '[PENDIENTE] Paste the reviewed text on processed data, purposes, legal basis, and retention periods here.',
      },
      {
        headingEs: '3. Destinatarios, encargados y transferencias internacionales',
        headingEn: '3. Recipients, processors, and international transfers',
        markerEs: '[PENDIENTE] Pegar aquí el texto revisado sobre proveedores/encargados del tratamiento y transferencias.',
        markerEn: '[PENDIENTE] Paste the reviewed text on subprocessors and transfers here.',
      },
      {
        headingEs: '4. Derechos de los interesados',
        headingEn: '4. Data subject rights',
        markerEs: '[PENDIENTE] Pegar aquí el texto revisado sobre el ejercicio de derechos (acceso, rectificación, supresión, etc.).',
        markerEn: '[PENDIENTE] Paste the reviewed text on exercising data subject rights here.',
      },
    ],
  },
  cookies: {
    slug: 'cookies',
    titleEs: 'Política de cookies',
    titleEn: 'Cookie policy',
    shortLabelEs: 'Cookies',
    shortLabelEn: 'Cookies',
    sections: [
      {
        headingEs: '1. Uso de cookies y almacenamiento local',
        headingEn: '1. Use of cookies and local storage',
        markerEs: '[PENDIENTE] Pegar aquí el texto revisado sobre cookies y entradas de almacenamiento local (localStorage).',
        markerEn: '[PENDIENTE] Paste the reviewed text on cookies and browser local storage here.',
      },
      {
        headingEs: '2. Relación de elementos técnicos utilizados',
        headingEn: '2. List of technical storage items used',
        markerEs: '[PENDIENTE] Pegar aquí la tabla revisada de almacenamiento técnico y servicios de terceros.',
        markerEn: '[PENDIENTE] Paste the reviewed table of technical storage and third-party services here.',
      },
      {
        headingEs: '3. Cómo desactivar o eliminar el almacenamiento',
        headingEn: '3. How to disable or clear storage',
        markerEs: '[PENDIENTE] Pegar aquí el texto revisado con instrucciones para gestionar o borrar datos del navegador.',
        markerEn: '[PENDIENTE] Paste the reviewed instructions for managing or clearing browser storage here.',
      },
    ],
  },
  condiciones: {
    slug: 'condiciones',
    titleEs: 'Condiciones de uso y contratación',
    titleEn: 'Terms of service',
    shortLabelEs: 'Condiciones',
    shortLabelEn: 'Terms',
    sections: [
      {
        headingEs: '1. Registro, cuenta y prueba gratuita',
        headingEn: '1. Registration, account, and free trial',
        markerEs: '[PENDIENTE] Pegar aquí el texto revisado sobre alta de cuenta, prueba gratuita y uso del servicio.',
        markerEn: '[PENDIENTE] Paste the reviewed text on account sign-up, free trial, and service use here.',
      },
      {
        headingEs: '2. Planes, precios, facturación y cancelación',
        headingEn: '2. Plans, pricing, billing, and cancellation',
        markerEs: '[PENDIENTE] Pegar aquí el texto revisado sobre suscripciones, pagos, renovaciones y baja.',
        markerEn: '[PENDIENTE] Paste the reviewed text on subscriptions, payments, renewals, and cancellation here.',
      },
      {
        headingEs: '3. Obligaciones, disponibilidad y limitación de responsabilidad',
        headingEn: '3. Obligations, availability, and limitation of liability',
        markerEs: '[PENDIENTE] Pegar aquí el texto revisado sobre obligaciones de las partes, soporte, disponibilidad y ley aplicable.',
        markerEn: '[PENDIENTE] Paste the reviewed text on obligations, support, availability, and governing law here.',
      },
    ],
  },
};

export function isLegalSlug(value: string): value is LegalSlug {
  return (LEGAL_SLUGS as readonly string[]).includes(value);
}

/**
 * Returns the deployment base path prefix (e.g. "/demo" when hosted under /demo/, or "" at root).
 */
export function getSiteBasePath(): string {
  if (typeof window === 'undefined') return '';
  const path = window.location.pathname || '/';
  if (path === '/demo' || path.startsWith('/demo/')) {
    return '/demo';
  }
  return '';
}

/**
 * Returns a navigable href for a legal page that works at root, under /demo/, and in file:// previews.
 */
export function getLegalHref(slug: LegalSlug): string {
  if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
    return `#/${slug}`;
  }
  const base = getSiteBasePath();
  return `${base}/${slug}`;
}

/**
 * Parses a legal route from window.location (supports /aviso-legal, /aviso-legal/,
 * /demo/aviso-legal, and #/aviso-legal).
 */
export function parseLegalSlugFromLocation(
  pathname: string = typeof window !== 'undefined' ? window.location.pathname : '/',
  hash: string = typeof window !== 'undefined' ? window.location.hash : ''
): LegalSlug | null {
  const cleanHash = (hash || '').replace(/^#\/?/, '').replace(/\/+$/, '').toLowerCase();
  if (isLegalSlug(cleanHash)) return cleanHash;

  let cleanPath = (pathname || '/').replace(/\/+$/, '');
  if (cleanPath.startsWith('/demo/')) {
    cleanPath = cleanPath.slice('/demo'.length);
  }
  cleanPath = cleanPath.replace(/^\/+/, '').toLowerCase();
  if (isLegalSlug(cleanPath)) return cleanPath;

  return null;
}

export function getLegalTitle(slug: LegalSlug, lang: Lang): string {
  return lang === 'en' ? LEGAL_PAGES[slug].titleEn : LEGAL_PAGES[slug].titleEs;
}
