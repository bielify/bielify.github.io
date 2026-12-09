import React from 'react';

/*
 * Placa de matrícula española (formato europeo, 520 × 110 mm):
 * fondo blanco, marco negro fino, caracteres negros y, a la izquierda,
 * la franja azul de la UE con el círculo de 12 estrellas amarillas y la «E».
 */

type Tamano = 'sm' | 'md' | 'lg';

// 12 estrellas de 5 puntas en círculo (viewBox -10..10)
const ESTRELLAS = (() => {
  const estrella = (cx: number, cy: number, r: number) => {
    const pts: string[] = [];
    for (let k = 0; k < 10; k++) {
      const radio = k % 2 === 0 ? r : r * 0.42;
      const a = -Math.PI / 2 + (k * Math.PI) / 5;
      pts.push(`${(cx + radio * Math.cos(a)).toFixed(2)},${(cy + radio * Math.sin(a)).toFixed(2)}`);
    }
    return `M${pts.join('L')}Z`;
  };
  let d = '';
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    d += estrella(7 * Math.sin(a), -7 * Math.cos(a), 1.9);
  }
  return d;
})();

// «1234ABC», «1234 ABC» o «1234-ABC» → ['1234', 'ABC'] con el hueco de la placa real
function partes(valor: string): string[] {
  const limpio = valor.trim().toUpperCase();
  const m = limpio.match(/^(\d{4})[\s-]*([A-Z]{3})$/);
  return m ? [m[1], m[2]] : [limpio];
}

export const Matricula: React.FC<{
  valor: string;
  tamano?: Tamano;
  className?: string;
}> = ({ valor, tamano = 'md', className = '' }) => (
  <span
    className={`matricula matricula--${tamano} ${className}`}
    translate="no"
    title={valor}
  >
    <span className="matricula__ue" aria-hidden="true">
      <svg viewBox="-10 -10 20 20">
        <path d={ESTRELLAS} fill="#FFCC00" />
      </svg>
      <span>E</span>
    </span>
    <span className="matricula__num">
      {partes(valor).map((p, i) => (
        <span key={i}>{p}</span>
      ))}
    </span>
  </span>
);
