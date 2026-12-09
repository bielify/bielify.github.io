import React from 'react';

export interface IconProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string;
  strokeWidth?: number | string;
}

const DEFAULT_STROKE = 2.2;

function createIcon(
  displayName: string,
  render: (strokeWidth: number | string) => React.ReactNode
): React.FC<IconProps> {
  const Icon: React.FC<IconProps> = ({
    size,
    strokeWidth = DEFAULT_STROKE,
    className = '',
    ...rest
  }) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={rest['aria-label'] ? undefined : true}
      {...rest}
    >
      {render(strokeWidth)}
    </svg>
  );
  Icon.displayName = displayName;
  return Icon;
}

/* ==========================================================================
   CORE 4 REFERENCE ICONS (matched to the uploaded Soft Bold Monoline sheet)
   ========================================================================== */

/** Home silhouette with rounded roof, flat legs, and center doorway cutout */
export const LayoutDashboard = createIcon('LayoutDashboard', () => (
  <path d="M4.2 10.6L11.1 4.8a1.4 1.4 0 0 1 1.8 0l6.9 5.8a1.5 1.5 0 0 1 .5 1.15V19a1.5 1.5 0 0 1-1.5 1.5H15a1 1 0 0 1-1-1v-4.2a1.2 1.2 0 0 0-1.2-1.2h-1.6a1.2 1.2 0 0 0-1.2 1.2v4.2a1 1 0 0 1-1 1H5.2A1.5 1.5 0 0 1 3.7 19v-7.25a1.5 1.5 0 0 1 .5-1.15Z" />
));

/** Tilted rounded wrench with two 4-point sparkles (top-left & bottom-right) */
export const Wrench = createIcon('Wrench', () => (
  <>
    <path d="M19.9 10.2a5.2 5.2 0 0 1-6.9 4.9l-5.1 5.1a2.35 2.35 0 0 1-3.32-3.32l5.1-5.1a5.2 5.2 0 0 1 6.82-6.82l-2.55 2.55a1.6 1.6 0 0 0 0 2.26l.88.88a1.6 1.6 0 0 0 2.26 0l2.55-2.55c.17.68.26 1.38.26 2.1Z" />
    <path
      d="M6.2 4.3l.6 1.7 1.7.6-1.7.6-.6 1.7-.6-1.7-1.7-.6 1.7-.6.6-1.7Z"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="0.9"
    />
    <path
      d="M17.2 17.1l.45 1.25 1.25.45-1.25.45-.45 1.25-.45-1.25-1.25-.45 1.25-.45.45-1.25Z"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="0.8"
    />
  </>
));

/** Smooth 8-lobe wavy/scalloped gear with bold circular hub */
export const Settings = createIcon('Settings', () => (
  <>
    <path d="M12 3.4c1.25 0 1.9 1.05 2.9 1.45 1 .4 2.15-.05 3.05.85.9.9.45 2.05.85 3.05.4 1 1.45 1.65 1.45 2.9 0 1.25-1.05 1.9-1.45 2.9-.4 1 .05 2.15-.85 3.05-.9.9-2.05.45-3.05.85-1 .4-1.65 1.45-2.9 1.45-1.25 0-1.9-1.05-2.9-1.45-1-.4-2.15.05-3.05-.85-.9-.9-.45-2.05-.85-3.05-.4-1-1.45-1.65-1.45-2.9 0-1.25 1.05-1.9 1.45-2.9.4-1-.05-2.15.85-3.05.9-.9 2.05-.45 3.05-.85 1-.4 1.65-1.45 2.9-1.45Z" />
    <circle cx="12" cy="11.65" r="3.1" />
  </>
));

/** 4 rounded vertical outline bars (short, tallest, medium, tall) */
export const BarChart3 = createIcon('BarChart3', () => (
  <>
    <rect x="2.6" y="14.2" width="3.1" height="6.8" rx="0.9" />
    <rect x="7.8" y="3.2" width="3.1" height="17.8" rx="0.9" />
    <rect x="13.0" y="10.4" width="3.1" height="10.6" rx="0.9" />
    <rect x="18.2" y="6.2" width="3.1" height="14.8" rx="0.9" />
  </>
));

/* ==========================================================================
   COMPANION ICONS — UNIFIED SOFT BOLD MONOLINE SYSTEM
   ========================================================================== */

export const ClipboardCheck = createIcon('ClipboardCheck', () => (
  <>
    <rect x="8.5" y="2.8" width="7" height="3.6" rx="1.4" />
    <path d="M8.5 4.6H6.2A2.2 2.2 0 0 0 4 6.8v12a2.2 2.2 0 0 0 2.2 2.2h11.6a2.2 2.2 0 0 0 2.2-2.2v-12a2.2 2.2 0 0 0-2.2-2.2h-2.3" />
    <path d="M9 13.4l2.1 2.1 4.2-4.4" />
  </>
));

export const Package = createIcon('Package', () => (
  <>
    <path d="M11.1 3.1a1.9 1.9 0 0 1 1.8 0l6.6 3.7a1.8 1.8 0 0 1 .9 1.55v7.3a1.8 1.8 0 0 1-.9 1.55l-6.6 3.7a1.9 1.9 0 0 1-1.8 0l-6.6-3.7a1.8 1.8 0 0 1-.9-1.55v-7.3a1.8 1.8 0 0 1 .9-1.55l6.6-3.7Z" />
    <path d="M4.2 7.8L12 12.1l7.8-4.3" />
    <path d="M12 12.1v8.7" />
    <path d="M8.2 5.4l7.6 4.3" />
  </>
));

export const CalendarDays = createIcon('CalendarDays', () => (
  <>
    <rect x="3.5" y="4.8" width="17" height="16" rx="3" />
    <path d="M8 2.8v3.6M16 2.8v3.6M3.5 9.8h17" />
    <circle cx="8.5" cy="13.8" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="12" cy="13.8" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="13.8" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="8.5" cy="17.2" r="0.9" fill="currentColor" stroke="none" />
    <circle cx="12" cy="17.2" r="0.9" fill="currentColor" stroke="none" />
  </>
));

export const AlertCircle = createIcon('AlertCircle', () => (
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v4.5" />
    <circle cx="12" cy="16" r="0.9" fill="currentColor" stroke="none" />
  </>
));

export const AlertTriangle = createIcon('AlertTriangle', () => (
  <>
    <path d="M10.4 4.3a1.85 1.85 0 0 1 3.2 0l7 12.1a1.85 1.85 0 0 1-1.6 2.78H5a1.85 1.85 0 0 1-1.6-2.78l7-12.1Z" />
    <path d="M12 9.4v3.8" />
    <circle cx="12" cy="16.1" r="0.9" fill="currentColor" stroke="none" />
  </>
));

export const ArrowLeft = createIcon('ArrowLeft', () => (
  <>
    <path d="M19 12H5.5" />
    <path d="M11 6.5L5.5 12 11 17.5" />
  </>
));

export const ArrowRight = createIcon('ArrowRight', () => (
  <>
    <path d="M5 12h13.5" />
    <path d="M13 6.5L18.5 12 13 17.5" />
  </>
));

export const Car = createIcon('Car', () => (
  <>
    <path d="M5.2 11.2l1.6-4.2A2.2 2.2 0 0 1 8.85 5.6h6.3a2.2 2.2 0 0 1 2.05 1.4l1.6 4.2" />
    <rect x="3.2" y="11" width="17.6" height="6.2" rx="2.2" />
    <path d="M6.2 17.2v1.8M17.8 17.2v1.8" />
    <circle cx="7.4" cy="14.1" r="1" fill="currentColor" stroke="none" />
    <circle cx="16.6" cy="14.1" r="1" fill="currentColor" stroke="none" />
  </>
));

export const Check = createIcon('Check', () => <path d="M5 12.6l4.6 4.6L19.2 7.4" />);

export const CheckCircle2 = createIcon('CheckCircle2', () => (
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M8.5 12.3l2.4 2.4 4.8-5" />
  </>
));

export const ChevronDown = createIcon('ChevronDown', () => <path d="M6.5 9.5L12 15l5.5-5.5" />);

export const ChevronLeft = createIcon('ChevronLeft', () => <path d="M14.5 6.5L9 12l5.5 5.5" />);

export const ChevronRight = createIcon('ChevronRight', () => <path d="M9.5 6.5L15 12l-5.5 5.5" />);

export const Clock = createIcon('Clock', () => (
  <>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5V12l3.2 2" />
  </>
));

export const Cloud = createIcon('Cloud', () => (
  <path d="M7.5 18.8h9.6a4.1 4.1 0 0 0 .8-8.12A5.8 5.8 0 0 0 6.7 8.9a4.4 4.4 0 0 0 .8 9.9Z" />
));

export const Copy = createIcon('Copy', () => (
  <>
    <rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2.4" />
    <path d="M5.8 15.5H5.4A2.4 2.4 0 0 1 3 13.1V5.4A2.4 2.4 0 0 1 5.4 3h7.7a2.4 2.4 0 0 1 2.4 2.4v.4" />
  </>
));

export const CreditCard = createIcon('CreditCard', () => (
  <>
    <rect x="2.8" y="5.2" width="18.4" height="13.6" rx="2.8" />
    <path d="M2.8 10h18.4M6.8 14.8h4" />
  </>
));

export const Database = createIcon('Database', () => (
  <>
    <ellipse cx="12" cy="6" rx="7.8" ry="2.8" />
    <path d="M4.2 6v12c0 1.55 3.5 2.8 7.8 2.8s7.8-1.25 7.8-2.8V6" />
    <path d="M4.2 12c0 1.55 3.5 2.8 7.8 2.8s7.8-1.25 7.8-2.8" />
  </>
));

export const Download = createIcon('Download', () => (
  <>
    <path d="M12 4.2v10.6" />
    <path d="M7.8 11.2L12 15.4l4.2-4.2" />
    <path d="M4.2 16.5v1.3A2.4 2.4 0 0 0 6.6 20.2h10.8a2.4 2.4 0 0 0 2.4-2.4v-1.3" />
  </>
));

export const Edit3 = createIcon('Edit3', () => (
  <>
    <path d="M14.2 5.2l4.6 4.6L9.4 19.2 4.2 20l.8-5.2 9.2-9.6Z" />
    <path d="M12.6 20h7.2" />
  </>
));

export const FileText = createIcon('FileText', () => (
  <>
    <path d="M6.8 3.2h6.8l4.6 4.6v11a2.2 2.2 0 0 1-2.2 2.2H6.8a2.2 2.2 0 0 1-2.2-2.2V5.4a2.2 2.2 0 0 1 2.2-2.2Z" />
    <path d="M13.6 3.2v4.6h4.6" />
    <path d="M8.5 12.2h7M8.5 16h5" />
  </>
));

export const FileUp = createIcon('FileUp', () => (
  <>
    <path d="M6.8 3.2h6.8l4.6 4.6v11a2.2 2.2 0 0 1-2.2 2.2H6.8a2.2 2.2 0 0 1-2.2-2.2V5.4a2.2 2.2 0 0 1 2.2-2.2Z" />
    <path d="M13.6 3.2v4.6h4.6" />
    <path d="M12 17.2v-5.6M9.5 13.8L12 11.3l2.5 2.5" />
  </>
));

export const Globe = createIcon('Globe', () => (
  <>
    <circle cx="12" cy="12" r="9" />
    <ellipse cx="12" cy="12" rx="4" ry="9" />
    <path d="M3.5 12h17" />
  </>
));

export const Landmark = createIcon('Landmark', () => (
  <>
    <path d="M3.5 9.2L12 4l8.5 5.2H3.5Z" />
    <path d="M6.2 12.2v5.4M10 12.2v5.4M14 12.2v5.4M17.8 12.2v5.4" />
    <path d="M3.5 20h17" />
  </>
));

export const List = createIcon('List', () => (
  <>
    <path d="M9 6.5h11M9 12h11M9 17.5h11" />
    <circle cx="4.8" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
    <circle cx="4.8" cy="12" r="1.1" fill="currentColor" stroke="none" />
    <circle cx="4.8" cy="17.5" r="1.1" fill="currentColor" stroke="none" />
  </>
));

export const Loader2 = createIcon('Loader2', () => (
  <path d="M20.5 12a8.5 8.5 0 1 1-3.2-6.65" />
));

export const Lock = createIcon('Lock', () => (
  <>
    <rect x="4.5" y="10.5" width="15" height="10" rx="2.8" />
    <path d="M8.2 10.5V7.6a3.8 3.8 0 0 1 7.6 0v2.9" />
  </>
));

export const LogOut = createIcon('LogOut', () => (
  <>
    <path d="M10 4.2H6.5a2.3 2.3 0 0 0-2.3 2.3v11a2.3 2.3 0 0 0 2.3 2.3H10" />
    <path d="M15.4 8.2L19.4 12l-4 3.8" />
    <path d="M19.2 12H9.6" />
  </>
));

export const Menu = createIcon('Menu', () => (
  <path d="M4.2 6.8h15.6M4.2 12h15.6M4.2 17.2h15.6" />
));

export const MessageSquare = createIcon('MessageSquare', () => (
  <path d="M5.6 4.2h12.8a2.6 2.6 0 0 1 2.6 2.6v8.4a2.6 2.6 0 0 1-2.6 2.6H9.4l-4.4 3a.7.7 0 0 1-1.1-.58V6.8a2.6 2.6 0 0 1 2.6-2.6Z" />
));

export const Palette = createIcon('Palette', () => (
  <>
    <path d="M12 3.2a8.8 8.8 0 0 0 0 17.6h1.2a2.2 2.2 0 0 0 2.2-2.2c0-.6-.25-1.1-.62-1.5a1.5 1.5 0 0 1 1.1-2.5h1.92a3.2 3.2 0 0 0 3.2-3.2A8.2 8.2 0 0 0 12 3.2Z" />
    <circle cx="8.2" cy="10.2" r="1.1" fill="currentColor" stroke="none" />
    <circle cx="11.8" cy="7.6" r="1.1" fill="currentColor" stroke="none" />
    <circle cx="15.8" cy="9.6" r="1.1" fill="currentColor" stroke="none" />
  </>
));

export const Phone = createIcon('Phone', () => (
  <path d="M6.4 3.8h2.8a1.4 1.4 0 0 1 1.35 1.05l.8 3.1a1.4 1.4 0 0 1-.42 1.38l-1.5 1.35a11.5 11.5 0 0 0 4.9 4.9l1.35-1.5a1.4 1.4 0 0 1 1.38-.42l3.1.8A1.4 1.4 0 0 1 21.2 15.8v2.8a1.8 1.8 0 0 1-1.95 1.8C10.9 19.7 4.3 13.1 3.6 4.75A1.8 1.8 0 0 1 5.4 3.8h1Z" />
));

export const Plus = createIcon('Plus', () => <path d="M12 5.2v13.6M5.2 12h13.6" />);

export const Printer = createIcon('Printer', () => (
  <>
    <path d="M7.2 8.8V4.6A1.6 1.6 0 0 1 8.8 3h6.4a1.6 1.6 0 0 1 1.6 1.6v4.2" />
    <rect x="3.5" y="8.8" width="17" height="7.6" rx="2.4" />
    <rect x="7.2" y="13.8" width="9.6" height="7" rx="1.6" fill="var(--surface, #fff)" />
  </>
));

export const RefreshCw = createIcon('RefreshCw', () => (
  <>
    <path d="M19.8 10.6A8 8 0 0 0 6.3 6.3L4.2 8.4" />
    <path d="M4.2 4.4v4h4" />
    <path d="M4.2 13.4a8 8 0 0 0 13.5 4.3l2.1-2.1" />
    <path d="M19.8 19.6v-4h-4" />
  </>
));

export const RotateCcw = createIcon('RotateCcw', () => (
  <>
    <path d="M4.4 9.2A8 8 0 1 1 5.6 16.8" />
    <path d="M4.2 4.8v4.6h4.6" />
  </>
));

export const Search = createIcon('Search', () => (
  <>
    <circle cx="10.8" cy="10.8" r="6.8" />
    <path d="M19.8 19.8l-4.1-4.1" />
  </>
));

export const ShieldCheck = createIcon('ShieldCheck', () => (
  <>
    <path d="M12 3.2l7.4 3v5.4c0 4.6-3.1 8.1-7.4 9.4-4.3-1.3-7.4-4.8-7.4-9.4V6.2l7.4-3Z" />
    <path d="M9 12.2l2.2 2.2 4.2-4.4" />
  </>
));

export const ShoppingCart = createIcon('ShoppingCart', () => (
  <>
    <path d="M3.4 4.8h2.4l2.1 9.6a2 2 0 0 0 1.95 1.55h7.9a2 2 0 0 0 1.95-1.55l1.1-5.4H6.8" />
    <circle cx="9.8" cy="19.6" r="1.3" fill="currentColor" stroke="none" />
    <circle cx="17.2" cy="19.6" r="1.3" fill="currentColor" stroke="none" />
  </>
));

export const Tag = createIcon('Tag', () => (
  <>
    <path d="M11.6 3.8H6a2.2 2.2 0 0 0-2.2 2.2v5.6a2.2 2.2 0 0 0 .65 1.56l6.9 6.9a2.2 2.2 0 0 0 3.1 0l5.6-5.6a2.2 2.2 0 0 0 0-3.1l-6.9-6.9a2.2 2.2 0 0 0-1.55-.66Z" />
    <circle cx="8.2" cy="8.2" r="1.2" fill="currentColor" stroke="none" />
  </>
));

export const Trash2 = createIcon('Trash2', () => (
  <>
    <path d="M4.2 6.8h15.6" />
    <path d="M9.2 6.8V4.8a1.4 1.4 0 0 1 1.4-1.4h2.8a1.4 1.4 0 0 1 1.4 1.4v2" />
    <path d="M6.2 6.8l.9 11.8a2.2 2.2 0 0 0 2.2 2h5.4a2.2 2.2 0 0 0 2.2-2l.9-11.8" />
    <path d="M10.2 11v5.2M13.8 11v5.2" />
  </>
));

export const Upload = createIcon('Upload', () => (
  <>
    <path d="M12 15.4V4.8" />
    <path d="M7.8 8.6L12 4.4l4.2 4.2" />
    <path d="M4.2 16.5v1.3A2.4 2.4 0 0 0 6.6 20.2h10.8a2.4 2.4 0 0 0 2.4-2.4v-1.3" />
  </>
));

export const X = createIcon('X', () => <path d="M6 6l12 12M18 6L6 18" />);
