import React from 'react';
import { NavSection } from '../types/bielify';

/*
 * Iconos propios del menú lateral (los de la primera versión de Bielify).
 * Trazo de línea; la sección abierta se rellena (.ic-f) y los detalles
 * interiores (.ic-in) pasan al color de fondo para que se sigan viendo.
 */

const Svg: React.FC<{ activo: boolean; children: React.ReactNode }> = ({
  activo,
  children,
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={`nav-ic w-5 h-5 shrink-0${activo ? ' nav-ic--activo' : ''}`}
  >
    {children}
  </svg>
);

const RUEDA =
  'M12.00 2.45L12.61 2.62L13.17 3.10L13.64 3.76L14.03 4.44L14.38 4.99L14.77 5.30L15.27 5.36L15.91 5.22L16.67 5.02L17.46 4.88L18.20 4.94L18.75 5.25L19.06 5.80L19.12 6.54L18.98 7.33L18.78 8.09L18.64 8.73L18.70 9.23L19.01 9.62L19.56 9.97L20.24 10.36L20.90 10.83L21.38 11.39L21.55 12.00L21.38 12.61L20.90 13.17L20.24 13.64L19.56 14.03L19.01 14.38L18.70 14.77L18.64 15.27L18.78 15.91L18.98 16.67L19.12 17.46L19.06 18.20L18.75 18.75L18.20 19.06L17.46 19.12L16.67 18.98L15.91 18.78L15.27 18.64L14.77 18.70L14.38 19.01L14.03 19.56L13.64 20.24L13.17 20.90L12.61 21.38L12.00 21.55L11.39 21.38L10.83 20.90L10.36 20.24L9.97 19.56L9.62 19.01L9.23 18.70L8.73 18.64L8.09 18.78L7.33 18.98L6.54 19.12L5.80 19.06L5.25 18.75L4.94 18.20L4.88 17.46L5.02 16.67L5.22 15.91L5.36 15.27L5.30 14.77L4.99 14.38L4.44 14.03L3.76 13.64L3.10 13.17L2.62 12.61L2.45 12.00L2.62 11.39L3.10 10.83L3.76 10.36L4.44 9.97L4.99 9.62L5.30 9.23L5.36 8.73L5.22 8.09L5.02 7.33L4.88 6.54L4.94 5.80L5.25 5.25L5.80 4.94L6.54 4.88L7.33 5.02L8.09 5.22L8.73 5.36L9.23 5.30L9.62 4.99L9.97 4.44L10.36 3.76L10.83 3.10L11.39 2.62ZM12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z';

export const IconoNav: React.FC<{ seccion: NavSection; activo: boolean }> = ({
  seccion,
  activo,
}) => {
  switch (seccion) {
    case 'inicio':
      return (
        <Svg activo={activo}>
          <path
            className="ic-f"
            d="M3.5 10.4 11.4 4a1 1 0 0 1 1.2 0l7.9 6.4V20a1 1 0 0 1-1 1H15v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5H4.5a1 1 0 0 1-1-1Z"
          />
        </Svg>
      );
    case 'inspecciones':
      return (
        <Svg activo={activo}>
          <path
            className="ic-f"
            d="M16 4h1.5A2.5 2.5 0 0 1 20 6.5v13a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 19.5v-13A2.5 2.5 0 0 1 6.5 4H8"
          />
          <rect x="8" y="2" width="8" height="4" rx="1.5" />
          <path className="ic-in" d="m9 14 2 2 4-4" />
        </Svg>
      );
    case 'pedidos':
      return (
        <Svg activo={activo}>
          <path
            className="ic-f"
            d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"
          />
          <path className="ic-in" d="M12 22V12M3.3 7l8.7 5 8.7-5M7.5 4.27l9 5.15" />
        </Svg>
      );
    case 'trabajos':
      return (
        <Svg activo={activo}>
          <g transform="translate(2.6 2.2) scale(.84)" strokeWidth={2.4}>
            <path
              className="ic-f"
              d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"
            />
          </g>
          <path
            d="M4.2 1.8Q4.2 4.4 6.8 4.4Q4.2 4.4 4.2 7Q4.2 4.4 1.6 4.4Q4.2 4.4 4.2 1.8Z"
            fill="currentColor"
            strokeWidth={1}
          />
          <path
            d="M17.6 17.6Q17.6 19.8 19.8 19.8Q17.6 19.8 17.6 22Q17.6 19.8 15.4 19.8Q17.6 19.8 17.6 17.6Z"
            fill="currentColor"
            strokeWidth={1}
          />
        </Svg>
      );
    case 'calendario':
      return (
        <Svg activo={activo}>
          <rect className="ic-f" x="3.5" y="5" width="17" height="15.5" rx="3.5" />
          <path className="ic-in" d="M3.5 10h17" />
          <path d="M8 3v4M16 3v4" />
        </Svg>
      );
    case 'analisis':
      return (
        <Svg activo={activo}>
          <g strokeWidth={1.7}>
            <rect className="ic-f" x="1.35" y="14" width="3.3" height="7" rx="1" />
            <rect className="ic-f" x="7.35" y="3" width="3.3" height="18" rx="1" />
            <rect className="ic-f" x="13.35" y="10.5" width="3.3" height="10.5" rx="1" />
            <rect className="ic-f" x="19.35" y="7" width="3.3" height="14" rx="1" />
          </g>
        </Svg>
      );
    case 'soporte':
      return (
        <Svg activo={activo}>
          <circle className="ic-f" cx="12" cy="12" r="9" />
          <path
            className="ic-in"
            d="M9.5 9.25a2.6 2.6 0 0 1 5.05.85c0 1.75-2.55 2.25-2.55 3.4"
          />
          <path className="ic-in" d="M12 17h.01" strokeWidth={2.4} />
        </Svg>
      );
    case 'ajustes':
    default:
      return (
        <Svg activo={activo}>
          <path className="ic-f" fillRule="evenodd" d={RUEDA} />
        </Svg>
      );
  }
};
