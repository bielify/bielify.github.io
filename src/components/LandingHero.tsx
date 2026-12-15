import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { Lang } from '../types/bielify';
import { Matricula } from './Matricula';

interface LandingHeroProps {
  lang: Lang;
  onEnterApp: () => void;
  onOpenSignUp: () => void;
  onScrollToProducts?: () => void;
}

const PROOF_QUOTES = [
  {
    supplier: 'Recambios Levante',
    disc: '-20%',
    lead: '24 h',
    net: '276,00 €',
    total: '333,96 €',
    diff: '',
    best: true,
  },
  {
    supplier: 'AutoParts Iberia',
    disc: '-14%',
    lead: '24 h',
    net: '301,00 €',
    total: '364,21 €',
    diff: '+30,25 €',
    best: false,
  },
  {
    supplier: 'Recambios Oficial VAG',
    disc: '-10%',
    lead: '48 h',
    net: '315,00 €',
    total: '381,15 €',
    diff: '+47,19 €',
    best: false,
  },
];

export const LandingHero: React.FC<LandingHeroProps> = ({
  lang,
  onEnterApp,
  onOpenSignUp,
}) => {
  const proofMetrics = [
    {
      value: '100 +',
      title: lang === 'en' ? 'Client inspections' : 'Inspecciones reales',
      detail:
        lang === 'en'
          ? 'Real client cars logged & tracked'
          : 'Coches reales de clientes gestionados',
    },
    {
      value: '240 +',
      title: lang === 'en' ? 'Parts ordered' : 'Piezas pedidas',
      detail:
        lang === 'en'
          ? 'Quoted, ordered & tracked by plate'
          : 'Presupuestadas y controladas por matrícula',
    },
    {
      value: '50 000 + €',
      title: lang === 'en' ? 'Net parts volume' : 'Volumen neto gestionado',
      detail:
        lang === 'en'
          ? 'Tracked across workshop suppliers'
          : 'Compras netas de recambio sin IVA',
    },
    {
      value: '20 %',
      title: lang === 'en' ? 'Supplier discounts' : 'Descuento medio',
      detail:
        lang === 'en'
          ? 'Captured comparing live quotes'
          : 'Conseguido comparando recambistas',
    },
  ];

  return (
    <section className="bg-white pt-12 sm:pt-16 lg:pt-20 pb-16 sm:pb-24">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* ============================================================
            FIRST SCREEN: 2-COLUMN HERO (HEADLINE + CTAs LEFT | PROOF CARD RIGHT)
           ============================================================ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Left Column: Headline, Supporting Sentence, Primary CTA + Subtle Demo Link */}
          <div className="lg:col-span-6 space-y-6">
            <h1 className="font-heading text-[38px] sm:text-[50px] lg:text-[56px] font-bold tracking-[-0.03em] leading-[1.06] text-[#111315] balance">
              {lang === 'en'
                ? 'The best price on every part, in seconds.'
                : 'El mejor precio de cada pieza, en segundos.'}
            </h1>

            <p className="max-w-[520px] text-[16.5px] sm:text-[18px] text-[#525866] leading-[1.55] font-normal">
              {lang === 'en'
                ? 'Compare suppliers on every car. Save on one part and the month is already paid for.'
                : 'Compara proveedores en cada coche. Con ahorrar en una pieza, el mes ya está pagado.'}
            </p>

            {/* Primary CTA (with small helper underneath) + Lighter Secondary Text Link */}
            <div className="pt-1 flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6">
              <div className="flex flex-col items-stretch sm:items-start gap-2">
                <button
                  type="button"
                  onClick={onOpenSignUp}
                  className="inline-flex items-center justify-center gap-2.5 h-13 px-7 rounded-full bg-[#111315] hover:bg-[#23272e] text-white text-[15px] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_2px_8px_rgba(13,15,18,0.12)] transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>
                    {lang === 'en' ? 'Start 30 days free' : 'Empieza gratis 30 días'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <span className="text-[12.5px] text-[#69707b] text-center sm:text-left sm:pl-3">
                  {lang === 'en'
                    ? 'We’ll help you set it up'
                    : 'Te ayudamos a configurarlo'}
                </span>
              </div>

              <button
                type="button"
                onClick={onEnterApp}
                className="inline-flex items-center justify-center sm:justify-start gap-1.5 sm:h-13 py-1 text-[14.5px] font-semibold text-[#3e434b] hover:text-[#111315] transition-colors cursor-pointer whitespace-nowrap group"
              >
                <span className="underline underline-offset-4 decoration-[#d0d5dd] group-hover:decoration-[#111315] transition-colors">
                  {lang === 'en' ? 'View live demo' : 'Ver demo sin registro'}
                </span>
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </button>
            </div>

            {/* Quiet Line Under Buttons (no prices here) */}
            <p className="pt-1 text-[13px] text-[#69707b]">
              {lang === 'en'
                ? 'Works alongside your invoicing · No lock-in'
                : 'Funciona junto a tu facturación · Sin permanencia'}
            </p>
          </div>

          {/* Right Column: Live 3-Supplier Proof Card (Real Demo Figures — Paragolpes delantero) */}
          <div className="lg:col-span-6">
            <div className="rounded-[20px] bg-[#f3f4f6] ring-1 ring-black/[0.06] p-3.5 sm:p-5">
              <div className="rounded-[16px] bg-white ring-1 ring-black/[0.08] shadow-[0_16px_40px_-14px_rgba(13,15,18,0.14)] p-4 sm:p-5 space-y-3.5">
                {/* Part Header + Real Savings Badge */}
                <div className="pb-3 border-b border-[#eff1f4] flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <Matricula valor="6612 HVB" tamano="sm" />
                      <span className="text-[12.5px] font-medium text-[#69707b]">
                        Cupra Formentor VZ
                      </span>
                    </div>
                    <div>
                      <div className="text-[16px] font-bold tracking-[-0.015em] text-[#111315]">
                        {lang === 'en' ? 'Front bumper' : 'Paragolpes delantero'}
                      </div>
                      <div className="text-[11.5px] font-data text-[#69707b] mt-0.5">
                        Ref. 5FF807217GRU ·{' '}
                        {lang === 'en' ? '3 supplier quotes' : '3 proveedores comparados'}
                      </div>
                    </div>
                  </div>

                  {/* Prominent Savings Badge */}
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#eefbf3] text-[#15803d] ring-1 ring-[#15803d]/20 text-[13px] font-bold whitespace-nowrap shrink-0">
                    <Check className="w-3.5 h-3.5" strokeWidth={2.75} />
                    <span>{lang === 'en' ? 'Save €47' : 'Ahorras 47 €'}</span>
                  </span>
                </div>

                {/* 3 Suppliers List */}
                <div className="space-y-2">
                  {PROOF_QUOTES.map((q) => (
                    <div
                      key={q.supplier}
                      className={`px-3.5 py-3 rounded-[12px] flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 transition-all ${
                        q.best
                          ? 'bg-white ring-2 ring-[#1d4ed8] shadow-[0_6px_18px_-8px_rgba(29,78,216,0.28)]'
                          : 'bg-[#f8f9fb] ring-1 ring-black/[0.05]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-4 h-4 rounded-full border-2 shrink-0 ${
                            q.best
                              ? 'border-[#1d4ed8] bg-[#1d4ed8] shadow-[inset_0_0_0_2.5px_white]'
                              : 'border-[#d0d5dd] bg-white'
                          }`}
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-[13.5px] leading-snug ${
                              q.best
                                ? 'font-semibold text-[#111315]'
                                : 'font-medium text-[#3e434b]'
                            }`}
                          >
                            {q.supplier}
                          </div>
                          <div className="text-[11.5px] font-data text-[#69707b]">
                            {q.disc} {lang === 'en' ? 'discount' : 'dto.'} · {q.lead}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pl-6 sm:pl-0">
                        {q.best ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#eefbf3] text-[#15803d] text-[11px] font-semibold whitespace-nowrap">
                            ✓ {lang === 'en' ? 'Best price' : 'Mejor precio'}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-[#eceef2] font-data text-[11px] text-[#525866] whitespace-nowrap">
                            {q.diff}
                          </span>
                        )}

                        <div className="text-right min-w-[84px]">
                          <div
                            className={`font-data text-[14.5px] tabular ${
                              q.best
                                ? 'font-bold text-[#111315]'
                                : 'font-medium text-[#525866]'
                            }`}
                          >
                            {q.total}
                          </div>
                          <div className="font-data text-[11px] text-[#8a919c] tabular">
                            {q.net} {lang === 'en' ? 'excl. VAT' : 'sin IVA'}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quiet Footer Bar Inside Proof Card */}
                <div className="pt-2.5 border-t border-[#eff1f4] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#525866]">
                  <span>
                    {lang === 'en'
                      ? 'Best offer highlighted automatically with 21% VAT'
                      : 'Mejor oferta marcada al instante con IVA 21 %'}
                  </span>
                  <button
                    type="button"
                    onClick={onEnterApp}
                    className="font-semibold text-[#1d4ed8] hover:underline cursor-pointer"
                  >
                    {lang === 'en' ? 'Try this car in demo →' : 'Ver este coche en la demo →'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================
            6-MONTH REAL WORKSHOP PROOF METRICS
           ============================================================ */}
        <div className="mt-14 sm:mt-16 rounded-[20px] bg-white ring-1 ring-black/[0.08] overflow-hidden shadow-[0_8px_28px_-14px_rgba(13,15,18,0.08)]">
          <div className="px-6 py-5 sm:px-7 sm:py-6 bg-[#f8f9fb] border-b border-black/[0.07]">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#525866]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#15803d]" aria-hidden="true" />
                <span>
                  {lang === 'en'
                    ? '6 months tested in a real workshop'
                    : '6 meses probado en un taller real'}
                </span>
              </div>
              <h2 className="font-heading text-[20px] sm:text-[23px] font-bold tracking-[-0.025em] text-[#111315] leading-snug">
                {lang === 'en'
                  ? '5× faster from paperwork to screen — every active car in one clear view.'
                  : '5× más rápido del papel a la pantalla — todos tus coches en una sola vista.'}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-black/[0.07]">
            {proofMetrics.map((item) => (
              <div
                key={item.value}
                className="bg-white px-5 py-5 sm:px-6 sm:py-6 flex flex-col gap-1"
              >
                <div className="font-heading text-[28px] sm:text-[32px] font-bold tracking-normal text-[#111315] leading-none">
                  {item.value}
                </div>
                <div className="mt-1 text-[13.5px] font-semibold text-[#111315] leading-snug">
                  {item.title}
                </div>
                <p className="text-[12.5px] text-[#69707b] leading-snug">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
