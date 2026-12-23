import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  FileText,
  LifeBuoy,
  Mail,
  Send,
} from 'lucide-react';
import {
  getLegalHref,
  LEGAL_PAGES,
  LEGAL_SLUGS,
  LegalSlug,
} from '../data/legal';
import { getPlanLabel } from '../data/plans';
import { COPY } from '../data/seedData';
import { Lang, PlanId } from '../types/bielify';
import { CabeceraPagina } from './CabeceraPagina';

interface SoporteViewProps {
  lang: Lang;
  searchQuery: string;
  plan: PlanId;
  operatorName: string;
  workshopName: string;
  signedInEmail?: string;
  cloudSynced: boolean;
  onOpenLegal?: (slug: LegalSlug) => void;
  onToast: (msg: string) => void;
}

type FaqCategory = 'todas' | 'inspecciones' | 'pedidos' | 'trabajos' | 'cuenta';
type SupportTopic = 'uso' | 'tecnica' | 'pdf' | 'plan' | 'mejora';

interface FaqItem {
  id: string;
  cat: Exclude<FaqCategory, 'todas'>;
  qEs: string;
  aEs: string;
  qEn: string;
  aEn: string;
}

interface SupportTicket {
  id: string;
  topic: SupportTopic;
  subject: string;
  message: string;
  createdAt: string;
}

const SUPPORT_EMAIL = 'soporte@bielify.com';
const STORAGE_TICKETS_KEY =
  import.meta.env.VITE_BIELIFY_DEMO === '1'
    ? 'bielify_demo_support_tickets_v1'
    : 'bielify_support_tickets_v1';

const FAQS: FaqItem[] = [
  {
    id: 'faq-insp-budget',
    cat: 'inspecciones',
    qEs: '¿Cómo apunto un presupuesto rápido sin pedir todavía la pieza?',
    aEs: 'Al crear una inspección en + Nueva inspección o usar + Añadir otra pieza dentro de un vehículo, los campos de Proveedor, PVP (€) y Dto. % son opcionales. Si rellenas un precio (con o sin nombre de proveedor), Bielify guarda esa referencia en la comparativa para que puedas confirmarla o compararla antes de pulsar Pedir.',
    qEn: 'How do I log a phone quote or budget without placing the order yet?',
    aEn: 'When creating an inspection via + New inspection or clicking + Add another part inside a vehicle, Supplier, Price (€), and Disc. % are optional. Entering a price automatically saves that budget card in the comparison view so you can confirm or compare prices before hitting Order.',
  },
  {
    id: 'faq-insp-pdf',
    cat: 'inspecciones',
    qEs: '¿Qué peritaciones en PDF puedo importar automáticamente?',
    aEs: 'Desde el cajón + Nueva inspección puedes usar Importar PDF para extraer vehículo, matrícula, número de siniestro, perito, listado de piezas con referencia OEM y paneles de carrocería desde informes de Audatex, GT Motive o SilverDAT sin picar datos a mano.',
    qEn: 'Which appraisal PDFs can Bielify import automatically?',
    aEn: 'Inside the + New inspection drawer, click Import PDF to extract vehicle details, license plate, claim number, adjuster, OEM part list, and bodywork panels from Audatex, GT Motive, or SilverDAT reports automatically.',
  },
  {
    id: 'faq-orders-convert',
    cat: 'pedidos',
    qEs: '¿Qué ocurre al elegir un presupuesto y pulsar «Pedir» en Inspecciones?',
    aEs: 'La pieza pasa automáticamente a Pedidos agrupada bajo la matrícula de ese coche en el día de hoy, conservando referencia, proveedor, precio y descuento acordado. La tarjeta de la inspección se actualiza al instante mostrando «Pedido».',
    qEn: 'What happens when I select a quote and click Order in Inspections?',
    aEn: 'The part moves automatically to Parts Orders grouped under that vehicle and today’s date, carrying over OEM reference, supplier, price, and agreed discount. The inspection row immediately shows Ordered.',
  },
  {
    id: 'faq-orders-overdue',
    cat: 'pedidos',
    qEs: '¿Cuándo se marca un pedido con retraso y cómo se reclama?',
    aEs: 'Cuando un pedido en camino supera los 5 días desde la fecha de pedido sin haberse recibido, aparece resaltado en rojo con los días acumulados. Pulsa Reclamar en la fila para copiar un mensaje listo con matrícula, pieza y referencia para enviárselo al recambista.',
    qEn: 'When is a parts order flagged as overdue and how do I follow up?',
    aEn: 'Any in-transit order pending more than 5 days is highlighted as overdue with the elapsed days. Click Follow up on the row to copy a ready-to-send message with license plate, part name, and OEM reference.',
  },
  {
    id: 'faq-work-area',
    cat: 'trabajos',
    qEs: '¿Cómo funciona Área de trabajo y la hoja imprimible para chapistas?',
    aEs: 'En Área de trabajo puedes abrir o editar un parte tocando las 18 zonas del vehículo y asignando Reparar, Sustituir o Pintar por panel. Con Ver hoja obtienes una orden A4 limpia lista para imprimir o guardar en PDF para el puesto del operario.',
    qEn: 'How do Work area and printable floor sheets work?',
    aEn: 'In Work area you can click any of the 18 body panels on the schematic to mark Repair, Replace, or Paint and assign a technician. Clicking View sheet opens a clean A4 shop-floor sheet ready to print or save as PDF.',
  },
  {
    id: 'faq-calendar-views',
    cat: 'trabajos',
    qEs: '¿Puedo cambiar entre vista anual, mensual, semanal y diaria en Calendario?',
    aEs: 'Sí. Dentro del propio calendario tienes el selector Año, Mes, Semana y Día. Desde cualquier cita programada también puedes pulsar para crear su inspección directamente con la matrícula y el modelo pre-rellenados.',
    qEn: 'Can I switch between Year, Month, Week, and Day views in Calendar?',
    aEn: 'Yes. Inside Calendar you have the internal Year, Month, Week, and Day switcher. From any scheduled appointment you can also jump straight into logging a new inspection pre-filled with plate and vehicle model.',
  },
  {
    id: 'faq-analytics-vat',
    cat: 'pedidos',
    qEs: '¿Cómo calcula Análisis los descuentos, el IVA y la exportación CSV?',
    aEs: 'Cada pedido guarda PVP bruto y descuento; Análisis calcula la base imponible neta, el IVA soportado (21%) y el gasto total recibido vs. en camino por mes, proveedor o recambio. Con Exportar resumen descargas un CSV completo del periodo seleccionado.',
    qEn: 'How does Analytics calculate supplier discounts, VAT, and CSV exports?',
    aEn: 'Every order stores gross list price and discount; Analytics computes net taxable base, 21% VAT, and received vs. in-transit spend by month, supplier, or part. Export summary downloads a full CSV report for the active period.',
  },
  {
    id: 'faq-account-backups',
    cat: 'cuenta',
    qEs: '¿Dónde guardo copias de seguridad y qué pasa antes de restaurar una?',
    aEs: 'En Ajustes → Copias de seguridad puedes crear instantáneas manuales de inspecciones, pedidos, hojas de trabajo y citas. Antes de restaurar cualquier copia, Bielify guarda automáticamente una copia de seguridad del estado actual para que nunca pierdas datos por error.',
    qEn: 'Where do I manage backups and is restoring safe?',
    aEn: 'Under Settings → Backups you can save manual snapshots covering inspections, orders, work area sheets, and appointments. Before restoring any snapshot, Bielify saves an automatic pre-restore backup so current work is never lost.',
  },
  {
    id: 'faq-account-devices',
    cat: 'cuenta',
    qEs: '¿Pueden usar el mismo taller varios compañeros desde distintos dispositivos?',
    aEs: 'Sí. La sesión en la nube sincroniza los datos del taller entre dispositivos, mientras cada puesto configura su propio nombre de operario en Ajustes para dejar registrado quién anotó cada inspección, pedido u hoja de trabajo.',
    qEn: 'Can multiple team members share one workshop across different devices?',
    aEn: 'Yes. Your cloud workshop session syncs across devices while each workstation sets its local operator name in Settings, automatically tagging every new inspection, order, or work sheet logged from that device.',
  },
  {
    id: 'faq-account-plans',
    cat: 'cuenta',
    qEs: '¿Qué incluye Taller Pro respecto al plan Básico?',
    aEs: 'El plan Básico incluye inspecciones, seguimiento de pedidos, Área de trabajo con esquema de chapa y calendario diario. Taller Pro desbloquea Análisis completo con comparativas de proveedores y márgenes, importación de peritaciones PDF y soporte prioritario.',
    qEn: 'What does Workshop Pro add over the Starter plan?',
    aEn: 'Starter includes inspections, parts orders tracking, Work area bodywork sheets, and the workshop calendar. Workshop Pro unlocks full Analytics with supplier and margin breakdowns, PDF appraisal import, and priority support.',
  },
];

const TOPICS: { id: SupportTopic; labelEs: string; labelEn: string }[] = [
  { id: 'uso', labelEs: 'Duda de uso', labelEn: 'How-to question' },
  { id: 'tecnica', labelEs: 'Incidencia técnica', labelEn: 'Technical issue' },
  { id: 'pdf', labelEs: 'Importación PDF / Datos', labelEn: 'PDF import / Data' },
  { id: 'plan', labelEs: 'Facturación y plan', labelEn: 'Billing & plan' },
  { id: 'mejora', labelEs: 'Sugerencia de mejora', labelEn: 'Feature request' },
];

function readSavedTickets(): SupportTicket[] {
  try {
    const raw = localStorage.getItem(STORAGE_TICKETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSavedTickets(tickets: SupportTicket[]): void {
  try {
    localStorage.setItem(STORAGE_TICKETS_KEY, JSON.stringify(tickets.slice(0, 10)));
  } catch {
    // Ignore storage quota / sandbox blocks
  }
}

export const SoporteView: React.FC<SoporteViewProps> = ({
  lang,
  searchQuery,
  plan,
  operatorName,
  workshopName,
  signedInEmail,
  cloudSynced,
  onOpenLegal,
  onToast,
}) => {
  const t = COPY[lang];
  const [category, setCategory] = useState<FaqCategory>('todas');
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQS[0].id);

  // Support contact form state
  const [topic, setTopic] = useState<SupportTopic>('uso');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [includeContext, setIncludeContext] = useState(true);
  const [tickets, setTickets] = useState<SupportTicket[]>(readSavedTickets);
  const subjectInputRef = useRef<HTMLInputElement | null>(null);
  const messageInputRef = useRef<HTMLTextAreaElement | null>(null);

  const q = searchQuery.trim().toLowerCase();

  const categoryCounts = useMemo(() => {
    const counts: Record<FaqCategory, number> = {
      todas: FAQS.length,
      inspecciones: 0,
      pedidos: 0,
      trabajos: 0,
      cuenta: 0,
    };
    FAQS.forEach((f) => {
      counts[f.cat] += 1;
    });
    return counts;
  }, []);

  const filteredFaqs = useMemo(() => {
    return FAQS.filter((item) => {
      if (category !== 'todas' && item.cat !== category) return false;
      if (!q) return true;
      const question = (lang === 'en' ? item.qEn : item.qEs).toLowerCase();
      const answer = (lang === 'en' ? item.aEn : item.aEs).toLowerCase();
      return question.includes(q) || answer.includes(q);
    });
  }, [category, q, lang]);

  const categories: { id: FaqCategory; label: string }[] = [
    { id: 'todas', label: lang === 'en' ? 'All' : 'Todas' },
    { id: 'inspecciones', label: t.nav.inspecciones },
    { id: 'pedidos', label: t.nav.pedidos },
    { id: 'trabajos', label: t.nav.trabajos },
    { id: 'cuenta', label: lang === 'en' ? 'Account & plans' : 'Cuenta y planes' },
  ];

  const getTopicLabel = (tp: SupportTopic) => {
    const found = TOPICS.find((x) => x.id === tp);
    if (!found) return tp;
    return lang === 'en' ? found.labelEn : found.labelEs;
  };

  const buildMailtoHref = (subjText: string, msgText: string, tp: SupportTopic) => {
    const topicText = getTopicLabel(tp);
    const fullSubject = `[Bielify · ${topicText}] ${subjText || (lang === 'en' ? 'Support request' : 'Consulta de soporte')}`;
    const lines = [msgText.trim() || ''];
    if (includeContext) {
      lines.push(
        '',
        '---',
        `Workshop: ${workshopName || 'Bielify'}`,
        `Plan: ${getPlanLabel(plan, lang)}`,
        `Operator: ${operatorName || '—'}`,
        `Sync: ${cloudSynced ? signedInEmail || 'Cloud' : 'Local demo'}`
      );
    }
    return `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(fullSubject)}&body=${encodeURIComponent(lines.join('\n'))}`;
  };

  const [fieldErrors, setFieldErrors] = useState<{ subject?: string; message?: string }>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSubject = subject.trim();
    const cleanMsg = message.trim();
    const nextErrors: { subject?: string; message?: string } = {};
    if (!cleanSubject) {
      nextErrors.subject =
        lang === 'en' ? 'Enter a subject.' : 'Introduce un asunto.';
    }
    if (!cleanMsg) {
      nextErrors.message =
        lang === 'en' ? 'Write your message.' : 'Escribe tu consulta.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({});

    const newTicket: SupportTicket = {
      id: `sup_${Date.now()}`,
      topic,
      subject: cleanSubject,
      message: cleanMsg,
      createdAt: new Date().toISOString(),
    };
    const next = [newTicket, ...tickets];
    setTickets(next);
    writeSavedTickets(next);
    setSubject('');
    setMessage('');
    onToast(
      lang === 'en'
        ? 'Support inquiry logged. We will reply shortly.'
        : 'Consulta registrada. Te responderemos muy pronto.'
    );
  };

  const handleCopyEmail = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(SUPPORT_EMAIL);
      }
      onToast(
        lang === 'en'
          ? `Copied ${SUPPORT_EMAIL} to clipboard.`
          : `Correo ${SUPPORT_EMAIL} copiado al portapapeles.`
      );
    } catch {
      onToast(SUPPORT_EMAIL);
    }
  };

  const askAboutQuery = (queryText: string) => {
    setSubject(queryText);
    setTimeout(() => {
      messageInputRef.current?.focus();
    }, 0);
  };

  const formatTicketTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(lang === 'en' ? 'en-GB' : 'es-ES', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <CabeceraPagina
        titulo={t.nav.soporte}
        descripcion={
          lang === 'en'
            ? 'Find quick answers, browse frequently asked questions, or message the Bielify support team directly.'
            : 'Resuelve dudas rápidas, consulta las preguntas frecuentes o escribe directamente al equipo de Bielify.'
        }
        herramientas={
          <div
            className="inline-flex items-center p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--line)] overflow-x-auto max-w-full min-w-0"
            role="tablist"
            aria-label={lang === 'en' ? 'Help topics' : 'Categorías de ayuda'}
          >
            {categories.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-full text-[13px] transition-colors whitespace-nowrap shrink-0 flex items-baseline gap-1.5 ${
                    active
                      ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-xs'
                      : 'text-[var(--muted)] hover:text-[var(--ink)] font-medium'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span className="font-data text-[13px] text-[var(--faint)] tabular">
                    {categoryCounts[cat.id]}
                  </span>
                </button>
              );
            })}
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column (7 cols): Interactive FAQ Accordion */}
        <section className="lg:col-span-7 tarjeta overflow-hidden">
          <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                {lang === 'en' ? 'Frequently asked questions' : 'Preguntas frecuentes'}
              </h2>
              <p className="text-[12px] text-[var(--muted)] mt-0.5">
                {q
                  ? lang === 'en'
                    ? `Filtered by “${searchQuery.trim()}”`
                    : `Filtrado por «${searchQuery.trim()}»`
                  : lang === 'en'
                  ? 'Click any question to view the step-by-step answer.'
                  : 'Pulsa cualquier pregunta para ver la respuesta paso a paso.'}
              </p>
            </div>
            <span className="font-data text-[12px] text-[var(--muted)] tabular whitespace-nowrap shrink-0">
              {filteredFaqs.length}{' '}
              {lang === 'en'
                ? filteredFaqs.length === 1
                  ? 'question'
                  : 'questions'
                : filteredFaqs.length === 1
                ? 'pregunta'
                : 'preguntas'}
            </span>
          </div>

          {filteredFaqs.length === 0 ? (
            <div className="px-6 py-10 text-center space-y-3">
              <p className="text-[14px] text-[var(--muted)]">
                {t.emptySearch}
              </p>
              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => askAboutQuery(searchQuery.trim())}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'en'
                      ? `Ask support about “${searchQuery.trim()}”`
                      : `Preguntar al soporte sobre «${searchQuery.trim()}»`}
                  </span>
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-[var(--line-soft)]">
              {filteredFaqs.map((item) => {
                const isOpen = openFaqId === item.id;
                const question = lang === 'en' ? item.qEn : item.qEs;
                const answer = lang === 'en' ? item.aEn : item.aEs;
                const catLabel =
                  categories.find((c) => c.id === item.cat)?.label || item.cat;

                return (
                  <div key={item.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                      className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-[var(--ink)] leading-snug">
                          {question}
                        </div>
                        <div className="mt-1 text-[12px] font-medium text-[var(--muted)]">
                          {catLabel}
                        </div>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-[var(--muted)] shrink-0 transition-transform duration-150 ${
                          isOpen ? 'rotate-180 text-[var(--ink)]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 pt-0.5 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                        {answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right column (5 cols): Contact Form, Submitted Inquiries & Direct Channels */}
        <div className="lg:col-span-5 space-y-6">
          <section className="tarjeta overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--line)]">
              <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                {lang === 'en' ? 'Contact support' : 'Contactar con soporte'}
              </h2>
              <p className="text-[12px] text-[var(--muted)] mt-0.5">
                {lang === 'en'
                  ? 'Send us your question and we will get back to you within 1 business day.'
                  : 'Envíanos tu consulta y te responderemos en menos de 24 h laborables.'}
              </p>
            </div>

            <form noValidate onSubmit={handleSubmit} className="p-5 space-y-3.5">
              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                {lang === 'en' ? 'Topic' : 'Tema'}
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value as SupportTopic)}
                  className="mt-1 w-full h-9 px-3 rounded-lg border border-[var(--field-border)] bg-[var(--surface)] text-[13px] text-[var(--ink)]"
                >
                  {TOPICS.map((tp) => (
                    <option key={tp.id} value={tp.id}>
                      {lang === 'en' ? tp.labelEn : tp.labelEs}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                {lang === 'en' ? 'Subject' : 'Asunto'} *
                <input
                  ref={subjectInputRef}
                  type="text"
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.subject) || undefined}
                  value={subject}
                  onChange={(e) => {
                    setSubject(e.target.value);
                    if (fieldErrors.subject && e.target.value.trim()) {
                      setFieldErrors((prev) => ({ ...prev, subject: undefined }));
                    }
                  }}
                  placeholder={
                    lang === 'en'
                      ? 'e.g. Question about importing Audatex PDF'
                      : 'Ej. Duda al importar un PDF de peritación'
                  }
                  className={`mt-1 w-full h-9 px-3 rounded-lg border ${
                    fieldErrors.subject
                      ? 'border-[var(--st-late)]'
                      : 'border-[var(--field-border)]'
                  } bg-[var(--surface)] text-[13px] text-[var(--ink)] placeholder:text-[var(--faint)]`}
                />
                {fieldErrors.subject && (
                  <p role="alert" className="mt-1 text-[12px] font-medium text-[var(--st-late)]">
                    {fieldErrors.subject}
                  </p>
                )}
              </label>

              <label className="block text-[12.5px] font-medium text-[var(--ink-secondary)]">
                {lang === 'en' ? 'How can we help?' : '¿En qué podemos ayudarte?'} *
                <textarea
                  ref={messageInputRef}
                  rows={4}
                  aria-required="true"
                  aria-invalid={Boolean(fieldErrors.message) || undefined}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (fieldErrors.message && e.target.value.trim()) {
                      setFieldErrors((prev) => ({ ...prev, message: undefined }));
                    }
                  }}
                  placeholder={
                    lang === 'en'
                      ? 'Describe your question, vehicle plate or workflow step…'
                      : 'Cuéntanos tu duda, el paso en el que ocurre o qué necesitas…'
                  }
                  className={`mt-1 w-full px-3 py-2 rounded-lg border ${
                    fieldErrors.message
                      ? 'border-[var(--st-late)]'
                      : 'border-[var(--field-border)]'
                  } bg-[var(--surface)] text-[13px] text-[var(--ink)] placeholder:text-[var(--faint)] resize-y`}
                />
                {fieldErrors.message && (
                  <p role="alert" className="mt-1 text-[12px] font-medium text-[var(--st-late)]">
                    {fieldErrors.message}
                  </p>
                )}
              </label>

              <label className="flex items-start gap-2.5 text-[12px] text-[var(--muted)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeContext}
                  onChange={(e) => setIncludeContext(e.target.checked)}
                  className="mt-0.5 accent-[var(--accent)]"
                />
                <span>
                  {lang === 'en'
                    ? 'Attach workshop details (active plan, operator, and sync mode)'
                    : 'Adjuntar contexto del taller (plan, operario y modo de sincronización)'}
                </span>
              </label>

              <div className="pt-1 flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--brand)] text-[var(--on-brand)] text-[13px] font-semibold hover:bg-[var(--brand-hover)] transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Send question' : 'Enviar consulta'}</span>
                </button>
                <a
                  href={buildMailtoHref(subject, message, topic)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12.5px] font-semibold text-[var(--ink-secondary)] transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'Open in email' : 'Abrir en correo'}</span>
                </a>
              </div>
            </form>
          </section>

          {tickets.length > 0 && (
            <section className="tarjeta overflow-hidden">
              <div className="px-5 py-4 border-b border-[var(--line)] flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                  {lang === 'en' ? 'Your recent requests' : 'Tus consultas recientes'}
                </h2>
                <span className="font-data text-[12px] text-[var(--muted)] tabular">
                  {tickets.length}
                </span>
              </div>
              <div className="divide-y divide-[var(--line-soft)]">
                {tickets.map((tk) => (
                  <div key={tk.id} className="px-5 py-3.5 space-y-1.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
                          {tk.subject}
                        </div>
                        <div className="text-[12px] text-[var(--muted)] mt-0.5">
                          {getTopicLabel(tk.topic)} · {formatTicketTime(tk.createdAt)}
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)] text-[12px] font-medium whitespace-nowrap shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sig-ok)]" />
                        <span>{lang === 'en' ? 'Logged' : 'Recibida'}</span>
                      </span>
                    </div>
                    <p className="text-[12px] text-[var(--ink-secondary)] line-clamp-2">
                      {tk.message}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="tarjeta overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--line)]">
              <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                {lang === 'en' ? 'Direct channels' : 'Canales directos'}
              </h2>
            </div>

            <div className="divide-y divide-[var(--line-soft)] text-[13px]">
              <div className="px-5 py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Mail className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <div className="min-w-0">
                    <div className="font-medium text-[var(--ink)] truncate">
                      {SUPPORT_EMAIL}
                    </div>
                    <div className="text-[12px] text-[var(--muted)]">
                      {lang === 'en' ? 'Direct workshop support email' : 'Correo directo de soporte'}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyEmail()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--field-border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12px] font-semibold text-[var(--ink)] shrink-0 transition-colors"
                >
                  <Copy className="w-3 h-3" />
                  <span>{lang === 'en' ? 'Copy' : 'Copiar'}</span>
                </button>
              </div>

              <div className="px-5 py-3.5 flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[var(--muted)] shrink-0" />
                <div>
                  <div className="font-medium text-[var(--ink)]">
                    {lang === 'en'
                      ? 'Monday to Friday · 09:00 – 19:00 CET'
                      : 'Lunes a viernes · 09:00 – 19:00 CET'}
                  </div>
                  <div className="text-[12px] text-[var(--muted)]">
                    {plan === 'pro'
                      ? lang === 'en'
                        ? 'Priority response included with Workshop Pro'
                        : 'Respuesta prioritaria incluida en Taller Pro'
                      : lang === 'en'
                      ? 'Standard response within 24 business hours'
                      : 'Respuesta habitual en menos de 24 h laborables'}
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 flex items-center gap-2.5">
                <LifeBuoy className="w-4 h-4 text-[var(--muted)] shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium text-[var(--ink)] truncate">
                    {workshopName || 'Bielify'} · {getPlanLabel(plan, lang)}
                  </div>
                  <div className="text-[12px] text-[var(--muted)] truncate">
                    {operatorName || (lang === 'en' ? 'Local device' : 'Dispositivo local')} ·{' '}
                    {cloudSynced
                      ? signedInEmail || (lang === 'en' ? 'Cloud synced' : 'Sincronizado')
                      : lang === 'en'
                      ? 'Local demo'
                      : 'Modo local'}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="tarjeta overflow-hidden">
            <div className="px-5 py-4 border-b border-[var(--line)]">
              <h2 className="text-[15px] font-semibold text-[var(--ink)]">
                {lang === 'en' ? 'Legal information' : 'Información legal'}
              </h2>
            </div>

            <nav
              aria-label={lang === 'en' ? 'Legal pages' : 'Páginas legales'}
              className="divide-y divide-[var(--line-soft)] text-[13px]"
            >
              {LEGAL_SLUGS.map((slug) => {
                const item = LEGAL_PAGES[slug];
                return (
                  <a
                    key={slug}
                    href={getLegalHref(slug)}
                    onClick={(e) => {
                      if (
                        !onOpenLegal ||
                        e.metaKey ||
                        e.ctrlKey ||
                        e.shiftKey ||
                        e.altKey ||
                        e.button !== 0
                      ) {
                        return;
                      }
                      e.preventDefault();
                      onOpenLegal(slug);
                    }}
                    className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[var(--surface-hover)] transition-colors"
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-[var(--muted)] shrink-0" />
                      <span className="font-medium text-[var(--ink)] truncate">
                        {lang === 'en' ? item.titleEn : item.titleEs}
                      </span>
                    </span>
                    <span className="font-data text-[12px] text-[var(--muted)] shrink-0">
                      /{slug}
                    </span>
                  </a>
                );
              })}
            </nav>
          </section>
        </div>
      </div>
    </div>
  );
};
