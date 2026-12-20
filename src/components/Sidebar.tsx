import React from 'react';
import {
  CreditCard,
  Globe,
  LogOut,
  X,
} from 'lucide-react';
import { COPY } from '../data/seedData';
import { Lang, NavSection, PlanId, ThemeId } from '../types/bielify';
import { IconoNav } from './IconosNav';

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
    count?: number;
    alert?: boolean;
  }[] = [
    {
      id: 'inicio',
      label: t.nav.inicio,
    },
    {
      id: 'inspecciones',
      label: t.nav.inspecciones,
      count: counts.inspecciones,
    },
    {
      id: 'pedidos',
      label: t.nav.pedidos,
      count: counts.pedidosPendientes,
      alert: counts.pedidosRetraso > 0,
    },
    {
      id: 'trabajos',
      label: t.nav.trabajos,
      count: counts.trabajosAbiertos,
    },
  ];

  const mgmtItems: {
    id: NavSection;
    label: string;
    locked?: boolean;
  }[] = [
    {
      id: 'calendario',
      label: t.nav.calendario,
    },
    {
      id: 'analisis',
      label: t.nav.analisis,
      locked: plan === 'starter',
    },
  ];

  const renderNavItem = (item: {
    id: NavSection;
    label: string;
    count?: number;
    alert?: boolean;
    locked?: boolean;
  }) => {
    const isActive = active === item.id;
    return (
      <button
        key={item.id}
        type="button"
        data-tour={`nav-${item.id}`}
        onClick={() => {
          onSelect(item.id);
          onCloseMobile();
        }}
        className={`relative overflow-hidden w-full flex items-center gap-3 px-3 py-2 rounded-[10px] text-[14px] border transition-all whitespace-nowrap cursor-pointer ${
          isActive
            ? 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink)] font-semibold shadow-[0_1px_3px_rgba(21,24,36,0.05)]'
            : 'border-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] font-medium'
        }`}
        aria-current={isActive ? 'page' : undefined}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[var(--accent)]"
          />
        )}
        <span
          className={
            isActive ? 'text-[var(--ink)]' : 'text-[var(--muted)]'
          }
        >
          <IconoNav seccion={item.id} activo={isActive} />
        </span>
        <span className="truncate">{item.label}</span>
        {typeof item.count === 'number' && item.count > 0 && (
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
    <div className="flex flex-col h-full bg-[var(--sidebar)]">
      {/* Brand Header (flows seamlessly into the top bar with no vertical divider) */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[var(--line)] shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelect('inicio');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer hover:opacity-80 transition-opacity"
          title={lang === 'en' ? 'Go to Home' : 'Ir a Inicio'}
        >
          <span className="font-logo text-[28px] text-[var(--ink)] leading-none">
            BIELIFY
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-full text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          aria-label={lang === 'en' ? 'Close menu' : 'Cerrar menú'}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav
        className="flex-1 overflow-y-auto px-3 py-5 space-y-6 border-r border-[var(--line)]"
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
            })}
            {renderNavItem({
              id: 'soporte',
              label: t.nav.soporte,
            })}
          </div>
        </div>
      </nav>

      {/* Footer: Plan Switcher, Landing Link, Palette Preview + Active Operator */}
      <div className="p-3 border-t border-r border-[var(--line)] space-y-1 shrink-0">
        <button
          type="button"
          onClick={() => {
            onOpenPayment('pro');
            onCloseMobile();
          }}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-full text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <CreditCard className="w-4 h-4 text-[var(--accent)] shrink-0" />
            <span className="truncate font-medium">
              {plan === 'starter'
                ? lang === 'en'
                  ? 'Basic plan'
                  : 'Plan Básico'
                : lang === 'en'
                ? 'Pro plan'
                : 'Plan Pro'}
            </span>
          </span>
          <span className="font-data text-[12px] font-semibold text-[var(--accent)] tabular shrink-0">
            {plan === 'starter'
              ? lang === 'en'
                ? '€19/mo'
                : '19 €/mes'
              : lang === 'en'
              ? '€39/mo'
              : '39 €/mes'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenLanding();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-full text-[13px] text-[var(--ink-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--ink)] transition-colors"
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
          onClick={() => {
            onSelect('ajustes');
            onCloseMobile();
          }}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-full hover:bg-[var(--surface-hover)] transition-colors text-left"
        >
          <span className="w-7 h-7 rounded-[8px] bg-[var(--surface-subtle)] border border-[var(--line)] text-[var(--ink)] text-[12px] font-semibold grid place-items-center shrink-0">
            {(operatorName || '?').trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="text-[13px] font-semibold text-[var(--ink)] truncate">
              {operatorName || (lang === 'en' ? 'Set operator' : 'Sin operario')}
            </div>
            <div className="text-[11.5px] text-[var(--muted)] truncate">
              {cloudSynced
                ? signedInEmail || (lang === 'en' ? 'Active workshop' : 'Taller activo')
                : lang === 'en'
                ? 'Interactive demo'
                : 'Demo interactiva'}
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
            className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-full text-[12.5px] text-[var(--muted)] hover:text-[var(--st-late)] hover:bg-[var(--st-late-bg)] transition-colors"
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
