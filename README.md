# Bielify — Gestión integral del taller

Aplicación web React + TypeScript + Vite para talleres mecánicos y de carrocería, conectada a **Supabase** (autenticación y sincronización en tiempo real entre dispositivos) e importación de peritaciones PDF/imagen asistida por **Gemini**.

## Módulos incluidos

- **Portada pública y planes (`LandingPage`, `PaymentScreen`)** — bilingüe ES/EN, planes Starter y Pro.
- **Inicio** — resumen diario de alertas, vehículos en curso, entregas y citas.
- **Inspecciones** — fichas por matrícula, comparador de presupuestos de proveedores e **Importador de peritaciones PDF/imagen**.
- **Pedidos** — seguimiento de piezas pedidas y recibidas, avisos de retraso y reclamación por WhatsApp.
- **Hojas de trabajo** — diagrama interactivo del vehículo (`CarDiagram`) con acciones de chapa/pintura por panel.
- **Calendario** — agenda de citas del taller con paso directo a inspección.
- **Análisis (Pro)** — métricas de margen, gasto por proveedor y exportación a CSV.
- **Ajustes** — 3 paletas visuales (`Warm Stone`, `Precision Slate`, `Garage Carbon`), densidad de tablas, idioma ES/EN, operario, sincronización Supabase y copias de seguridad con restauración.

## Base de datos (Supabase)

La app es 100% compatible con las tablas existentes del proyecto:
- `pedido_items`, `inspeccion_items`, `hojas_trabajo`, `proveedores`, `backups`
- Opcional (nuevas columnas y citas de calendario): ejecuta [`supabase-upgrade-3.sql`](supabase-upgrade-3.sql) en **Supabase → SQL Editor**.

Si no hay sesión iniciada, puedes probar toda la interfaz en **modo demo local** (guardado en el navegador).

## Desarrollo local

```bash
npm install
npm run dev       # Express + Vite (incluye /api/peritaciones/parse si defines GEMINI_API_KEY)
npm run lint      # Verificación TypeScript
npm run build     # Genera dist/ para producción
```

## Despliegue en GitHub Pages

El repositorio incluye [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml). En **GitHub → Settings → Pages**, selecciona **Source: GitHub Actions** para publicar automáticamente `dist/` en cada push a `main`.
