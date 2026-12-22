import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  Package,
  Search,
  ShoppingCart,
  Wrench,
} from 'lucide-react';
import { netPrice } from '../data/seedData';
import { Lang } from '../types/bielify';
import {
  calculatePartComparisonSavings,
  formatCompactSavingsEur,
} from '../utils/savings';
import { Matricula } from './Matricula';

const PREVIEW_BUMPER_QUOTES = [
  { proveedor: 'Recambios Levante', precio: 345, descuento: 20 }, // 276,00 € sin IVA
  { proveedor: 'AutoParts Iberia', precio: 350, descuento: 14 }, // 301,00 € sin IVA
  { proveedor: 'Recambios Oficial VAG', precio: 350, descuento: 10 }, // 315,00 € sin IVA
];

const PREVIEW_BUMPER_SAVINGS_NET = calculatePartComparisonSavings(
  PREVIEW_BUMPER_QUOTES,
  netPrice(PREVIEW_BUMPER_QUOTES[0].precio, PREVIEW_BUMPER_QUOTES[0].descuento)
);

interface LiveAppPreviewFrameProps {
  lang: Lang;
  onEnterApp: () => void;
}

type DemoTab = 'inspecciones' | 'pedidos' | 'trabajos';

/**
 * Full interactive Bielify interface window (placed inside the full-car-cycle block).
 * Auto-cycles Inspections -> Parts Orders -> Work Area while staying fully clickable.
 */
export const LiveAppPreviewFrame: React.FC<LiveAppPreviewFrameProps> = ({
  lang,
  onEnterApp,
}) => {
  const [activeTab, setActiveTab] = useState<DemoTab>('inspecciones');
  const [phase, setPhase] = useState(0);
  const [userPaused, setUserPaused] = useState(false);

  useEffect(() => {
    if (userPaused) return;
    const mq =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    if (mq?.matches) return;

    const sequence: { tab: DemoTab; phase: number }[] = [
      { tab: 'inspecciones', phase: 0 },
      { tab: 'inspecciones', phase: 1 },
      { tab: 'inspecciones', phase: 2 },
      { tab: 'pedidos', phase: 0 },
      { tab: 'pedidos', phase: 1 },
      { tab: 'trabajos', phase: 0 },
      { tab: 'trabajos', phase: 1 },
    ];
    let idx = 0;

    const id = window.setInterval(() => {
      idx = (idx + 1) % sequence.length;
      setActiveTab(sequence[idx].tab);
      setPhase(sequence[idx].phase);
    }, 2400);

    return () => window.clearInterval(id);
  }, [userPaused]);

  const handleManualTab = (tab: DemoTab) => {
    setUserPaused(true);
    setActiveTab(tab);
    setPhase(0);
  };

  const tabLabel = (tab: DemoTab) => {
    if (tab === 'inspecciones') return lang === 'en' ? 'Inspections' : 'Inspecciones';
    if (tab === 'pedidos') return lang === 'en' ? 'Parts Orders' : 'Pedidos';
    return lang === 'en' ? 'Work area' : 'Área de trabajo';
  };

  return (
    <div className="rounded-[20px] p-3 sm:p-5 lg:p-6 bg-[var(--surface-subtle)] ring-1 ring-black/[0.06] overflow-hidden">
      <div className="relative z-10 rounded-[16px] bg-[var(--bg)] ring-1 ring-black/[0.08] shadow-[0_18px_48px_-16px_rgba(13,15,18,0.14)] overflow-hidden">
        {/* Window Chrome */}
        <div className="h-11 px-4 bg-[var(--surface)]/95 backdrop-blur-xs border-b border-[var(--line)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
          </div>

          <div className="flex items-center gap-2 h-7 px-3.5 rounded-full bg-[var(--surface-subtle)] text-[12px] font-data text-[var(--muted)] max-w-[270px] w-full justify-center truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-[#15803d] shrink-0" />
            <span className="truncate">
              bielify.app / {tabLabel(activeTab).toLowerCase()}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              className="hidden sm:inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[11px] font-medium text-[var(--ink-secondary)] transition-colors cursor-pointer"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  userPaused ? 'bg-[#98a0ab]' : 'bg-[#15803d] animate-pulse'
                }`}
              />
              <span>
                {userPaused
                  ? lang === 'en'
                    ? 'Resume'
                    : 'Reanudar'
                  : lang === 'en'
                  ? 'Live UI'
                  : 'En vivo'}
              </span>
            </button>
            <button
              type="button"
              onClick={onEnterApp}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--ink)] hover:text-[var(--st-act)] transition-colors cursor-pointer"
            >
              <span className="hidden sm:inline">
                {lang === 'en' ? 'Open demo' : 'Abrir demo'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* App Body: Sidebar + Main Panel */}
        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[430px] sm:min-h-[450px]">
          {/* Left Sidebar */}
          <aside className="hidden md:flex md:col-span-3 bg-[var(--surface)] border-r border-[var(--line)] p-3.5 flex-col justify-between">
            <div className="space-y-4">
              <div className="px-2 pt-1 flex items-center">
                <span className="font-logo text-[16px] tracking-[0.01em] text-[var(--ink)]">
                  BIELIFY
                </span>
              </div>

              <div className="space-y-1">
                <div className="px-2.5 pb-1 text-[11px] font-medium text-[var(--faint)]">
                  {lang === 'en' ? 'Operations' : 'Operaciones'}
                </div>

                {(
                  [
                    { id: 'inspecciones', icon: ClipboardCheck, count: 1 },
                    { id: 'pedidos', icon: Package, count: 1 },
                    { id: 'trabajos', icon: Wrench, count: 1 },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleManualTab(item.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-full text-[13px] transition-all cursor-pointer ${
                        active
                          ? 'bg-[#F2F2F2] text-[var(--ink)] font-semibold'
                          : 'text-[var(--ink-secondary)] hover:bg-[var(--bg)] font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{tabLabel(item.id)}</span>
                      </span>
                      <span className="font-data text-[12px] text-[var(--muted)] tabular">
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--line-soft)] px-2 text-[11.5px] text-[var(--muted)] leading-snug">
              {lang === 'en'
                ? 'Click any tab or button — this is the real Bielify interface.'
                : 'Pulsa cualquier pestaña o botón — es el interfaz real de Bielify.'}
            </div>
          </aside>

          {/* Right Main View */}
          <div className="md:col-span-9 flex flex-col bg-[var(--bg)]">
            {/* App Topbar */}
            <div className="h-12 px-4 sm:px-5 bg-[var(--surface)] border-b border-[var(--line)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[12.5px] min-w-0">
                <span className="font-logo text-[12.5px] text-[var(--muted)]">BIELIFY</span>
                <span className="text-[#D4D4D4]">/</span>
                <span className="font-semibold text-[var(--ink)] truncate">
                  {tabLabel(activeTab)}
                </span>
              </div>

              {/* Mobile Tab Switcher */}
              <div className="flex md:hidden items-center gap-1 p-0.5 rounded-full bg-[var(--surface-subtle)]">
                {(['inspecciones', 'pedidos', 'trabajos'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => handleManualTab(tab)}
                    className={`px-2.5 py-1 rounded-full text-[11px] transition-colors cursor-pointer ${
                      activeTab === tab
                        ? 'bg-[var(--surface)] text-[var(--ink)] font-semibold shadow-2xs'
                        : 'text-[var(--muted)]'
                    }`}
                  >
                    {tabLabel(tab)}
                  </button>
                ))}
              </div>

              {/* Desktop Search Pill */}
              <div className="hidden md:flex items-center gap-2 h-8 px-3 rounded-full bg-[var(--surface-subtle)] text-[12px] text-[var(--faint)] w-56">
                <Search className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {lang === 'en' ? 'Search plate, model, part…' : 'Buscar matrícula, pieza…'}
                </span>
              </div>
            </div>

            {/* Active Screen Content */}
            <div className="flex-1 p-4 sm:p-5 text-left">
              {activeTab === 'inspecciones' && (
                <div className="space-y-3.5 animate-fade-in">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[17px] font-bold tracking-[-0.02em] text-[var(--ink)]">
                        {lang === 'en' ? 'Inspections' : 'Inspecciones'}
                      </div>
                      <div className="text-[12px] text-[var(--muted)]">
                        {lang === 'en'
                          ? 'Compare supplier quotes with VAT and order in 1 click.'
                          : 'Compara precios de proveedor con IVA y pásalos a Pedidos en un clic.'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onEnterApp}
                      className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full btn-brand text-[12px] font-semibold cursor-pointer"
                    >
                      <span>{lang === 'en' ? '+ New inspection' : '+ Nueva inspección'}</span>
                    </button>
                  </div>

                  {/* Real Vehicle Card */}
                  <div className="rounded-[16px] bg-[var(--surface)] shadow-[0_2px_12px_rgba(13,15,18,0.05)] overflow-hidden">
                    <div className="px-4 py-3 border-b border-[var(--line-soft)] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <Matricula valor="6612 HVB" tamano="sm" />
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[var(--ink)] truncate">
                            Cupra Formentor VZ{' '}
                            <span className="font-normal text-[var(--muted)]">
                              · Mutua Madrileña · A. Ruiz
                            </span>
                          </div>
                          <div className="text-[11.5px] text-[var(--muted)] flex items-center gap-2 mt-0.5">
                            <span>
                              {lang === 'en' ? 'Today · 3 supplier quotes' : 'Hoy · 3 presupuestos'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[var(--surface-subtle)] text-[11.5px] font-semibold text-[var(--ink-secondary)]">
                        {lang === 'en' ? 'Dossier' : 'Ficha'}
                      </span>
                    </div>

                    {/* Part Row with 3 Supplier Price Cards (matching Hero Proof Card!) */}
                    <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="min-w-0 lg:w-[210px] shrink-0">
                        <div className="text-[13.5px] font-semibold text-[var(--ink)]">
                          {lang === 'en' ? 'Front bumper' : 'Paragolpes delantero'}
                        </div>
                        <div className="text-[11.5px] font-data text-[var(--muted)] mt-0.5">
                          Ref. 5FF807217GRU · {lang === 'en' ? 'Ref.' : 'Perito'}: 365,00 €
                        </div>
                      </div>

                      <div className="flex-1 space-y-1.5">
                        {/* Quote 1 — Best price */}
                        <div
                          onClick={() => {
                            setUserPaused(true);
                            setPhase(1);
                          }}
                          className={`px-3 py-2 rounded-[8px] flex items-center justify-between gap-2 transition-all duration-300 cursor-pointer ${
                            phase >= 1
                              ? 'bg-[var(--surface-subtle)] ring-1 ring-[var(--accent)] shadow-[var(--sombra-tarjeta)]'
                              : 'bg-[var(--surface)] ring-1 ring-[var(--line)]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 transition-all ${
                                phase >= 1
                                  ? 'border-[#111111] bg-[#111111] shadow-[inset_0_0_0_2px_white]'
                                  : 'border-[var(--field-border)]'
                              }`}
                            />
                            <div className="min-w-0">
                              <div className="text-[12.5px] font-semibold text-[var(--ink)] truncate">
                                Recambios Levante
                              </div>
                              <div className="text-[10.5px] font-data text-[var(--muted)]">-20% dto.</div>
                            </div>
                          </div>
                          <div className="flex items-center justify-end gap-2 shrink-0">
                            <span className="inline-flex items-center gap-1 text-[var(--ink)] text-[11px] font-semibold whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--sig-ok)] shrink-0" />
                              {lang === 'en' ? 'Best price' : 'Mejor precio'}
                            </span>
                            <div className="text-right font-data tabular shrink-0 min-w-[78px]">
                              <div className="text-[13px] font-semibold text-[var(--ink)]">333,96 €</div>
                              <div className="text-[10.5px] text-[var(--muted)]">
                                276,00 € {lang === 'en' ? 'net' : 'sin IVA'}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Quote 2 */}
                        <div className="px-3 py-1.5 rounded-[8px] bg-[var(--surface)] ring-1 ring-[var(--line-soft)] flex items-center justify-between gap-2 opacity-85">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-3.5 h-3.5 rounded-full border-2 border-[var(--field-border)] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[12px] font-medium text-[var(--ink-secondary)] truncate">
                                AutoParts Iberia
                              </div>
                              <div className="text-[10.5px] font-data text-[var(--faint)]">-14% dto.</div>
                            </div>
                          </div>
                          <div className="flex items-center justify-end gap-2 shrink-0">
                            <span className="font-data text-[10.5px] text-[var(--muted)] whitespace-nowrap">
                              +30,25 €
                            </span>
                            <div className="text-right font-data tabular shrink-0 min-w-[78px]">
                              <div className="text-[12px] font-medium text-[var(--ink-secondary)]">364,21 €</div>
                              <div className="text-[10.5px] text-[var(--faint)]">
                                301,00 € {lang === 'en' ? 'net' : 'sin IVA'}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Quote 3 */}
                        <div className="px-3 py-1.5 rounded-[8px] bg-[var(--surface)] ring-1 ring-[var(--line-soft)] flex items-center justify-between gap-2 opacity-75">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-3.5 h-3.5 rounded-full border-2 border-[var(--field-border)] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[12px] font-medium text-[var(--ink-secondary)] truncate">
                                Recambios Oficial VAG
                              </div>
                              <div className="text-[10.5px] font-data text-[var(--faint)]">-10% dto.</div>
                            </div>
                          </div>
                          <div className="flex items-center justify-end gap-2 shrink-0">
                            <span className="font-data text-[10.5px] text-[var(--muted)] whitespace-nowrap">
                              +47,19 €
                            </span>
                            <div className="text-right font-data tabular shrink-0 min-w-[78px]">
                              <div className="text-[12px] font-medium text-[var(--ink-secondary)]">381,15 €</div>
                              <div className="text-[10.5px] text-[var(--faint)]">
                                315,00 € {lang === 'en' ? 'net' : 'sin IVA'}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex lg:flex-col items-center lg:items-end justify-between gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setUserPaused(true);
                            setPhase(2);
                          }}
                          className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-[12px] font-semibold transition-all duration-300 cursor-pointer ${
                            phase === 2
                              ? 'border border-[var(--line)] bg-[var(--surface)] text-[var(--st-ok)]'
                              : phase === 1
                              ? 'btn-brand ring-4 ring-black/10'
                              : 'btn-brand'
                          }`}
                        >
                          {phase === 2 ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[var(--sig-ok)]" />
                              <span>{lang === 'en' ? 'Ordered' : 'Pedido'}</span>
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="w-3.5 h-3.5" />
                              <span>{lang === 'en' ? 'Order' : 'Pedir'}</span>
                            </>
                          )}
                        </button>
                        <div className="text-right space-y-0.5">
                          <div className="text-[11px] font-data text-[var(--muted)] tabular">
                            333,96 €
                          </div>
                          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink)]">
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--sig-ok)] shrink-0" aria-hidden="true" />
                            <span>
                              {lang === 'en'
                                ? `Save ${formatCompactSavingsEur(PREVIEW_BUMPER_SAVINGS_NET, 'en')} excl. VAT`
                                : `Ahorras ${formatCompactSavingsEur(PREVIEW_BUMPER_SAVINGS_NET, 'es')} sin IVA`}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'pedidos' && (
                <div className="space-y-3.5 animate-fade-in">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[17px] font-bold tracking-[-0.02em] text-[var(--ink)]">
                        {lang === 'en' ? 'Parts Orders' : 'Pedidos'}
                      </div>
                      <div className="text-[12px] text-[var(--muted)]">
                        {lang === 'en'
                          ? 'Grouped by vehicle with delivery status and 1-click reception.'
                          : 'Agrupados por vehículo con plazo de entrega y recepción en un clic.'}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[var(--surface-subtle)] text-[12px] font-data font-semibold text-[var(--ink)] tabular">
                      {lang === 'en' ? '2 parts · 609.60 €' : '2 piezas · 609,60 €'}
                    </span>
                  </div>

                  <div className="rounded-[16px] bg-[var(--surface)] shadow-[0_2px_12px_rgba(13,15,18,0.05)] overflow-hidden divide-y divide-[var(--line-soft)]">
                    <div className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Matricula valor="6612 HVB" tamano="sm" />
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[var(--ink)] truncate">
                            Cupra Formentor VZ
                          </div>
                          <div className="text-[11.5px] text-[var(--muted)]">
                            {lang === 'en' ? 'Ordered today · 2 suppliers' : 'Pedido hoy · 2 recambistas'}
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--ink)] transition-colors">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            phase >= 1 ? 'bg-[var(--sig-ok)]' : 'bg-[var(--sig-act)]'
                          }`}
                        />
                        {phase >= 1
                          ? lang === 'en'
                            ? 'All received'
                            : 'Todo recibido'
                          : lang === 'en'
                          ? '1 in transit'
                          : '1 en camino'}
                      </span>
                    </div>

                    <div className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
                          {lang === 'en' ? 'Front left fender' : 'Aleta delantera izquierda'}
                        </div>
                        <div className="text-[11.5px] text-[var(--muted)] font-data">
                          Recambios Oficial VAG · -15% · Ref. 5FF821105
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-data text-[13px] font-semibold text-[var(--ink)] tabular">
                          275,64 €
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--ink)]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sig-ok)]" />
                          {lang === 'en' ? 'Received' : 'Recibido'}
                        </span>
                      </div>
                    </div>

                    <div className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
                          {lang === 'en' ? 'Front bumper' : 'Paragolpes delantero'}
                        </div>
                        <div className="text-[11.5px] text-[var(--muted)] font-data">
                          Recambios Levante · -20% · Ref. 5FF807217GRU
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-data text-[13px] font-semibold text-[var(--ink)] tabular">
                          333,96 €
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setUserPaused(true);
                            setPhase(1);
                          }}
                          className={`inline-flex items-center gap-1 h-7 px-3 rounded-full text-[11.5px] font-semibold transition-all duration-300 cursor-pointer ${
                            phase >= 1
                              ? 'border border-[var(--line)] bg-[var(--surface)] text-[var(--st-ok)]'
                              : 'btn-brand ring-4 ring-black/10'
                          }`}
                        >
                          <Check className={`w-3 h-3 ${phase >= 1 ? 'text-[var(--sig-ok)]' : ''}`} />
                          <span>
                            {phase >= 1
                              ? lang === 'en'
                                ? 'Received'
                                : 'Recibido'
                              : lang === 'en'
                              ? 'Mark received'
                              : 'Recibir'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'trabajos' && (
                <div className="space-y-3.5 animate-fade-in">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[17px] font-bold tracking-[-0.02em] text-[var(--ink)]">
                        {lang === 'en' ? 'Work area' : 'Área de trabajo'}
                      </div>
                      <div className="text-[12px] text-[var(--muted)]">
                        {lang === 'en'
                          ? 'Bodywork sheets with 18-zone diagram, blend (0.5), and A4 print.'
                          : 'Hojas de carrocería con esquema de 18 zonas, difuminado (0,5) e impresión A4.'}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[16px] bg-[var(--surface)] shadow-[0_2px_12px_rgba(13,15,18,0.05)] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--line-soft)]">
                      <div className="flex items-center gap-3">
                        <Matricula valor="6612 HVB" tamano="sm" />
                        <div>
                          <div className="text-[13.5px] font-semibold text-[var(--ink)]">
                            Cupra Formentor VZ
                          </div>
                          <div className="text-[11.5px] text-[var(--muted)]">
                            {lang === 'en'
                              ? 'Tech: Miguel Ángel · 2.5 panels'
                              : 'Técnico: Miguel Ángel · 2,5 piezas'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 h-7 px-3 rounded-full border border-[var(--field-border)] bg-[var(--surface)] text-[11.5px] font-semibold text-[var(--ink)]">
                          <FileText className="w-3 h-3" />
                          <span>{lang === 'en' ? 'View A4' : 'Ver A4'}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setUserPaused(true);
                            setPhase(1);
                          }}
                          className={`inline-flex items-center gap-1 h-7 px-3 rounded-full text-[11.5px] font-semibold transition-all duration-300 cursor-pointer ${
                            phase >= 1
                              ? 'border border-[var(--line)] bg-[var(--surface)] text-[var(--st-ok)]'
                              : 'btn-brand'
                          }`}
                        >
                          <Check className={`w-3 h-3 ${phase >= 1 ? 'text-[var(--sig-ok)]' : ''}`} />
                          <span>
                            {phase >= 1
                              ? lang === 'en'
                                ? 'Finished'
                                : 'Terminada'
                              : lang === 'en'
                              ? 'Finish'
                              : 'Terminar'}
                          </span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {[
                        {
                          part: lang === 'en' ? 'Front left fender' : 'Aleta del. izquierda',
                          ops: lang === 'en' ? 'Replace · Paint' : 'Sustituir · Pintar',
                          weight: '1',
                        },
                        {
                          part: lang === 'en' ? 'Front bumper' : 'Paragolpes delantero',
                          ops: lang === 'en' ? 'Repair · Paint' : 'Reparar · Pintar',
                          weight: '1',
                        },
                        {
                          part: lang === 'en' ? 'Front left door' : 'Puerta del. izquierda',
                          ops: lang === 'en' ? 'Blend' : 'Difuminar',
                          weight: '0,5',
                        },
                      ].map((row) => (
                        <div
                          key={row.part}
                          className="p-2.5 rounded-[8px] bg-[var(--surface-subtle)] ring-1 ring-black/[0.04] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-semibold text-[var(--ink)] truncate">
                              {row.part}
                            </span>
                            <span className="font-data text-[11px] font-semibold text-[var(--st-act)] tabular">
                              {row.weight}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--muted)]">{row.ops}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
