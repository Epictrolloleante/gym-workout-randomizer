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
export function a3D(p: Pose, frente: boolean, l: Map<string, number>, espinillaAtras = false): Pose3 {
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
      // (solo en sentadilla: rodilla adelante y más abajo que la cadera; sentado en máquina no).
      if (k === 'rod' && c[1] - p.cad[1] > 6) w += 8 * Math.min(1, Math.max(0, (c[0] - p.cad[0]) / 30));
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
      // De frente: lo que falta va hacia adelante (en sentadilla, la espinilla se inclina: el tobillo queda atrás de la rodilla).
      const atras = espinillaAtras && padre.startsWith('rod');
      r[hijo][2] = r[padre][2] + (atras ? -extra : extra);
    } else if (['hom', 'cod'].some((b) => padre.startsWith(b))) {
      // De lado: lo que falta en los brazos va hacia afuera. El torso y las piernas no se abren de
      // lado (si no, las rodillas y los pies se chuecan en extensiones, curl femoral, etc.).
      r[hijo][0] = r[padre][0] + (lejano ? extra : -extra);
    }
  }
  // De lado: si el codo se abrió hacia afuera, la mano lo acompaña (antebrazo vertical, como en un
  // press), en lugar de quedarse pegada al cuerpo y estirar el antebrazo de más.
  if (!frente) {
    for (const [c, m, s] of [['cod', 'man', -1], ['cod2', 'man2', 1]] as const) {
      const abierto = s * r[c][0] - (ANCHO.cod ?? 0);
      const L = l.get(c + m)!;
      const visto = dist(original(c), original(m));
      if (abierto > 2 && visto > 0.9 * L) r[m][0] = s * Math.max(s * r[m][0], ANCHO.man! + abierto);
    }
  }
  // La cabeza va centrada sobre los hombros; de frente, adelantada si el torso se inclina.
  const cab = p.cab;
  const z = frente ? (r.hom[2] + r.hom2[2]) / 2 : cab[0] - 100;
  r.cab = [frente ? cab[0] - 100 : 0, cab[1], z];
  return r;
}

/** Las dos poses de una animación, ya en 3D. */
export function animacion3D(a: Pose, b: Pose, frente: boolean, espinillaAtras = false): [Pose3, Pose3] {
  const l = largos(a, b);
  return [a3D(a, frente, l, espinillaAtras), a3D(b, frente, l, espinillaAtras)];
}

/** Convierte un punto fijo del dibujo (polea, pivote) a 3D. */
export function punto3D(q: Punto, frente: boolean, lado = 0): P3 {
  return frente ? [q[0] - 100, q[1], 0] : [lado, q[1], q[0] - 100];
}

const sum = (a: P3, b: P3): P3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const res = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const esc = (a: P3, k: number): P3 => [a[0] * k, a[1] * k, a[2] * k];
const mag = (a: P3) => Math.hypot(a[0], a[1], a[2]);
const pp = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const uni = (a: P3): P3 => esc(a, 1 / (mag(a) || 1));
const lerp3 = (a: P3, b: P3, t: number): P3 => sum(a, esc(res(b, a), t));
/** Parte de `v` perpendicular a la dirección unitaria `u`. */
const perpen = (v: P3, u: P3): P3 => res(v, esc(u, pp(v, u)));

/** Gira la dirección `u` hacia `v` (ambas unitarias) una fracción `t` del ángulo entre ellas. */
function girar(u: P3, v: P3, t: number): P3 {
  const c = Math.max(-1, Math.min(1, pp(u, v)));
  const ang = Math.acos(c);
  if (ang < 1e-4 || ang > Math.PI - 1e-3) return uni(lerp3(u, v, t));
  const s = Math.sin(ang);
  return sum(esc(u, Math.sin((1 - t) * ang) / s), esc(v, Math.sin(t * ang) / s));
}

/** Ángulo interno de la articulación media (180° = extremidad recta). */
function anguloInterno(r: P3, m: P3, e: P3): number {
  const x = uni(res(r, m));
  const y = uni(res(e, m));
  return (Math.acos(Math.max(-1, Math.min(1, pp(x, y)))) * 180) / Math.PI;
}

/** Codo/rodilla para que los dos huesos (L1, L2) unan `r` con `e`, doblando hacia `polo`. */
function resolver(r: P3, e: P3, L1: number, L2: number, polo: P3): P3 {
  const d = res(e, r);
  const dl = mag(d);
  const u = uni(d);
  if (dl >= L1 + L2 - 1e-6) return sum(r, esc(u, (L1 * dl) / (L1 + L2)));
  const a = (L1 * L1 - L2 * L2 + dl * dl) / (2 * dl);
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  return sum(sum(r, esc(u, a)), esc(uni(perpen(polo, u)), h));
}

type Cadena = [Articulacion, Articulacion, Articulacion];
const BRAZOS: Cadena[] = [['hom', 'cod', 'man'], ['hom2', 'cod2', 'man2']];
const PIERNAS: Cadena[] = [['cad', 'rod', 'tob'], ['cad2', 'rod2', 'tob2']];

/**
 * Pose intermedia que respeta la biomecánica: los huesos conservan su largo y las articulaciones
 * giran en lugar de que los puntos viajen en línea recta (eso encogía el antebrazo a media
 * repetición). Para cada brazo/pierna se elige cómo moverlo:
 * - Mano/pie fijo (fondos, plancha, pies en el piso): se queda donde está y el codo/rodilla se calcula.
 * - Ángulo del codo/rodilla casi igual al inicio y al final (elevaciones, aperturas, pullover):
 *   la extremidad gira completa desde el hombro/cadera, describiendo un arco.
 * - Brazo/muslo casi quieto (curl, extensiones): solo gira el antebrazo/pierna sobre el codo/rodilla.
 * - Lo demás (presses, remos, jalones, sentadillas): la mano/pie sigue una trayectoria recta, como
 *   la barra o el maneral, y el codo/rodilla se acomoda.
 */
export function interpolar3(a: Pose3, b: Pose3, t: number): Pose3 {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const r = {} as Pose3;
  const mov = (k: Articulacion) => mag(res(b[k], a[k]));
  const hueso = (padre: Articulacion, hijo: Articulacion, desde: P3): P3 => {
    const da = res(a[hijo], a[padre]);
    const db = res(b[hijo], b[padre]);
    const L = mag(da) + (mag(db) - mag(da)) * t;
    return sum(desde, esc(girar(uni(da), uni(db), t), L));
  };

  // Torso: se fija la parte que menos se mueve (cadera o hombros) y el tronco gira desde ahí.
  if (mov('cad') + mov('cad2') <= mov('hom') + mov('hom2')) {
    for (const [c, h] of [['cad', 'hom'], ['cad2', 'hom2']] as const) {
      r[c] = lerp3(a[c], b[c], t);
      r[h] = hueso(c, h, r[c]);
    }
  } else {
    for (const [c, h] of [['cad', 'hom'], ['cad2', 'hom2']] as const) {
      r[h] = lerp3(a[h], b[h], t);
      r[c] = hueso(h, c, r[h]);
    }
  }
  // Cabeza: sigue al punto medio de los hombros.
  const medio = (p: Pose3): P3 => esc(sum(p.hom, p.hom2), 0.5);
  const mr = esc(sum(r.hom, r.hom2), 0.5);
  const ca = res(a.cab, medio(a));
  const cb = res(b.cab, medio(b));
  r.cab = sum(mr, esc(girar(uni(ca), uni(cb), t), mag(ca) + (mag(cb) - mag(ca)) * t));

  const cadena = ([raiz, med, fin]: Cadena, poloDefecto: P3) => {
    const L1 = mag(res(a[med], a[raiz])) + (mag(res(b[med], b[raiz])) - mag(res(a[med], a[raiz]))) * t;
    const L2 = mag(res(a[fin], a[med])) + (mag(res(b[fin], b[med])) - mag(res(a[fin], a[med]))) * t;
    const finFijo = mov(fin) < 4;
    const angA = anguloInterno(a[raiz], a[med], a[fin]);
    const angB = anguloInterno(b[raiz], b[med], b[fin]);
    const proxA = uni(res(a[med], a[raiz]));
    const proxB = uni(res(b[med], b[raiz]));
    const proxQuieto = (Math.acos(Math.max(-1, Math.min(1, pp(proxA, proxB)))) * 180) / Math.PI < 15;
    if (!finFijo && (Math.abs(angA - angB) < 25 || proxQuieto)) {
      r[med] = hueso(raiz, med, r[raiz]);
      r[fin] = hueso(med, fin, r[med]);
      return;
    }
    const e = finFijo ? a[fin] : lerp3(a[fin], b[fin], t);
    // Hacia dónde se dobla: el codo/rodilla de cada pose, girando de una a otra.
    const pa = perpen(res(a[med], a[raiz]), uni(res(a[fin], a[raiz])));
    const pb = perpen(res(b[med], b[raiz]), uni(res(b[fin], b[raiz])));
    let polo: P3;
    if (mag(pa) > 2 && mag(pb) > 2) polo = girar(uni(pa), uni(pb), t);
    else if (mag(pa) > 2) polo = pa;
    else if (mag(pb) > 2) polo = pb;
    else polo = poloDefecto;
    r[med] = resolver(r[raiz], e, L1, L2, polo);
    r[fin] = e;
  };
  // Si no hay pista, los codos se doblan hacia atrás y las rodillas hacia adelante.
  for (const c of BRAZOS) cadena(c, [0, 0, -1]);
  for (const c of PIERNAS) cadena(c, [0, 0, 1]);
  for (const [tob, pie] of [['tob', 'pie'], ['tob2', 'pie2']] as const) {
    r[pie] = mov(tob) < 4 && mov(pie) < 4 ? lerp3(a[pie], b[pie], t) : hueso(tob, pie, r[tob]);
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
  // Profundidad con la cámara elevada: lo más alto (y menor) también queda más cerca de quien mira.
  return [100 + x, CENTRO + (q[1] - CENTRO) * Math.cos(e) + z * Math.sin(e), z * Math.cos(e) - (q[1] - CENTRO) * Math.sin(e)];
}

/**
 * Codos seguros en ejercicios de pecho: el brazo no se abre más de `maxGrados` respecto al torso
 * (medido de la cadera hacia el costado, sin contar cuánto va al frente). En press se usa ~45°
 * (codo hacia la cadera, no a la altura del hombro), en aperturas/cruces un poco más, y en agarre
 * cerrado ~20° (codos pegados a propósito). La mano se mueve junto con el codo.
 */
export function limitarCodos(a: Pose3, b: Pose3, maxGrados: number): [Pose3, Pose3] {
  const max = (maxGrados * Math.PI) / 180;
  const ejeTorso = (p: Pose3) => uni(res(esc(sum(p.cad, p.cad2), 0.5), esc(sum(p.hom, p.hom2), 0.5)));
  // Hacia dónde mira el pecho: perpendicular al torso y a los hombros, del lado donde van las manos.
  const frenteDe = (p: Pose3): P3 => {
    const t = ejeTorso(p);
    const l = uni(res(p.hom, p.hom2));
    return uni([l[1] * t[2] - l[2] * t[1], l[2] * t[0] - l[0] * t[2], l[0] * t[1] - l[1] * t[0]]);
  };
  let haciaManos = 0;
  for (const p of [a, b]) haciaManos += pp(frenteDe(p), sum(res(p.man, p.hom), res(p.man2, p.hom2)));
  const signo = haciaManos >= 0 ? 1 : -1;
  const ajustar = (p: Pose3): Pose3 => {
    const r = { ...p };
    const t = ejeTorso(p);
    const n = esc(frenteDe(p), signo);
    for (const [h, h2, c, m] of [['hom', 'hom2', 'cod', 'man'], ['hom2', 'hom', 'cod2', 'man2']] as const) {
      const l = uni(perpen(perpen(res(p[h], p[h2]), t), n));
      const v = res(p[c], p[h]);
      const vl = pp(v, l);
      const vt = pp(v, t);
      if (vl <= 0 || Math.atan2(vl, vt) <= max) continue;
      const mag2 = Math.hypot(vl, vt);
      const nuevo = sum(sum(p[h], esc(n, pp(v, n))), sum(esc(l, mag2 * Math.sin(max)), esc(t, mag2 * Math.cos(max))));
      const delta = res(nuevo, p[c]);
      r[c] = nuevo;
      r[m] = sum(p[m], delta);
    }
    return r;
  };
  return [ajustar(a), ajustar(b)];
}

/** Ángulo (grados) entre el brazo y el torso visto de frente al pecho; 0 si el brazo va casi al frente (para pruebas). */
export function aperturaCodo(p: Pose3, lado: 1 | 2): number {
  const [h, h2, c] = lado === 1 ? (['hom', 'hom2', 'cod'] as const) : (['hom2', 'hom', 'cod2'] as const);
  const t = uni(res(esc(sum(p.cad, p.cad2), 0.5), esc(sum(p.hom, p.hom2), 0.5)));
  const l0 = uni(perpen(res(p[h], p[h2]), t));
  const n = uni([l0[1] * t[2] - l0[2] * t[1], l0[2] * t[0] - l0[0] * t[2], l0[0] * t[1] - l0[1] * t[0]]);
  const v = res(p[c], p[h]);
  const vl = pp(v, uni(perpen(l0, n)));
  const vt = pp(v, t);
  // Solo cuenta si el brazo está mayormente en el plano del pecho (ahí es donde la apertura carga el
  // hombro). Si va sobre todo al frente/arriba (final del press, abrazo del cruce), no aplica.
  if (Math.hypot(vl, vt) < 0.7 * mag(v)) return 0;
  return (Math.atan2(Math.max(0, vl), vt) * 180) / Math.PI;
}

/**
 * Press con barra/mancuernas: la carga sube en línea vertical (gravedad) desde donde toca el pecho,
 * en lugar de ir perpendicular al pecho o en arco. Arriba los brazos quedan casi estirados y el codo
 * se recalcula para que los huesos conserven su largo. En Smith además coincide con el riel.
 */
export function barraVertical(a0: Pose3, b: Pose3): [Pose3, Pose3] {
  const a = { ...a0 };
  const r = { ...b };
  for (const [h, c, m] of [['hom', 'cod', 'man'], ['hom2', 'cod2', 'man2']] as const) {
    const L1 = mag(res(a0[c], a0[h]));
    const L2 = mag(res(a0[m], a0[c]));
    // Abajo la barra toca el pecho bajo, no el abdomen: a lo mucho ~18 de los hombros.
    const dz = a0[m][2] - a0[h][2];
    if (Math.abs(dz) > 18) {
      const man: P3 = [a0[m][0], a0[m][1], a0[h][2] + Math.sign(dz) * 18];
      a[c] = resolver(a0[h], man, L1, L2, perpen(res(a0[c], a0[h]), uni(res(man, a0[h]))));
      a[m] = man;
    }
    const hom = b[h];
    const x = b[m][0];
    const z = a[m][2];
    const dh = Math.hypot(x - hom[0], z - hom[2]);
    const R = 0.97 * (L1 + L2);
    const y = hom[1] - Math.sqrt(Math.max(0, R * R - dh * dh));
    const man: P3 = [x, y, z];
    // Arriba el codo (apenas doblado) apunta igual que abajo: hacia la cadera, no abierto al costado.
    const polo = perpen(res(a[c], a[h]), uni(res(man, hom)));
    const respaldo: P3 = [Math.sign(hom[0]) || -1, 0, 1];
    r[c] = resolver(hom, man, L1, L2, mag(polo) > 2 ? polo : respaldo);
    r[m] = man;
  }
  return [a, r];
}

/**
 * Corrige cada cuadro: si un codo se abre más de `max` grados, lo gira alrededor de la línea
 * hombro→mano (la mano no se mueve, los huesos no cambian de largo) lo mínimo necesario.
 */
export function codoSeguro(p: Pose3, max: number): Pose3 {
  const r = { ...p };
  for (const [lado, h, c, m] of [[1, 'hom', 'cod', 'man'], [2, 'hom2', 'cod2', 'man2']] as const) {
    if (aperturaCodo(r, lado) <= max) continue;
    const eje = uni(res(p[m], p[h]));
    const v = res(p[c], p[h]);
    const centro = sum(p[h], esc(eje, pp(v, eje)));
    const w = res(p[c], centro);
    let mejor: P3 | null = null;
    for (let paso = 1; paso <= 36 && !mejor; paso++) {
      for (const sgn of [1, -1]) {
        const cand = sum(centro, rot(w, eje, sgn * paso * 5));
        if (aperturaCodo({ ...r, [c]: cand }, lado) <= max) { mejor = cand; break; }
      }
    }
    if (mejor) r[c] = mejor;
  }
  return r;
}

/** Gira `v` alrededor del eje unitario `k` (grados). */
function rot(v: P3, k: P3, grados: number): P3 {
  const t = (grados * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const kxv: P3 = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
  return sum(sum(esc(v, c), esc(kxv, s)), esc(k, pp(k, v) * (1 - c)));
}

/**
 * Press: en cada cuadro el codo se calcula apuntando siempre en la misma dirección (hacia afuera y
 * hacia la cadera, a `grados` del torso), con la mano donde va. Es estable: no brinca entre cuadros.
 */
export function codoPress(p: Pose3, grados: number): Pose3 {
  const r = { ...p };
  const ang = (grados * Math.PI) / 180;
  const t = uni(res(esc(sum(p.cad, p.cad2), 0.5), esc(sum(p.hom, p.hom2), 0.5)));
  for (const [h, h2, c, m] of [['hom', 'hom2', 'cod', 'man'], ['hom2', 'hom', 'cod2', 'man2']] as const) {
    const l = uni(perpen(res(p[h], p[h2]), t));
    const L1 = mag(res(p[c], p[h]));
    const L2 = mag(res(p[m], p[c]));
    const lado = c === 'cod' ? 1 : 2;
    // Brazo casi estirado (arriba del press): el codo ya no carga el hombro; solo se orienta igual.
    const casiRecto = mag(res(p[m], p[h])) > 0.93 * (L1 + L2);
    // Si el ancho del agarre suma apertura, se cierra la dirección grado a grado (sin bajar de 25°: el codo queda debajo de la mano, nunca hacia adentro).
    for (let g = ang; g >= (25 * Math.PI) / 180; g -= Math.PI / 180) {
      r[c] = resolver(p[h], p[m], L1, L2, sum(esc(l, Math.sin(g)), esc(t, Math.cos(g))));
      if (casiRecto || aperturaCodo(r, lado) <= grados) break;
    }
  }
  return r;
}
