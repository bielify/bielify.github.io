/*
 * El dibujo del coche de las hojas de trabajo (el de la primera versión de Bielify).
 *
 * Coche "desplegado" en un lienzo de 1004 × 700: vista de arriba en el centro
 * (morro a la izquierda), el lado derecho encima (ruedas hacia fuera), el lado
 * izquierdo debajo, el frontal a la izquierda y la trasera a la derecha.
 * Dibujo propio, solo líneas. Cada pieza puede aparecer en varias vistas.
 */

export const DIB_W = 1004;
export const DIB_H = 700;

type Pt = [number, number];
export interface P {
  x: number;
  y: number;
}

/** Piezas del dibujo, en orden de pintado (los retrovisores, encima de las puertas). */
export const ZONAS_DIBUJO = [
  'paragolpes-del',
  'capo',
  'techo',
  'porton',
  'paragolpes-tras',
  'aleta-del-der',
  'puerta-del-der',
  'puerta-tras-der',
  'aleta-tras-der',
  'estribo-der',
  'aleta-del-izq',
  'puerta-del-izq',
  'puerta-tras-izq',
  'aleta-tras-izq',
  'estribo-izq',
  'retrovisor-der',
  'retrovisor-izq',
] as const;

export interface ZonaDibujo {
  formas: P[][];
  deco: { pts: P[]; cerrado: boolean }[];
  num: P;
}
export type DecoDibujo =
  | { c: P; r: number }
  | { pts: P[]; cerrado: boolean; suave: boolean };

export interface RotuloDibujo {
  es: string;
  en: string;
  h: { x: number; y: number; a: 'start' | 'middle' | 'end' };
  v: { x: number; y: number; a: 'start' | 'middle' | 'end' };
}

function arco(cx: number, cy: number, r: number, desde: number, hasta: number, n: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = ((desde + ((hasta - desde) * i) / n) * Math.PI) / 180;
    pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
  }
  return pts;
}

function bz(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    pts.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return pts;
}

export const DIB = (() => {
  // Cada vista tiene sus medidas (lateral: largo 0–602, techo arriba y suelo
  // en 170; frente y detrás: ancho 0–230) y se coloca en el lienzo con su giro.
  const V = {
    der: ([x, y]: Pt): P => ({ x: 200 + x, y: 190 - y }), // volteado: ruedas arriba
    izq: ([x, y]: Pt): P => ({ x: 200 + x, y: 510 + y }),
    arriba: ([x, y]: Pt): P => ({ x: 200 + x, y: 235 + y }), // y = 0 es el lado derecho
    frente: ([x, y]: Pt): P => ({ x: 170 - y, y: 235 + x }), // x = 0 es el lado derecho
    detras: ([x, y]: Pt): P => ({ x: 832 + y, y: 465 - x }), // x = 0 es el lado izquierdo
  };
  type Vista = (p: Pt) => P;
  const espejoY = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x, 230 - y]);
  const espejoX = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [230 - x, y]);

  // Lateral (morro a la izquierda): capó, parabrisas, techo, luneta y maletero.
  const PERFIL: Pt[] = ([] as Pt[]).concat(
    bz([44, 79], [90, 70], [150, 62], [192, 62], 10),
    bz([192, 62], [222, 42], [250, 20], [276, 14], 10).slice(1),
    bz([276, 14], [320, 8], [380, 8], [422, 16], 10).slice(1),
    bz([422, 16], [462, 26], [500, 50], [528, 62], 10).slice(1),
    [[578, 66]]
  );
  const alturaPerfil = (x: number) => {
    for (let i = 1; i < PERFIL.length; i++) {
      const a = PERFIL[i - 1];
      const b = PERFIL[i];
      if (x >= a[0] && x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
    }
    return PERFIL[PERFIL.length - 1][1];
  };
  const perfil = (xa: number, xb: number): Pt[] =>
    ([[xa, alturaPerfil(xa)]] as Pt[]).concat(
      PERFIL.filter((p) => p[0] > xa && p[0] < xb),
      [[xb, alturaPerfil(xb)]]
    );
  // Ventanilla: el perfil metido hacia dentro, cortada por la línea de cintura.
  function ventana(xa: number, xb: number, d: number, cintura: number): Pt[] {
    const pts = perfil(xa - 24, xb + 24);
    const off = pts
      .map((p, i): Pt => {
        const a = pts[Math.max(0, i - 1)];
        const b = pts[Math.min(pts.length - 1, i + 1)];
        const tx = b[0] - a[0];
        const ty = b[1] - a[1];
        const L = Math.hypot(tx, ty) || 1;
        return [p[0] - (ty / L) * d, p[1] + (tx / L) * d];
      })
      .filter((p) => p[0] >= xa && p[0] <= xb && p[1] < cintura);
    return ([[off[0][0], cintura]] as Pt[]).concat(off, [[off[off.length - 1][0], cintura]]);
  }
  const RD: Pt = [110, 128];
  const RT: Pt = [490, 128];
  const arcoRueda = (c: Pt) => arco(c[0], c[1], 48, 27, -207, 18);
  // La puerta trasera termina en x = 452 y, como en un coche de verdad, su
  // esquina de abajo va recortada siguiendo el paso de rueda.
  const CORTE_PUERTA = 452;
  const angCorte = -180 + (Math.acos((RT[0] - CORTE_PUERTA) / 48) * 180) / Math.PI; // ≈ -142°
  const pasoTrasPuerta = arco(RT[0], RT[1], 48, angCorte, -207, 10); // del corte hasta el estribo
  const pasoTrasAleta = arco(RT[0], RT[1], 48, 27, angCorte, 16); // de atrás hasta el corte
  const LADO: Record<string, Pt[]> = {
    'paragolpes-del': bz([44, 79], [22, 80], [6, 90], [3, 108], 8).concat([
      [2, 128],
      [5, 146],
      [14, 156],
      [44, 156],
    ]),
    'aleta-del': perfil(44, 200).concat([[200, 150]], arcoRueda(RD), [[44, 150]]),
    'puerta-del': perfil(200, 345).concat([
      [345, 150],
      [200, 150],
    ]),
    'puerta-tras': perfil(345, CORTE_PUERTA).concat(pasoTrasPuerta, [[345, 150]]),
    'aleta-tras': perfil(CORTE_PUERTA, 578).concat(
      [
        [582, 92],
        [582, 150],
      ],
      pasoTrasAleta
    ),
    'paragolpes-tras': bz([582, 92], [594, 93], [601, 100], [602, 114], 8).concat([
      [602, 144],
      [596, 156],
      [582, 156],
    ]),
    estribo: [
      [154, 150],
      [447, 150],
      [442, 161],
      [158, 161],
    ],
    retrovisor: [
      [194, 56],
      [216, 50],
      [226, 60],
      [222, 72],
      [202, 74],
    ],
  };
  const LADO_DECO: [string, Pt[], boolean?][] = [
    ['puerta-del', ventana(208, 338, 8, 62)],
    ['puerta-tras', ventana(352, 445, 8, 62)],
    ['aleta-tras', ventana(460, 530, 8, 58)],
    ['paragolpes-del', [[16, 94], [40, 87], [42, 99], [18, 103]]],
    ['paragolpes-del', [[8, 134], [40, 134]], false],
    ['aleta-tras', [[560, 72], [576, 72], [578, 88], [560, 86]]],
    ['paragolpes-tras', [[588, 140], [600, 140]], false],
    ['puerta-del', [[300, 80], [322, 80], [322, 85], [300, 85]]],
    ['puerta-tras', [[398, 80], [420, 80], [420, 85], [398, 85]]],
  ];
  // Vista de arriba, mitad derecha (la izquierda es su reflejo).
  const qz = (a: Pt, c: Pt, b: Pt) =>
    bz(
      a,
      [a[0] + ((c[0] - a[0]) * 2) / 3, a[1] + ((c[1] - a[1]) * 2) / 3],
      [b[0] + ((c[0] - b[0]) * 2) / 3, b[1] + ((c[1] - b[1]) * 2) / 3],
      b,
      10
    );
  const ARRIBA: Record<string, Pt[]> = {
    'paragolpes-del': ([[44, 12], [20, 18], [8, 40], [3, 115], [8, 190], [20, 212], [44, 218], [44, 206]] as Pt[]).concat(
      qz([44, 206], [30, 115], [44, 24]).slice(1)
    ),
    capo: ([[44, 24], [196, 32]] as Pt[]).concat(
      qz([196, 32], [180, 115], [196, 198]).slice(1),
      qz([44, 206], [30, 115], [44, 24]).slice(0, -1)
    ),
    techo: ([[256, 42], [430, 42]] as Pt[]).concat(
      qz([430, 42], [442, 115], [430, 188]).slice(1),
      qz([256, 188], [244, 115], [256, 42]).slice(0, -1)
    ),
    porton: ([[478, 36], [576, 30]] as Pt[]).concat(
      qz([576, 30], [588, 115], [576, 200]).slice(1),
      qz([478, 194], [490, 115], [478, 36]).slice(0, -1)
    ),
    'paragolpes-tras': ([[576, 14], [590, 20], [599, 46], [601, 115], [599, 184], [590, 210], [576, 216], [576, 200]] as Pt[]).concat(
      qz([576, 200], [588, 115], [576, 30]).slice(1)
    ),
  };
  const ARRIBA_LADO: Record<string, Pt[]> = {
    'aleta-del': [[44, 12], [196, 9], [196, 32], [44, 24]],
    'puerta-del': [[196, 9], [345, 9], [345, 42], [256, 42], [196, 32]],
    'puerta-tras': [[345, 9], [450, 10], [450, 39.5], [430, 42], [345, 42]],
    'aleta-tras': [[450, 10], [576, 14], [576, 30], [478, 36], [450, 39.5]],
    retrovisor: [[200, 9], [206, -6], [226, -8], [224, 9]],
  };
  // De frente y por detrás.
  const RUEDA_FT: Pt[] = [[20, 156], [46, 156], [46, 166], [42, 170], [24, 170], [20, 166]];
  const ESPEJO_FT: Pt[] = [[-12, 50], [12, 52], [14, 68], [-10, 72]];
  const CABINA: Pt[] = [[28, 66], [60, 14], [170, 14], [202, 66]];

  const zonas: Record<string, ZonaDibujo> = {};
  ZONAS_DIBUJO.forEach((id) => {
    zonas[id] = { formas: [], deco: [], num: { x: 0, y: 0 } };
  });
  const deco: DecoDibujo[] = [];
  const forma = (id: string, vista: Vista, pts: Pt[]) => zonas[id].formas.push(pts.map(vista));
  const adorno = (id: string, vista: Vista, pts: Pt[], cerrado?: boolean) =>
    zonas[id].deco.push({ pts: pts.map(vista), cerrado: cerrado !== false });
  const linea = (vista: Vista, pts: Pt[], cerrado = false, suave = false) =>
    deco.push({ pts: pts.map(vista), cerrado, suave });
  const rueda = (vista: Vista, c: Pt) => {
    const p = vista(c);
    deco.push({ c: p, r: 40 }, { c: p, r: 25 }, { c: p, r: 6 });
  };

  (['der', 'izq'] as const).forEach((s) => {
    const v = V[s];
    const id = (k: string) => (['paragolpes-del', 'paragolpes-tras'].includes(k) ? k : `${k}-${s}`);
    Object.keys(LADO).forEach((k) => forma(id(k), v, LADO[k]));
    LADO_DECO.forEach(([k, pts, cerrado]) => adorno(id(k), v, pts, cerrado));
    rueda(v, RD);
    rueda(v, RT);
    linea(v, [[-20, 170], [620, 170]]); // el suelo
  });

  Object.keys(ARRIBA).forEach((k) => forma(k, V.arriba, ARRIBA[k]));
  Object.keys(ARRIBA_LADO).forEach((k) => {
    forma(`${k}-der`, V.arriba, ARRIBA_LADO[k]);
    forma(`${k}-izq`, V.arriba, espejoY(ARRIBA_LADO[k]));
  });
  linea(V.arriba, qz([204, 40], [188, 115], [204, 190]).concat(qz([248, 182], [238, 115], [248, 48])), true, true); // parabrisas
  linea(V.arriba, qz([436, 47], [448, 115], [436, 183]).concat(qz([472, 188], [484, 115], [472, 42])), true, true); // luneta

  forma('capo', V.frente, [[16, 66], [214, 66], [218, 82], [12, 82]]);
  forma('paragolpes-del', V.frente, [[12, 82], [218, 82], [220, 96], [220, 146], [212, 156], [18, 156], [10, 146], [10, 96]]);
  forma('retrovisor-der', V.frente, ESPEJO_FT);
  forma('retrovisor-izq', V.frente, espejoX(ESPEJO_FT));
  const faro: Pt[] = [[18, 88], [64, 88], [60, 100], [20, 100]];
  adorno('paragolpes-del', V.frente, faro);
  adorno('paragolpes-del', V.frente, espejoX(faro));
  adorno('paragolpes-del', V.frente, [[80, 90], [150, 90], [146, 108], [84, 108]]);
  adorno('paragolpes-del', V.frente, [[97, 116], [133, 116], [133, 126], [97, 126]]);
  adorno('paragolpes-del', V.frente, [[62, 134], [168, 134], [164, 146], [66, 146]]);
  linea(V.frente, CABINA);
  linea(V.frente, [[40, 62], [66, 20], [164, 20], [190, 62]], true, true);
  linea(V.frente, RUEDA_FT, true);
  linea(V.frente, espejoX(RUEDA_FT), true);

  forma('porton', V.detras, [[16, 66], [214, 66], [218, 96], [12, 96]]);
  forma('paragolpes-tras', V.detras, [[12, 96], [218, 96], [220, 104], [220, 146], [212, 156], [18, 156], [10, 146], [10, 104]]);
  forma('retrovisor-izq', V.detras, ESPEJO_FT);
  forma('retrovisor-der', V.detras, espejoX(ESPEJO_FT));
  const piloto: Pt[] = [[20, 72], [56, 72], [54, 88], [18, 88]];
  adorno('porton', V.detras, piloto);
  adorno('porton', V.detras, espejoX(piloto));
  adorno('paragolpes-tras', V.detras, [[96, 108], [134, 108], [134, 120], [96, 120]]);
  adorno('paragolpes-tras', V.detras, [[22, 134], [46, 134]], false);
  adorno('paragolpes-tras', V.detras, [[184, 134], [208, 134]], false);
  adorno('paragolpes-tras', V.detras, [[64, 146], [166, 146]], false);
  linea(V.detras, CABINA);
  linea(V.detras, [[42, 62], [68, 22], [162, 22], [188, 62]], true, true);
  linea(V.detras, RUEDA_FT, true);
  linea(V.detras, espejoX(RUEDA_FT), true);

  // Dónde va el número de cada pieza marcada: en el centro de su forma más grande.
  const area = (pts: P[]) =>
    pts.reduce((s, p, i) => {
      const q = pts[(i + 1) % pts.length];
      return s + p.x * q.y - q.x * p.y;
    }, 0) / 2;
  const centro = (pts: P[]): P => {
    const a = area(pts);
    let cx = 0;
    let cy = 0;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const f = p.x * q.y - q.x * p.y;
      cx += (p.x + q.x) * f;
      cy += (p.y + q.y) * f;
    });
    return { x: cx / (6 * a), y: cy / (6 * a) };
  };
  Object.values(zonas).forEach((z) => {
    const mayor = z.formas.reduce((m, f) => (Math.abs(area(f)) > Math.abs(area(m)) ? f : m));
    z.num = centro(mayor);
  });
  // En las aletas el centro cae sobre la rueda: el número va al lado.
  (['der', 'izq'] as const).forEach((s) => {
    zonas[`aleta-del-${s}`].num = V[s]([174, 106]);
    zonas[`aleta-tras-${s}`].num = V[s]([553, 112]);
  });

  // Rótulos de cada vista, en horizontal (h) y en vertical (v, móvil).
  const rotulos: RotuloDibujo[] = [
    { es: 'LADO DERECHO', en: 'RIGHT SIDE', h: { x: 186, y: 108, a: 'end' }, v: { x: 595, y: 190, a: 'middle' } },
    { es: 'LADO IZQUIERDO', en: 'LEFT SIDE', h: { x: 186, y: 598, a: 'end' }, v: { x: 105, y: 190, a: 'middle' } },
    { es: 'DELANTE', en: 'FRONT', h: { x: 85, y: 500, a: 'middle' }, v: { x: 350, y: 190, a: 'middle' } },
    { es: 'DETRÁS', en: 'REAR', h: { x: 917, y: 500, a: 'middle' }, v: { x: 350, y: 830, a: 'middle' } },
  ];
  return { zonas, deco, rotulos };
})();
