import React from 'react';
import {
  BarChart3,
  CalendarDays,
  ClipboardCheck,
  Cloud,
  CreditCard,
  Globe,
  LayoutDashboard,
  Lock,
  LogOut,
  Package,
  Palette,
  Settings,
  Wrench,
  X,
} from 'lucide-react';
import { getPlanLabel, PLANS } from '../data/plans';
import { COPY, formatEur } from '../data/seedData';
import { Lang, NavSection, PlanId, ThemeId } from '../types/bielify';

interface SidebarProps {
  active: NavSection;
  onSelect: (section: NavSection) => void;
  counts: {
    inspecciones: number;
    pedidosPendientes: number;
    pedidosRetraso: number;
    trabajosAbiertos: number;
  };
  operatorName: string;
  lang: Lang;
  theme: ThemeId;
  plan: PlanId;
  cloudSynced?: boolean;
  signedInEmail?: string;
  onCycleTheme: () => void;
  onOpenLanding: () => void;
  onOpenPayment: (plan?: PlanId) => void;
  onSignOut?: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  active,
  onSelect,
  counts,
  operatorName,
  lang,
  theme,
  plan,
  cloudSynced = false,
  signedInEmail,
  onCycleTheme,
  onOpenLanding,
  onOpenPayment,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}) => {
  const t = COPY[lang];

  const opsItems: {
    id: NavSection;
    label: string;
    icon: React.ReactNode;
    count?: number;
    alert?: boolean;
  }[] = [
    {
      id: 'inicio',
      label: t.nav.inicio,
      icon: <LayoutDashboard className="w-[18px] h-[18px]" strokeWidth={1.8} />,
    },
    {
      id: 'inspecciones',
      label: t.nav.inspecciones,
      icon: <ClipboardCheck className="w-[18px] h-[18px]" strokeWidth={1.8} />,
      count: counts.inspecciones,
    },
    {
      id: 'pedidos',
      label: t.nav.pedidos,
      icon: <Package className="w-[18px] h-[18px]" strokeWidth={1.8} />,
      count: counts.pedidosPendientes,
      alert: counts.pedidosRetraso > 0,
    },
    {
      id: 'trabajos',
      label: t.nav.trabajos,
      icon: <Wrench className="w-[18px] h-[18px]" strokeWidth={1.8} />,
      count: counts.trabajosAbiertos,
    },
  ];

  const mgmtItems: {
    id: NavSection;
    label: string;
    icon: React.ReactNode;
    locked?: boolean;
  }[] = [
    {
      id: 'calendario',
      label: t.nav.calendario,
      icon: <CalendarDays className="w-[18px] h-[18px]" strokeWidth={1.8} />,
    },
    {
      id: 'analisis',
      label: t.nav.analisis,
      icon: <BarChart3 className="w-[18px] h-[18px]" strokeWidth={1.8} />,
      locked: plan === 'starter',
    },
  ];

  const themeLabels: Record<ThemeId, string> = {
    stone: 'Warm Stone',
    slate: 'Precision Slate',
    carbon: 'Garage Carbon',
  };

  const renderNavItem = (item: {
    id: NavSection;
    label: string;
    icon: React.ReactNode;
    count?: number;
    alert?: boolean;
    locked?: boolean;
  }) => {
    const isActive = active === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          onSelect(item.id);
          onCloseMobile();
        }}
        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[14px] transition-colors whitespace-nowrap ${
          isActive
            ? 'bg-[var(--surface-subtle)] text-[var(--ink)] font-semibold'
            : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] font-medium'
        }`}
        aria-current={isActive ? 'page' : undefined}
      >
        <span
          className={
            isActive ? 'text-[var(--accent)]' : 'text-[var(--muted)]'
          }
        >
          {item.icon}
        </span>
        <span className="truncate">{item.label}</span>
        {item.locked && (
          <Lock
            className="ml-auto w-3.5 h-3.5 text-[var(--faint)] shrink-0"
            aria-label={lang === 'en' ? 'Pro feature' : 'Función Pro'}
          />
        )}
        {!item.locked && typeof item.count === 'number' && item.count > 0 && (
          <span
            className={`ml-auto font-data text-[12px] tabular ${
              item.alert
                ? 'text-[var(--st-late)] font-semibold'
                : 'text-[var(--muted)]'
            }`}
          >
            {item.count}
          </span>
        )}
      </button>
    );
  };

  const content = (
    <div className="flex flex-col h-full bg-[var(--surface)] border-r border-[var(--line)]">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[var(--line)] shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelect('inicio');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
        >
          <span className="w-7 h-7 rounded-md bg-[var(--brand)] text-[var(--on-brand)] grid place-items-center shrink-0">
            <Wrench className="w-4 h-4" strokeWidth={2.2} />
          </span>
          <span className="font-plate text-[22px] font-bold tracking-wide text-[var(--ink)] leading-none">
            BIELIFY
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          aria-label={lang === 'en' ? 'Close menu' : 'Cerrar menú'}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav
        className="flex-1 overflow-y-auto px-3 py-5 space-y-6"
        aria-label={lang === 'en' ? 'Main navigation' : 'Navegación principal'}
      >
        <div>
          <div className="px-3 mb-2 text-[12px] font-medium text-[var(--faint)]">
            {t.groups.taller}
          </div>
          <div className="space-y-0.5">{opsItems.map(renderNavItem)}</div>
        </div>

        <div className="pt-4 border-t border-[var(--line-soft)]">
          <div className="px-3 mb-2 text-[12px] font-medium text-[var(--faint)]">
            {t.groups.gestion}
          </div>
          <div className="space-y-0.5">{mgmtItems.map(renderNavItem)}</div>
        </div>

        <div className="pt-4 border-t border-[var(--line-soft)]">
          <div className="px-3 mb-2 text-[12px] font-medium text-[var(--faint)]">
            {t.groups.sistema}
          </div>
          <div className="space-y-0.5">
            {renderNavItem({
              id: 'ajustes',
              label: t.nav.ajustes,
              icon: <Settings className="w-[18px] h-[18px]" strokeWidth={1.8} />,
            })}
          </div>
        </div>
      </nav>

      {/* Footer: Plan Switcher, Landing Link, Palette Preview + Active Operator */}
      <div className="p-3 border-t border-[var(--line)] space-y-1 shrink-0">
        <button
          type="button"
          onClick={() => {
            onOpenPayment(plan === 'starter' ? 'pro' : plan);
            onCloseMobile();
          }}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] transition-colors"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <CreditCard className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="truncate font-medium">
              {getPlanLabel(plan, lang)} ·{' '}
              <span className="font-data tabular">
                {formatEur(PLANS[plan].monthlyEur)}
              </span>
            </span>
          </span>
          <span className="text-[11px] font-semibold text-[var(--accent)] shrink-0">
            {plan === 'starter'
              ? lang === 'en'
                ? 'Upgrade'
                : 'Mejorar'
              : lang === 'en'
              ? 'Plan'
              : 'Plan'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenLanding();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] transition-colors"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Globe className="w-4 h-4 text-[var(--muted)] shrink-0" />
            <span className="truncate">
              {lang === 'en' ? 'Public landing' : 'Página principal'}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={onCycleTheme}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] transition-colors"
          title={
            lang === 'en'
              ? 'Switch visual palette'
              : 'Cambiar paleta de color'
          }
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <Palette className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="truncate">{themeLabels[theme]}</span>
          </span>
          <span className="text-[11px] text-[var(--faint)] shrink-0">
            {lang === 'en' ? 'Switch' : 'Cambiar'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onSelect('ajustes');
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-[var(--surface-hover)] transition-colors text-left"
        >
          <span className="w-7 h-7 rounded-md bg-[var(--surface-subtle)] border border-[var(--line)] text-[var(--ink)] text-[12px] font-semibold grid place-items-center shrink-0">
            {(operatorName || '?').trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
              {operatorName || (lang === 'en' ? 'Set operator' : 'Sin operario')}
            </div>
            <div className="text-[11.5px] text-[var(--muted)] truncate flex items-center gap-1">
              {cloudSynced ? (
                <>
                  <Cloud className="w-3 h-3 text-[var(--st-ok)] shrink-0" />
                  <span className="truncate">
                    {signedInEmail || (lang === 'en' ? 'Cloud synced' : 'Sincronizado')}
                  </span>
                </>
              ) : (
                <span>{lang === 'en' ? 'Local demo' : 'Modo local'}</span>
              )}
            </div>
          </div>
        </button>

        {cloudSynced && onSignOut && (
          <button
            type="button"
            onClick={() => {
              onSignOut();
              onCloseMobile();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-[12.5px] text-[var(--muted)] hover:text-[var(--st-late)] hover:bg-[var(--st-late-bg)] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>{lang === 'en' ? 'Sign out' : 'Cerrar sesión'}</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[248px] shrink-0 h-screen sticky top-0 no-print">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative w-[264px] max-w-[82vw] h-full z-10">
            {content}
          </div>
        </div>
      )}
    </>
  );
};
