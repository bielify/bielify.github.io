import React from 'react';

/*
 * Placa de matrícula española (formato europeo, 520 × 110 mm):
 * fondo blanco, marco negro fino, caracteres negros y, a la izquierda,
 * la franja azul de la UE (#003399) con las 12 estrellas doradas y la «E».
 */

type Tamano = 'sm' | 'md' | 'lg';

function formatPlate(raw: string): string {
  const clean = raw.trim().toUpperCase().replace(/\s+/g, ' ');
  const m = clean.match(/^(\d{4})[\s-]*([A-Z]{3})$/);
  return m ? `${m[1]} ${m[2]}` : clean;
}

const SIZE_CONFIG: Record<
  Tamano,
  {
    wrapper: string;
    band: string;
    stars: string;
    country: string;
    text: string;
  }
> = {
  sm: {
    wrapper: 'h-5 rounded-[3px]',
    band: 'w-[11px] py-[1.5px]',
    stars: 'w-[7px] h-[7px]',
    country: 'text-[6px]',
    text: 'px-1.5 text-[11px] tracking-[0.05em]',
  },
  md: {
    wrapper: 'h-6 rounded-[4px]',
    band: 'w-[13px] py-[2px]',
    stars: 'w-[8px] h-[8px]',
    country: 'text-[7px]',
    text: 'px-2 text-[13px] tracking-[0.06em]',
  },
  lg: {
    wrapper: 'h-8 rounded-[5px]',
    band: 'w-[16px] py-[2.5px]',
    stars: 'w-[10px] h-[10px]',
    country: 'text-[8.5px]',
    text: 'px-2.5 text-[16px] tracking-[0.07em]',
  },
};

const EU_STAR_ANGLES = Array.from({ length: 12 }, (_, i) => (i * 30 * Math.PI) / 180);

export const Matricula: React.FC<{
  valor: string;
  tamano?: Tamano;
  className?: string;
}> = ({ valor, tamano = 'md', className = '' }) => {
  const cfg = SIZE_CONFIG[tamano];
  const formatted = formatPlate(valor);

  return (
    <span
      className={`inline-flex items-stretch shrink-0 align-middle bg-white border border-[#1a1c1e] shadow-[0_1px_1px_rgba(0,0,0,0.08)] overflow-hidden select-all ${cfg.wrapper} ${className}`}
      translate="no"
      title={formatted}
      aria-label={`Matrícula ${formatted}`}
    >
      {/* Franja azul UE */}
      <span
        className={`flex flex-col items-center justify-between bg-[#003399] text-white shrink-0 select-none ${cfg.band}`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 16 16" className={`${cfg.stars} shrink-0`} fill="#FFCC00">
          {EU_STAR_ANGLES.map((rad, idx) => (
            <circle
              key={idx}
              cx={8 + 5.2 * Math.sin(rad)}
              cy={8 - 5.2 * Math.cos(rad)}
              r={1.05}
            />
          ))}
        </svg>
        <span className={`font-sans font-bold leading-none ${cfg.country}`}>E</span>
      </span>

      {/* Número de matrícula */}
      <span
        className={`inline-flex items-center justify-center font-plate font-bold text-[#111214] leading-none whitespace-nowrap uppercase tabular ${cfg.text}`}
      >
        {formatted}
      </span>
    </span>
  );
};
