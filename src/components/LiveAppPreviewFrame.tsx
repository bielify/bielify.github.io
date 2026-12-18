import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  KeyRound,
  MapPin,
  Package,
  Search,
  ShoppingCart,
  Wrench,
} from 'lucide-react';
import { Lang } from '../types/bielify';
import { Matricula } from './Matricula';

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
    <div className="rounded-[20px] p-3 sm:p-5 lg:p-6 bg-[#f3f4f6] ring-1 ring-black/[0.06] overflow-hidden">
      <div className="relative z-10 rounded-[16px] bg-[#fafafa] ring-1 ring-black/[0.08] shadow-[0_18px_48px_-16px_rgba(13,15,18,0.14)] overflow-hidden">
        {/* Window Chrome */}
        <div className="h-11 px-4 bg-white/95 backdrop-blur-xs border-b border-[#e4e6ea] flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
            <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
          </div>

          <div className="flex items-center gap-2 h-7 px-3.5 rounded-full bg-[#f3f4f6] text-[12px] font-data text-[#69707b] max-w-[270px] w-full justify-center truncate">
            <span className="w-1.5 h-1.5 rounded-full bg-[#15803d] shrink-0" />
            <span className="truncate">
              bielify.app / {tabLabel(activeTab).toLowerCase()}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setUserPaused((p) => !p)}
              className="hidden sm:inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full bg-[#f3f4f6] hover:bg-[#e5e7eb] text-[11px] font-medium text-[#3e434b] transition-colors cursor-pointer"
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
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#111315] hover:text-[#1d4ed8] transition-colors cursor-pointer"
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
          <aside className="hidden md:flex md:col-span-3 bg-white border-r border-[#e4e6ea] p-3.5 flex-col justify-between">
            <div className="space-y-4">
              <div className="px-2 pt-1 flex items-center">
                <span className="font-logo text-[16px] tracking-[0.01em] text-[#111315]">
                  BIELIFY
                </span>
              </div>

              <div className="space-y-1">
                <div className="px-2.5 pb-1 text-[11px] font-medium text-[#98a0ab]">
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
                          ? 'bg-[#eff1f4] text-[#0d0f12] font-semibold'
                          : 'text-[#3e434b] hover:bg-[#f4f5f7] font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{tabLabel(item.id)}</span>
                      </span>
                      <span className="font-data text-[12px] text-[#69707b] tabular">
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-[#eff1f4] px-2 text-[11.5px] text-[#69707b] leading-snug">
              {lang === 'en'
                ? 'Click any tab or button — this is the real Bielify interface.'
                : 'Pulsa cualquier pestaña o botón — es el interfaz real de Bielify.'}
            </div>
          </aside>

          {/* Right Main View */}
          <div className="md:col-span-9 flex flex-col bg-[#fafafa]">
            {/* App Topbar */}
            <div className="h-12 px-4 sm:px-5 bg-white border-b border-[#e4e6ea] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[12.5px] min-w-0">
                <span className="font-logo text-[12.5px] text-[#69707b]">BIELIFY</span>
                <span className="text-[#d0d5dd]">/</span>
                <span className="font-semibold text-[#0d0f12] truncate">
                  {tabLabel(activeTab)}
                </span>
              </div>

              {/* Mobile Tab Switcher */}
              <div className="flex md:hidden items-center gap-1 p-0.5 rounded-full bg-[#f3f4f6]">
                {(['inspecciones', 'pedidos', 'trabajos'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => handleManualTab(tab)}
                    className={`px-2.5 py-1 rounded-full text-[11px] transition-colors cursor-pointer ${
                      activeTab === tab
                        ? 'bg-white text-[#0d0f12] font-semibold shadow-2xs'
                        : 'text-[#69707b]'
                    }`}
                  >
                    {tabLabel(tab)}
                  </button>
                ))}
              </div>

              {/* Desktop Search Pill */}
              <div className="hidden md:flex items-center gap-2 h-8 px-3 rounded-full bg-[#f3f4f6] text-[12px] text-[#8a919c] w-56">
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
                      <div className="text-[17px] font-bold tracking-[-0.02em] text-[#0d0f12]">
                        {lang === 'en' ? 'Inspections' : 'Inspecciones'}
                      </div>
                      <div className="text-[12px] text-[#69707b]">
                        {lang === 'en'
                          ? 'Compare supplier quotes with VAT and order in 1 click.'
                          : 'Compara precios de proveedor con IVA y pásalos a Pedidos en un clic.'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onEnterApp}
                      className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[#0d0f12] text-white text-[12px] font-semibold cursor-pointer"
                    >
                      <span>{lang === 'en' ? '+ New inspection' : '+ Nueva inspección'}</span>
                    </button>
                  </div>

                  {/* Real Vehicle Card */}
                  <div className="rounded-[16px] bg-white shadow-[0_2px_12px_rgba(13,15,18,0.05)] overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#eff1f4] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <Matricula valor="6612 HVB" tamano="sm" />
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[#0d0f12] truncate">
                            Cupra Formentor VZ{' '}
                            <span className="font-normal text-[#69707b]">
                              · Mutua Madrileña · A. Ruiz
                            </span>
                          </div>
                          <div className="text-[11.5px] text-[#69707b] flex items-center gap-2 mt-0.5">
                            <span className="inline-flex items-center gap-1 text-[#1d4ed8] font-medium">
                              <MapPin className="w-3 h-3" />
                              {lang === 'en' ? 'Prep bay' : 'Preparación'}
                            </span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 font-data">
                              <KeyRound className="w-3 h-3" />
                              #04
                            </span>
                          </div>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full border border-[#e4e6ea] text-[11.5px] font-semibold text-[#3e434b]">
                        {lang === 'en' ? 'Dossier' : 'Ficha'}
                      </span>
                    </div>

                    {/* Part Row with 3 Supplier Price Cards (matching Hero Proof Card!) */}
                    <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="min-w-0 lg:w-[210px] shrink-0">
                        <div className="text-[13.5px] font-semibold text-[#0d0f12]">
                          {lang === 'en' ? 'Front bumper' : 'Paragolpes delantero'}
                        </div>
                        <div className="text-[11.5px] font-data text-[#69707b] mt-0.5">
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
                              ? 'bg-white ring-1 ring-[#1d4ed8] shadow-[0_2px_10px_rgba(29,78,216,0.12)]'
                              : 'bg-white ring-1 ring-[#e4e6ea]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-3.5 h-3.5 rounded-full border-2 shrink-0 transition-all ${
                                phase >= 1
                                  ? 'border-[#1d4ed8] bg-[#1d4ed8] shadow-[inset_0_0_0_2px_white]'
                                  : 'border-[#d0d5dd]'
                              }`}
                            />
                            <div className="min-w-0">
                              <div className="text-[12.5px] font-semibold text-[#0d0f12] truncate">
                                Recambios Levante
                              </div>
                              <div className="text-[10.5px] font-data text-[#69707b]">-20% dto.</div>
                            </div>
                          </div>
                          <div className="flex items-center justify-end gap-2 shrink-0">
                            <span className="inline-flex items-center gap-1 text-[#15803d] text-[11px] font-semibold whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e] shrink-0" />
                              {lang === 'en' ? 'Best price' : 'Mejor precio'}
                            </span>
                            <div className="text-right font-data tabular shrink-0 min-w-[78px]">
                              <div className="text-[13px] font-semibold text-[#0d0f12]">333,96 €</div>
                              <div className="text-[10.5px] text-[#69707b]">
                                276,00 € {lang === 'en' ? 'net' : 'sin IVA'}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Quote 2 */}
                        <div className="px-3 py-1.5 rounded-[8px] bg-white ring-1 ring-[#eff1f4] flex items-center justify-between gap-2 opacity-85">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-3.5 h-3.5 rounded-full border-2 border-[#d0d5dd] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[12px] font-medium text-[#3e434b] truncate">
                                AutoParts Iberia
                              </div>
                              <div className="text-[10.5px] font-data text-[#98a0ab]">-14% dto.</div>
                            </div>
                          </div>
                          <div className="flex items-center justify-end gap-2 shrink-0">
                            <span className="font-data text-[10.5px] text-[#69707b] whitespace-nowrap">
                              +30,25 €
                            </span>
                            <div className="text-right font-data tabular shrink-0 min-w-[78px]">
                              <div className="text-[12px] font-medium text-[#3e434b]">364,21 €</div>
                              <div className="text-[10.5px] text-[#98a0ab]">
                                301,00 € {lang === 'en' ? 'net' : 'sin IVA'}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Quote 3 */}
                        <div className="px-3 py-1.5 rounded-[8px] bg-white ring-1 ring-[#eff1f4] flex items-center justify-between gap-2 opacity-75">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-3.5 h-3.5 rounded-full border-2 border-[#d0d5dd] shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[12px] font-medium text-[#3e434b] truncate">
                                Recambios Oficial VAG
                              </div>
                              <div className="text-[10.5px] font-data text-[#98a0ab]">-10% dto.</div>
                            </div>
                          </div>
                          <div className="flex items-center justify-end gap-2 shrink-0">
                            <span className="font-data text-[10.5px] text-[#69707b] whitespace-nowrap">
                              +47,19 €
                            </span>
                            <div className="text-right font-data tabular shrink-0 min-w-[78px]">
                              <div className="text-[12px] font-medium text-[#3e434b]">381,15 €</div>
                              <div className="text-[10.5px] text-[#98a0ab]">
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
                              ? 'border border-[#e4e6ea] bg-white text-[#15803d]'
                              : phase === 1
                              ? 'bg-[#16181d] text-white ring-4 ring-black/10'
                              : 'bg-[#16181d] text-white'
                          }`}
                        >
                          {phase === 2 ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#22c55e]" />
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
                          <div className="text-[11px] font-data text-[#69707b] tabular">
                            333,96 €
                          </div>
                          <div className="text-[11px] font-semibold text-[#15803d]">
                            {lang === 'en' ? 'Save €47' : 'Ahorras 47 €'}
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
                      <div className="text-[17px] font-bold tracking-[-0.02em] text-[#0d0f12]">
                        {lang === 'en' ? 'Parts Orders' : 'Pedidos'}
                      </div>
                      <div className="text-[12px] text-[#69707b]">
                        {lang === 'en'
                          ? 'Grouped by vehicle with delivery status and 1-click reception.'
                          : 'Agrupados por vehículo con plazo de entrega y recepción en un clic.'}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-white ring-1 ring-[#e4e6ea] text-[12px] font-data font-semibold text-[#0d0f12] tabular">
                      {lang === 'en' ? '2 parts · 609.60 €' : '2 piezas · 609,60 €'}
                    </span>
                  </div>

                  <div className="rounded-[16px] bg-white shadow-[0_2px_12px_rgba(13,15,18,0.05)] overflow-hidden divide-y divide-[#eff1f4]">
                    <div className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Matricula valor="6612 HVB" tamano="sm" />
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-semibold text-[#0d0f12] truncate">
                            Cupra Formentor VZ
                          </div>
                          <div className="text-[11.5px] text-[#69707b]">
                            {lang === 'en' ? 'Ordered today · 2 suppliers' : 'Pedido hoy · 2 recambistas'}
                          </div>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#111315] transition-colors">
                        <span
                          className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                            phase >= 1 ? 'bg-[#22c55e]' : 'bg-[#3b82f6]'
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
                        <div className="text-[13px] font-semibold text-[#0d0f12] truncate">
                          {lang === 'en' ? 'Front left fender' : 'Aleta delantera izquierda'}
                        </div>
                        <div className="text-[11.5px] text-[#69707b] font-data">
                          Recambios Oficial VAG · -15% · Ref. 5FF821105
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-data text-[13px] font-semibold text-[#0d0f12] tabular">
                          275,64 €
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#111315]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#22c55e]" />
                          {lang === 'en' ? 'Received' : 'Recibido'}
                        </span>
                      </div>
                    </div>

                    <div className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-[#0d0f12] truncate">
                          {lang === 'en' ? 'Front bumper' : 'Paragolpes delantero'}
                        </div>
                        <div className="text-[11.5px] text-[#69707b] font-data">
                          Recambios Levante · -20% · Ref. 5FF807217GRU
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-data text-[13px] font-semibold text-[#0d0f12] tabular">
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
                              ? 'border border-[#e4e6ea] bg-white text-[#15803d]'
                              : 'bg-[#16181d] text-white ring-4 ring-black/10'
                          }`}
                        >
                          <Check className={`w-3 h-3 ${phase >= 1 ? 'text-[#22c55e]' : ''}`} />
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
                      <div className="text-[17px] font-bold tracking-[-0.02em] text-[#0d0f12]">
                        {lang === 'en' ? 'Work area' : 'Área de trabajo'}
                      </div>
                      <div className="text-[12px] text-[#69707b]">
                        {lang === 'en'
                          ? 'Bodywork sheets with 18-zone diagram, blend (0.5), and A4 print.'
                          : 'Hojas de carrocería con esquema de 18 zonas, difuminado (0,5) e impresión A4.'}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[16px] bg-white shadow-[0_2px_12px_rgba(13,15,18,0.05)] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#eff1f4]">
                      <div className="flex items-center gap-3">
                        <Matricula valor="6612 HVB" tamano="sm" />
                        <div>
                          <div className="text-[13.5px] font-semibold text-[#0d0f12]">
                            Cupra Formentor VZ
                          </div>
                          <div className="text-[11.5px] text-[#69707b]">
                            {lang === 'en'
                              ? 'Tech: Miguel Ángel · 2.5 panels'
                              : 'Técnico: Miguel Ángel · 2,5 piezas'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 h-7 px-3 rounded-full border border-[#d9dce1] bg-white text-[11.5px] font-semibold text-[#0d0f12]">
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
                              ? 'border border-[#e4e6ea] bg-white text-[#15803d]'
                              : 'bg-[#16181d] text-white'
                          }`}
                        >
                          <Check className={`w-3 h-3 ${phase >= 1 ? 'text-[#22c55e]' : ''}`} />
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
                          className="p-2.5 rounded-[8px] bg-[#f8f9fb] ring-1 ring-black/[0.04] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-semibold text-[#0d0f12] truncate">
                              {row.part}
                            </span>
                            <span className="font-data text-[11px] font-semibold text-[#1d4ed8] tabular">
                              {row.weight}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#69707b]">{row.ops}</div>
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
