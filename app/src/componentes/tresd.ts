import type { Articulacion, Pose, Punto } from './poses';

/**
 * Monito en 3D para ver cada ejercicio desde varias perspectivas.
 *
 * Ejes: X = lateral (negativo = lado "cercano" en la vista de lado), Y = vertical (hacia abajo,
 * igual que el SVG, piso en 188), Z = hacia adelante del cuerpo.
 *
 * Las animaciones están dibujadas en 2D (de lado o de frente). Para pasarlas a 3D se usa el largo
 * de cada hueso: si en el dibujo un hueso se ve más corto de lo que mide, la diferencia es
 * profundidad. En vista de lado esa profundidad va hacia afuera del cuerpo (brazos que se abren);
 * en vista de frente va hacia adelante (muslos al estar sentado, brazos al frente, torso inclinado).
 * No es perfecto, pero da una idea correcta del movimiento desde otros ángulos.
 */
export type P3 = [number, number, number];
export type Pose3 = Record<Articulacion, P3>;

/** Mitad del ancho del cuerpo en cada articulación (de lado a lado). */
const ANCHO: Partial<Record<Articulacion, number>> = { hom: 15, cod: 17, man: 15, cad: 9, rod: 9, tob: 9, pie: 9 };

/** Huesos que se pueden "levantar" a 3D: [padre, hijo, largo normal]. En orden de padre a hijo. */
const CADENAS: [Articulacion, Articulacion, number][] = [
  ['cad', 'hom', 54], ['hom', 'cod', 28], ['cod', 'man', 26], ['cad', 'rod', 40], ['rod', 'tob', 38], ['tob', 'pie', 13],
  ['cad2', 'hom2', 54], ['hom2', 'cod2', 28], ['cod2', 'man2', 26], ['cad2', 'rod2', 40], ['rod2', 'tob2', 38], ['tob2', 'pie2', 13],
];

const LEJANA: Record<string, Articulacion> = { hom: 'hom2', cod: 'cod2', man: 'man2', cad: 'cad2', rod: 'rod2', tob: 'tob2', pie: 'pie2' };
const BASE: Articulacion[] = ['hom', 'cod', 'man', 'cad', 'rod', 'tob', 'pie'];

const dist = (a: Punto, b: Punto) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** El lado lejano tal como lo definió la pose (o igual al cercano si no lo definió). */
function lado2(p: Pose, k: Articulacion): Punto {
  return p[LEJANA[k]] ?? p[k]!;
}

/** Largo real de cada hueso: el mayor entre el normal y el que se ve en cualquiera de las dos poses. */
function largos(a: Pose, b: Pose): Map<string, number> {
  const m = new Map<string, number>();
  for (const [x, y, normal] of CADENAS) {
    const pa = (p: Pose, k: Articulacion) => (k.endsWith('2') ? lado2(p, k.slice(0, -1) as Articulacion) : p[k]!);
    m.set(x + y, Math.max(normal, dist(pa(a, x), pa(a, y)), dist(pa(b, x), pa(b, y))));
  }
  return m;
}

/** Convierte una pose 2D a 3D. `frente` indica cómo está dibujada la original. */
export function a3D(p: Pose, frente: boolean, l: Map<string, number>): Pose3 {
  const r = {} as Pose3;
  for (const k of BASE) {
    const c = p[k]!;
    const f = lado2(p, k);
    if (frente) {
      r[k] = [c[0] - 100, c[1], 0];
      r[LEJANA[k]] = [f[0] - 100, f[1], 0];
    } else {
      let w = ANCHO[k] ?? 0;
      // Al doblar la cadera (sentadilla, sentado) las rodillas se abren un poco hacia afuera.
      if (k === 'rod') w += 8 * Math.min(1, Math.max(0, (c[0] - p.cad[0]) / 30));
      r[k] = [-w, c[1], c[0] - 100];
      r[LEJANA[k]] = [w, f[1], f[0] - 100];
    }
  }
  // Profundidad que falta según el largo de cada hueso (de padre a hijo, acumulando).
  const original = (k: Articulacion): Punto => (k.endsWith('2') ? lado2(p, k.slice(0, -1) as Articulacion) : p[k]!);
  for (const [padre, hijo] of CADENAS) {
    const L = l.get(padre + hijo)!;
    const visto = dist(original(padre), original(hijo));
    if (visto > 0.9 * L) continue;
    const extra = Math.sqrt(L * L - visto * visto);
    const lejano = hijo.endsWith('2');
    if (frente) {
      // De frente: lo que falta va hacia adelante.
      r[hijo][2] = r[padre][2] + extra;
    } else if (!(padre.startsWith('cad') && hijo.startsWith('hom'))) {
      // De lado: lo que falta va hacia afuera (el torso no se abre de lado).
      r[hijo][0] = r[padre][0] + (lejano ? extra : -extra);
    }
  }
  // La cabeza va centrada sobre los hombros; de frente, adelantada si el torso se inclina.
  const cab = p.cab;
  const z = frente ? (r.hom[2] + r.hom2[2]) / 2 : cab[0] - 100;
  r.cab = [frente ? cab[0] - 100 : 0, cab[1], z];
  return r;
}

/** Las dos poses de una animación, ya en 3D. */
export function animacion3D(a: Pose, b: Pose, frente: boolean): [Pose3, Pose3] {
  const l = largos(a, b);
  return [a3D(a, frente, l), a3D(b, frente, l)];
}

/** Convierte un punto fijo del dibujo (polea, pivote) a 3D. */
export function punto3D(q: Punto, frente: boolean, lado = 0): P3 {
  return frente ? [q[0] - 100, q[1], 0] : [lado, q[1], q[0] - 100];
}

export function interpolar3(a: Pose3, b: Pose3, t: number): Pose3 {
  const r = {} as Pose3;
  for (const k of Object.keys(a) as Articulacion[]) {
    r[k] = [0, 1, 2].map((i) => a[k][i] + (b[k][i] - a[k][i]) * t) as P3;
  }
  return r;
}

/**
 * Proyecta al lienzo 200×200 girando la cámara `grados` alrededor del eje vertical.
 * 0° = de frente, 90° = de lado (igual que los dibujos de lado), 180° = de espaldas.
 * Devuelve [x, y, profundidad] (más profundidad = más cerca de quien mira).
 */
export function proyectar(q: P3, grados: number, elevacion = 0): P3 {
  const t = (grados * Math.PI) / 180;
  const x = q[0] * Math.cos(t) + q[2] * Math.sin(t);
  const z = -q[0] * Math.sin(t) + q[2] * Math.cos(t);
  if (!elevacion) return [100 + x, q[1], z];
  // Cámara un poco desde arriba: lo cercano baja y se ve la espalda/los hombros desde arriba.
  const e = (elevacion * Math.PI) / 180;
  const CENTRO = 140;
  return [100 + x, CENTRO + (q[1] - CENTRO) * Math.cos(e) + z * Math.sin(e), z];
}
