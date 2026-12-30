# Bielify Design System (`bielify.com`)

> Single source of truth for **Bielify** — monochrome automotive workshop SaaS (`React 19 + TypeScript + Vite 8 + Tailwind CSS v4`).  
> Source tokens live in [`src/index.css`](src/index.css) and fonts in [`index.html`](index.html).

---

## 1. Design Philosophy & Visual Principles

1. **Neutral Monochrome Light Interface (`stone`)**: The active UI runs in Light (`stone`) mode — canvas, sidebar, cards, borders, buttons, and typography are strictly achromatic neutral grays/black/white with zero blue tint.
2. **Color Reserved for Signal & Status**: Color appears intentionally only in:
   - Status dots (`--sig-ok`, `--sig-warn`, `--sig-act`, `--sig-late`),
   - Semantic status/savings figures (`--st-ok`, `--st-late`, `--st-warn`, `--st-act`),
   - EU blue stripe on Spanish license plates (`.matricula__ue`, `#003399`).
3. **Plain White Landing Page, Soft Gray App Canvas**:
   - **Landing page (`bielify.com`)**: Flat `#FFFFFF` background with no gradients; cards stand out via `1px solid #E6E6E6` + `0 12px 36px rgba(0, 0, 0, .07)`; subtle recessed sections use flat `#F7F7F7`.
   - **Web App**: `#F7F7F7` (`--bg`) canvas with pure `#FFFFFF` (`--surface`) **flat** cards (`.tarjeta`, `1px solid var(--line)`, `--sombra-tarjeta: none`) and `#FFFFFF` (`--sidebar`).
4. **Strict Primary CTA Hierarchy**: Solid `--brand` (`#111111`) fills are reserved strictly for page primary CTAs (`CabeceraPagina`), modal/drawer primary confirm buttons, landing hero CTAs, and A4 Print. Repeating row actions, alerts (`FrictionNudgeCard`), and active specialty chips use calm secondary or tonal pills.
5. **Print & Plate Invariants**: Printable A4 sheets (`.hoja-a4`: Work Orders & Parts Budgets) and Spanish license plates (`.matricula`) remain strictly **pure white**.
6. **Bilingual Parity & Locale Formatting**: Every UI string exists in **ES** and **EN**; all numbers, percentages, and currencies format via `Intl` (`es-ES` → `17,8 %`, `606,57 €`; `en-GB`/`en-US` → `17.8%`, `€606.57`).

---

## 2. Brand Identity & Assets

| Asset | Spec | Files |
|---|---|---|
| **Wordmark** | `BIELIFY` — `Barlow Condensed`, weight `800`, uppercase, `letter-spacing: 0.015em` | `.font-logo` (`28px` sidebar, `24px` legal/landing) |
| **App Icon / Favicon** | Plain white `B` in `Barlow Condensed` on solid `#000000` square | `public/icon-b.svg`, `icon-b-32.png`, `icon-b-180.png`, `icon-b-192.png`, `icon-b.ico`, `bielify-avatar.png` |
| **Theme Meta Color** | `#000000` | `index.html` (`meta[name="theme-color"]`) |
| **Header Rule** | Site & app headers show the `BIELIFY` wordmark only (no square icon next to it) | `Sidebar.tsx`, `LandingPage.tsx`, `LegalPage.tsx` |

---

## 3. Color System (CSS Custom Properties)

Defined in [`src/index.css`](src/index.css) under `:root, [data-theme="stone"]` (**active Light theme**). Legacy `[data-theme="carbon"]` tokens remain in CSS for backwards compatibility only.

### 3.1 Surfaces, Canvas, Borders & Geometry Tokens

| Token | Active Light (`stone`) | Usage |
|---|---|---|
| `--bg` | `#F7F7F7` | App page canvas background |
| `--sidebar` | `#FFFFFF` | Left navigation sidebar background |
| `--surface` | `#FFFFFF` | Primary card (`.tarjeta`), modal, drawer, top bar, input background |
| `--surface-subtle` | `#F7F7F7` | Recessed containers (`InlineTipView`), summary bars, selected quote rows, card headers/footers |
| `--surface-hover` | `#FAFAFA` | Interactive row/button hover fills |
| `--line` | `#E6E6E6` | Card borders, section dividers, top/sidebar borders |
| `--line-soft` | `#ECECEC` | Inner table/list row dividers (`16px` inset inside `.tarjeta`) |
| `--field-border` | `#CFCFCF` | Form inputs, selects, checkboxes, secondary & tonal action buttons |
| `--sombra-tarjeta` | `none` | Flat `.tarjeta` elevation (no drop shadow) |
| `--sombra-tarjeta-hover` | `none` | Flat `.tarjeta-pulsable:hover` (border darkens to `--field-border`) |
| `--shadow-popover` | `0 12px 28px rgba(13, 15, 18, 0.14)` | Floating portal popovers (`ContainerHoverInfo`, `SourceProofHint`) |
| `--radius-card` | `16px` (`12px` on `<640px`) | Primary `.tarjeta` containers, modals, `FrictionNudgeCard` |
| `--radius-panel` | `12px` | Concentric inner panels, `InlineTipView`, floating popovers |
| `--radius-control` | `8px` | Form inputs, selects, compact nested controls |
| `--focus-ring` | `rgba(0, 0, 0, .28)` | Focus highlight halo (`outline: 2px solid var(--accent); outline-offset: 2px`) |

### 3.2 Typography / Ink Hierarchy (WCAG AA >= 4.5:1)

| Token | Light (`stone`) | Contrast on `#FFF` | Dark (`carbon`) | Usage |
|---|---|---|---|---|
| `--ink` | `#111111` | `18.9:1` | `#f2f4fa` | Primary headings, active labels, key figures, status pill text |
| `--ink-secondary` | `#4D4D4D` | `8.5:1` | `#bdc3d6` | Body copy, descriptions, secondary values, inactive nav labels |
| `--muted` | `#595959` | `7.0:1` | `#939ab5` | Table column headers, metadata, helper text, icons |
| `--faint` | `#666666` | `5.7:1` | `#878ea8` | Sidebar group captions, input placeholders, subtle footnotes |

### 3.3 Brand, Accent & Diagram Tokens

| Token | Light (`stone`) | Dark (`carbon`) | Usage |
|---|---|---|---|
| `--brand` | `#111111` | `#eceef6` | Primary CTA fill, selected radio fill |
| `--brand-bg` | `#111111` | `linear-gradient(180deg, #f5f7fc 0%, #dfe3ef 100%)` | Primary CTA background-image |
| `--brand-hover` | `#333333` | `#ffffff` | Primary CTA hover fill |
| `--brand-shadow` | `none` | `inset 0 1px 0 rgba(255,255,255,.75), 0 2px 8px rgba(0,0,0,.30)` | Primary CTA elevation |
| `--on-brand` | `#FFFFFF` | `#141724` | Text/icon color inside primary brand buttons |
| `--accent` | `#5A5A5A` | `#a6aec9` | Progress bar fills, active quote border, focus outline, icon accent |
| `--accent-soft` | `#F2F2F2` | `#23283b` | Soft highlight chips & active toggle tint |
| `--accent-ink` | `#222222` | `#e6e9f5` | Accent text links & action tags (`SUST/PINT`) |
| `--diagram-fill` | `#222222` | `#e2e6f2` | Selected panel fill on the 18-panel `CarDiagram` SVG |
| `--diagram-text` | `#FFFFFF` | `#141724` | Number badge text on selected car panels |

### 3.4 Signal Dots & Semantic Status Tokens

| Meaning | Signal Dot (`8px` circle) | Light (`stone`) | Dark (`carbon`) | Semantic Text / Soft Bg (Light → Dark) |
|---|---|---|---|---|
| **OK / Best / Received / Savings** | `--sig-ok` | `#16a34a` | `#34d399` | `--st-ok`: `#15803d` → `#34d399` · `--st-ok-bg`: `#ecfdf5` → `rgba(52,211,153,.13)` · `--st-ok-ink`: `#166534` → `#a7f3d0` |
| **Warning / Missing Quote / Pending** | `--sig-warn` | `#FFC400` | `#fbbf24` | `--st-warn`: `#b45309` → `#fbbf24` · `--st-warn-bg`: `#fffbeb` → `rgba(251,191,36,.13)` · `--st-warn-ink`: `#92400e` → `#fde68a` |
| **Active / In Progress / Ready** | `--sig-act` | `#3b82f6` | `#60a5fa` | `--st-act`: `#2563eb` → `#60a5fa` · `--st-act-bg`: `#eff6ff` → `rgba(96,165,250,.13)` · `--st-act-ink`: `#1e40af` → `#bfdbfe` |
| **Late (>5d) / Error / Destructive** | `--sig-late` | `#dc2626` | `#f87171` | `--st-late`: `#b91c1c` → `#f87171` · `--st-late-bg`: `#fef2f2` → `rgba(248,113,113,.13)` · `--st-late-ink`: `#991b1b` → `#fecaca` |

### 3.5 Fixed Invariant Surfaces (Never Darkened)

- **Printable A4 Sheet (`.hoja-a4`)**: `#ffffff` background, `#16181d` ink, `#3e424c` secondary ink, `#595959` muted, `#ced1db` border, `#e2e4ea` soft line, `#edeef2` subtle fill.
- **Spanish EU License Plate (`.matricula`)**: `#ffffff` body, `1px solid #1c1d1a` border, `#003399` EU blue strip with `#ffffff` stars & `E`, `#141512` plate text.
- **Landing Page Canvas**: `#FFFFFF` plain background, `#F7F7F7` flat contrast band, `#E6E6E6` card borders.

---

## 4. Typography & Text Hierarchy

### 4.1 Font Families (Google Fonts)

- **Primary UI & Headings**: `'Barlow', system-ui, -apple-system, sans-serif` — weights `400, 500, 600, 700, 800`.
- **Brand Wordmark & License Plates**: `'Barlow Condensed', 'Barlow', sans-serif` — weights `600, 700, 800, 900`.
- **Tabular Figures (`.font-data` / `.tabular`)**: `Barlow` with `font-variant-numeric: tabular-nums` for currency, percentages, dates, VINs, OEM refs, and counts.
- **Dark Mode Tracking**: `[data-theme="carbon"] body { letter-spacing: 0.008em; }` for improved dark-on-light optical legibility.

### 4.2 Type Scale & Hierarchy

| Style Role | Font / Class | Size | Weight | Line Height | Letter Spacing | Color | Where Used |
|---|---|---|---|---|---|---|---|
| **Landing Hero H1** | `.font-heading` | `38px` / `sm:48px` / `lg:54px` | `700` | `1.06` | `-0.025em` | `--ink` | `LandingHero.tsx` |
| **Landing Proof Metric** | `.font-heading .font-data` | `36px` / `sm:42px` | `700` | `1.0` | `-0.02em` | `--ink` / `--st-ok` | `LandingHero.tsx` |
| **Landing Section H2** | `.font-heading` | `28px`–`36px` | `700` | `1.12` | `-0.02em` | `--ink` | `LandingPage.tsx`, `KeyArgumentsSection.tsx` |
| **Brand Wordmark** | `.font-logo` | `28px` (sidebar) / `24px` (header) | `800` | `1.0` | `0.015em` (UPPER) | `--ink` | `Sidebar.tsx`, `LandingPage.tsx` |
| **App Page Title (H1)** | `CabeceraPagina` | `24px` | `600` | `1.25` (`tight`) | `-0.02em` | `--ink` | All 8 app sections |
| **KPI Value** | `.font-data` | `22px` / `sm:26px` | `600` | `1.0` (`none`) | tabular | `--ink` / `--st-ok` / `--st-late` | `TarjetaDato.tsx` |
| **Savings Headline** | `.font-data` | `24px` | `700` | `1.0` | `-0.02em` | `--st-ok` | `SupplierSavingsCard.tsx` |
| **Drawer / Sheet Title** | `SheetFrame` | `17px` | `600` | `1.3` | normal | `--ink` | `Sheets.tsx`, `VehiculoSheet.tsx` |
| **Card / Section Header (H2)** | `Barlow` | `15px`–`16px` | `600` | `1.35` | normal | `--ink` | Card headers, modals |
| **Body Default** | `body` | `15px` (app `14px`–`15px`) | `400` | `1.5` | normal | `--ink` / `--ink-secondary` | Paragraphs, primary row titles |
| **Primary Row Title / Nav** | `Barlow` | `14px` | `500`–`600` | `1.4` | normal | `--ink` / `--ink-secondary` | Sidebar links, vehicle models, part names |
| **Secondary / Controls** | `Barlow` | `13px` | `500`–`600` | `1.4` | normal | `--ink-secondary` / `--muted` | Page descriptions, tab pills, buttons, table cells |
| **Compact Meta / Table Head** | `Barlow` / `.font-data` | `12px` *(minimum size)* | `500`–`600` | `1.35` | normal | `--muted` / `--faint` | Table `<th>`, OEM refs, dates, notes, micro-labels |
| **Eyebrow / Uppercase Label** | `Barlow` | `12px`–`12.5px` | `600`–`700` | `1.3` | `0.05em`–`0.07em` | `--muted` | Card kickers, `.hoja-ficha dt`, A4 subheaders |

> **Accessibility Floor**: Minimum font size across the entire app is **`12px`** (`14px` on mobile `<768px` for key operational data & `.status-led-pill`).

---

## 5. Elevation, Shadows & Card Rules

| Surface | Border | Shadow | Radius |
|---|---|---|---|
| **App Card (`.tarjeta`) — Light (`stone`)** | `1px solid var(--line)` (`#E6E6E6`) | `none` (`--sombra-tarjeta: none`) | `var(--radius-card)` (`16px` desktop, `12px` `<640px`) |
| **App Card Hover (`.tarjeta-pulsable`)** | `1px solid var(--field-border)` | `none` (`--sombra-tarjeta-hover: none`) | `var(--radius-card)` |
| **Recessed Inline Tip (`InlineTipView`)** | `1px solid var(--line)` on `--surface-subtle` | `none` | `var(--radius-panel)` (`12px`) |
| **Friction Alert Card (`FrictionNudgeCard`)** | `1px solid var(--line)` + `8px` `--sig-late` dot | `none` | `var(--radius-card)` (`16px` / `12px` mobile) |
| **Landing Card (on white `#FFFFFF`)** | `1px solid #E6E6E6` | `0 12px 36px rgba(0, 0, 0, .07)` | `16px` (CTA band: `20px`) |
| **Floating Portal Popover (`HoverGroundHint`)** | `1px solid var(--line)` | `var(--shadow-popover)` (`0 12px 28px rgba(13, 15, 18, 0.14)`) | `var(--radius-panel)` (`12px`) |
| **Modal Backdrop** | — | `bg-black/45` (drawers) / `bg-black/50` (modals) / `bg-black/80` (photo lightbox) | — |

### Scoped Inset Divider & Full-Bleed Row Hover System (`src/index.css`)

- Horizontal dividers inside `.tarjeta:not(.hoja-a4):not(.hoja-papel):not(.tarjeta-sin-inset):not([role="dialog"])` — specifically direct `> .border-b`, `> .border-t`, direct `> .divide-y` (or unpadded wrapper `> div:not([class*="px-"]):not([class*="border"]) > .divide-y`), `.tarjeta.divide-y`, and `<table>` cell borders — are **inset `16px` from the left and right edges** via pseudo-elements / CSS linear gradients.
- **Opt-out**: Add `.tarjeta-sin-inset` to any `.tarjeta` whose inner layout manages its own borders; `.hoja-a4`, `.hoja-papel`, and `[role="dialog"]` are excluded automatically so inset pseudo-hairlines never leak into nested boxes or dialogs.
- When hovering any interactive row (`[role="button"]:hover` or `tr[class*="hover:bg-"]:hover`), its hover fill spans **edge-to-edge** while the adjacent `16px` top and bottom divider hairlines smoothly fade out (`opacity: 0`, `120ms ease`).

---

## 6. Border Radius Scale (Concentric Geometry)

| Radius | Token / Value | Where Applied |
|---|---|---|
| **Checkbox / Plate Micro** | `4px` (`rounded-[4px]`) | Monochrome `Checkbox` (`16×16`), chart bar tops (`4px`), Spanish plate (`calc(var(--h) * 0.16)`) |
| **Controls, Inputs, Selects** | `--radius-control` (`8px`) | Text inputs, `<select>`, operator avatar (`28px`), photo thumbnails, printable `.hoja-a4` |
| **Concentric Inner Panels & Popovers** | `--radius-panel` (`12px`) | Nested summary bars, inline edit panels, `InlineTipView`, portal tooltips (`HoverGroundHint`), `.tarjeta` on `<640px` |
| **Primary Containers** | `--radius-card` (`16px` desktop / `12px` `<640px`) | All `.tarjeta` cards, modals, A4 inner boxes (`.hoja-ficha`, notes, parts summary), `FrictionNudgeCard` |
| **Hero / CTA Showcase Box** | `20px` (`rounded-[20px]`) | Landing page bottom CTA card |
| **Pills / Buttons / Badges** | `9999px` (`rounded-full`) / `200px` | All buttons (primary, tonal, secondary, icon), search bar, sidebar nav items (`200px`), status dots (`8px`) |

---

## 7. Spacing, Layout & Density System

### 7.1 Application Shell & Breakpoints

| Region | Dimensions / Padding | Notes |
|---|---|---|
| **Desktop Sidebar (`aside`)** | `w-[248px]`, `h-screen sticky top-0`, `px-3 py-5` nav, `p-3` footer | Hidden `<1024px` (`lg:block`); Mobile drawer `w-[264px] max-w-[82vw]` |
| **Top Bar (`TopBar.tsx`)** | `h-16` (`64px`), `sticky top-0 z-30`, `px-4 sm:px-6 lg:px-8` | Flows seamlessly with sidebar `h-16` brand header (`BIELIFY`) |
| **App Main Container (`main`)** | `max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8` | Vertical section rhythm: `space-y-6` (`24px`) — `PedidosView` uses compact `space-y-4` (`16px`) |
| **Landing Page Container** | `max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8` | Vertical section padding: `py-16 sm:py-20` to `py-20 sm:py-28` |
| **Slide-over Drawers (`SheetFrame`)** | Standard `max-w-lg` (`512px`) / Wide `max-w-2xl` (`672px`), header `px-6 py-4`, body `px-6 py-5` | `animate-panel-in` (`180ms`) |
| **A4 Document Modals** | `max-w-[880px]` (`HojaTrabajoModal`, `PresupuestoModal`); A4 canvas `794 × 1123 px` (`210 × 297 mm` @ 96 dpi, padding `38px 45px`) | Scaled via `ResizeObserver`; `@page { size: A4; margin: 10mm 12mm; }` |

### 7.2 Element Spacing Scale (4 px Base Grid)

| Gap / Padding | Value | Standard Usage |
|---|---|---|
| **Tight inline** | `4px`–`6px` (`gap-1` / `gap-1.5`) | Icon + label in compact buttons, inline pills, metadata dot separators |
| **Standard inline** | `8px`–`12px` (`gap-2` / `gap-3`) | Button groups, filter controls, form field grids, status dot + label (`8px`) |
| **Card Header / Section Padding** | `px-5 py-4` (`20px × 16px`) | Standard card header & body padding (`p-5 sm:p-6` for feature/savings cards) |
| **KPI Card Padding & Grid Gap** | `p-4 sm:p-5`, grid `gap-3 sm:gap-4` | 2 cols on mobile, 4 cols on `lg:` (`RejillaDatos`) |
| **Day Subheader Strip** | `px-5 py-2.5` (`20px × 10px`) | Date group headings inside `.tarjeta` (`Inspecciones`, `Pedidos`, `Área de trabajo`) |
| **Density Modes (`Comfortable` vs `Compact`)** | Comfortable: `py-3.5` (`14px`) · Compact: `py-2.5` (`10px`) | User toggle in `Ajustes` (`density`), applied to table & list rows |
| **Header-to-Content Gap** | `24px` (`space-y-6`) | Uniform gap from `CabeceraPagina` CTA row to first `.tarjeta` container |
| **Sidebar Nav Groups** | `space-y-6` (`24px`) between groups, `pt-4` above `border-t`, `space-y-0.5` (`2px`) between nav items | Clean vertical rhythm across `Operaciones`, `Gestión`, `Sistema` |

---

## 8. Interactive Components & Patterns

### 8.1 Buttons & Strict Primary CTA Hierarchy

All buttons use `rounded-full` pill geometry, `font-semibold` (primary / tonal) or `font-medium` (secondary), `whitespace-nowrap`, `transition-colors`, and `cursor: pointer` (global base rule on `button:not(:disabled)`).

> **Strict Primary CTA Rule**: Solid `bg-[var(--brand)]` (`#111111`) is reserved exclusively for:
> 1. **Page Primary CTA** (`CabeceraPagina`),
> 2. **Modal / Drawer Primary Confirm**,
> 3. **Landing Hero CTA**, and
> 4. **A4 Document Print**.
>
> Repeating row actions, `FrictionNudgeCard` actions, `InlineTipView` actions, and active specialty/filter chips use **Tonal** or **Secondary** pills so every screen has a single unmistakable focal action.

| Variant | Height & Padding | Typography | Surface & Border | Hover State |
|---|---|---|---|---|
| **Landing Hero CTA** (`.btn-brand`) | `h-12` (`48px`), `px-7` (`28px`) | `15px`, `600` | `bg-[var(--brand)]` (`#111111`), `text-[var(--on-brand)]` | `bg-[var(--brand-hover)]` (`#333333`) |
| **Page Primary CTA / Modal Confirm** | `h-10`–`h-11` (`40px`–`44px`), `px-5`–`px-6`, `gap-2` | `14px`, `600` | `bg-[var(--brand)]`, `text-[var(--on-brand)]` | `bg-[var(--brand-hover)]` |
| **Tonal Pill (Alerts / Active Chips / Emphasized Row Action)** | `h-8`–`h-9` (`32px`–`36px`), `px-3.5`–`px-4` | `13px`, `600` | `bg-[var(--accent-soft)]`, `border-[var(--field-border)]`, `text-[var(--ink)]` | `bg-[var(--line)]` |
| **Toolbar / Inline Secondary Pill** (`claseBotonSecundario`) | `h-8`–`h-9` (`32px`–`36px`), `px-3.5`, `gap-1.5` | `13px`, `500` | `bg-[var(--surface)]`, `border-[var(--field-border)]` or `border-[var(--line)]`, `text-[var(--ink)]` / `text-[var(--ink-secondary)]` | `bg-[var(--surface-hover)]`, `text-[var(--ink)]` |
| **Icon Button** | `p-1.5` (`28px`–`32px` desktop; add `data-compact-control` for small inline icons on mobile) | Icon `w-4 h-4` | Transparent, `text-[var(--muted)]` | `bg-[var(--surface-subtle)]`, `text-[var(--ink)]` (or `text-[var(--st-late)]` for delete) |

### 8.2 Canonical View Tabs (`UnderlineTabs`)

- **`UnderlineTabs` (`role="tablist"`)**: Canonical navigation tabs for views and sections — flat bottom-border bar (`border-b border-[var(--line)]`), active tab marked by a crisp `2px` `--ink` underline and `font-semibold text-[var(--ink)]`, inactive tabs in `text-[var(--muted)] hover:text-[var(--ink)]`, optional tabular counter suffix (`font-data text-[12px] text-[var(--faint)]`).
- Compact pill toggles remain limited to small inline binary switches (such as `DateSortToggle` or A4 document mode toggles).

### 8.3 Form Controls, Checkboxes & Validation

- **Text / Date / Number Inputs (`inputCls`)**: `h-9` (`36px`, `h-10` in landing auth), `px-3`, `rounded-[var(--radius-control)]` (`8px`), `border border-[var(--field-border)]`, `bg-[var(--surface)]`, `text-[14px] text-[var(--ink)] placeholder:text-[var(--faint)]`. WebKit native search cancel buttons are cleared globally so custom clear icons never double up.
- **Native `<select>`**: `appearance: none` with custom SVG chevron (`--select-chevron`, `16px × 16px`, `right 12px center`, `padding-right: 40px`).
- **Monochrome Checkbox (`src/components/Checkbox.tsx`)**: Shared accessible `16×16` (`rounded-[4px]`) primitive backed by a real `sr-only peer` `<input type="checkbox">` supporting `checked`, `indeterminate`, `disabled`, `label`, `ariaLabel`, and `stopPropagation`. Unchecked uses `--surface` + `1.5px --field-border` (hover `--ink`); checked/indeterminate uses `--brand` fill with `--on-brand` Lucide `Check`/`Minus` icon and `--accent` keyboard focus ring.
- **Validation**: `noValidate` on all `<form>` tags; custom inline error messages (`role="alert"`, `text-[12px] font-medium text-[var(--st-late)]`) + `border-[var(--st-late)]` in the active UI language (never browser default tooltips). Disabled submit buttons explain what field is missing beside them.

### 8.4 Status Indicators (`.status-led-pill`)

- **Zero background, zero border stroke** — clean `8px` circular dot (`--sig-ok`, `--sig-warn`, `--sig-act`, `--sig-late`) + `gap: 8px` + `text-[var(--ink)]` (`13px`, `500`; `14px` on mobile).
- Applied uniformly to all vehicle/order/part statuses, `"Mejor oferta"`, and `"Ahorras"` badges.

### 8.5 Spanish License Plate (`.matricula`)

- 3 sizes: `sm` (`--h: 20px`), `md` (`--h: 24px`), `lg` (`--h: 30px`).
- White body `#ffffff`, `1px solid #1c1d1a`, EU blue strip `#003399` (`width: calc(var(--h) * 0.46)`) with 12-star circle SVG & `E`, `Barlow Condensed` `600` (`calc(var(--h) * 0.92)`), `text-box: trim-both cap alphabetic`, `user-select: all`.

### 8.6 Motion & Transitions

| Animation / Transition | Timing | Easing | Usage |
|---|---|---|---|
| **Drawer Entrance (`.animate-panel-in`)** | `180ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | Slide-over `SheetFrame` (`translateX(18px) → 0`) |
| **View / Modal Fade (`.animate-fade-in`)** | `160ms` | `cubic-bezier(0.16, 1, 0.3, 1)` | Page views, modals, inline panels (`translateY(4px) → 0`) |
| **TipKit Reflow (`.tipkit-collapse`)** | `240ms` height / `180ms` opacity | `cubic-bezier(0.2, 0.8, 0.2, 1)` | `InlineTipView` & `FrictionNudgeCard` smooth layout reflow |
| **Landing Scroll Reveal (`RevealBlock`)** | `500ms` | `cubic-bezier(0.22, 1, 0.36, 1)` | Landing sections (`IntersectionObserver`, threshold `0.12`) |
| **Reduced Motion** | `animation: none; transition: none;` | — | Honored via `@media (prefers-reduced-motion: reduce)` and JS smooth scroll checks |

### 8.7 Mobile Ergonomics (`@media (max-width: 767px)`)

- **Minimum tap area**: Interactive `button`, `[role="button"]`, `[role="tab"]`, and pill links outside `.hoja-a4` enforce `min-height: 44px; min-width: 44px;`.
- **Compact control opt-out (`data-compact-control`)**: Small inline affordances (info hover triggers, inline source proofs, tip dismiss `X`, calendar mini-days) set `data-compact-control` (or `data-calendar-mini-day`) to opt out of `44px` inflation so headers and table rows never develop dead spacers.
- **Legibility**: Key status pills bump to `14px` on mobile; zero horizontal overflow verified at `360px`, `390px`, and `500px`.

---

## 9. Complete Component Inventory (43 Components)

### Layout & Navigation (6)
- [`Sidebar.tsx`](src/components/Sidebar.tsx) — Left nav rail (`248px` desktop sticky / `264px` mobile drawer), brand wordmark, grouped nav pills (`Operaciones`, `Gestión`, `Sistema`), plan switcher, operator badge, sign-out.
- [`TopBar.tsx`](src/components/TopBar.tsx) — `64px` sticky top bar with mobile menu trigger, active section title, global pill search bar, and interactive `Guía` button.
- [`CabeceraPagina.tsx`](src/components/CabeceraPagina.tsx) — Unified page header (H1 + description + toolbar row + right-aligned `h-11 px-6` primary CTA) + `claseBotonSecundario`.
- [`IconosNav.tsx`](src/components/IconosNav.tsx) — Custom dual-state SVG navigation icons (stroke when inactive, filled when active).
- [`DateSortToggle.tsx`](src/components/DateSortToggle.tsx) — `36px` pill toggle (`Más recientes primero` / `Más antiguos primero`).
- [`InteractiveTour.tsx`](src/components/InteractiveTour.tsx) — Guided product tour overlay (manual trigger via `Guía`).

### Core Application Views (8)
- [`InicioView.tsx`](src/components/InicioView.tsx) — Workshop overview: 4 KPI `TarjetaDato` cards, "Requiere atención hoy", "Listos para entregar", and "Coches en el taller" pipeline.
- [`InspeccionesView.tsx`](src/components/InspeccionesView.tsx) — Date-grouped inspections, multi-supplier quote comparison radio cards, inline part/quote editor, intake damage photos strip + lightbox, live parts total bar + budget PDF trigger.
- [`PedidosView.tsx`](src/components/PedidosView.tsx) — Compact single-line KPI strip, collapsible filter popover, `Pendientes de enviar / En camino / Con retraso / Recibidos / Todos` tabs, vehicle-grouped order rows, WhatsApp send + confirmation flow, month archive.
- [`TrabajosView.tsx`](src/components/TrabajosView.tsx) — Date-grouped body/paint & mechanical work orders inside `.tarjeta`, department tabs, technician role chips, finish guard with WhatsApp notify.
- [`CalendarioView.tsx`](src/components/CalendarioView.tsx) — Year / Month / Week / Day Europe/Madrid 24h calendar with appointments & workshop notes.
- [`AnalisisView.tsx`](src/components/AnalisisView.tsx) — Period filters, 4 KPI cards, accounting spend breakdown, monthly spend trend, `SupplierSavingsCard`, auto-scrolling collapsible Supplier / Car Part / Worker Monthly Statistics sections + CSV export.
- [`AjustesView.tsx`](src/components/AjustesView.tsx) — Workshop profile, language (`ES/EN`), theme (`stone/carbon`), density (`comfortable/compact`), hints toggle, workshop type & roles config, supplier directory, JSON backup export/restore.
- [`SoporteView.tsx`](src/components/SoporteView.tsx) — Workshop support request form, FAQ, and legal page links.

### Modals, Drawers & Printable A4 Documents (6)
- [`Sheets.tsx`](src/components/Sheets.tsx) — Shared `SheetFrame` slide-over drawer + `NewInspectionSheet`, `NewOrderSheet`, `HojaTrabajoSheet`, `NewCitaSheet`.
- [`VehiculoSheet.tsx`](src/components/VehiculoSheet.tsx) — Unified vehicle dossier drawer (key/parking zone, photos, inspection, orders, work orders, appointments, WhatsApp/SMS updates).
- [`PeritacionImportSheet.tsx`](src/components/PeritacionImportSheet.tsx) — Audatex / GT Motive PDF appraisal importer.
- [`HojaTrabajoModal.tsx`](src/components/HojaTrabajoModal.tsx) — Pure white A4 Work Order modal (`Hoja` / `Documento` tabs, `18`-panel list + `CarDiagram`, `html-to-image` + `jsPDF` download, print).
- [`PresupuestoModal.tsx`](src/components/PresupuestoModal.tsx) — Pure white A4 Parts Budget modal (`Cliente` / `Interno` toggle, editable PDF note, itemized VAT breakdown, PDF download, print).
- [`salidaSegura.tsx`](src/components/salidaSegura.tsx) — Unsaved-changes confirmation guard for drawers.

### Data Display, Inputs & Domain Primitives (12)
- [`Checkbox.tsx`](src/components/Checkbox.tsx) — Accessible monochrome `16×16` checkbox primitive supporting `indeterminate`, `disabled`, `label`, and `stopPropagation`.
- [`TarjetaDato.tsx`](src/components/TarjetaDato.tsx) — KPI card + hover proof detail + `RejillaDatos` 2→4 col grid.
- [`Matricula.tsx`](src/components/Matricula.tsx) — Authentic Spanish EU license plate badge (`sm` / `md` / `lg`).
- [`CarDiagram.tsx`](src/components/CarDiagram.tsx) & [`dibujoCoche.ts`](src/components/dibujoCoche.ts) — Interactive / printable 18-panel vertical car SVG schematic.
- [`SupplierSavingsCard.tsx`](src/components/SupplierSavingsCard.tsx) — Best supplier by discounts + savings vs. subscription payback card with formula tooltip.
- [`PiezasPorMes.tsx`](src/components/PiezasPorMes.tsx) — 12-month interactive bar chart per worker or whole workshop (synced with monthly table).
- [`PayrollSection.tsx`](src/components/PayrollSection.tsx) — Configurable technician piecework/role rate calculator.
- [`PlateAutocomplete.tsx`](src/components/PlateAutocomplete.tsx) — Spanish plate formatter, validator, and live known-vehicle autocomplete.
- [`SupplierAutocomplete.tsx`](src/components/SupplierAutocomplete.tsx) — Supplier directory autocomplete input.
- [`TechnicianSelect.tsx`](src/components/TechnicianSelect.tsx) — Role technician selector with inline quick-add.

### TipKit Guidance System (6 — `src/tipkit/`)
- [`TipKitProvider.tsx`](src/tipkit/TipKitProvider.tsx) & [`tips.ts`](src/tipkit/tips.ts) — Contextual tip eligibility, dismissal & 48h snooze state.
- [`InlineTipView.tsx`](src/tipkit/InlineTipView.tsx) — Calm recessed inline tip (`--surface-subtle`, `var(--radius-panel)`, secondary action pill).
- [`FrictionNudgeCard.tsx`](src/tipkit/FrictionNudgeCard.tsx) — Max-1-per-view urgent blocker card (`var(--radius-card)`, `8px` `--sig-late` dot, tonal primary pill + 48h snooze).
- [`HoverGroundHint.tsx`](src/tipkit/HoverGroundHint.tsx) — `ContainerHoverInfo` & `SourceProofHint` portal-mounted floating provenance popovers (`z-index: 60`, viewport-clamped & auto-flipped).

### Marketing, Billing & Legal (6)
- [`LandingPage.tsx`](src/components/LandingPage.tsx) — Sticky header, `RevealBlock` sections, pricing cards (`Basic 19 €` / `Pro 39 €`), auth sign-in/sign-up modal with required terms acceptance, footer.
- [`LandingHero.tsx`](src/components/LandingHero.tsx) — 2-column hero + 3-supplier proof dossier card + 3 proof metrics bar.
- [`KeyArgumentsSection.tsx`](src/components/KeyArgumentsSection.tsx) — Value arguments & full car lifecycle visual cards.
- [`WorkflowShowcase.tsx`](src/components/WorkflowShowcase.tsx) — Interactive multi-step app workflow showcase.
- [`LiveAppPreviewFrame.tsx`](src/components/LiveAppPreviewFrame.tsx) — Framed live app preview widget.
- [`PaymentScreen.tsx`](src/components/PaymentScreen.tsx) & [`LegalPage.tsx`](src/components/LegalPage.tsx) — Plan checkout & `/aviso-legal`, `/privacidad`, `/cookies`, `/condiciones` pages.
